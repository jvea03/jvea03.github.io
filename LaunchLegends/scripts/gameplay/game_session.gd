class_name GameSession
extends Node3D
## Runs one play session: builds the map, spawns the car, applies the mode's rules and reports results.

enum Phase { READY, RUNNING, ENDING, FINISHED }

const FUEL_BASE := 22.0
const FUEL_PER_CAPACITY := 4.0
const WATER_DEPTH := 0.4

@onready var vehicle: PlayableVehicle = $Vehicle
@onready var camera: CameraRig = $CameraRig
@onready var fx: FxPool = $FxPool
@onready var driver: PlayerDriver = $PlayerDriver
@onready var hud: Hud = $HUD

var map: MapBase
var map_def: MapDef
var mode: ModeDef
var station: LaunchStation
var phase := Phase.READY
## Tests turn this off to run without saving rewards.
var award_rewards := true
var summary := {}

# Run state shown on the HUD.
var time := 0.0
var time_left := 0.0
var fuel := 0.0
var fuel_max := 1.0
var lap := 0
var progress := 0.0
var best_progress := 0.0
var coins := 0
var stunt_score := 0
var checkpoint := 0
var checkpoints_total := 0
var lives_left := 0
var medal_targets := Vector3.ZERO

var _index := 0
var _stats := {}
var _combo := 0
var _combo_time := 0.0
var _coin_pitch := 0.0
var _ending_time := 0.0
var _respawn_lock := 0.0
var _search_time := 0.0
var _clock := 0.0
var _stuck_time := 0.0


func _ready() -> void:
	map_def = Game.map
	mode = Game.mode
	map = (load(map_def.scene_path) as PackedScene).instantiate()
	add_child(map)
	map.build(mode)
	_stats = {"airtime": 0.0, "best_airtime": 0.0, "max_speed": 0.0, "flips": 0, "clean_landings": 0, "crashes": 0, "perfect_launches": 0, "drift_time": 0.0, "secrets": 0, "wrecks": 0}

	var id := Progression.selected_vehicle
	var def := Catalog.vehicle(id)
	vehicle.assemble(def, Progression.stats_for(id), Customization.for_vehicle(def))
	driver.vehicle = vehicle
	vehicle.landed.connect(_on_landed)
	vehicle.trick_landed.connect(_on_trick)
	vehicle.crashed.connect(_on_crashed)
	vehicle.wrecked.connect(_on_wrecked)
	vehicle.hopped.connect(func() -> void: AudioManager.play("hop", 0.7))

	fuel_max = FUEL_BASE + vehicle.stats.boost_capacity * FUEL_PER_CAPACITY
	fuel = fuel_max
	time_left = mode.time_limit
	lives_left = mode.lives
	checkpoints_total = map.checkpoints.size()
	medal_targets = _targets()
	_place_at_start()
	camera.follow(vehicle)
	camera.camera.make_current()
	hud.setup(self)
	AudioManager.play_music(map.music)
	Events.settings_changed.connect(_on_settings_changed)
	if not mode.uses_launch:
		begin()


func _targets() -> Vector3:
	match mode.metric:
		ModeDef.Metric.DISTANCE: return mode.medal_targets * map.finish_distance
		ModeDef.Metric.TIME: return mode.medal_targets * (map.finish_distance / map_def.par_speed)
	return mode.medal_targets


func _place_at_start() -> void:
	var frame := map.course.at(24.0)
	if mode.uses_launch:
		if station == null:
			station = LaunchStation.new()
			add_child(station)
			station.setup(vehicle, frame)
			station.launched.connect(_on_launched)
		else:
			station.reload()
	else:
		vehicle.place(frame.translated(Vector3.UP * 0.3))


func begin() -> void:
	phase = Phase.RUNNING
	vehicle.control_enabled = true
	hud.show_objective(mode.objective)


func _on_launched(_power: float, rating: String, _speed: float) -> void:
	fx.burst("launch", vehicle.global_position)
	if rating == "PERFECT":
		_stats["perfect_launches"] += 1
		vehicle.add_boost(1.0)
		fx.burst("sparkle", vehicle.global_position + Vector3.UP, UIKit.SUN)
	Events.toast.emit("%s LAUNCH" % rating, UIKit.SUN if rating == "PERFECT" else UIKit.CREAM)
	if phase == Phase.READY:
		begin()


# --- Every tick -----------------------------------------------------------------

func _physics_process(delta: float) -> void:
	_clock += delta
	get_tree().call_group("follow_camera", "set_global_position", camera.camera.global_position + Vector3.UP * 14.0)
	if phase == Phase.READY or phase == Phase.FINISHED:
		return
	_respawn_lock = maxf(0.0, _respawn_lock - delta)
	if station and not station.done:
		return # Waiting on the launch pad for the next lap.
	_track_progress(delta)
	_track_pickups()
	_track_stats(delta)
	_check_hazards()
	if phase == Phase.RUNNING:
		time += delta
		_apply_mode_rules(delta)
		if Input.is_action_just_pressed("reset") and vehicle.control_enabled and driver.vehicle == vehicle:
			respawn()
	elif phase == Phase.ENDING:
		_ending_time += delta
		if _ending_time > 1.6:
			_finish()
	if Input.is_action_just_pressed("change_camera"):
		camera.next_view()


func _track_progress(delta: float) -> void:
	var p := vehicle.global_position
	_index = map.course.nearest(p, _index)
	_search_time += delta
	if _search_time > 0.5:
		_search_time = 0.0
		# Shortcuts can skip ahead of the local search window, so look everywhere now and then.
		var all := map.course.nearest(p)
		if all >= 0 and Course._flat(p, map.course.main.points[all]) < 1600.0:
			_index = all
	progress = map.course.main.distances[_index]
	if Course._flat(p, map.course.main.points[_index]) < 70.0 * 70.0:
		best_progress = maxf(best_progress, minf(progress, map.finish_distance))
	while checkpoint < checkpoints_total and best_progress >= map.checkpoints[checkpoint]:
		map.checkpoint_arches[checkpoint].light_up()
		checkpoint += 1
		_stats["checkpoints"] = _stats.get("checkpoints", 0) + 1
		vehicle.repair(20.0)
		vehicle.add_boost(1.0)
		if mode.uses_fuel:
			fuel = minf(fuel_max, fuel + 2.0)
		AudioManager.play("checkpoint", 0.8)
		Events.checkpoint_reached.emit(checkpoint, checkpoints_total)
		Events.toast.emit("Checkpoint %d of %d" % [checkpoint, checkpoints_total], UIKit.SKY)
	if best_progress >= map.finish_distance and phase == Phase.RUNNING:
		_reach_finish()


func _track_pickups() -> void:
	var p := vehicle.global_position + vehicle.global_basis.y * 0.7
	for at in map.collect_coins(p):
		coins += 1
		_coin_pitch = minf(_coin_pitch + 0.04, 0.6)
		AudioManager.play("coin", 0.55, 1.0 + _coin_pitch)
		vehicle.add_boost(0.05)
		fx.burst("coin", at)
		Events.coin_collected.emit(at, coins)
	_coin_pitch = maxf(0.0, _coin_pitch - 0.004)
	for gem in map.secrets:
		if gem.try_collect(p):
			_stats["secrets"] += 1
			fx.burst("sparkle", gem.global_position, Color("ff4fd0"))
			Events.toast.emit("Secret found! +400 coins, +3 parts", Color("ff8ae2"))
	for pad in map.boost_pads:
		if _clock >= pad["ready_at"] and vehicle.grounded and p.distance_squared_to(pad["position"]) < 12.0:
			pad["ready_at"] = _clock + 1.0
			vehicle.launch(pad["direction"], 9.0)
			vehicle.add_boost(0.5)
			AudioManager.play("boost_start", 0.8)
			Events.camera_shake.emit(0.25)


func _track_stats(delta: float) -> void:
	_stats["max_speed"] = maxf(_stats["max_speed"], vehicle.speed)
	if vehicle.is_drifting and vehicle.grounded:
		_stats["drift_time"] += delta
		if mode.metric == ModeDef.Metric.STUNT_SCORE:
			stunt_score += int(ceilf(delta * 60.0))
	# Offer a way out to a player who is pushing against something.
	_stuck_time = _stuck_time + delta if vehicle.speed < 1.5 and vehicle.input.throttle > 0.3 else 0.0
	if _stuck_time > 2.0:
		_stuck_time = -4.0
		Events.toast.emit("Stuck? Press %s" % InputRouter.prompt("reset"), UIKit.SUN)
	if _combo > 0:
		_combo_time -= delta
		if _combo_time <= 0.0:
			_combo = 0


func _check_hazards() -> void:
	var y := vehicle.global_position.y
	if _respawn_lock > 0.0:
		return
	if y < map.water_level - WATER_DEPTH and not vehicle.definition.is_hover:
		fx.burst("splash", vehicle.global_position)
		Events.toast.emit("Splash! Back to the road", UIKit.SKY)
		_lose_life()
		respawn()
	elif mode.metric != ModeDef.Metric.NONE and y < map.course.main.points[_index].y - map.fall_limit:
		Events.toast.emit("Fell off the course", UIKit.CORAL)
		_lose_life()
		respawn()
	elif y < -400.0:
		respawn()


func _apply_mode_rules(delta: float) -> void:
	if mode.time_limit > 0.0:
		var before := ceili(time_left)
		time_left = maxf(0.0, time_left - delta)
		if ceili(time_left) != before and time_left < 5.0:
			AudioManager.play("tick", 0.8)
		if time_left <= 0.0:
			_end("Time's up")
	if mode.uses_fuel:
		fuel = maxf(0.0, fuel - delta * (0.35 + 0.65 * vehicle.input.throttle))
		if fuel <= 0.0:
			vehicle.input.throttle = 0.0
			vehicle.control_enabled = false
			if vehicle.grounded and vehicle.speed < 2.0 or _coast_time(delta) > 6.0:
				_end("Out of fuel")


var _coasting := 0.0

func _coast_time(delta: float) -> float:
	_coasting += delta
	return _coasting


# --- Events ---------------------------------------------------------------------

func _on_landed(airtime: float, clean: bool, impact: float) -> void:
	if phase == Phase.READY:
		return
	_stats["airtime"] += airtime
	_stats["best_airtime"] = maxf(_stats["best_airtime"], airtime)
	AudioManager.play("land", clampf(impact / 16.0, 0.25, 1.0))
	if impact > 5.0:
		var dust := SurfaceTable.dust(vehicle.surface)
		dust.a = 0.6
		fx.burst("land", vehicle.global_position, dust)
	if clean and airtime > 0.8:
		_stats["clean_landings"] += 1


func _on_trick(tricks: Dictionary, points: int, clean: bool) -> void:
	if phase != Phase.RUNNING:
		return
	_combo += 1
	_combo_time = 6.0
	var total := int(points * (1.0 + 0.2 * (_combo - 1)))
	stunt_score += total
	_stats["flips"] += tricks.get("flip", 0) + tricks.get("roll", 0)
	var names: PackedStringArray = []
	for key: String in tricks:
		var count: int = tricks[key]
		var label: String = {"flip": "Flip", "roll": "Barrel roll", "spin": "360 spin"}[key]
		names.append(label if count == 1 else "%dx %s" % [count, label])
	if names.is_empty():
		names.append("Big air")
	var text := " + ".join(names) + "  +%d" % total
	if _combo > 1:
		text += "  x%.1f" % (1.0 + 0.2 * (_combo - 1))
	Events.toast.emit(text, UIKit.LIME if clean else UIKit.CREAM)
	if not tricks.is_empty():
		AudioManager.play("trick", 0.8, 1.0 + 0.06 * mini(_combo, 8))


func _on_crashed(severity: float) -> void:
	_stats["crashes"] += 1
	_combo = 0
	AudioManager.play("crash_big" if severity > 13.0 else "crash_small", clampf(severity / 18.0, 0.4, 1.0), randf_range(0.92, 1.08))
	fx.burst("crash", vehicle.global_position + Vector3.UP * 0.6)


func _on_wrecked() -> void:
	if phase != Phase.RUNNING:
		return
	_stats["wrecks"] += 1
	fx.burst("crash", vehicle.global_position + Vector3.UP)
	fx.burst("land", vehicle.global_position, Color(0.2, 0.2, 0.22, 0.8))
	AudioManager.play("crash_big")
	Events.toast.emit("Wrecked!", UIKit.CORAL)
	_lose_life()
	respawn.call_deferred()


func _lose_life() -> void:
	if mode.lives > 0 and phase == Phase.RUNNING:
		lives_left -= 1
		if lives_left <= 0:
			_end("Out of lives")


## Puts the car back on the nearest safe road behind it, rolling, so it can take the next jump.
func respawn() -> void:
	if phase == Phase.FINISHED or _respawn_lock > 0.0:
		return
	_respawn_lock = 0.8
	var d := map.course.respawn_distance(best_progress if progress > best_progress else progress)
	if vehicle.health <= 0.0:
		vehicle.health = 65.0
	var spot := _clear_spot(d)
	vehicle.place(spot, 14.0)
	vehicle.add_boost(0.8)
	_index = map.course.nearest(spot.origin)
	camera.snap()


## The first place at or behind `d` with open road ahead, so a reset never faces an obstacle.
func _clear_spot(d: float) -> Transform3D:
	var space := get_world_3d().direct_space_state
	var shape := BoxShape3D.new()
	shape.size = Vector3(vehicle.definition.hull_size.x + 0.8, 1.0, 6.0)
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = shape
	query.collision_mask = ArcadeVehicle.LAYER_WORLD
	for back in 8:
		var at := map.course.respawn_distance(maxf(12.0, d - back * 6.0))
		var side: float = map.course.sample(at).width * 0.27
		for lateral: float in [0.0, side, -side]:
			var clear := true
			for ahead in 5:
				query.transform = map.course.at(minf(at + ahead * 6.0, map.course.length), lateral, 1.7)
				if not space.intersect_shape(query, 1).is_empty():
					clear = false
					break
			if clear:
				return map.course.at(at, lateral, 0.4)
	return map.course.at(d, 0.0, 0.4)


func _reach_finish() -> void:
	map.checkpoint_arches[-1].light_up()
	fx.burst("sparkle", vehicle.global_position + Vector3.UP * 2.0, UIKit.SUN)
	if mode.ends_at_finish:
		AudioManager.play("finish")
		_stats["finished"] = true
		_end("Finish!")
	elif mode.metric == ModeDef.Metric.NONE:
		Events.toast.emit("You reached the end of the course", UIKit.SUN)
		best_progress = 0.0
		map.finish_distance = INF # Free roam reports it once, then stays out of the way.
	else:
		_next_lap()


## Endless modes send the car back to the launcher with a refill that shrinks every lap.
func _next_lap() -> void:
	lap += 1
	_stats["finished"] = true
	AudioManager.play("finish", 0.8)
	Events.toast.emit("Lap %d" % (lap + 1), UIKit.SUN)
	fuel = minf(fuel_max, fuel + fuel_max * maxf(0.10, 0.50 - 0.12 * lap))
	best_progress = 0.0
	progress = 0.0
	checkpoint = 0
	_index = 0
	for i in map.checkpoint_arches.size():
		map.checkpoint_arches[i].reset(i == map.checkpoint_arches.size() - 1)
	map.restore_coins()
	_place_at_start()
	camera.snap()


func distance() -> float:
	return lap * (map.finish_distance if lap > 0 else 0.0) + (best_progress if best_progress > 24.0 else 24.0) - 24.0


func metric_value() -> float:
	match mode.metric:
		ModeDef.Metric.DISTANCE: return distance()
		ModeDef.Metric.TIME: return time
		ModeDef.Metric.STUNT_SCORE: return stunt_score
		ModeDef.Metric.COINS: return coins
	return 0.0


# --- Ending ---------------------------------------------------------------------

func _end(reason: String) -> void:
	if phase != Phase.RUNNING:
		return
	phase = Phase.ENDING
	_ending_time = 0.0
	vehicle.control_enabled = false
	hud.show_banner(reason)
	if reason != "Finish!":
		AudioManager.play("fail" if reason == "Out of lives" else "finish", 0.8)


## Ends the run from the pause menu and pays out what was earned so far.
func end_early() -> void:
	if phase == Phase.READY:
		Game.goto(Game.LEVEL_SELECT)
		return
	if phase == Phase.RUNNING or phase == Phase.ENDING:
		_finish()


func results() -> Dictionary:
	var out := _stats.duplicate()
	out.merge({
		"distance": distance(), "time": time, "coins": coins, "stunt_score": stunt_score,
		"checkpoints": _stats.get("checkpoints", 0), "finished": _stats.get("finished", false),
		"max_speed_mph": _stats["max_speed"] * 2.23694, "metric_value": metric_value(), "medal_targets": medal_targets,
		"runs": 1, "laps": lap,
		"clean_finish": 1 if _stats.get("finished", false) and _stats["crashes"] == 0 else 0,
	}, true)
	return out


func _finish() -> void:
	phase = Phase.FINISHED
	vehicle.control_enabled = false
	Toasts.clear()
	if award_rewards:
		Toasts.muted = true
		summary = Progression.process_run(results(), map_def, mode)
		Toasts.muted = false
	else:
		summary = results()
	Events.run_finished.emit(summary)
	if award_rewards:
		hud.show_results(summary)


func _on_settings_changed() -> void:
	if map and map.environment:
		SettingsManager.apply_to_world(map.environment, map.sun)
