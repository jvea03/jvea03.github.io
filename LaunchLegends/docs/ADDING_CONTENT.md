# Adding content

Everything listed in the menus comes from `.tres` files in `resources/`. The `Catalog` autoload loads whatever is in those folders,
so adding a file is enough. You never register it in code.

## Change upgrade values

Open a file in `resources/upgrades/` in the Inspector.

- `base_cost`, `cost_growth`: price of level 2, and the multiplier for each level after it
- `parts_cost`, `required_player_level`: what levels 2, 3, 4 and 5 need
- `effects`: a `VehicleStats` property and its bonus per level. `"traction": 0.07` means 7% more grip per level

A new upgrade is a new file with a unique `id`. It can change any number in `scripts/vehicles/vehicle_stats.gd`.

## Add a vehicle

1. Duplicate a file in `resources/vehicles/` and give it a new `id`, name, price and `sort_order`.
2. Set the performance values. Each one has a tooltip.
3. Shape it. `body_sections` lists cross-sections from nose to tail as (z, bottom, top, half width) in metres, with the nose at
   negative z. The body is a smooth skin through them. `cabin_sections` does the same for the glass.
4. Match `wheel_radius`, `wheel_base`, `track_width` and `hull_size` to the shape.
5. Pick a `body_style`. It adds details such as a truck bed or a roll cage.

To use an imported model instead, edit `VehicleVisual.build()` to add your scene to `chassis` when a definition asks for it.

## Add a map

1. Copy `scripts/maps/backyard_map.gd` and `scenes/maps/backyard.tscn`. Point the scene at your script and set `map_id`.
2. Duplicate a file in `resources/maps/`, then set `id`, `scene_path` and `unlock_level`.
3. Write the course in `_layout()`:
   ```gdscript
   c.style("dirt", 17)          # surface and width
   c.road(110, 55, 3)           # 110 m, turning 55 degrees right, rising 3 m
   c.ramp(14, 3.2)              # take-off ramp
   c.gap(15, 3, 4)              # 15 m of air, landing 3 m lower
   c.elevated(true)             # bridge with rails; c.ground() returns to the terrain
   ```
   Keep the launch section at the start, and end with about 150 m of road.
4. Add side routes in `_branches()` with `c.branch(from, to, side, rise, width, style, elevated, gaps)`.
5. Set surfaces, sky and terrain in `_configure()`, and scenery, coins, hazards and three `secret(...)` gems in `_decorate()`.
6. Add your map to the checks in `tests/test_runner.gd` if you change the counts, then run the tests.
   A bot drives every map and side route and tells you if one can't be finished.

Terrain, collision, checkpoints, progress and resets all follow from the course.

## Add a challenge or achievement

Duplicate a file in `resources/challenges/` or `resources/achievements/`. `stat` is a key from `GameSession.results()` for challenges,
or a lifetime total from `Progression.process_run()` for achievements.
