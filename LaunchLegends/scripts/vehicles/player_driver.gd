class_name PlayerDriver
extends Node
## Reads the Input Map into a vehicle. Keyboard, gamepad and touch all arrive through the same actions.

var vehicle: ArcadeVehicle


func _physics_process(_delta: float) -> void:
	if vehicle == null or not vehicle.control_enabled:
		return
	var sensitivity := float(SaveManager.setting("steer_sensitivity"))
	var i := vehicle.input
	i.throttle = Input.get_action_strength("accelerate")
	i.brake = Input.get_action_strength("brake")
	var steer := Input.get_axis("steer_left", "steer_right")
	# Sensitivity shapes the response curve: below 1 is gentler near the centre, above 1 is sharper.
	i.steer = signf(steer) * pow(absf(steer), 1.0 / clampf(sensitivity, 0.3, 2.5))
	i.pitch = Input.get_axis("pitch_down", "pitch_up")
	i.handbrake = Input.is_action_pressed("handbrake")
	i.boost = Input.is_action_pressed("boost")
	if Input.is_action_just_pressed("hop"):
		i.hop = true
