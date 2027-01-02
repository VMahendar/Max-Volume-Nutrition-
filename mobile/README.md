# MVN native app preview projects

Android and iOS Capacitor projects have been generated and synced. These are development previews, not signed applications or store submissions. The browser app installation entry remains at `/mobile-app.html`; installed sessions are routed to the live website rather than a separate catalogue.

## Run a preview

Requires Node 24+, Android Studio and its SDK for Android, or macOS with Xcode for iOS.

```sh
cd mobile
npm ci
npm run sync
npm run android  # Android Studio: choose a device and Run
npm run ios      # macOS/Xcode: choose your team, device and Run
```

The internal debug preview deliberately opens the official HTTPS website homepage on its own origin (the same live product placement, photos and catalogue as the website), keeping the current same-origin sessions, API checks and WhatsApp checkout. `server.url` is a development configuration, not a production architecture. It must not be submitted as-is to either store. It requires network access; available checkout features depend on the live storefront. Test without making real payments or booking shipments. The preview does not independently enable payments, shipping or push notifications.

## Before a store release

- Choose the owned permanent domain and final bundle/application identifier; the `.preview` identifier is provisional.
- Replace the development remote-server configuration with a reviewed production implementation. If bundling the storefront, implement and test explicit native-origin authentication, API transport and checkout rather than weakening existing server origin protections.
- Test account/dealer flows, Android Back, external WhatsApp links, keyboard, safe areas, offline recovery and accessibility on real Android and iOS devices.
- Complete website launch gates, account recovery and account-deletion support before inviting real customers.
- Provide Google Play Console and Apple Developer accounts, signing credentials, support/privacy URLs, screenshots, store metadata and privacy disclosures. Keep signing keys out of Git.
- Build and sign release artifacts using Android Studio and Xcode; complete internal testing/TestFlight and provider review. No production-signed APK/AAB/IPA or store link exists yet.

Capacitor reference: https://capacitorjs.com/docs/config

## Internal Android debug build
The Native Android preview workflow builds an installable debug APK on GitHub Actions and uploads it as a short-lived artifact. This is not a signed production or Play Store release. Restrict use to owner testing; do not distribute to customers. Native iOS still requires Xcode and device signing.
