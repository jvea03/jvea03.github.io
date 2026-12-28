class_name ArcadeVehicle
extends RigidBody3D
## Arcade car on a RigidBody3D with four suspension raycasts.
## Runs only in the fixed 60 Hz physics step, so handling is identical at 30 or 60 FPS and on every platform.

signal took_off()
signal landed(airtime: float, clean: bool, impact: float)
signal trick_landed(tricks: Dictionary, points: int, clean: bool)
signal crashed(severity: float)
signal wrecked()
signal hopped()

const GRAVITY := 21.0
const LAYER_WORLD := 1
const LAYER_PROPS := 2
const LAYER_VEHICLE := 4
const LAYER_WATER := 8
const MAX_HEALTH := 100.0
## Speed lost in one tick, in m/s, before a hit counts as a crash.
const CRASH_THRESHOLD := 6.5

@export var definition: VehicleDef

var stats: VehicleStats
var input := VehicleInput.new()
var control_enabled := true

# State read by the HUD, camera, audio and effects.
var speed := 0.0
var forward_speed := 0.0
var side_speed := 0.0
var grounded := false
var wheels_on_ground := 0
var boost_fuel := 0.0
var is_boosting := false
var is_drifting := false
var airtime := 0.0
var health := MAX_HEALTH
var surface := "road"
var steer_angle := 0.0
var wheel_compression: PackedFloat32Array = [0.5, 0.5, 0.5, 0.5]
var wheel_contacts: PackedVector3Array = [Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO]
var ground_normal := Vector3.UP

var _mounts: PackedVector3Array = []
var _spin := Vector3.ZERO # radians turned in the air about local pitch, yaw, roll
var _expected_velocity := Vector3.ZERO
var _crash_cooldown := 0.0
var _hop_cooldown := 0.0
var _upside_down_time := 0.0
var _throttle_locked_pitch := false
var _brake_locked_pitch := false
var _ray := PhysicsRayQueryParameters3D.new()


func _ready() -> void:
	gravity_scale = 0.0
	linear_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	angular_damp_mode = RigidBody3D.DAMP_MODE_REPLACE
	linear_damp = 0.0
	angular_damp = 0.0
	can_sleep = false
	continuous_cd = true
	contact_monitor = true
	max_contacts_reported = 6
	collision_layer = LAYER_VEHICLE
	collision_mask = LAYER_WORLD | LAYER_PROPS
	var slick := PhysicsMaterial.new()
	slick.friction = 0.12
	slick.bounce = 0.05
	physics_material_override = slick
	if definition and stats == null:
		setup(definition, VehicleStats.compute(definition, {}))


## Applies a definition and its computed stats. Call before or after adding to the tree.
func setup(def: VehicleDef, computed: VehicleStats) -> void:
	definition = def
	stats = computed
	mass = stats.mass
	boost_fuel = stats.boost_capacity
	var x := def.track_width * 0.5
	var z := def.wheel_base * 0.5
	_mounts = [Vector3(-x, 0, -z), Vector3(x, 0, -z), Vector3(-x, 0, z), Vector3(x, 0, z)]
	center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	center_of_mass = Vector3(0, 0.1, 0)
	var s := def.hull_size
	inertia = Vector3(s.z * s.z + 1.5, s.x * s.x + s.z * s.z, s.x * s.x + 2.5) * mass / 9.0
	var shape := ConvexPolygonShape3D.new()
	var points := PackedVector3Array()
	# Chamfered hull: the nose and tail rise, so ramps and kerbs slide under instead of stopping the car.
	var floor_y := def.wheel_radius * 0.55
	for p: Array in [[0.36, 0.30, 0.0], [0.5, 0.5, 0.45], [0.42, 0.40, 1.0]]:
		for sx: float in [-1.0, 1.0]:
			for sz: float in [-1.0, 1.0]:
				points.append(Vector3(sx * s.x * p[0], floor_y + s.y * p[2], sz * s.z * p[1]))
	shape.points = points
	var node: CollisionShape3D = get_node_or_null("Hull")
	if node == null:
		node = CollisionShape3D.new()
		node.name = "Hull"
		add_child(node)
	node.shape = shape


func _physics_process(delta: float) -> void:
	if stats == null or freeze:
		return
	_detect_crash(delta)
	_hop_cooldown = maxf(0.0, _hop_cooldown - delta)
	if not control_enabled:
		input.clear()

	var was_grounded := grounded
	linear_velocity.y -= GRAVITY * delta
	_update_suspension(delta)
	speed = linear_velocity.length()
	forward_speed = linear_velocity.dot(-global_basis.z)
	side_speed = linear_velocity.dot(global_basis.x)
	_update_boost(delta)

	if grounded:
		if not was_grounded:
			_on_landed()
		_drive(delta)
	else:
		if was_grounded:
			_on_took_off()
		_fly(delta)

	_recover_if_flipped(delta)
	_expected_velocity = linear_velocity


# --- Suspension --------------------------------------------------------------

func _update_suspension(delta: float) -> void:
	var space := get_world_3d().direct_space_state
	var up := global_basis.y
	var travel := stats.suspension_travel
	var reach := 0.7 # The ray starts above the axle, so a hard landing can't push a wheel through the floor.
	var stiffness := 2.0 * GRAVITY / travel * stats.suspension_stiffness
	var damping := 2.0 * stats.suspension_damping * sqrt(stiffness)
	_ray.collision_mask = LAYER_WORLD | (LAYER_WATER if definition.is_hover else 0)
	_ray.exclude = [get_rid()]
	wheels_on_ground = 0
	var normal_sum := Vector3.ZERO
	for i in 4:
		var mount := to_global(_mounts[i] + Vector3(0, definition.wheel_radius, 0))
		_ray.from = mount + up * reach
		# At rest the wheel sits half way through its travel.
		_ray.to = mount - up * (definition.wheel_radius + travel * 0.5)
		var hit := space.intersect_ray(_ray)
		if hit.is_empty():
			wheel_compression[i] = move_toward(wheel_compression[i], 0.0, delta * 6.0)
			continue
		var length := _ray.from.distance_to(_ray.to)
		var compression := (length - _ray.from.distance_to(hit.position)) / travel
		wheel_compression[i] = minf(compression, 1.4)
		wheel_contacts[i] = hit.position
		normal_sum += hit.normal
		wheels_on_ground += 1
		var offset: Vector3 = mount - global_position
		var closing := (linear_velocity + angular_velocity.cross(offset)).dot(up)
		var push := stiffness * minf(compression, 1.25) * travel - damping * closing
		if compression > 1.0:
			push += (compression - 1.0) * travel * stiffness * 2.5
		push = clampf(push, 0.0, 380.0)
		apply_force(up * push * mass * 0.25, offset)
		var collider: Object = hit.collider
		if collider.has_meta("surface"):
			surface = collider.get_meta("surface")
	grounded = wheels_on_ground >= 2
	ground_normal = normal_sum.normalized() if wheels_on_ground > 0 else Vector3.UP


# --- Driving -----------------------------------------------------------------

## Grip left on the current surface for this vehicle, 0..1.
func surface_grip() -> float:
	if definition.is_hover:
		return 0.92
	var base: float = SurfaceTable.grip(surface)
	return lerpf(base, 1.0, stats.offroad * (0.8 if surface != "ice" else 0.45))


func _drive(delta: float) -> void:
	var forward := (-global_basis.z).slide(ground_normal).normalized()
	var right := forward.cross(ground_normal).normalized()
	var v_forward := linear_velocity.dot(forward)
	var v_side := linear_velocity.dot(right)
	var grip := surface_grip()
	var condition := lerpf(0.75, 1.0, health / MAX_HEALTH)
	var top := stats.top_speed * (1.28 if is_boosting else 1.0) * lerpf(0.86, 1.0, grip) * condition

	var accel := 0.0
	if input.throttle > 0.0:
		if v_forward < top:
			var ratio := maxf(v_forward, 0.0) / top
			accel += input.throttle * stats.acceleration * condition * (1.0 - ratio * ratio) * lerpf(0.55, 1.0, grip)
			if v_forward < -0.5:
				accel += stats.braking * grip
	if is_boosting:
		accel += stats.boost_power * clampf((top * 1.05 - v_forward) / 8.0, 0.0, 1.0)
	if input.brake > 0.0:
		if v_forward > 1.0:
			accel -= input.brake * stats.braking * lerpf(0.4, 1.0, grip)
		elif v_forward > -11.0:
			accel -= input.brake * stats.acceleration * 0.8
	if input.throttle < 0.05 and input.brake < 0.05:
		accel -= signf(v_forward) * minf(absf(v_forward) / delta, 2.2)
	if input.handbrake:
		accel -= signf(v_forward) * minf(absf(v_forward) / delta, 5.5)
	# Launch and boost speed above the engine's limit bleeds off gradually.
	if v_forward > top:
		accel -= (v_forward - top) * 0.45
	accel -= signf(v_forward) * SurfaceTable.drag(surface) * (1.0 - stats.offroad * 0.8) * clampf(absf(v_forward) / 10.0, 0.0, 1.0)
	# Take the edge off steep climbs so slow cars still make it up.
	var slope := Vector3.DOWN.dot(forward) * GRAVITY
	if slope < 0.0 and input.throttle > 0.0:
		accel -= slope * 0.55
	linear_velocity += forward * accel * delta

	# Sideways grip. The handbrake releases it, which starts a drift.
	var max_side := stats.traction * grip * (0.36 if input.handbrake else 1.0)
	is_drifting = absf(v_side) > 4.0 and absf(v_forward) > 7.0
	linear_velocity += right * clampf(-v_side * 11.0, -max_side, max_side) * delta

	# Steering as a target turn rate, limited by the available grip.
	var steer := input.steer
	steer_angle = move_toward(steer_angle, steer, delta * 7.0)
	var v := absf(v_forward)
	var low_speed := v / (6.2 / stats.handling)
	var high_speed := stats.traction * grip * (1.75 if input.handbrake else 1.0) / maxf(v, 1.0)
	var rate := minf(minf(low_speed, high_speed), 2.6 * stats.handling)
	var target_yaw := -steer_angle * rate * signf(v_forward + 0.01)
	var yaw := angular_velocity.dot(ground_normal)
	angular_velocity += ground_normal * (target_yaw - yaw) * minf(1.0, delta * 9.0 * stats.handling)

	# Settle roll and pitch toward the ground, more so with better suspension.
	var tilt := global_basis.y.cross(ground_normal)
	angular_velocity += tilt * delta * 14.0 * stats.landing_stability
	var wobble := angular_velocity.slide(ground_normal)
	angular_velocity -= wobble * minf(1.0, delta * (1.5 + 3.5 * stats.landing_stability))

	if input.hop and _hop_cooldown <= 0.0:
		_hop_cooldown = 1.1
		linear_velocity += Vector3.UP * 7.2 * stats.jump
		hopped.emit()
	input.hop = false


# --- Air ---------------------------------------------------------------------

func _on_took_off() -> void:
	airtime = 0.0
	_spin = Vector3.ZERO
	is_drifting = false
	# Pedals still held from the ramp don't pitch the car until they are pressed again.
	_throttle_locked_pitch = input.throttle > 0.1
	_brake_locked_pitch = input.brake > 0.1
	# Jump performance turns ramp speed into extra lift.
	if linear_velocity.y > 3.5:
		linear_velocity.y *= clampf(0.5 + stats.jump * 0.5, 0.85, 1.5)
	took_off.emit()


func _fly(delta: float) -> void:
	airtime += delta
	if input.throttle < 0.1:
		_throttle_locked_pitch = false
	if input.brake < 0.1:
		_brake_locked_pitch = false
	var pitch := input.pitch
	if not _throttle_locked_pitch:
		pitch -= input.throttle
	if not _brake_locked_pitch:
		pitch += input.brake
	pitch = clampf(pitch, -1.0, 1.0)

	var local := global_basis.inverse() * angular_velocity
	var control := stats.air_control
	var wants := Vector3(pitch * 4.6, 0.0, 0.0)
	if input.handbrake:
		wants.z = -input.steer * 5.2
	else:
		wants.y = -input.steer * 2.2
	wants *= lerpf(0.75, 1.15, clampf(control / 2.0, 0.0, 1.0))
	var steering := absf(pitch) > 0.15 or absf(input.steer) > 0.15
	if steering:
		local = local.lerp(wants, minf(1.0, delta * 4.5 * control))
	else:
		local *= 1.0 - minf(1.0, delta * 1.6 * control)
	angular_velocity = global_basis * local
	if not steering and airtime > 0.15:
		# Hands off: level out and point the nose along the flight path.
		var flat := linear_velocity
		flat.y *= 0.6
		var to_up := global_basis.y.cross(Vector3.UP)
		if global_basis.y.dot(Vector3.UP) < -0.95:
			to_up = global_basis.z # Exactly upside down has no preferred side, so pick one.
		angular_velocity += to_up * delta * 9.0 * (0.4 + stats.landing_stability * 0.5) * minf(control, 1.6)
		if flat.length() > 6.0 and global_basis.y.y > 0.5:
			angular_velocity += (-global_basis.z).cross(flat.normalized()) * delta * 5.0 * control
	_spin += local * delta
	# A little steering of the flight path itself.
	if not input.handbrake:
		linear_velocity += global_basis.x.slide(Vector3.UP) * input.steer * 3.0 * control * delta
	if is_boosting:
		linear_velocity += -global_basis.z * stats.boost_power * 0.55 * delta


func _on_landed() -> void:
	var impact := maxf(0.0, -_expected_velocity.dot(ground_normal))
	var clean := global_basis.y.dot(ground_normal) > 0.86
	if airtime > 0.35:
		landed.emit(airtime, clean, impact)
		var tricks := _count_tricks()
		if not tricks.is_empty() or airtime > 1.2:
			var points := int(airtime * 60.0)
			points += tricks.get("flip", 0) * 300 + tricks.get("roll", 0) * 350 + tricks.get("spin", 0) * 250
			var count: int = tricks.get("flip", 0) + tricks.get("roll", 0) + tricks.get("spin", 0)
			if count > 1:
				points = int(points * (1.0 + 0.25 * (count - 1)))
			if clean:
				points = int(points * 1.5)
				add_boost(0.4 + 0.35 * count)
			trick_landed.emit(tricks, points, clean)
	airtime = 0.0


func _count_tricks() -> Dictionary:
	var out := {}
	for pair: Array in [["flip", _spin.x], ["spin", _spin.y], ["roll", _spin.z]]:
		var turns := int(floorf(absf(pair[1]) / TAU + 0.18)) # A nearly finished rotation counts.
		if turns > 0:
			out[pair[0]] = turns
	return out


# --- Boost, damage, recovery -------------------------------------------------

func _update_boost(delta: float) -> void:
	is_boosting = input.boost and boost_fuel > 0.0 and control_enabled
	if is_boosting:
		boost_fuel = maxf(0.0, boost_fuel - delta)
	elif grounded:
		add_boost(delta * (0.55 if is_drifting else 0.13))


func add_boost(seconds: float) -> void:
	boost_fuel = clampf(boost_fuel + seconds, 0.0, stats.boost_capacity)


func _detect_crash(delta: float) -> void:
	_crash_cooldown = maxf(0.0, _crash_cooldown - delta)
	if get_contact_count() == 0 or _crash_cooldown > 0.0:
		return
	var change := linear_velocity - _expected_velocity
	# Vertical bumps on landings are the suspension's job, so they count for less.
	var vertical := change.dot(global_basis.y)
	var hit := (change - global_basis.y * vertical).length() + maxf(0.0, absf(vertical) - 9.0) * 0.5
	if hit > CRASH_THRESHOLD:
		_crash_cooldown = 0.6
		take_damage((hit - CRASH_THRESHOLD * 0.6) * 1.9)
		crashed.emit(hit)


func take_damage(amount: float) -> void:
	if health <= 0.0:
		return
	health = maxf(0.0, health - amount / stats.durability)
	if health <= 0.0:
		wrecked.emit()


func repair(amount: float) -> void:
	health = minf(MAX_HEALTH, health + amount)


func _recover_if_flipped(delta: float) -> void:
	var stuck := global_basis.y.y < 0.35 and speed < 5.0 and wheels_on_ground < 3
	_upside_down_time = _upside_down_time + delta if stuck else 0.0
	if _upside_down_time > 1.4:
		_upside_down_time = 0.0
		var heading := -global_basis.z
		heading.y = 0.0
		if heading.length() < 0.1:
			heading = global_basis.y * Vector3(1, 0, 1)
		place(Transform3D(Basis.looking_at(heading.normalized()), global_position + Vector3.UP * 1.2), 0.0)


## Teleports without smearing the interpolated picture.
func place(xform: Transform3D, forward_speed_after := 0.0) -> void:
	global_transform = xform
	linear_velocity = -xform.basis.z * forward_speed_after
	angular_velocity = Vector3.ZERO
	_expected_velocity = linear_velocity
	_crash_cooldown = 0.4
	airtime = 0.0
	_spin = Vector3.ZERO
	reset_physics_interpolation()


## Impulse used by launch pads and the launch station.
func launch(direction: Vector3, launch_speed: float) -> void:
	apply_central_impulse(direction.normalized() * launch_speed * mass)
	_expected_velocity = linear_velocity + direction.normalized() * launch_speed
	_crash_cooldown = 0.5


func speed_mph() -> float:
	return speed * 2.23694
