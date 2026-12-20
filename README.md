# ShiftSync

ShiftSync is a phone-only React Native app built with TypeScript and Expo. It helps working college students coordinate work shifts, classes, deadlines, and study time. It finds conflicts, adjusts study sessions, suggests useful ways to spend short free periods, and supports focused study with Focus Mode.

## Preview without Android Studio

Install [Expo Go for SDK 57](https://expo.dev/go?sdkVersion=57&platform=android&device=true) on your Android phone. Connect the phone and computer to the same Wi-Fi network, then run:

```powershell
npm install
npm run start:go
```

Open Expo Go and scan the terminal's QR code. If your network prevents a LAN connection, try `npx expo start --go --tunnel` and accept the prompt to install the tunnel dependency if it appears.

Google sign-in does not work in Expo Go. Use a development build or a release build. The email form still works in Expo Go.

## Google sign-in setup

The app uses Google OAuth through `expo-auth-session`. You need client IDs from the Google Cloud project `shiftsync-511308`. Client IDs are not secrets, but keep your real `.env` file out of git.

### 1. Branding and audience (Google Cloud Console)

Open [Google Auth Platform - Branding](https://console.cloud.google.com/auth/branding?project=shiftsync-511308) and fill in:

- App name: `ShiftSync`
- User support email: your support address
- App logo: a square version of the ShiftSync icon (optional)
- Application home page and privacy policy link: host `PRIVACY.md` at a public URL and paste it here
- Authorized domains: the domain that hosts those links
- Developer contact email: your address

Open [Google Auth Platform - Audience](https://console.cloud.google.com/auth/audience?project=shiftsync-511308) and set:

- User type: **External**
- Publishing status: **In production** (click **Publish app**)

**This is what lets any Google account sign in.** While the app is in **Testing**, only the test users you list can sign in, and everyone else gets "Access blocked".

Only use the basic scopes `openid`, `email`, and `profile`. They are not sensitive, so publishing does not need Google verification. Do not add Calendar or other sensitive scopes unless you finish Google verification.

### 2. OAuth clients

Open [Google Auth Platform - Clients](https://console.cloud.google.com/auth/clients?project=shiftsync-511308) and create:

- **Android**: package name `com.shiftsync.mobile`, plus the SHA-1 of the key that signs the installed build. For Google Play builds, use the **App signing key certificate** SHA-1 from Play Console > Test and release > Setup > App signing. Add the upload key SHA-1 too if you test local release builds.
- **iOS**: bundle ID `com.shiftsync.mobile`.
- **Web application**: used for web builds and Expo Go. Add authorized redirect URIs such as `https://auth.expo.io/@<owner>/shiftsync` if you use Expo Go.

The Android redirect is `com.shiftsync.mobile:/oauthredirect`. The custom scheme is already registered in `app.json` (`shiftsync` and `com.shiftsync.mobile`).

### 3. App environment variables

Copy `.env.example` to `.env` and fill in the client IDs:

```env
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=xxxx.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=xxxx.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxxx.apps.googleusercontent.com
```

For EAS cloud builds, add the same three names as environment variables on the EAS project (or in an `env` block in `eas.json`). Rebuild the native app after changing them; they are baked into the build.

After Google sign-in, the app checks the ID token issuer, audience, expiry, and verified email. It then saves the Google name and email as the profile. There is no backend, so the token is not verified on a server. The profile and schedule stay on the phone.

## Publish

This project is set up for EAS builds. Install the EAS CLI and log in to the Expo account that owns project `68942d60-16d2-4c43-8211-f037400e43e8`:

```powershell
npm install -g eas-cli
eas login
```

Build for Google Play:

```powershell
eas build --platform android --profile production
```

`production` builds an Android App Bundle (AAB) and a store distribution. `autoIncrement` raises `android.versionCode` and `ios.buildNumber` in `app.json` for each build. Keep `appVersionSource: "local"` in `eas.json` so those values stay the source of truth.

Submit to Google Play:

```powershell
eas submit --platform android --profile production
```

Before the Play Console accepts the first release:

- Upload `PRIVACY.md` to a public URL and paste it into Play Console > App content > Privacy policy, and into Google Cloud Branding.
- Complete the Data safety form. The app stores profile and schedule data on the device and sends no data to the developer. Google sign-in is handled by Google.
- Complete the content rating and target audience forms.
- In App content > App access, state that sign-in uses Google.
- Confirm the Play Console app signing SHA-1 is added to the Android OAuth client.
- Replace the demo copy in the store listing with real screenshots from a release build.

## Run on Android

Node.js 24 LTS and npm are required. Dependencies are already installed in this workspace; a fresh checkout needs `npm install`.

```powershell
npm run android
```

The first run compiles and installs a development build. Install Android Studio, its Android SDK, and a supported Java development kit first, and start an emulator or connect a phone with USB debugging enabled. In **Settings > Languages & Frameworks > Android SDK**, install **Android SDK Platform 36**, **Build-Tools 36.0.0**, **Android SDK Platform-Tools**, and **Android Emulator**.

After installing the development build, start the JavaScript development server with `npm start`.

## Run on iOS

On a Mac with Xcode installed, use `npm run ios`. The iOS simulator cannot run locally on Windows. A cloud build can be made with EAS and Apple provisioning.

## Explore the app

Tap **Explore the demo** on the welcome screen to view the example schedule without an account. **Get Started** walks through profile creation and four onboarding steps. **Continue with Google** signs in with a Google account.

- Home: today's plans, weekly health, upcoming items, quick actions, and CalenBud.
- Calendar: month, week, and day views; date navigation; category filters; search.
- Center +: add events, shifts, tasks, and unavailable time.
- Event forms and details: title, category, date/time, location, notes, participants, recurrence, reminders, priorities and shift status; edit and confirmed deletion.
- Conflicts: exact overlaps, short gaps and availability issues; alternative times require explicit confirmation.
- Shifts: upcoming, open and completed; local swap requests and cancellation.
- Tasks: due, upcoming and completed; checkbox and swipe completion.
- Availability: editable weekly hours, days off, preferred hours, restrictions and blocked dates.
- CalenBud: local schedule questions, conflicts and available-hour suggestions; never silently changes events.
- Notifications: local schedule notices, swipe read/delete, and accessible action buttons.
- Profile: editable details, calendar connection information, settings, light/dark/system appearance, and logout.

Example data uses dates relative to the first launch. Schedule and preferences persist on the device. Calendar times use the phone's local time zone. Overnight shifts should be entered as two items, one on each day.

## Service boundaries

- Google sign-in is real OAuth. Other sign-in methods (Microsoft, email accounts) are on-device profile forms only and do not create online accounts.
- CalenBud uses deterministic local scheduling rules, not an AI model.
- Connected calendars, remote shift swaps, push delivery, cloud backup, and server-side token verification are not available in this version.
- Recurring conflict resolution moves just the selected occurrence and preserves the rest of the series. Editing a recurring item from its details changes the whole series. Suggestions and save warnings check a 14-day horizon.

## Verify

```powershell
npm run typecheck
npm test
npx expo-doctor
npx expo export --platform android --platform ios
```

Native bundle export verifies Metro compilation for Android and iOS. It does not prove device behavior. Test Google sign-in on a real release build and with more than one Google account before publishing.

## Source layout

`src/domain/` contains pure scheduling functions, types and sample data. `src/auth/` contains Google sign-in helpers and token checks. `src/store/` owns local persistence. `src/components/` contains themed controls and calendar item cards. `src/screens/` groups the mobile features, and `src/navigation/` defines the typed stack and five-action tab bar. Poppins is bundled locally for offline use.
