# Launch Legends

An arcade 3D driving game for Windows, Android and iOS, made with Godot 4 and GDScript.
Load a slingshot, time the launch, then drive, jump and flip through six oversized worlds.
Earn coins, upgrade ten vehicles, repeat.

![The six maps](docs/images/maps.jpg)

## Play it

1. Install **Godot 4.5.1 or newer**, standard version (not .NET): <https://godotengine.org/download>.
   The project is tested on 4.5.1 and 4.8.
2. Get the project:
   ```
   git clone https://github.com/YOUR-NAME/LaunchLegends.git
   ```
   or extract the ZIP.
3. Open Godot, choose **Import**, and pick `project.godot`. The first import takes about a minute.
4. Press **F5**.

On versions after 4.5, Godot may offer to update the project when it opens. That is safe.

## How to play

Hold accelerate on the launch pad. A marker swings across the power meter; let go in the gold zone for a perfect launch.
Land on your wheels to keep your speed, chain flips for combos, and look for side routes. Each map hides three gems.

| Action | Keyboard | Controller | Touch |
|---|---|---|---|
| Accelerate / charge launch | W or Up | RT | Up arrow |
| Brake, reverse | S or Down | LT | Down arrow |
| Steer | A D or Left Right | Left stick | Buttons or thumb stick |
| Handbrake / drift | Space | A / Cross | Curved arrow |
| Boost | Shift | B / Circle | Lightning |
| Hop | F | X / Square | Top-left button |
| Reset | R | Y / Triangle | Circular arrow |
| Change camera | C | RB | Camera |
| Look around | Right mouse drag | Right stick | Drag open screen |
| Pause | Esc | Start | Pause button |

In the air: release and press accelerate to tip the nose down, brake to tip it up, steer to turn, and hold the handbrake
while steering to roll. The left stick (or I and K) also controls pitch.

The game switches between touch, controller and keyboard by itself, based on what you last used.

## What's in it

- 10 vehicles, each with its own handling, and 10 upgrades with 5 levels that change the physics
- 6 maps with checkpoints, shortcuts, moving hazards and hidden gems
- 6 modes: Distance, Time Trial, Stunts, Coin Rush, Obstacles, Free Roam
- Paint, stripes, decals, wheels, tires, spoilers, body kits, exhaust, underglow, boost colors, plates and presets
- Player levels, daily challenges, achievements, medals and records
- Local saves with a backup copy and recovery. No accounts, ads or purchases

## Documentation

- [Building for Windows, Android and iOS](docs/BUILDING.md)
- [Adding vehicles, maps and upgrades](docs/ADDING_CONTENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Testing, and what is still unverified](docs/TESTING.md)
- [Asset credits](docs/CREDITS.md)

## Put it on GitHub

```
cd LaunchLegends
git init -b main
git add .
git commit -m "Launch Legends"
git remote add origin https://github.com/YOUR-NAME/LaunchLegends.git
git push -u origin main
```

`.gitignore` keeps Godot's cache and your builds out. Install [Git LFS](https://git-lfs.com) (`git lfs install`) before adding
large source files such as `.blend` or `.psd`; nothing in the project needs it today.
GitHub Actions runs the tests on every push.

## License

Code and original assets: [MIT](LICENSE). Fonts: SIL Open Font License, see [credits](docs/CREDITS.md).
