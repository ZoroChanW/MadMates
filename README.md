# MadMates

Offline party games for one shared Android phone. Current build targets **arm64-v8a only**.

## Games
- **10/10, but...**: two teams of two. Each turn, one teammate sees a hidden number from 1–9 and gives a spoken “10/10, but…” clue. Their teammate guesses the number. Correct answers score one point; incorrect answers score zero. Teammates alternate clue-giver roles on their team's next turn.
- **Spy**: pass-the-phone hidden roles with word categories.

## Stack
- Expo SDK 54 / React Native / TypeScript
- Native audio playback with Expo Audio (short bundled WAV effects)
- Offline gameplay; no network needed during play

## Build
GitHub Actions builds a standalone Release APK for arm64-v8a and uploads it as `MadMates-arm64-release-apk`.

Local:
```bash
npm install
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```
