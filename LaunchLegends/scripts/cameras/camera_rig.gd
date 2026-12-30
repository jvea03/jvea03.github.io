class_name CameraRig
extends Node3D
## Third-person camera: SpringArm3D so walls don't block the view, speed-based FOV and zoom, and shake.

enum View { CHASE, FAR, HOOD }

@onready var arm: SpringArm3D = $SpringArm3D
@onready var camera: Camera3D = $SpringArm3D/Camera3D

var target: ArcadeVehicle
var view := View.CHASE

var _yaw := 0.0
var _look := Vector2.ZERO
var _look_idle := 0.0
var _trauma := 0.0
var _dip := 0.0
var _noise := FastNoiseLite.new()
var _time := 0.0
var _height := 2.0
var _length := 7.0


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	_noise.frequency = 3.0
	arm.collision_mask = ArcadeVehicle.LAYER_WORLD
	var ball := SphereShape3D.new()
	ball.radius = 0.35
	arm.shape = ball
	Events.camera_shake.connect(add_shake)


func follow(vehicle: ArcadeVehicle) -> void:
	target = vehicle
	arm.add_excluded_object(vehicle.get_rid())
	vehicle.landed.connect(func(_air: float, _clean: bool, impact: float) -> void:
		_dip = clampf(impact * 0.045, 0.0, 0.9)
		add_shake(clampf(impact * 0.022, 0.0, 0.5)))
	vehicle.crashed.connect(func(severity: float) -> void: add_shake(clampf(severity * 0.035, 0.2, 0.8)))
	snap()


## Jumps straight behind the target, used after a respawn.
func snap() -> void:
	var f := -target.global_basis.z
	_yaw = atan2(-f.x, -f.z)
	_look = Vector2.ZERO
	_update(1.0)


func next_view() -> void:
	view = ((view + 1) % View.size()) as View


func add_shake(strength: float) -> void:
	_trauma = minf(1.0, _trauma + strength * float(SaveManager.setting("camera_shake")))


func _unhandled_input(event: InputEvent) -> void:
	# Right mouse button or a touch drag on open screen looks around.
	if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_RIGHT:
		look_by(event.relative)


func look_by(pixels: Vector2) -> void:
	_look += pixels * 0.006 * float(SaveManager.setting("camera_sensitivity"))
	_look.y = clampf(_look.y, -0.5, 0.7)
	_look_idle = 0.0


func _process(delta: float) -> void:
	if target:
		_update(delta)


func _update(delta: float) -> void:
	_time += delta
	var stick := Input.get_vector("look_left", "look_right", "look_up", "look_down")
	if stick.length() > 0.1:
		_look = _look.lerp(Vector2(stick.x * 2.4, stick.y * 0.6), minf(1.0, delta * 6.0 * float(SaveManager.setting("camera_sensitivity"))))
		_look_idle = 0.0
	else:
		_look_idle += delta
		if _look_idle > 0.5:
			_look = _look.lerp(Vector2.ZERO, minf(1.0, delta * 3.5))

	var xform := target.get_global_transform_interpolated()
	var ratio := clampf(target.speed / 60.0, 0.0, 1.4)
	# Follow the direction of travel, so flips and spins don't whip the camera around.
	var f := target.linear_velocity
	f.y = 0.0
	if f.length() < 4.0 or (target.grounded and target.forward_speed > 0.0 and not target.is_drifting):
		f = -xform.basis.z
		f.y = 0.0
	if target.forward_speed < -2.0:
		f = -xform.basis.z
		f.y = 0.0
	if f.length() > 0.1:
		_yaw = lerp_angle(_yaw, atan2(-f.x, -f.z), minf(1.0, delta * (7.0 if target.grounded else 3.5)))

	_dip = lerpf(_dip, 0.0, minf(1.0, delta * 7.0))
	_trauma = maxf(0.0, _trauma - delta * 1.5)
	var shake := _trauma * _trauma
	var wobble := Vector3(_noise.get_noise_1d(_time * 9.0), _noise.get_noise_1d(_time * 9.0 + 100.0), _noise.get_noise_1d(_time * 9.0 + 200.0)) * shake

	var fov := 64.0 + 20.0 * ratio + (7.0 if target.is_boosting else 0.0)
	var size := target.definition.hull_size
	if view == View.HOOD:
		arm.spring_length = 0.0
		global_transform = xform * Transform3D(Basis(Vector3.UP, -_look.x), Vector3(0, target.definition.wheel_radius + size.y + 0.75, -size.z * 0.12))
		arm.rotation = Vector3(-0.04, 0, 0)
		fov += 8.0
	else:
		var far := 1.6 if view == View.FAR else 1.0
		var want_length := (size.z * 1.15 + 2.4 + 2.2 * ratio) * far
		var want_height := size.y + target.definition.wheel_radius + 0.75
		_length = lerpf(_length, want_length, minf(1.0, delta * 4.0))
		_height = lerpf(_height, want_height, minf(1.0, delta * 6.0))
		global_position = xform.origin + Vector3.UP * (_height - _dip)
		global_basis = Basis(Vector3.UP, _yaw - _look.x)
		arm.rotation = Vector3(-0.20 * (1.25 if view == View.FAR else 1.0) - _look.y, 0, 0)
		arm.spring_length = _length
	camera.fov = lerpf(camera.fov, fov, minf(1.0, delta * 5.0))
	camera.h_offset = wobble.x * 0.9
	camera.v_offset = wobble.y * 0.9
	camera.rotation = Vector3(0, 0, wobble.z * 0.10)
