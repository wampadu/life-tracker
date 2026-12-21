# Android Widget Bridge — v0.3
Native Android home-screen widget, first adapter: Life Tracker. No personal data or credentials belong in this repository.

## Install
Open the **Build Android Widget Bridge** workflow, download its `widget-bridge-debug` artifact, extract and install the APK on Android 8 or newer. This is a debug-signed prototype; CI signing may change between builds, so future updates might require uninstall/re-pairing until a stable signing key is set up.

## Pair
From an already linked PowerNet browser, generate a one-time Link device code, paste it directly into the Android app, then add the widget. The app uses a dedicated real HTTPS page on the approved Life Tracker origin inside Android WebView for the existing PowerNet API. It never stores tokens in web storage or URLs. The code is redeemed through the existing PowerNet HTTPS API, not through GitHub. This first version uses a full existing PowerNet device session (not a widget-specific limited token); it is kept encrypted in Android Keystore-backed storage. Only the Life Tracker API is used for data after pairing. Disconnect removes local data and requests session revocation.

## Behavior
A native resizable 4×3 white widget with black text displays the entire daily goal checklist and ongoing notes in one vertically scrollable collection. The title and action strip scroll with the content. Tap a goal to update it; tap notes to edit in the app; add and refresh buttons are available. Unfinished goals carry forward by reference. Every mutation fetches current remote state and uses revision checks before writing, preserving unrelated fields. Notes edits reject overlapping changes. Background refresh is approximately every 15 minutes, subject to Android scheduling and connectivity; the refresh button requests an immediate update. Offline mutations are not queued; failed writes are shown as errors. The widget is visible to anyone looking at the device home screen. Cached widget projection is encrypted locally and app backup disabled.

Additional website adapters will require an explicitly authenticated data endpoint and mapping into native widget layouts. Arbitrary web pages cannot be embedded as live Android widgets. This version implements only Life Tracker.
