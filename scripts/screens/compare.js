// Proves that a change did not touch the iPhone. It opens every screen of two versions of the game in a
// browser at iPhone sizes and compares the pictures, pixel by pixel.
//
//   npm install --prefix scripts/screens             once
//   node scripts/screens/compare.js                  the working tree against origin/main
//   node scripts/screens/compare.js <ref>            the working tree against another version
//   node scripts/screens/compare.js --ipad           only pictures of the working tree, at iPad sizes
//   --only=heist,risk                                only these scenes
//
// Time stands still between steps and the random numbers are always the same, so equal code gives equal pictures.
// The browser has no safe areas and no iPhone fonts, so this finds changes. It does not replace a real iPhone.
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const pixelmatch = require('pixelmatch');
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const { NOW, PLAYER, SCENES } = require('./scenes');

const ROOT = path.join(__dirname, '../..');
const MODULES = path.join(ROOT, 'node_modules');
const IPHONES = { narrow: [320, 568], small: [375, 667], regular: [393, 852], max: [440, 956] };
const IPADS = { mini: [744, 1133], air: [820, 1180], pro: [1032, 1376], 'pro-side': [1376, 1032] };
const PAGES_AT_ONCE = Math.max(1, Math.min(4, os.cpus().length));
const STEP_MS = 100;

const args = process.argv.slice(2);
const isIpad = args.includes('--ipad');
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const ref = args.find((a) => !a.startsWith('--')) ?? 'origin/main';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'tapheist-screens-'));

const unknown = (only ?? []).filter((name) => !SCENES[name]);
if (unknown.length) throw new Error(`No such scene: ${unknown.join(', ')}`);

// The script needs the pointer and the target to play. They are opened up only in the copy.
function openUp(folder) {
  const change = (file, before, after) => {
    const at = path.join(folder, file);
    const code = fs.readFileSync(at, 'utf8');
    if (code.split(before).length !== 2) throw new Error(`"${before}" must appear once in ${file}. Update compare.js.`);
    fs.writeFileSync(at, code.replace(before, () => after));
  };
  const tap = '  const canTapVault = ';
  change('app/index.tsx', tap, `  (globalThis as any).__game = { gameState, combo, rotation, tap: handleTap, risk: handleRiskIt, aim: () => targetAngle + dynamicTargetOffset.value + activeZoneSize / 2 };\n${tap}`);
  const aim = '    const from = rotation.value % 360;';
  change('useDial.ts', aim, `    (globalThis as any).__dial = { rotation, middle: angle + zone / 2 };\n${aim}`);
  change('useDial.ts', 'const aimAt = ({ direction, turnMs }', 'const aimAt = ({ angle, zone, direction, turnMs }');
}

function copyVersion(name, version) {
  const folder = path.join(work, name);
  fs.mkdirSync(folder);
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28 });
  if (version) execFileSync('tar', ['x', '-C', folder], { input: git('archive', version) });
  else {
    for (const file of git('ls-files', '-co', '--exclude-standard', '-z').toString().split('\0').filter(Boolean)) {
      if (!fs.existsSync(path.join(ROOT, file))) continue; // deleted, not committed yet
      fs.mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, file), path.join(folder, file));
    }
  }
  openUp(folder);
  fs.copyFileSync(path.join(__dirname, 'metro.config.js'), path.join(folder, 'metro.config.js'));
  fs.symlinkSync(MODULES, path.join(folder, 'node_modules'));
  return folder;
}

const build = (folder) => new Promise((resolve, reject) => {
  const env = { ...process.env, EXPO_OFFLINE: '1', CI: '1', APP_MODULES: MODULES, SCREENS_DIR: __dirname, NODE_PATH: path.join(__dirname, 'node_modules') };
  const run = spawn(path.join(MODULES, '.bin/expo'), ['export', '--platform', 'web'], { cwd: folder, env });
  let log = '';
  run.stdout.on('data', (d) => { log += d; });
  run.stderr.on('data', (d) => { log += d; });
  run.on('close', (code) => (code ? reject(new Error(`The web build failed:\n${log.slice(-3000)}`)) : resolve(path.join(folder, 'dist'))));
});

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png' };
const serve = (folder) => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const asked = path.join(folder, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = fs.existsSync(asked) && fs.statSync(asked).isFile() ? asked : path.join(folder, 'index.html');
    res.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  }).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }));
});

// Plays the game with the clock in hand.
function player(page) {
  const settle = () => page.waitForTimeout(25); // real time, so React can finish drawing
  const wait = async (ms, step = STEP_MS) => {
    for (let left = ms; left > 0; left -= step) { await page.clock.runFor(Math.min(step, left)); await settle(); }
  };
  const press = async (label, index = 0) => {
    await page.getByText(label, { exact: true }).nth(index).click({ timeout: 5000 });
    await settle();
    await wait(400);
  };
  const state = () => page.evaluate(() => [globalThis.__game.gameState, globalThis.__game.combo]);
  const tap = async (offset = 0) => {
    await page.evaluate((by) => { const g = globalThis.__game; g.rotation.value = g.aim() + by; g.tap(); }, offset);
    await settle();
    await wait(200);
  };
  const heistTo = async (goal) => {
    for (let i = 0; i < 80; i++) {
      const [now, combo] = await state();
      if (now !== 'START' && combo >= goal) { await wait(700); return; }
      if (now === 'START') { await page.evaluate(() => globalThis.__game.tap()); await settle(); await wait(300); }
      else if (now === 'RISK') { await page.evaluate(() => globalThis.__game.risk()); await settle(); await wait(300); }
      else if (now === 'PLAYING' || now === 'BOSS_BATTLE') await tap();
      else await wait(200);
    }
    throw new Error(`Did not reach ${goal} hits: ${await state()}`);
  };
  const dialHits = async (count) => {
    for (let i = 0; i < count; i++) {
      await page.evaluate(() => { const d = globalThis.__dial; d.rotation.value = d.middle; });
      await page.mouse.click(page.viewportSize().width / 2, page.viewportSize().height / 2);
      await settle();
      await wait(200);
    }
  };
  const takeOffer = async () => {
    await page.evaluate(() => { Math.random = () => 0; globalThis.__game.tap(); });
    await settle();
    await wait(600);
    if ((await state())[0] !== 'SPECIAL_OFFER') throw new Error('No special heist was offered');
  };
  return { wait, press, heistTo, dialHits, takeOffer, miss: () => tap(180) };
}

async function photograph(browser, url, name, [width, height], file) {
  const scene = SCENES[name];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: isIpad ? 1 : 2, timezoneId: 'UTC', locale: 'en-US' });
  try {
    await context.addInitScript(([saved]) => {
      Object.entries(saved).forEach(([key, value]) => localStorage.setItem(key, value));
      let seed = 1;
      Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    }, [scene.saved === null ? {} : { ...PLAYER, ...scene.saved }]);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.install({ time: NOW - 1000 });
    await page.clock.pauseAt(NOW);
    await page.goto(url + (scene.path ?? ''));
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    const game = player(page);
    await page.waitForTimeout(300);
    await game.wait(1500);
    if (scene.play) await scene.play(game);
    if (errors.length) throw new Error(errors[0]);
    await page.screenshot({ path: file, animations: 'disabled' });
  } finally { await context.close(); }
}

async function photographAll(browser, folders) {
  const sizes = isIpad ? IPADS : IPHONES;
  const jobs = [];
  for (const { url, out } of folders) {
    fs.mkdirSync(out);
    for (const name of only ?? Object.keys(SCENES)) for (const [size, box] of Object.entries(sizes)) jobs.push({ url, name, box, file: path.join(out, `${name}-${size}.png`) });
  }
  const failed = [];
  await Promise.all(Array.from({ length: PAGES_AT_ONCE }, async () => {
    while (jobs.length) {
      const { url, name, box, file } = jobs.shift();
      await photograph(browser, url, name, box, file).catch((e) => failed.push(`${path.relative(work, file)}: ${e.message.split('\n')[0]}`));
    }
  }));
  return failed;
}

function findChanges(before, after) {
  const changed = [];
  const out = path.join(work, 'changed');
  fs.mkdirSync(out);
  for (const file of fs.readdirSync(after)) {
    if (!fs.existsSync(path.join(before, file))) continue; // already reported as failed
    const [a, b] = [before, after].map((folder) => fs.readFileSync(path.join(folder, file)));
    if (a.equals(b)) continue;
    const [one, two] = [PNG.sync.read(a), PNG.sync.read(b)];
    const drawing = new PNG({ width: one.width, height: one.height });
    const pixels = pixelmatch(one.data, two.data, drawing.data, one.width, one.height, { threshold: 0, includeAA: true });
    if (!pixels) continue;
    fs.writeFileSync(path.join(out, file), PNG.sync.write(drawing));
    changed.push(`${file}: ${pixels} pixels`);
  }
  return changed.sort();
}

(async () => {
  const versions = isIpad ? [['after', null]] : [['before', ref], ['after', null]];
  console.log(`Building ${versions.length} web version(s)...`);
  const builds = await Promise.all(versions.map(([name, version]) => build(copyVersion(name, version))));
  const servers = await Promise.all(builds.map(serve));
  const folders = versions.map(([name], i) => ({ url: servers[i].url, out: path.join(work, `${name}-pictures`) }));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  console.log('Taking pictures...');
  const failed = await photographAll(browser, folders);
  await browser.close();
  servers.forEach((s) => s.close());

  const count = fs.readdirSync(folders[folders.length - 1].out).length;
  if (failed.length) console.log(`\n${failed.length} picture(s) failed:\n${failed.sort().join('\n')}`);
  if (isIpad) console.log(`\n${count} pictures in ${folders[0].out}`);
  else {
    const changed = findChanges(folders[0].out, folders[1].out);
    console.log(changed.length ? `\n${changed.length} of ${count} pictures changed:\n${changed.join('\n')}\nSee ${work}` : `\n${count} pictures compared. Nothing changed.`);
    if (changed.length) process.exitCode = 1;
  }
  if (failed.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
