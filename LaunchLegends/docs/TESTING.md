# Testing

## Run the tests

```
godot --headless --path . --import
godot --headless --fixed-fps 60 --path . res://tests/test_runner.tscn
```

About two minutes. Add `-- quick` to skip the full-course drives. The tests use their own save file and never touch yours.
You will see two "Save file was unreadable" warnings: the tests damage a save on purpose.

They cover definitions, saving and recovery, prices and unlocks, every upgrade on every vehicle, driving, braking, drifting, surfaces,
flips, crashes, launching, input devices, multi-touch, every menu button, every custom part, and the contents of every map.
A bot then finishes all six maps in four vehicles, drives all 18 side routes, and plays every mode through to its rewards.

To compare frame rates, run this with `--fixed-fps 60` and then `30`. The two results should be identical:

```
godot --headless --fixed-fps 30 --path . res://tests/test_runner.tscn -- signature
```

## Checked for version 0.1.0

All on Linux, with software rendering (no graphics card).

| Check | Result |
|---|---|
| Full test suite, Godot 4.5.1 and 4.8 | 165 of 165, in nine runs from a fresh copy |
| Handling at 30 and 60 FPS | Identical |
| Forward+, Mobile and Compatibility renderers | Render correctly |
| Menus and HUD at 16:9 and 19.5:9 | Fit |
| Linux release build | Played from menu to saved results with real key presses |
| Windows build | Exports. Not run |
| Android APK | Exports, signs and verifies. Not installed on a phone |
| iOS | Exports an Xcode project, using a placeholder Team ID. Not compiled |

## Known engine issue

Godot 4.5.1 can crash in its audio thread if a playing 3D sound is deleted while the game runs in fast-forward. It showed up in early test runs
and in a small scene with none of this game's code. It did not appear in short runs at normal speed, or on 4.8. The game now stops the car's sounds before
changing scenes, and tests skip those loops. If you ever see an audio crash on 4.5.1, move to a newer Godot version.

## Not yet verified

- **Frame rate on real hardware**, including 60 FPS on phones. Only a real device can show this
- **Real touchscreens and physical or Bluetooth controllers.** Both were tested with simulated input events
- **Notches and safe areas** on real phones
- **Android AAB**, which needs the Android SDK and Gradle
- **iOS** compiling, signing and running, which need a Mac
- **How it sounds.** Audio files load and play in code, but nobody has listened to the mix
- **Difficulty and economy** with human players. The numbers were tuned with the test bot

## First things to try on a phone

1. Drive a full run with touch, then connect a controller mid-run. The touch buttons should disappear.
2. Turn on Settings > Graphics > Show FPS and play Giant Backyard, which has the most grass. Below 60, try Low quality or 70% resolution.
3. Switch apps during a run. The game should pause.
4. Close the game fully, reopen it, and check your coins.
