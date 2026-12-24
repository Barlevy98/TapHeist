# Tap Heist

[![Download on the App Store](https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us?size=250x83&releaseDate=1314835200)](https://apps.apple.com/il/app/tap-heist/id6771778269)

## Tap Heist Gameplay
<img width="200" src="./docs/image1.png" /><img width="200" src="./docs/image2.png" /><img width="200" src="./docs/image3.png" />

<img width="200" src="./docs/image4.png" /><img width="200" src="./docs/image5.png" /><img width="200" src="./docs/image6.png" />


Tap Heist is a one-tap timing game for iPhone. Stop the pointer on the target, build a combo, and decide when to take the money and when to risk it.

## How it plays

- Tap when the pointer is on the green target. The bright middle is a PERFECT hit and pays 50% more.
- Every 10 hits you choose: cash out, or risk it to double the multiplier. From the second choice you can also bank half and keep the multiplier. A miss costs 75% of the cash still in play.
- Every 5 hits the pointer reverses. Arrows on the vault show it one hit ahead.
- Later come mines, moving targets and Overdrive, which pays six times as much.
- Firewall and Gold Rush appear now and then as an offer. The player decides.

## What else is there

- **Daily Vault:** one try a day at the same vault for everyone, with a result to share.
- **Bosses:** three fights with phases and lives, each with its own trick.
- **Worlds:** nine worlds, each with its own look and its own rule.
- **Shop:** pointers, worlds, and three power-ups that work once per heist.
- **Progress:** upgrades, missions, weekly missions, ranks and a daily bonus.
- **Game Center:** three leaderboards and seven achievements.

## Tech

- Expo SDK 54, React Native 0.81, TypeScript, Expo Router
- Reanimated and React Native SVG. All art is drawn in code.
- Progress is saved on the device with Expo Secure Store. There is no server.
- Google Mobile Ads, with non-personalized ads only
- Game Center through a small Swift module in `modules/game-center`

## Installation

### Prerequisites

- Node.js 20+
- npm

### Run Locally

1. Clone the repository.
2. Install dependencies with npm install.
3. Start the app with npm start.
4. Game Center and ads need a development build. They do not run in Expo Go.

Run the tests with `npm test` and the type check with `npx tsc --noEmit`.

### Production Builds

Use EAS to build and publish iOS or Android releases.

## Project structure

| Where | What |
| --- | --- |
| `app/` | Screens. `index.tsx` is the main game, `daily.tsx` the Daily Vault, `rush.tsx` Gold Rush |
| `components/` | The vault, pointers, world scenes, bosses and menus |
| `gamedata.ts` | Pointers, worlds, bosses, missions and prices |
| `gameHelpers.ts`, `bossFight.ts`, `worldRules.ts`, `dailyVault.ts`, `goldRush.ts` | Rules, kept apart from the screens so they can be tested |
| `sound.ts`, `ads.ts`, `gameCenter.ts`, `reviewPrompt.ts` | Sound, ads, Game Center and the rating prompt |
| `scripts/make-sounds.py` | Makes every sound and the music |
| `__tests__/` | Tests that play the real screens |

## License

This project is proprietary. All rights reserved.

Developed by FIXRA Group.
