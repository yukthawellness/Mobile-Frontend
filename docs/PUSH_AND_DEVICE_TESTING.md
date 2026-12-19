# Firebase, APNs and physical-device testing

Current setup: Firebase and an Android phone are available. Expo owner access and
the linked project ID have been verified. Firebase Android registration and store
accounts still need confirmation. No device test
has been performed by this document. Start with Android; complete iOS when an
Apple Developer account and an iPhone are available.

Checked on 2026-09-05: preview and production both use
`https://api.yuktha.com/api/v1`; its `/health` and `/ready` endpoints returned HTTP
200 from this computer. Neither project nor account environments contain
`GOOGLE_SERVICES_JSON`. FCM/APNs credentials have not yet been verified.

## Project identity

| Setting | Required value |
| --- | --- |
| Expo account | `yukthawellness` |
| Expo slug | `yuktha-wellness-native` |
| EAS project ID | `420026fc-d2fc-4e2e-b485-a9a5d9fcc66a` |
| Android package / iOS bundle ID | `com.yuktha.health` |

Use the existing [Expo project](https://expo.dev/accounts/yukthawellness/projects/yuktha-wellness-native).
Do not initialize a replacement project. Run the commands below from
the root of this repository in PowerShell.

```powershell
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

The signed-in user needs access to the account above. Perform password and 2FA
entry in your own terminal or browser. Keep private keys out of chat and Git.

## Android: Firebase and EAS

1. In Firebase Console, open the intended project, then Project settings > General.
   Register an Android app with package `com.yuktha.health` if it does not exist.
   Download its `google-services.json` to a private local directory.
2. In the Expo project, open Project settings > Environment variables. Add
   `GOOGLE_SERVICES_JSON` as a **File**, with **Secret** visibility, uploading that
   file. Make it available to both `preview` and `production`.
3. Add `EXPO_PUBLIC_API_URL` as plain text in both environments, with the reachable
   HTTPS API URL ending in `/api/v1`. Use a staging backend for preview if available.
   A phone cannot reach your computer through `localhost`. Both profiles explicitly
   use the backend-backed app; the mobile app has no offline demo mode.
4. In Firebase Project settings > Service accounts, generate a private key for the
   same project, or use an existing dedicated account with the Firebase Cloud
   Messaging API Admin role. Confirm the Firebase Cloud Messaging API is enabled.
5. Run the command below. Choose the production profile, then Google Service Account
   > Manage your Google Service Account Key for Push Notifications (FCM V1).
   Upload the private service-account JSON there. Verify it is assigned to
   `com.yuktha.health`; preview uses the same application identifier.

```powershell
npx eas-cli@latest credentials --platform android
```

`google-services.json` identifies the Android client and goes into the binary.
The FCM service-account key authorizes server push delivery and belongs in EAS
Credentials only. A Google Play submission key has another purpose and requires
Play Console permissions. Do not substitute one file for another.

If the Firebase client API key has Android application restrictions, add the
appropriate package/certificate pair for preview signing and for Play App Signing.
The Play certificate is under Play Console > App integrity; it may differ from
the upload certificate. Allow the Firebase Installations and FCM Registration APIs.
See [Expo's FCM credential guide](https://docs.expo.dev/push-notifications/fcm-credentials/).

Secret file variables are unavailable during local EAS config resolution. The app
checks the file on the Android builder, and production fails if it is absent.
Generated native folders are excluded from the EAS upload so config plugins run.
See [EAS environment behavior](https://docs.expo.dev/eas/environment-variables/usage/).

The local `plugins/withFirebaseAndroid.cjs` Expo plugin adds Google services 4.5.0
to the project Gradle classpath, applies it to the app module, and adds Firebase
BoM 34.18.0. These are the Groovy equivalents of the
[Firebase setup instructions](https://firebase.google.com/docs/android/setup).
Expo copies the configured client JSON into `android/app/google-services.json`.
`expo-notifications` already supplies Firebase Messaging; Analytics is optional
and is not installed by this configuration.

For a local Android build, point `GOOGLE_SERVICES_JSON` at the matching downloaded
file before running prebuild. Use a path outside generated `android` directories:

```powershell
$env:GOOGLE_SERVICES_JSON = "C:\path\to\google-services.json"
$env:EAS_BUILD_PLATFORM = "android"
npx.cmd expo prebuild --platform android --no-install
```

Prebuild modifies generated Android files; review local native customizations
before running it. Do not edit the JSON's package name to force a match: download
the Firebase client registered for `com.yuktha.health`.

## First Android phone test

```powershell
npm run verify:release
npx eas-cli@latest build --platform android --profile preview
```

Open the finished build's install link on the Android phone and install its APK.
Allow installation from that source when Android asks. This is a native build
with bundled JavaScript; Expo Go and a running Metro server are unnecessary.
Log in with a dedicated test account, allow notifications, and open Profile >
Push Notifications to check the registration result. An APK test verifies
initial integration; record store testing separately below.

The backend must be reachable from the phone. Its server setup is in the
production launch runbook in the private backend repository. API and worker must share MongoDB,
Redis and provider settings; the worker must be running and consuming jobs during
this test. If enhanced Expo push security is enabled, configure the matching
`EXPO_PUSH_ACCESS_TOKEN` on **both API and worker**, then restart both services.
This token must never be an `EXPO_PUBLIC_*` variable.

Create a reminder a few minutes ahead using synthetic text such as "Yuktha test".
Confirm the notification appears on the phone, then repeat the states in the
acceptance record. This exercises registration, API, database, queue, worker and
the push provider together.

## Android store build

After Play Console access is ready, create the app record and configure a Play
submission service account in EAS Credentials. Complete the console's required
app setup and internal tester list. Build the production bundle:

```powershell
npx eas-cli@latest build --platform android --profile production
```

Record its exact EAS build ID, then submit that build to the internal track:

```powershell
npx eas-cli@latest submit --platform android --profile store-test --id <android-build-id>
```

The existing `store-test` submission profile targets internal testing. Complete
any first-release steps requested by Play Console; if necessary upload the same
AAB manually there. Install through the tester opt-in link using an eligible
Google account. A preview APK may need uninstalling first if signing keys differ;
that removes its local app data. Repeat acceptance checks on the Play-installed
build. See [Expo's Play submission guide](https://docs.expo.dev/submit/android/).

## iOS: APNs and TestFlight

When Apple access and an iPhone are available:

1. Use a paid Apple Developer team and create the App Store Connect app record
   matching `com.yuktha.health`. Record its numeric Apple app ID and team ID.
2. Run `npx eas-cli@latest credentials --platform ios`, select production, and
   configure the distribution certificate, provisioning profile and APNs push key.
   Reuse a valid team key or let EAS create one. Enable push for this app identifier.
   Avoid revoking a shared key that other apps use.
3. Build and submit the exact archive with the commands below. When prompted,
   select the matching team/app. Configure the App Store Connect API key through
   EAS when needed for automated submission; it is separate from the APNs key.
4. After Apple processes the build, resolve any export-compliance prompt and add
   it to an internal TestFlight group. Install with TestFlight on the iPhone.
   External testers may require Beta App Review. TestFlight installs do not need
   device UDID registration; ad hoc preview installs do.

```powershell
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios --profile store-test --id <ios-build-id>
```

The app uses Expo Push Service to reach APNs, so this iOS push flow does not need
Firebase iOS configuration. See [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
and [TestFlight](https://docs.expo.dev/submit/ios/).

## Acceptance record

Create one record per tested binary. Record commit, EAS build ID, app version,
Android versionCode/iOS buildNumber, install source, phone model, OS version,
backend environment, date/time/timezone and tester. Leave unobserved results pending.
Use synthetic accounts/data; exclude tokens, private keys and health data from evidence.

| Test | Expected observation | Result |
| --- | --- | --- |
| Fresh install and cold launch | No crash; correct backend and real login | Pending |
| Permission denied | App usable; honest registration status | Pending |
| Enable permission in OS settings and retry | Registration succeeds | Pending |
| Foreground reminder | One visible notification; tap opens intended screen | Pending |
| Background / locked phone reminder | Visible delivery; tap opens intended screen | Pending |
| Process not running | Notification tap launches correct screen | Pending |
| Snooze reminder | One follow-up at the chosen time | Pending |
| Logout, then sign in as another test user | Former account's later reminders do not reach this installation | Pending |
| Wi-Fi and cellular | Login, API requests and push registration succeed | Pending |
| Offline and reconnect | Recoverable error; retry works without duplicate action | Pending |
| Upgrade from prior store build | Login/data/navigation preserved as intended | Pending |
| Health Connect / HealthKit consent | Granted data imports; denied access is respected | Pending |
| Camera and report upload | Permission and cancellation work; upload completes | Pending |
| Consultation and checkout, where configured | Complete in an approved test environment | Pending |

For baseline delivery tests, turn off Do Not Disturb/Focus and check notification
channel settings. Record battery restrictions. Android Settings > Force stop is
a separate OS restriction, not equivalent to normal backgrounding or process death.
Health background sync is OS-scheduled; do not require exact periodic execution.

If delivery fails, trace registration status, an active token record (without
copying its value), the reminder job, worker result and Expo ticket/receipt.
`InvalidCredentials` suggests FCM/APNs setup; `MismatchSenderId` suggests different
Firebase projects; `DeviceNotRegistered` means re-register the current installation.
A successful Expo ticket alone does not prove phone delivery. The current backend
returns send tickets but does not poll receipts; consult Expo's
[receipt API](https://docs.expo.dev/push-notifications/sending-notifications/) when
diagnosing accepted messages that never arrive. Record actual device observation.

Promote the tested store binary after acceptance. Rebuild and repeat affected tests
when native configuration changes. Re-test after any OTA update affecting the flow.
