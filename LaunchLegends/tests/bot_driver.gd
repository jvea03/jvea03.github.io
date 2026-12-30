class_name BotDriver
extends Node
## Drives a GameSession like a careful player. Tests use it to prove that courses can be finished.

var session: GameSession
## Seconds to hold the launch before letting go. 0.98 lands in the perfect zone.
var launch_hold := 0.98
var use_boost := true
var respawns := 0
## Follow this branch instead of the main line when set.
var route: Course.Route

var _held := 0.0
var _stuck := 0.0
var _best := 0.0
var _since_best := 0.0
var _lap := 0
var _ray := PhysicsRayQueryParameters3D.new()


func attach(game: GameSession) -> void:
	session = game
	session.driver.vehicle = null
	process_physics_priority = -10
	if session.station:
		session.station.use_bot = true


func _physics_process(delta: float) -> void:
	if session == null:
		return
	var v := session.vehicle
	if session.station and not session.station.done:
		_held += delta
		# Release on the first tick inside the perfect zone.
		session.station.bot_hold = not (session.station.power >= 0.88 and _held > 0.3)
		return
	_held = 0.0
	if not v.control_enabled:
		return
	var course := session.map.course
	var look := 10.0 + v.speed * 0.55
	var target := course.at(minf(session.progress + look, course.length)).origin
	if route == null:
		target = _avoid(target, course.sample(minf(session.progress + look, course.length)))
	if route:
		for i in route.size():
			if route.distances[i] >= session.progress + look:
				target = route.points[i]
				break
	var local := v.global_transform.affine_inverse() * target
	var i := v.input
	i.clear()
	i.steer = clampf(atan2(local.x, -local.z) * 2.6, -1.0, 1.0)
	if not v.grounded:
		i.steer = clampf(i.steer, -0.4, 0.4)
	# Slow down for bends the tires can't hold.
	var a := course.sample(session.progress + 8.0).right as Vector3
	var b := course.sample(minf(session.progress + 8.0 + v.speed * 0.9, course.length)).right as Vector3
	var bend := absf(a.signed_angle_to(b, Vector3.UP)) / maxf(v.speed * 0.9, 6.0)
	var safe := sqrt(v.stats.traction * v.surface_grip() * 0.8 / maxf(bend, 0.0005))
	i.throttle = 1.0 if v.speed < safe else 0.0
	i.brake = clampf((v.speed - safe * 1.1) * 0.2, 0.0, 1.0) if v.grounded else 0.0
	if not v.grounded:
		i.throttle = 1.0
	for r in course.ramp_starts:
		if use_boost and session.progress > r - 45.0 and session.progress < r + 14.0:
			i.boost = true
	# Reset when stopped, or when no ground has been gained for a while.
	if session.progress > _best or session.lap != _lap:
		_best = session.progress
		_lap = session.lap
		_since_best = 0.0
	_since_best += delta
	_stuck = _stuck + delta if v.speed < 2.0 else 0.0
	if _stuck > 2.0 or _since_best > 7.0:
		_stuck = 0.0
		_since_best = 0.0
		_best = 0.0
		respawns += 1
		session.respawn()


## Picks the clear line closest to the centre of the road.
func _avoid(target: Vector3, s: Dictionary) -> Vector3:
	var v := session.vehicle
	var space := v.get_world_3d().direct_space_state
	var room: float = s.width * 0.5 - 1.8
	var here := (v.global_position - (session.map.course.main.points[session._index])).dot(s.right)
	var best := target
	var best_cost := INF
	for k in 9:
		var lateral := lerpf(-room, room, k / 8.0)
		var to: Vector3 = target + s.right * lateral + Vector3.UP * 1.1
		var cost := absf(lateral) * 0.25 + absf(lateral - here) * 0.6
		for side: float in [-1.0, 0.0, 1.0]:
			_ray.from = v.global_position + Vector3.UP * 1.1 + v.global_basis.x * side * v.definition.hull_size.x * 0.6
			_ray.to = to + s.right * side * v.definition.hull_size.x * 0.6
			_ray.collision_mask = ArcadeVehicle.LAYER_WORLD
			var hit := space.intersect_ray(_ray)
			if not hit.is_empty() and (hit.normal as Vector3).y < 0.5:
				cost += 40.0 - _ray.from.distance_to(hit.position) * 0.4
		if cost < best_cost:
			best_cost = cost
			best = to - Vector3.UP * 1.1
	return best
