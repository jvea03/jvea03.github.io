# Architecture

## Autoloads, in load order

| Name | Job |
|---|---|
| `Events` | Signal bus. Systems announce things here instead of calling each other |
| `Catalog` | Loads all definition resources |
| `SaveManager` | Versioned JSON in `user://save.json`, with backup, migration and repair |
| `InputRouter` | Detects touch, controller or keyboard |
| `SettingsManager` | Applies graphics, audio and frame rate settings |
| `AudioManager` | Sound pool and music |
| `Progression` | Wallet, XP, purchases, records, challenges, run rewards |
| `Toasts` | Short messages |
| `Game` | Scene changes, and which map and mode to play |

## A run

`gameplay.tscn` runs `GameSession`, which:

1. Instances the map scene and calls `MapBase.build(mode)`. The map writes its `Course`, then builds terrain, roads, props, coins and checkpoints.
2. Computes `VehicleStats` from the `VehicleDef` and saved upgrades, and assembles the vehicle.
3. Hands the car to `LaunchStation`, then applies the `ModeDef` rules each physics tick.
4. Passes `results()` to `Progression.process_run()`, and the returned summary to `ResultsScreen`.

## Vehicle physics

`ArcadeVehicle` is a `RigidBody3D` with four raycast springs. Suspension uses real forces. Engine, grip and steering change velocity directly,
which keeps handling predictable at speed. `VehicleInput` holds the driver's commands, so the player, touch controls and test bot
all drive the same way. Physics runs in the fixed 60 Hz step and is interpolated for display.

`VehicleStats` is the only thing the physics reads. An upgrade that changes it changes the driving.

## Performance choices

- `MeshBatch` merges scenery into one mesh per material and 140 m tile, which can be culled
- Coins, grass and traffic are `MultiMesh`; coins and grass animate in shaders
- Coin pickup uses a grid lookup, not hundreds of physics areas
- Particle bursts are pooled
- Quality levels change shadows, MSAA, SSAO, glow, grass, particles and view distance

## Folders

`scenes/` holds small scenes that attach scripts. Maps, cars and menus build their contents in code, so the scene files stay readable in Git.
`resources/` is game data, `assets/` is textures, shaders, audio, fonts and icons, `tests/` is the test suite.
