<img width="100%" src="./docs/header.jpg" alt="An open vault full of gold, between the vaults of four worlds" />

# Tap Heist

**One tap. Cash out or risk it?** A one-tap timing game for iPhone. Stop the pointer on the target, build a combo, and decide when to take the money and when to risk it.

[![Download on the App Store](https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us?size=250x83&releaseDate=1314835200)](https://apps.apple.com/app/tap-heist/id6771778269)

[![Tests](https://github.com/Barlevy98/TapHeist/actions/workflows/ci.yml/badge.svg)](https://github.com/Barlevy98/TapHeist/actions/workflows/ci.yml)

<p align="center">
  <img width="260" src="./docs/gameplay.gif" alt="A heist in the Retro Arcade world, from the fourth hit to the open vault" />
</p>

## Screenshots

| | | |
| :---: | :---: | :---: |
| <img width="250" src="./docs/vault.jpg" alt="An open vault with gold and diamonds" /> | <img width="250" src="./docs/risk.jpg" alt="The choice between cashing out and risking it" /> | <img width="250" src="./docs/boss.jpg" alt="The fight against The Mainframe" /> |
| <img width="250" src="./docs/worlds.jpg" alt="Four of the nine worlds" /> | <img width="250" src="./docs/daily.jpg" alt="A Daily Vault result" /> | <img width="250" src="./docs/pointers.jpg" alt="Pointers in the shop" /> |

## How it plays

- **Tap** when the pointer is on the green target. The bright middle is a PERFECT hit and pays 50% more.
- **Choose** every 10 hits: cash out, or risk it to double the multiplier. From the second choice you can also bank half and keep the multiplier.
- **Miss** and you lose 75% of the cash still in play.
- **Watch the arrows.** Every 5 hits the pointer reverses, and the vault shows it one hit ahead.
- **Go further** and you meet mines, moving targets and Overdrive, which pays six times as much.

Two special heists, **Firewall** and **Gold Rush**, appear now and then as an offer. The player decides whether to take it.

## Worlds

Each world has its own art and its own rule.

| World | Rule |
| --- | --- |
| Darknet | A normal heist |
| Retro Arcade | The pointer moves in steps. 20% more cash |
| Arctic Lab | The pointer glides on ice. Easier to hit |
| Diamond Mine | Every target is a diamond. No cash |
| Zero-Knowledge | Targets fade out after a moment |
| Cyberpunk Neon | Always risks, never stops. More diamonds |
| Proof-of-History | The same 5 targets repeat. 5 times the cash |
| Blood Moon | A risk every 5 hits, and each one shrinks the target |
| Deep Nebula | Faster near the target. 5 diamonds per diamond target |

## Bosses

| Boss | Hits to win | Trick |
| --- | --- | --- |
| The Mainframe | 20 | Steel targets need two hits |
| Quantum Core | 35 | Flashing targets can jump |
| A.I. Overlord | 50 | Hollow targets are fake |

## More to do

- **Daily Vault:** one try a day at the same vault for everyone, with a result to share.
- **Shop:** 32 pointers, nine worlds, and three power-ups that work once per heist.
- **Progress:** upgrades, missions, weekly missions, ranks and a daily bonus.
- **Game Center:** three leaderboards and seven achievements.

## Tech

- Expo SDK 54, React Native 0.81, TypeScript and Expo Router.
- Reanimated and React Native SVG. The vaults, worlds, pointers and bosses are drawn in code.
- Sounds and music come from one Python script, `scripts/make-sounds.py`.
- Progress is saved on the device with Expo Secure Store. There is no game server. The Daily Vault comes from the date, so every phone gets the same one.
- Google Mobile Ads, with non-personalized ads only.
- Game Center through a small Swift module in `modules/game-center`.

## Run it

You need Node.js 20 or newer.

```sh
git clone https://github.com/Barlevy98/TapHeist.git
cd TapHeist
npm install
npm start
```

Game Center and ads need a development build. They do not run in Expo Go.

Check a change before you open a pull request:

```sh
npm test
npx tsc --noEmit
```

The same tests run on GitHub for every pull request to `main`.

## Release

1. Set `version` in `app.json`. EAS raises the build number by itself.
2. On GitHub, open **Actions**, choose **TapHeist EAS Build (Manual)**, and run it for `ios`.
3. The build goes to App Store Connect and TestFlight. Sending it to review is done by hand in App Store Connect.

Each run uses one build of the monthly Expo allowance.

**"Provisioning profile doesn't support the … capability"** means the profile is older than an entitlement in `app.json`. In the [Apple Developer portal](https://developer.apple.com/account/resources/identifiers/list), turn the capability on for `com.tapheist.app`, delete the old App Store profile under Profiles, and run the build again. EAS then makes a new profile.

## Project structure

| Where | What |
| --- | --- |
| `app/` | Screens. `index.tsx` is the main game, `daily.tsx` the Daily Vault, `rush.tsx` Gold Rush |
| `components/` | The vault, pointers, world scenes, bosses and menus |
| `gamedata.ts` | Pointers, worlds, bosses, missions and prices |
| `gameHelpers.ts`, `bossFight.ts`, `worldRules.ts`, `dailyVault.ts`, `goldRush.ts` | Rules, kept apart from the screens so they can be tested |
| `sound.ts`, `ads.ts`, `gameCenter.ts`, `reviewPrompt.ts` | Sound, ads, Game Center and the rating prompt |
| `modules/game-center/` | The Swift module for Game Center |
| `scripts/make-sounds.py` | Makes every sound and the music |
| `__tests__/` | Tests that play the real screens |

## License

This project is proprietary. All rights reserved.

Developed by FIXRA Group.
