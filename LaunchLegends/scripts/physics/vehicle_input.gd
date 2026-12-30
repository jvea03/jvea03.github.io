class_name VehicleInput
extends RefCounted
## Driver commands for one physics tick. Filled by PlayerDriver, touch or a test bot.

var throttle := 0.0
var brake := 0.0
var steer := 0.0 # -1 left, 1 right
var pitch := 0.0 # -1 nose down, 1 nose up
var handbrake := false
var boost := false
var hop := false


func clear() -> void:
	throttle = 0.0
	brake = 0.0
	steer = 0.0
	pitch = 0.0
	handbrake = false
	boost = false
	hop = false
