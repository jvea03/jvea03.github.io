# Building

`export_presets.cfg` already holds presets for every platform. Two things to do once:

1. **Editor > Manage Export Templates > Download and Install.** Templates must match your Godot version.
2. Replace `com.example.launchlegends` in the Android and iOS presets with your own ID. You can't change it after publishing.

Then use **Project > Export**, or the command line:

```
godot --headless --path . --export-release "Windows" builds/windows/LaunchLegends.exe
godot --headless --path . --export-debug "Android APK" builds/android/LaunchLegends.apk
```

Create the `builds/...` folders first when using the command line.

## Windows

Export **Windows**. The result is one `.exe` with everything inside. Windows may warn about it until you sign it.

## Android

Install [Android Studio](https://developer.android.com/studio) and a JDK 17. In **Editor Settings > Export > Android**,
set the Java SDK and Android SDK paths. Godot creates a debug keystore for you.

**APK, for testing on a phone:** connect the phone with USB debugging on, then press the Android icon at the top right of the editor,
or export **Android APK** and copy the file over.

**AAB, for Google Play:**

1. **Project > Install Android Build Template.** This creates `android/`, which Git ignores.
2. Create a release key and keep it safe. Losing it can block future updates:
   ```
   keytool -genkeypair -v -keystore release.keystore -alias launchlegends -keyalg RSA -keysize 2048 -validity 10000
   ```
3. Enter the keystore in the **Android AAB** preset under Keystore > Release. Godot stores it in `.godot/export_credentials.cfg`, outside Git.
4. Export with "Export With Debug" off, and raise `version/code` for every upload.

Both presets target arm64 phones. Tick `armeabi-v7a` for very old devices.

## iOS

Needs a Mac with Xcode and an Apple Developer account. Apple allows no other way.

1. In the **iOS** preset, set your App Store Team ID and bundle identifier.
2. Export. Godot writes an Xcode project.
3. Open the `.xcodeproj`, choose your team under Signing & Capabilities, connect an iPhone and press Run.
4. For TestFlight or the App Store, use **Product > Archive**.

## Rendering

| Platform | Renderer |
|---|---|
| Windows, Linux | Forward+ |
| Android, iOS | Mobile |
| No Vulkan available | Compatibility (OpenGL), Godot's automatic fallback |

Phones start on Medium quality, 85% 3D resolution and a 60 FPS cap. Players can change all three, and there is a 30 FPS mode
for battery life. Physics always runs at 60 steps per second, so the cap doesn't affect handling.
