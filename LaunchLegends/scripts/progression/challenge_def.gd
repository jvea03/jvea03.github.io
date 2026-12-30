class_name ChallengeDef
extends Resource
## A daily challenge. `stat` is a key of the run results dictionary produced by GameSession.

@export var id: StringName
@export var title := ""
@export var stat: StringName
@export var target := 1.0
## True adds progress over several runs, false must be met in a single run.
@export var cumulative := true
@export var min_level := 1
@export var reward_coins := 300
@export var reward_xp := 150
@export var reward_parts := 1
