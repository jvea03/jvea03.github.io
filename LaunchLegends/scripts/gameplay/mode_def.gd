class_name ModeDef
extends Resource
## Rules for a game mode. GameSession reads these values.

enum Metric { DISTANCE, TIME, STUNT_SCORE, COINS, NONE }

@export var id: StringName
@export var display_name := ""
@export_multiline var description := ""
@export var objective := ""
@export var sort_order := 0
@export var metric := Metric.DISTANCE
## Seconds on the clock. 0 means no limit.
@export var time_limit := 0.0
@export var uses_fuel := false
## Wrecks allowed before the run ends. 0 means unlimited.
@export var lives := 0
@export var ends_at_finish := true
@export var uses_launch := true
@export var extra_obstacles := false
@export var extra_coins := false
@export var extra_ramps := false
## Bronze, silver and gold targets. DISTANCE: fraction of the course. TIME: multiple of par time.
@export var medal_targets := Vector3(0.5, 1.0, 1.6)
@export var medal_rewards := Vector3i(100, 220, 450)
@export var coin_value := 2.0
@export var stunt_value := 0.10
@export var distance_value := 0.25


func lower_is_better() -> bool:
	return metric == Metric.TIME


## 0 none, 1 bronze, 2 silver, 3 gold.
func medal_for(value: float, targets: Vector3) -> int:
	var medal := 0
	for i in 3:
		if (value <= targets[i]) if lower_is_better() else (value >= targets[i]):
			medal = i + 1
	return medal
