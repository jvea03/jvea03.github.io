class_name AchievementDef
extends Resource
## A permanent milestone. `stat` is a lifetime total or best kept by Progression.

@export var id: StringName
@export var title := ""
@export var description := ""
@export var sort_order := 0
@export var stat: StringName
@export var target := 1.0
@export var reward_coins := 250
@export var reward_parts := 1
