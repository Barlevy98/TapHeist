import { COLORS, contrast, getVaultTheme } from '../theme';
import { BOSSES, WORLDS } from '../gamedata';

const themes = [
  ...WORLDS.map((w) => [w.id, getVaultTheme(w.id)] as const),
  ...BOSSES.map((b) => [b.id, getVaultTheme('darknet', b.themeColor)] as const),
];

it.each(themes)('targets and mines stand out from the dial in %s', (_id, theme) => {
  for (const color of [COLORS.target, COLORS.diamond, COLORS.mine, '#FFFFFF']) {
    expect(contrast(color, theme.track)).toBeGreaterThan(3);
  }
});
