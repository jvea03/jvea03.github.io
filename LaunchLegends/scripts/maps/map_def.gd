class_name MapDef
extends Resource
## Menu and reward data for a map. The map itself is the scene at `scene_path`.

@export var id: StringName
@export var display_name := ""
@export_multiline var description := ""
@export var sort_order := 0
@export var unlock_level := 1
@export_file("*.tscn") var scene_path := ""
@export var reward_multiplier := 1.0
@export_range(1, 6) var difficulty := 1
@export var card_color := Color.CORNFLOWER_BLUE
@export_file("*.jpg", "*.png") var thumbnail := ""
## Average speed in m/s needed for a gold time trial.
@export var par_speed := 26.0
