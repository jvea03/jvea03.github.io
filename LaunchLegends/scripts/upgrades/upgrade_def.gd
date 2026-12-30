class_name UpgradeDef
extends Resource
## One upgrade category. `effects` maps a VehicleStats property to the bonus gained per level above 1.

const MAX_LEVEL := 5

@export var id: StringName
@export var display_name := ""
@export_multiline var description := ""
@export var sort_order := 0
@export var base_cost := 250
@export_range(1.1, 4.0) var cost_growth := 1.9
## Example: {"acceleration": 0.07} adds 7% acceleration for every level above 1.
@export var effects: Dictionary[StringName, float] = {}
## Upgrade parts needed to reach levels 2..5.
@export var parts_cost: PackedInt32Array = [0, 0, 2, 4]
## Player level needed to reach levels 2..5.
@export var required_player_level: PackedInt32Array = [1, 1, 4, 7]


## Coin price to go from `level` to `level + 1` on a vehicle. 0 when maxed.
func coin_cost(level: int, vehicle: VehicleDef) -> int:
	if level >= MAX_LEVEL:
		return 0
	var tier := 1.0 + vehicle.price / 16000.0
	return int(round(base_cost * pow(cost_growth, level - 1) * tier / 10.0)) * 10


func parts_needed(level: int) -> int:
	return parts_cost[level - 1] if level < MAX_LEVEL else 0


func player_level_needed(level: int) -> int:
	return required_player_level[level - 1] if level < MAX_LEVEL else 0
