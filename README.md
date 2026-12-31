# FitPilot

FitPilot is an offline workout planner and training log for Android. Your profile, routines, plans, and workout history are stored in SQLite on your device. An account and internet connection are unnecessary when running the standalone app.

| Tab | What you can do |
| --- | --- |
| Home | Resume an active workout, open the next workout, or review your latest session |
| Workouts | Browse and filter exercises, see instructions and alternatives, and create or favorite routines |
| Planner | Preview and save a weekly plan, schedule custom routines, and edit, move, or skip a workout |
| Progress | Review training frequency, plan completion, session logs, and personal records |
| Profile | Update training preferences, change appearance and weight units, set local reminders, and export CSV |

## Android preview

The v1.0.0 ARM64 standalone preview has been tested on a phone with airplane mode enabled. The app stores its data locally. Preserve the original installation before changing signing keys or reinstalling.

[Download the signed ARM64 APK](https://github.com/jefinjans/FitPilot/releases/download/v1.0.0-preview/FitPilot-1.0.0-arm64.apk) · [Original source ZIP](https://github.com/jefinjans/FitPilot/releases/download/v1.0.0-preview/FitPilot-v1.0.0.zip) · [Release notes and checksums](https://github.com/jefinjans/FitPilot/releases/tag/v1.0.0-preview).

## Screenshots

Captured from the running Android preview.

| Home | Workouts | Planner |
| --- | --- | --- |
| <img src="docs/screenshots/home.webp" width="200" alt="Home"> | <img src="docs/screenshots/workouts.webp" width="200" alt="Workouts"> | <img src="docs/screenshots/planner.webp" width="200" alt="Planner"> |
| Progress | Profile | |
| <img src="docs/screenshots/progress.webp" width="200" alt="Progress"> | <img src="docs/screenshots/profile.webp" width="200" alt="Profile"> | |

## How planning works

Onboarding captures your goals, experience, equipment, preferred workout days, session length, and exercise preferences. The weekly preview proposes workouts for open training days and shows the estimated time and reasons for the selections. Review the preview before saving it.

When plans change, open a workout to move it to a new date, shorten it to fit your available time, or review exercise alternatives for your current equipment. Your check-in can surface a lighter session. A consistent improvement across three comparable workout logs can surface a one-rep progression. Apply changes from the workout’s preview.

Sets, weights, and rest timer deadlines are saved during a workout so you can close the app and resume later. You can finish with a partial log and record how the workout felt. Personal records distinguish weighted and unweighted sets. CSV export shares one row per logged set from completed sessions.

## Run locally on Android

Use Node.js 24 LTS and an Expo Go client compatible with Expo SDK 58. In the directory containing `package.json`, run:

```powershell
npm.cmd ci
npm.cmd start
```

Scan the QR code with Expo Go. If your phone cannot reach the laptop over the LAN, stop Expo and run `npm.cmd start -- --tunnel`. The tunnel requires internet access during development. Use the standalone APK to test airplane-mode operation and local reminders independently of Expo Go.

### Build a standalone Android preview

Install the Android SDK and a compatible JDK, and set `ANDROID_HOME` to the SDK directory. From the project root on Windows:

```powershell
npm.cmd ci
npx.cmd expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The preview APK is written to `android/app/build/outputs/apk/release/app-release.apk`. The generated Expo project uses its preview signing setup. Configure your own signing key before distributing through an app store.

## Verify the app

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npx.cmd expo export --platform android
```

The tests exercise schema upgrades, persistence across database reopen, set logging, completion, scheduling conflicts, planning, progress data, and CSV export. To check the phone experience, start a workout, log a set, enable airplane mode, close the app from Recents, reopen it, and resume the workout from Home. Then finish it and check that it appears under Progress.

Expo Go and the standalone APK keep separate on-device databases. The schema migrates Phase 1 data when the prior database is available in the same app installation.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/app/` | Expo Router tabs, onboarding, and workout screens |
| `src/features/` | Shared feature screens, workout state, and device reminders |
| `src/domain/` | Exercise catalog, planning, progress calculations, and CSV |
| `src/db/` | SQLite migration, settings, and workout repository |
| `tests/` | SQLite and planning regression tests |

MIT licensed.
