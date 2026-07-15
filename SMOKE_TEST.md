# Yuktha Native App Smoke-Test Record

Last verified: 14 July 2026

## Automated checks passed

- `npm.cmd run typecheck` — passed with no TypeScript errors.
- `npx.cmd expo-doctor` — 18/18 checks passed.
- Expo native introspection — New Architecture enabled; iOS HealthKit and background-delivery entitlements generated; Android and iOS identifiers both resolve to `com.yuktha.health`.
- Android production-mode JavaScript export — passed with `EXPO_PUBLIC_DEMO_MODE=false` and an HTTPS API URL.
- iOS production-mode JavaScript export — passed with `EXPO_PUBLIC_DEMO_MODE=false` and an HTTPS API URL.
- Backend unit/security/integration tests — 9/9 passed.
- Backend endpoint/workflow smoke suite — 85/85 passed.
- Backend production dependency audit — 0 vulnerabilities.
- Mobile production dependency audit — 13 moderate, 0 high and 0 critical transitive Expo-tooling findings; the breaking Expo 57 automatic fix was not forced.
- Mobile-to-backend route audit — all 59 mobile API call sites, including dynamic routes, map to mounted backend routes exercised by the endpoint suite.

## Alignment corrections included

- Demo authentication is opt-in only through `EXPO_PUBLIC_DEMO_MODE=true`; failed production authentication no longer falls back to a demo user.
- A production app without `EXPO_PUBLIC_API_URL` now fails clearly instead of silently using the Android-emulator address.
- Apple HealthKit uses native statistics and merged sleep intervals to avoid duplicate-source overcounting.
- Android Health Connect uses aggregate queries for steps, heart rate, resting heart rate, sleep and active calories.
- The root README and testing guide point to the actual native project at `frontend/Yuktha React Native App/`.
- Layered IP/account rate limits, Redis production counters, hardened JWT rotation/replay handling, strict request validation, HTTPS/host enforcement, server-authoritative payment totals, appointment-bound video access and scoped upload signatures are implemented.

## Provider-gated results

The endpoint suite intentionally accepted structured `503` responses for Cloudinary, Razorpay and Agora because credentials are not present. Push delivery, OpenAI calls, Mailgun delivery, live payments and video calls require their real provider credentials and cannot be certified by the local smoke suite.

HealthKit, Health Connect, background execution, APNs/FCM delivery, camera and Agora must still be exercised in signed development builds on physical iPhone and Android devices. Expo Go and JavaScript exports cannot prove native-device behavior.

## Store-release boundary

Local code, configuration, dependencies and both platform bundles are aligned. Public release remains blocked until production credentials, approved app artwork, legal URLs, store declarations, signed EAS builds and physical-device acceptance tests are complete. Follow `docs/ANDROID_IOS_STORE_RELEASE_GUIDE.md` from the repository root.
