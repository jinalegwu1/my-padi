# My PADI — how to get the app on your phone

This folder is the complete source code of **My PADI** (an Expo / React Native app,
package id `com.mypadi.app`). Production distribution still needs an appropriately signed Android or iOS build.

The published PADI site is the visual reference for the welcome, country,
sign-in and chat screens. The root README links to the reference and records
the six-character password minimum. [PADI design](../README.md#padi-design)

You need a computer (Windows, macOS or Linux) with **Node.js 20 or newer**
(https://nodejs.org) for the cloud-build steps below. Local Android builds also
need Java and the Android SDK; local iOS builds need macOS and Xcode.

## Install the web app

Build the installable web version from this folder:

```sh
npm ci
npm run build:web
```

Deploy the generated `dist/` directory to an HTTPS host. On Android/desktop,
open the deployed site in a supported browser and select **Install app** (or
**Add to Home screen**) from its menu. On iPhone or iPad, open it in Safari,
tap **Share**, then **Add to Home Screen**. PADI caches its app shell and static
assets after the first online visit; conversations and other server-backed
features still need a network connection. The production web build registers
the service worker; local Expo development does not.

## Local development

Run these commands at the repository root after configuring the environment files.

```sh
npm ci --prefix frontend
npm run migrate
npm run dev
```

Prepare `frontend/.env` from its public example when needed. Keep the configured
private backend environment separate. Use one assignment per setting and keep
URLs, tokens, and model IDs on one line; a later placeholder assignment can
override a working value. Apply existing database migrations when setting up
a new database.

For a local phone build, run `npx expo run:android` from this folder. On macOS,
use `npx expo run:ios`. For an EAS development build, use the prepared
`development` profile, for example
`npx eas-cli build --platform android --profile development`, after linking the
project to your Expo account. iPhone builds require suitable Apple signing.

Open the development build and connect it to the computer's Metro server on
port 8081. The phone must also reach Go on port 8080. Native development maps
a loopback API setting to Expo's LAN host; explicit remote addresses stay fixed.

## Android: get an installable APK (free)

1. Create a free account at https://expo.dev/signup.
2. Unzip this folder, open a terminal inside it, and run:

   ```bash
   npm install
   npm install -g eas-cli
   eas login
   eas init
   eas build --platform android --profile preview
   ```

   - `eas init` links the project to your account the first time; answer **Yes**.
   - When asked to generate a new Android keystore, answer **Yes**. Expo stores it for you,
     so every later build is signed with the same key and installs as an update.
3. The build runs in Expo's cloud. Free accounts wait in a low-priority queue, which at
   busy times can take over an hour.
   When it finishes, the terminal and the page on expo.dev show a link and a QR code.
   Open it on your Android phone, download the `.apk` and install it (allow "install
   unknown apps" for your browser when Android asks).

The free plan includes a limited number of builds per month (about 15 Android builds,
see https://expo.dev/pricing).

## iPhone and the app stores (optional)

- **Install on a registered iPhone/iPad** needs Apple signing. Link the project
  with `eas init`, then run `eas build --platform ios --profile preview`. Install
  the resulting signed build using the Expo build link. Apple Developer
  Program membership is required for device distribution.
- **App Store/TestFlight** needs an Apple Developer Program membership (99
  USD/year). Run `eas build --platform ios --profile production` and
  `eas submit --platform ios`. Details: https://docs.expo.dev/submit/ios/
- **Google Play** needs a developer account (one-time 25 USD). Then run
  `eas build --platform android --profile production` and `eas submit --platform android`.
  Details: https://docs.expo.dev/submit/android/

## Settings you may need to fill in

- `.env.example` → copy to `.env` and fill in `EXPO_PUBLIC_API_URL` if the app talks to a
  server. For a phone on your Wi-Fi, use your computer's LAN IP instead of
  `localhost`. Values in `.env` are bundled into the app and readable by anyone who has
  it: never put passwords, SMS credentials, AI keys, or other secret keys there.
  Production API URLs must use HTTPS.
- `app.json` → `name` (shown under the icon), `version`, and the icon files in
  `assets/images/`.

## Location and weather

In chat, **Use my location** lets the user request a written local weather
greeting. The app asks for foreground location access when the user selects
**Allow location**. Users can continue chatting without sharing their location.
