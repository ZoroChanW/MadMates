# MadMates

Offline party games for one shared Android phone. Current build targets **arm64-v8a only**.
Type the players' names once; every game reuses the same list.

## Games
- **10/10, but...**: two teams of two. Each turn, one teammate sees a hidden number from 1–9 (with an optional topic suggestion) and gives a spoken “10/10, but…” clue. Their teammate guesses; the app scores it automatically. First team past the target score (5/7/10) wins, after both teams have had the same number of turns.
- **Spy**: pass-the-phone hidden roles with word categories, 1–3 spies, optional “spies know each other”, discussion timer, reveal screen and a running scoreboard across rounds.
- **Truth or Dare**: random fair turn order (everyone goes before anyone repeats), mild / spicy / mixed decks, +1 for doing it, −1 for passing, no more than two same-type picks in a row.
- **Most Likely To**: a question, a 3-2-1 countdown, everyone points at once; the host records who got the most pointers. Ends with a ranking.
- **Time Bomb**: pick a category, pass the phone fast; the fuse is a hidden random length and the pulse speeds up as it burns. Whoever holds it when it blows loses a point.
- **Charades**: act out words (categories + timer) for points; 1–3 rounds per player.
- **Never Have I Ever**: players lose a life for each card they’ve done; last one standing wins.

## Stack
- Expo SDK 54 / React Native / TypeScript
- Native audio playback with Expo Audio (short bundled WAV effects) + vibration for timers/bomb
- Offline gameplay; no network needed during play

## Project layout
```
App.tsx              home screen + routing between games
src/theme.ts         colors
src/ui.tsx           shared UI kit (Page, Card, Chips, PlayersEditor, Ranking, ...)
src/hooks.ts         hardware back button, leave-confirmation, countdown timer
src/sound.tsx        sound/vibration provider
src/utils.ts         shuffled decks (no repeats), name cleanup, Persian digits
src/data/            word lists and prompt cards (easy to extend)
src/games/           one file per game
```
To add a game: create `src/games/MyGame.tsx` (props: `GameProps`) and add one entry to `GAMES` in `App.tsx`.

## Build
GitHub Actions builds a standalone Release APK for arm64-v8a and uploads it as `MadMates-arm64-release-apk`.

Local:
```bash
npm install
npx expo install expo-asset   # SDK-matched asset module, same as CI
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```
