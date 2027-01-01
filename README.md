<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/400d68fe-8886-431a-8884-6849698ad68b

## Run Locally

**Prerequisites:** Node.js and Bun


1. Install dependencies:
   `bun install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `bun run dev`

## Build an Android APK

Install the Android SDK and JDK 21 or newer, then run:

```sh
bun install
bun run android:debug
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.
The Android app requests only internet access for remotely hosted fonts. Voice uses
the device's speech engine unless a TTS server is configured; no unrelated device
permissions are requested.
