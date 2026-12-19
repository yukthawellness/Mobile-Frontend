# Yuktha App Release Runbook

Last updated: 19 December 2026

This covers releasing the mobile app: the EAS production environment, the optional Firebase-hosted web build, TestFlight and the App Store. The API server, workers, database migration, monitoring and backups are covered by the production launch runbook in the private backend repository. Release the backend first: the app needs a working production API.

Firebase Hosting does not publish an iOS application. Apple distribution uses EAS Build, TestFlight and App Store Connect.

For Firebase/APNs credentials, the first Android APK, internal store distribution and the physical-device acceptance record, follow [Push and device testing](PUSH_AND_DEVICE_TESTING.md).

## Release gates

Do not release the app until:

- The production API is live over HTTPS and passes the backend runbook's checks.
- The app has no demo-account or offline-dashboard mode.
- If store review requires sign-in, a privately managed reviewer account exists in the normal account system. Do not use a shared seeded account or patient data.
- The app links to the approved public legal pages:
  - Privacy Policy: `https://www.yuktha.com/privacy`
  - Shipping Policy: `https://www.yuktha.com/shipping`
  - Terms of Use: `https://www.yuktha.com/terms`
- Legal counsel has reviewed the Privacy Policy, Terms, Health Data Consent and DPDP obligations.
- A qualified clinical reviewer has approved health claims, escalation text and treatment terminology.
- TestFlight testing has passed on physical iPhones.
- Mobile source maps are uploaded to the matching Sentry release, and one test crash from the internal build has been seen in Sentry.

## Expo production environment

Configure the EAS production environment:

```text
EXPO_PUBLIC_API_URL=https://api.example.com/api/v1
EXPO_PUBLIC_EAS_PROJECT_ID=420026fc-d2fc-4e2e-b485-a9a5d9fcc66a
EXPO_PUBLIC_SENTRY_DSN=<optional public mobile DSN>
EXPO_PUBLIC_API_TIMEOUT_MS=20000
```

All `EXPO_PUBLIC_*` values are embedded in the app and must never contain secrets. Production config validation rejects a missing or non-HTTPS API URL.

From the root of this repository, run:

```powershell
npm ci
npm run verify:release
npx expo-doctor@1.20.1 --verbose
```

The release baseline is Expo SDK 57.0.34 / React Native 0.86.3 / React 19.2 with Node.js 20.19 or newer, Android API 36, iOS 16.4 or newer, and Xcode 26.4 or newer. The app uses Continuous Native Generation, so do not commit generated `ios` or `android` folders; EAS regenerates them from the validated config plugins and privacy manifest.

HealthKit, Health Connect, Agora and production push need EAS development, preview or production builds. Expo Go is not enough for release testing.

## Samsung Health

- Samsung Health works through the existing Android Health Connect integration. Users pair a Galaxy Watch or Galaxy Ring with Samsung Health, turn on Samsung Health sharing to Health Connect, and then grant Yuktha read access.
- Direct Samsung Health Data SDK distribution stays off until Samsung approves `com.yuktha.health` and the production signing certificate SHA-256. Samsung permits developer-mode testing, but production use without that registration fails SDK policy authentication.

Fitbit, Pixel Watch and Oura connect through the backend's OAuth flow; their credentials live only on the server.

## Firebase Hosting

Create a Firebase project:

```powershell
Copy-Item .firebaserc.example .firebaserc
```

Set its project ID, then deploy a preview:

```powershell
npm run export:web
npx firebase-tools@14.12.0 hosting:channel:deploy preproduction
```

After verification:

```powershell
npm run deploy:web:firebase
```

Firebase publishes the optional static web app only. Native HealthKit and Health Connect are unavailable on the web. Add only the required Firebase or custom domains to the backend's `CLIENT_ORIGIN`.

## TestFlight and App Store

Prerequisites:

- Apple Developer Program membership.
- App Store Connect record matching `com.yuktha.health`.
- EAS-managed distribution certificate, provisioning profile and APNs credentials.
- Public Privacy Policy and support URLs, and completed App Privacy answers.
- Reviewer contact details and any privately managed reviewer-account access.

Build and submit:

```powershell
npm run build:ios:production
npm run submit:ios:production
```

For the first store rollout, run `.eas/workflows/store-test.yml` manually. It validates the release, builds both platforms, pauses for approval, uploads Android to the Play internal track and uploads iOS to TestFlight. Run `.eas/workflows/release.yml` only after physical-device acceptance testing; it has a separate approval gate and keeps the Play production release in draft.

Release sequence:

1. Internal TestFlight.
2. External TestFlight and Beta App Review.
3. Resolve crashes, permission-copy issues and reviewer feedback.
4. Submit the tested build for App Review.
5. Use manual or phased release.

Do not submit directly to production without TestFlight testing on physical devices.

## Apple health and privacy review

Disclosures must match actual collection and sharing, including account and profile data, entered health data, Apple Health metrics, purchases, consultations, push tokens and diagnostics. List the applicable service providers, such as hosting, Mailgun, Cloudinary, Razorpay, Agora, Sentry, Expo push and the configured AI provider.

HealthKit data must not be used for advertising or unrelated data mining, and personal health information must not be stored in iCloud. Guidance must avoid diagnosis, guaranteed outcomes and unsupervised treatment changes.

## Final smoke test

Run this on a store-installed build against the production API:

- Registration, login, token refresh and logout.
- OTP delivery, with no development OTP shown.
- Consent, export and account deletion.
- All four reminder categories and multiple daily occurrences.
- Done/taken, snooze, skip reason and safety response.
- Push delivery, and behaviour after the device is unregistered.
- HealthKit and Health Connect permission denial and successful sync.
- Camera upload, an Agora call and checkout.
- Offline, timeout, refresh and 5xx behaviour.
- Firebase deep links and SPA refresh on the web build.
- TestFlight install, upgrade and opening the app from a notification.

A passing smoke test does not mean provider credentials, legal approvals or App Store review are complete.
