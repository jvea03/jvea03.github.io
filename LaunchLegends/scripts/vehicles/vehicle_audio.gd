class_name VehicleAudio
extends Node3D
## Engine, skid, wind and boost loops that follow the vehicle's state.

const GEARS := 5

var _vehicle: ArcadeVehicle
var _engine: AudioStreamPlayer3D
var _skid: AudioStreamPlayer3D
var _boost: AudioStreamPlayer3D
var _wind: AudioStreamPlayer
var _rev := 0.0


func setup(vehicle: ArcadeVehicle) -> void:
	# Test runs fast-forward without a display or speakers, so they skip the loops.
	if DisplayServer.get_name() == "headless":
		return
	Events.scene_closing.connect(silence)
	_vehicle = vehicle
	_engine = _loop("engine_%s" % vehicle.definition.engine_sound)
	_skid = _loop("skid")
	_boost = _loop("boost_loop")
	_wind = AudioStreamPlayer.new()
	_wind.stream = AudioManager.stream("wind", true)
	_wind.bus = "SFX"
	_wind.volume_db = -60.0
	add_child(_wind)
	_wind.play()


## Stops every loop, ahead of the scene being freed.
func silence() -> void:
	_vehicle = null
	for player: Node in get_children():
		player.stop()


func _loop(sound: String) -> AudioStreamPlayer3D:
	var player := AudioStreamPlayer3D.new()
	player.stream = AudioManager.stream(sound, true)
	player.bus = "SFX"
	player.unit_size = 14.0
	player.volume_db = -60.0
	player.doppler_tracking = AudioStreamPlayer3D.DOPPLER_TRACKING_DISABLED
	add_child(player)
	player.play()
	return player


func _process(delta: float) -> void:
	if _vehicle == null:
		return
	var ratio := clampf(absf(_vehicle.forward_speed) / _vehicle.stats.top_speed, 0.0, 1.3)
	var gear_position := ratio * GEARS
	var within := gear_position - floorf(gear_position)
	var target := 0.25 + ratio * 0.45 + within * 0.35
	if not _vehicle.grounded:
		target += 0.3 * _vehicle.input.throttle
	if _vehicle.definition.is_hover:
		target = 0.3 + ratio * 0.7
	_rev = lerpf(_rev, target, minf(1.0, delta * 9.0))
	_engine.pitch_scale = 0.62 + _rev * 0.95
	_fade(_engine, 0.42 + 0.4 * _vehicle.input.throttle + 0.15 * ratio, delta)
	var skidding := _vehicle.grounded and _vehicle.is_drifting and not SurfaceTable.is_loose(_vehicle.surface) and not _vehicle.definition.is_hover
	_fade(_skid, clampf(absf(_vehicle.side_speed) / 14.0, 0.15, 0.6) if skidding else 0.0, delta)
	_fade(_boost, 0.75 if _vehicle.is_boosting else 0.0, delta)
	_fade(_wind, clampf((_vehicle.speed - 12.0) / 55.0, 0.0, 0.5) + (0.12 if not _vehicle.grounded else 0.0), delta)


func _fade(player: Node, volume: float, delta: float) -> void:
	var now := db_to_linear(player.volume_db)
	player.volume_db = linear_to_db(maxf(0.0008, lerpf(now, volume, minf(1.0, delta * 10.0))))
