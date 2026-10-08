# Yuktha Wellness React Native App

Production server, Firebase Hosting, TestFlight and App Store release instructions are in `../../docs/PRODUCTION_LAUNCH_RUNBOOK.md`.

This is the standalone Expo/React Native conversion of the Yuktha Wellness web application. Every screen uses native React Native components and navigation; it is not a WebView wrapper.

The native app is aligned to Expo SDK 57, React Native 0.86, React 19.2 and TypeScript 6. Use Node.js 20.19 or newer. iOS builds require Xcode 26.4 or newer and target iOS 16.4 or newer; Android builds target API 36 through Expo's SDK defaults.

## Run on mobile

```powershell
npm.cmd install
npm.cmd start
```

HealthKit, Health Connect, background tasks, and remote push notifications require a native development build; they do not run in Expo Go. Build with `npx expo run:android` or `npx expo run:ios` (iOS requires macOS/Xcode).

The same native component tree can also run through React Native Web:

```powershell
npm.cmd run web
```

## Environment

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` for the backend:

- Android emulator: `http://10.0.2.2:4000/api/v1`
- iOS simulator: `http://127.0.0.1:4000/api/v1`
- Physical device: use the development computer's LAN IP

Demo authentication and seeded API data are used only when `EXPO_PUBLIC_DEMO_MODE=true` and either no API URL is configured or `EXPO_PUBLIC_DEMO_OFFLINE=true`. If an API URL is configured, the app uses backend authentication and reports API failures instead of showing fake records. Set both demo flags to `false` for production authentication testing.

Set `EXPO_PUBLIC_EAS_PROJECT_ID` to the UUID from the Expo/EAS project. Push delivery also requires APNs credentials for iOS and an FCM V1 service account for Android in the EAS project.

Preview/development builds permit cleartext traffic for emulator and LAN testing. Production builds require HTTPS and disable Android cleartext traffic. Set the optional public `EXPO_PUBLIC_SENTRY_DSN` to enable crash reporting; never place a Sentry auth token or any server secret in an `EXPO_PUBLIC_*` variable.

## Native health synchronization

- The user enables Apple Health or Health Connect from Profile → Device Connections.
- Yuktha reads steps, heart rate, resting heart rate, sleep, active energy, weight, and glucose when those records exist and permission is granted.
- The app syncs on connection, when it becomes active, during pull-to-refresh, every 15 minutes while open, and opportunistically in the background. iOS and Android ultimately decide when background work runs; 15 minutes is a minimum request, not an exact schedule.
- The backend stores snapshots, applies condition-aware wellness thresholds, deduplicates repeat alerts for six hours, and creates both in-app and Expo push notifications.
- This is wellness guidance, not a diagnosis or emergency-monitoring service.

## Personalized AI guidance

The backend exposes `POST /api/v1/ai/personalized-guidance`. It combines the latest health snapshot with the user's conditions, goals, dietary preference, active program, and subscription plan. Results use one stable schema so the provider can be replaced without changing the mobile UI.

The default provider is the interim local engine. To enable OpenAI on the backend:

```env
AI_GUIDANCE_PROVIDER=openai
OPENAI_API_KEY=your-server-side-key
OPENAI_MODEL=gpt-5.6-terra
```

Never put `OPENAI_API_KEY` in an `EXPO_PUBLIC_` variable or the mobile app. OpenAI processing requires the user's optional AI personalization consent. Guidance is cached for 24 hours, while urgent alerts continue to use deterministic server rules immediately.

## Verification

```powershell
npm.cmd run verify:release
npx.cmd expo-doctor@1.20.1 --verbose
npm.cmd run export:web
```

`verify:release` includes type checking, unit tests, SDK dependency alignment, release assets, Apple privacy-manifest reasons, approved legal URLs, and the Razorpay boundary for physical goods/bundles and private real-time 1:1 consultations. Digital and AI app functionality must not be added to that external-payment flow without a new Apple/Google billing review.

The EAS workflows provide three guarded lanes:

- `preview.yml`: labeled Android preview builds after validation.
- `store-test.yml`: manual Android internal testing and iOS TestFlight submissions after approval.
- `release.yml`: manual production store submissions after validation and explicit approval.

Set `EXPO_PUBLIC_API_URL`, mobile Sentry variables, EAS credentials, APNs credentials, FCM V1 credentials, and store submission credentials in EAS environments. Do not commit them.
