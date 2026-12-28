class_name LaunchStation
extends Node3D
## Spring catapult at the start of a run. Holding accelerate pulls the car back while the power meter swings;
## letting go inside the perfect zone gives full power.

const PERFECT_FROM := 0.86
const PERFECT_TO := 0.96
const PULL := 3.2
const FRONT := -4.2
## Launch speed in m/s: BASE + power * RANGE * the vehicle's launch_power.
const BASE_SPEED := 15.0
const RANGE_SPEED := 21.0

signal launched(power: float, rating: String, launch_speed: float)

var vehicle: ArcadeVehicle
var charging := false
var power := 0.0
var done := false
## Set by a test bot to hold and release without key presses.
var bot_hold := false
var use_bot := false

var _time := 0.0
var _rest := Transform3D.IDENTITY
var _sled: Node3D
var _springs: Array[MeshInstance3D] = []
var _hum: AudioStreamPlayer


func setup(target: ArcadeVehicle, frame: Transform3D) -> void:
	vehicle = target
	global_transform = frame
	_rest = frame
	_build()
	vehicle.freeze = true
	vehicle.place(frame)
	_hum = AudioStreamPlayer.new()
	_hum.stream = AudioManager.stream("charge", true)
	_hum.bus = "SFX"
	_hum.volume_db = -8.0
	add_child(_hum)


func _build() -> void:
	var steel := Shapes.mat(Color("3a4263"), 0.4, 0.5)
	var paint := Shapes.mat(UIKit.CORAL, 0.4)
	var sun := Shapes.mat(UIKit.SUN, 0.4)
	var half := _half()
	var batch := MeshBatch.new()
	for x: float in [-half, half]:
		batch.add(Shapes.rounded_box(Vector3(0.3, 0.22, 14.0), 0.08), Transform3D(Basis.IDENTITY, Vector3(x * 0.72, 0.10, 0.5)), steel)
		# Slingshot posts stand ahead of the car, so nothing blocks the view.
		batch.add(Shapes.rounded_box(Vector3(0.9, 1.9, 0.9), 0.18), Transform3D(Basis.IDENTITY, Vector3(x, 0.95, FRONT)), paint)
		batch.add(Shapes.sphere(0.5, 10), Transform3D(Basis.IDENTITY, Vector3(x, 2.15, FRONT)), sun)
		for i in 5:
			batch.add(Shapes.rounded_box(Vector3(0.5, 0.12, 0.9), 0.04), Transform3D(Basis(Vector3.UP, signf(x) * 0.5), Vector3(x + signf(x) * 0.7, 0.10, -7.0 - i * 2.2)), sun)
	add_child(batch.instance())
	_sled = Node3D.new()
	var sled := MeshBatch.new()
	sled.add(Shapes.rounded_box(Vector3(half * 1.5, 0.45, 0.35), 0.12), Transform3D(Basis.IDENTITY, Vector3(0, 0.62, 0)), sun)
	_sled.add_child(sled.instance())
	add_child(_sled)
	for i in 2:
		var spring := MeshInstance3D.new()
		var coil := MeshBatch.new()
		for k in 9:
			coil.add(Shapes.torus(0.11, 0.19, 12, 6), Transform3D(Basis.IDENTITY, Vector3(0, (k + 0.5) / 9.0 - 0.5, 0)), steel)
		coil.add(Shapes.cylinder(0.06, 0.06, 1.0, 6), Transform3D.IDENTITY, sun)
		spring.mesh = coil.commit()
		add_child(spring)
		_springs.append(spring)
	_pose(0.0)


func _half() -> float:
	return maxf(vehicle.definition.track_width * 0.5 + 1.3, 2.0)


## Moves the sled and stretches the springs between it and the front posts.
func _pose(pull: float) -> void:
	_sled.position.z = vehicle.definition.hull_size.z * 0.5 + 0.35 + pull * PULL
	for i in 2:
		var side := 1.0 if i else -1.0
		_springs[i].transform = Shapes.between(Vector3(side * _half(), 1.35, FRONT), _sled.position + Vector3(side * _half() * 0.72, 0.62, 0))


static func rate(value: float) -> Array:
	if value >= PERFECT_FROM and value <= PERFECT_TO:
		return [1.0, "PERFECT"]
	if value >= 0.70:
		return [0.84, "GREAT"]
	if value >= 0.40:
		return [0.68, "GOOD"]
	return [0.5, "WEAK"]


static func launch_speed(power_value: float, stats: VehicleStats) -> float:
	return BASE_SPEED + power_value * RANGE_SPEED * stats.launch_power


func _physics_process(delta: float) -> void:
	if done or vehicle == null:
		return
	var held := bot_hold if use_bot else Input.is_action_pressed("accelerate")
	if held:
		if not charging:
			charging = true
			_time = 0.0
			_hum.play()
		_time += delta * (0.85 + minf(_time, 4.0) * 0.06)
		power = pingpong(_time, 1.0)
		_hum.pitch_scale = 0.7 + power * 1.3
		_pose(power)
		var shiver := Vector3(sin(_time * 90.0), 0, cos(_time * 77.0)) * 0.02 * power
		vehicle.global_transform = _rest * Transform3D(Basis.IDENTITY, Vector3(0, 0, _sled.position.z - vehicle.definition.hull_size.z * 0.5 - 0.35) + shiver)
	elif charging:
		_release()


func _release() -> void:
	done = true
	charging = false
	_hum.stop()
	var result := rate(power)
	var launch_velocity := launch_speed(result[0], vehicle.stats)
	vehicle.freeze = false
	vehicle.place(vehicle.global_transform)
	vehicle.launch(-_rest.basis.z, launch_velocity)
	var tween := create_tween()
	tween.tween_method(_pose, power, -0.4, 0.07)
	tween.tween_method(_pose, -0.4, 0.0, 0.5).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)
	AudioManager.play("launch", 0.7 + 0.3 * result[0])
	Events.camera_shake.emit(0.3 + 0.5 * result[0])
	Events.launch_released.emit(result[0], result[1])
	launched.emit(result[0], result[1], launch_velocity)


## Loads the car again for another lap.
func reload() -> void:
	done = false
	charging = false
	power = 0.0
	_pose(0.0)
	vehicle.freeze = true
	vehicle.place(_rest)
