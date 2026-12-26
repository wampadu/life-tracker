# Android Widget Bridge — v0.3
Native Android home-screen widget, first adapter: Life Tracker. No personal data or credentials belong in this repository.

## Install
Open the **Build Android Widget Bridge** workflow, download its `widget-bridge-debug` artifact, extract and install the APK on Android 8 or newer. This is a debug-signed prototype; CI signing may change between builds, so future updates might require uninstall/re-pairing until a stable signing key is set up.

## Pair
Sign in to Life Tracker, open Settings, and select Link home-screen widget. Copy the five-minute single-use pairing code into the Android app. The app stores its independent Life Tracker session in Android Keystore-backed storage. It can only access Life Tracker routes, not Workspace or PowerNet. The existing widget implementation reads the tracker snapshot for revision-checked updates; disconnect revokes its session. The first server migration must be completed before this build is installed.

## Behavior
A native resizable 4×3 white widget with black text displays the entire daily goal checklist and ongoing notes in one vertically scrollable collection. The title and action strip scroll with the content. Tap a goal to update it; tap notes to edit in the app; add and refresh buttons are available. Unfinished goals carry forward by reference. Every mutation fetches current remote state and uses revision checks before writing, preserving unrelated fields. Notes edits reject overlapping changes. Background refresh is approximately every 15 minutes, subject to Android scheduling and connectivity; the refresh button requests an immediate update. Offline mutations are not queued; failed writes are shown as errors. The widget is visible to anyone looking at the device home screen. Cached widget projection is encrypted locally and app backup disabled.

Additional website adapters will require an explicitly authenticated data endpoint and mapping into native widget layouts. Arbitrary web pages cannot be embedded as live Android widgets. This version implements only Life Tracker.
