extends Node
## Headless test suite.
##   godot --headless --fixed-fps 60 --path . res://tests/test_runner.tscn
## Options after "--":  quick        skip the full-course drives
##                      signature    print where a scripted drive ends, to compare frame rates

const TEST_SAVE := "user://test_save.json"

var passed := 0
var failed := 0
var _section := ""


func _ready() -> void:
	# Never touch the real save.
	SaveManager.path = TEST_SAVE
	_fresh_save()
	var args := OS.get_cmdline_user_args()
	if "signature" in args:
		await _signature()
		get_tree().quit()
		return
	await _run("Definitions", _test_definitions)
	await _run("Save system", _test_saves)
	await _run("Economy and unlocks", _test_economy)
	await _run("Upgrades change stats", _test_upgrades)
	await _run("Challenges and rewards", _test_progression)
	await _run("Driving physics", _test_driving)
	await _run("Air control and recovery", _test_air)
	await _run("Launching", _test_launch)
	await _run("Input devices", _test_input)
	await _run("Menus and buttons", _test_buttons)
	await _run("Map contents", _test_maps)
	if "quick" not in args:
		await _run("Every course can be finished", _test_courses)
		await _run("Every shortcut can be driven", _test_branches)
		await _run("Every mode ends and pays out", _test_modes)
	for suffix: String in ["", ".bak", ".tmp", ".corrupt"]:
		if FileAccess.file_exists(TEST_SAVE + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(TEST_SAVE + suffix))
	print("\n%d checks passed, %d failed" % [passed, failed])
	get_tree().quit(1 if failed else 0)


func _run(title: String, test: Callable) -> void:
	_section = title
	print("\n", title)
	@warning_ignore("redundant_await")
	await test.call()


func check(ok: bool, what: String) -> void:
	if ok:
		passed += 1
		print("  ok    ", what)
	else:
		failed += 1
		printerr("  FAIL  ", _section, ": ", what)


func _fresh_save() -> void:
	SaveManager.data = SaveManager.default_data()
	Progression.refresh_daily()


func _ticks(count: int) -> void:
	for i in count:
		await get_tree().physics_frame


# --- Data and progression --------------------------------------------------------

func _test_definitions() -> void:
	check(Catalog.vehicles.size() == 10, "10 vehicles load")
	check(Catalog.upgrades.size() == 10, "10 upgrade categories load")
	check(Catalog.maps.size() == 6, "6 maps load")
	check(Catalog.modes.size() == 6, "6 modes load")
	var signatures := {}
	for v in Catalog.vehicles:
		signatures["%s %s %s %s %s" % [v.mass, v.top_speed, v.acceleration, v.handling, v.traction]] = true
	check(signatures.size() == 10, "every vehicle has its own performance numbers")
	check(Catalog.vehicles.all(func(v: VehicleDef) -> bool: return v.body_sections.size() >= 4), "every vehicle has a body")
	check(Catalog.challenges.all(func(c: ChallengeDef) -> bool: return c.target > 0 and c.stat != &""), "every challenge has a stat and a target")


func _test_saves() -> void:
	_fresh_save()
	SaveManager.data["coins"] = 4321
	SaveManager.data["upgrades"] = {"go_kart": {"engine": 3}}
	SaveManager.data["settings"]["steer_sensitivity"] = 1.4
	check(SaveManager.save_game(), "save writes")
	SaveManager.data = {}
	SaveManager.load_game()
	check(Progression.coins == 4321, "coins survive a restart")
	check(Progression.upgrade_level(&"go_kart", &"engine") == 3, "upgrades survive a restart")
	check(is_equal_approx(SaveManager.setting("steer_sensitivity"), 1.4), "settings survive a restart")
	SaveManager.save_game()
	var file := FileAccess.open(TEST_SAVE, FileAccess.WRITE)
	file.store_string("{ \"version\": 2, \"coins\": 99")
	file.close()
	SaveManager.load_game()
	check(SaveManager.last_load_status == "recovered" and Progression.coins == 4321, "a truncated save is restored from backup")
	for suffix: String in ["", ".bak"]:
		file = FileAccess.open(TEST_SAVE + suffix, FileAccess.WRITE)
		file.store_string("not json")
		file.close()
	SaveManager.load_game()
	check(SaveManager.last_load_status == "reset" and Progression.owns(&"go_kart"), "two unreadable copies fall back to a new game")
	check(FileAccess.file_exists(TEST_SAVE + ".corrupt"), "the damaged file is kept")
	file = FileAccess.open(TEST_SAVE, FileAccess.WRITE)
	file.store_string(JSON.stringify({"version": 1, "coins": 77, "materials": 5, "records": {"backyard": 812.0}}))
	file.close()
	SaveManager.load_game()
	check(Progression.parts == 5 and Progression.record(&"backyard", &"distance") == 812.0, "a version 1 save is migrated")
	file = FileAccess.open(TEST_SAVE, FileAccess.WRITE)
	file.store_string(JSON.stringify({"version": 2, "coins": "lots", "owned_vehicles": ["ghost", 4], "selected_vehicle": "ghost", "upgrades": {"go_kart": 7}}))
	file.close()
	SaveManager.load_game()
	check(Progression.coins == 500 and Progression.selected_vehicle == &"go_kart" and SaveManager.data["upgrades"].is_empty(), "wrong value types are repaired")
	_fresh_save()


func _test_economy() -> void:
	_fresh_save()
	check(not Progression.purchase_vehicle(&"compact"), "can't buy below the level requirement")
	SaveManager.data["level"] = 2
	SaveManager.data["coins"] = 1499
	check(not Progression.purchase_vehicle(&"compact"), "can't buy without enough coins")
	SaveManager.data["coins"] = 1600
	check(Progression.purchase_vehicle(&"compact") and Progression.coins == 100, "buying a vehicle takes its price")
	check(Progression.selected_vehicle == &"compact", "a new vehicle is selected")
	check(Progression.select_vehicle(&"go_kart") and not Progression.select_vehicle(&"hover"), "only owned vehicles can be selected")
	SaveManager.data["coins"] = 5000
	var price := Catalog.upgrade(&"engine").coin_cost(1, Catalog.vehicle(&"go_kart"))
	check(Progression.purchase_upgrade(&"go_kart", &"engine") and Progression.coins == 5000 - price, "buying an upgrade takes its price")
	check(Progression.upgrade_level(&"compact", &"engine") == 1, "each vehicle keeps its own upgrades")
	var def := Catalog.upgrade(&"engine")
	var car := Catalog.vehicle(&"go_kart")
	check(def.coin_cost(1, car) < def.coin_cost(2, car) and def.coin_cost(2, car) < def.coin_cost(3, car) and def.coin_cost(3, car) < def.coin_cost(4, car), "prices rise with each level")
	SaveManager.data["coins"] = 99999
	Progression.purchase_upgrade(&"go_kart", &"engine")
	check(Progression.upgrade_blocker(&"go_kart", &"engine").begins_with("Reach level"), "level 4 upgrades need a higher player level")
	SaveManager.data["level"] = 7
	check(Progression.upgrade_blocker(&"go_kart", &"engine") == "Need 2 parts", "level 4 upgrades need parts")
	SaveManager.data["parts"] = 6
	Progression.purchase_upgrade(&"go_kart", &"engine")
	Progression.purchase_upgrade(&"go_kart", &"engine")
	check(Progression.upgrade_level(&"go_kart", &"engine") == 5 and not Progression.purchase_upgrade(&"go_kart", &"engine"), "upgrades stop at level 5")
	_fresh_save()
	Progression.add_xp(Progression.xp_to_next(1))
	check(Progression.level == 2 and Progression.is_map_unlocked(&"house"), "leveling up unlocks maps")


func _test_upgrades() -> void:
	var watched := {
		"engine": [&"acceleration", &"top_speed", &"launch_power"], "turbo": [&"boost_power", &"boost_capacity", &"launch_power"], "suspension": [&"landing_stability", &"suspension_damping"],
		"tires": [&"traction", &"offroad"], "transmission": [&"acceleration"], "weight": [&"acceleration", &"jump", &"launch_power"], "fuel": [&"boost_capacity"],
		"aero": [&"air_control"], "brakes": [&"braking"], "durability": [&"durability"]}
	for v in Catalog.vehicles:
		var base := VehicleStats.compute(v, {})
		var ok := true
		for id: String in watched:
			var better := VehicleStats.compute(v, {id: 5})
			for key: StringName in watched[id]:
				ok = ok and (float(better.get(key)) > float(base.get(key)) or (key == &"offroad" and base.offroad >= 1.0))
		ok = ok and VehicleStats.compute(v, {"weight": 5}).mass < base.mass
		check(ok, "all 10 upgrades improve the %s" % v.display_name)


func _test_progression() -> void:
	_fresh_save()
	Progression.today_override = "2030-01-01"
	SaveManager.data["daily"] = {"date": "", "items": []}
	var first := Progression.daily_items().duplicate(true)
	SaveManager.data["daily"] = {"date": "", "items": []}
	check(first.size() == 3 and JSON.stringify(first) == JSON.stringify(Progression.daily_items()), "a date always gives the same three challenges")
	Progression.today_override = "2030-01-02"
	Progression.refresh_daily()
	check(SaveManager.data["daily"]["date"] == "2030-01-02", "challenges change with the date")
	SaveManager.data["daily"]["items"] = [{"id": "travel_1000", "progress": 0.0, "done": false}]
	var results := {"distance": 1200.0, "airtime": 10.0, "best_airtime": 3.0, "stunt_score": 900, "clean_landings": 2, "coins": 30, "checkpoints": 4, "finished": false,
		"metric_value": 1200.0, "medal_targets": Vector3(900, 1800, 3000), "flips": 1, "perfect_launches": 1, "drift_time": 2.0, "max_speed_mph": 88.0, "time": 50.0}
	var before := Progression.coins
	var summary := Progression.process_run(results, Catalog.map(&"backyard"), Catalog.mode(&"distance"))
	check(summary["medal"] == 1 and summary["new_record"], "a run earns its medal and record")
	check(summary["challenges_done"].size() == 1, "a run completes a matching challenge")
	check(Progression.coins >= before + int(summary["coins_earned"]), "the coins shown are the coins paid")
	check(summary["xp_earned"] > 0, "a run earns XP")
	check(Progression.has_achievement(&"first_run"), "the first run earns an achievement")
	summary = Progression.process_run(results, Catalog.map(&"backyard"), Catalog.mode(&"distance"))
	check(not summary["new_record"], "matching a record is not a new record")
	check(Progression.collect_secret(&"backyard", 0) and not Progression.collect_secret(&"backyard", 0), "a secret pays once")
	Progression.today_override = ""
	_fresh_save()


# --- Physics ---------------------------------------------------------------------

## A big flat floor with one car on it.
func _flat_world(id: StringName, upgrades := {}, surface := "road") -> Array:
	var world := Node3D.new()
	add_child(world)
	var floor_body := StaticBody3D.new()
	floor_body.collision_layer = ArcadeVehicle.LAYER_WORLD
	floor_body.set_meta("surface", surface)
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	(shape.shape as BoxShape3D).size = Vector3(4000, 4, 4000)
	shape.position.y = -2.0
	floor_body.add_child(shape)
	world.add_child(floor_body)
	var car: PlayableVehicle = (load("res://scenes/vehicles/vehicle.tscn") as PackedScene).instantiate()
	world.add_child(car)
	var def := Catalog.vehicle(id)
	car.assemble(def, VehicleStats.compute(def, upgrades), Customization.defaults(def))
	car.place(Transform3D(Basis.IDENTITY, Vector3(0, 0.3, 0)))
	await _ticks(50)
	return [world, car]


func _speed_after(id: StringName, seconds: float, upgrades := {}, surface := "road", boost := false) -> float:
	var setup: Array = await _flat_world(id, upgrades, surface)
	var car: PlayableVehicle = setup[1]
	for i in int(seconds * 60):
		car.input.throttle = 1.0
		car.input.boost = boost
		await get_tree().physics_frame
	var out := car.forward_speed
	setup[0].queue_free()
	return out


func _test_driving() -> void:
	var resting := true
	var speeds := {}
	for def in Catalog.vehicles:
		var setup: Array = await _flat_world(def.id)
		var car: PlayableVehicle = setup[1]
		resting = resting and car.grounded and absf(car.global_position.y) < 0.25 and car.speed < 0.4
		for i in 150:
			car.input.throttle = 1.0
			await get_tree().physics_frame
		speeds[def.id] = car.forward_speed
		setup[0].queue_free()
	check(resting, "all vehicles settle level on their suspension")
	check(speeds.values().all(func(s: float) -> bool: return s > 8.0), "all vehicles accelerate")
	check(speeds[&"supercar"] > speeds[&"sports_car"] and speeds[&"sports_car"] > speeds[&"compact"], "faster cars are faster")
	check(speeds[&"monster_truck"] < speeds[&"rally_car"], "bigger is not automatically faster")

	var stock := await _speed_after(&"compact", 3.0)
	check(await _speed_after(&"compact", 3.0, {"engine": 5}) > stock * 1.06, "an engine upgrade makes the car faster on the road")
	check(await _speed_after(&"compact", 3.0, {"transmission": 5}) > stock * 1.04, "a transmission upgrade makes the car faster on the road")
	check(await _speed_after(&"compact", 1.5, {}, "road", true) > await _speed_after(&"compact", 1.5) * 1.3, "boost adds speed")
	check(await _speed_after(&"compact", 1.5, {"turbo": 5}, "road", true) > await _speed_after(&"compact", 1.5, {}, "road", true) * 1.05, "a turbo upgrade makes boost stronger")

	var setup: Array = await _flat_world(&"rally_car")
	var car: PlayableVehicle = setup[1]
	for i in 120:
		car.input.throttle = 1.0
		await get_tree().physics_frame
	var heading := car.global_rotation.y
	for i in 40:
		car.input.throttle = 1.0
		car.input.steer = 1.0
		await get_tree().physics_frame
	check(angle_difference(heading, car.global_rotation.y) < -0.3, "steering right turns right")
	car.input.clear()
	for i in 30:
		car.input.throttle = 1.0
		car.input.steer = -1.0
		car.input.handbrake = true
		await get_tree().physics_frame
	check(car.is_drifting, "the handbrake starts a drift")
	car.input.clear()
	for i in 200:
		car.input.brake = 1.0
		await get_tree().physics_frame
	check(car.forward_speed < -3.0, "braking stops the car, then reverses")
	car.input.clear()
	await _ticks(90)
	car.input.hop = true
	await _ticks(12)
	check(car.global_position.y > 0.6, "hop leaves the ground")
	setup[0].queue_free()

	var grips := {}
	for pair: Array in [["road", &"sports_car"], ["ice", &"sports_car"], ["sand", &"sports_car"], ["sand", &"buggy"], ["road", &"buggy"]]:
		grips["%s %s" % pair] = await _cornering(pair[1], pair[0])
	check(grips["ice sports_car"] < grips["road sports_car"] * 0.5, "ice is slippery")
	check(grips["sand sports_car"] / grips["road sports_car"] < grips["sand buggy"] / grips["road buggy"], "the buggy keeps more of its grip on sand than the sports car")
	check(await _cornering(&"compact", "road", {"tires": 5}) > await _cornering(&"compact", "road") * 1.1, "a tire upgrade corners harder")
	check(await _stopping(&"compact", {"brakes": 5}) < await _stopping(&"compact", {}) * 0.85, "a brake upgrade stops shorter")


## Radians turned in 0.7 s of full lock from a fixed speed.
func _cornering(id: StringName, surface: String, upgrades := {}) -> float:
	var setup: Array = await _flat_world(id, upgrades, surface)
	var car: PlayableVehicle = setup[1]
	car.place(Transform3D(Basis.IDENTITY, Vector3(0, 0.05, 0)), 26.0)
	await _ticks(5)
	var before := Vector2(car.linear_velocity.x, car.linear_velocity.z)
	for i in 42:
		car.input.steer = 1.0
		await get_tree().physics_frame
	var turned := absf(before.angle_to(Vector2(car.linear_velocity.x, car.linear_velocity.z)))
	setup[0].queue_free()
	return turned


func _stopping(id: StringName, upgrades: Dictionary) -> float:
	var setup: Array = await _flat_world(id, upgrades)
	var car: PlayableVehicle = setup[1]
	car.place(Transform3D(Basis.IDENTITY, Vector3(0, 0.05, 0)), 30.0)
	await _ticks(3)
	var from := car.global_position
	for i in 300:
		car.input.brake = 1.0
		await get_tree().physics_frame
		if car.forward_speed < 1.0:
			break
	var out := from.distance_to(car.global_position)
	setup[0].queue_free()
	return out


func _test_air() -> void:
	var setup: Array = await _flat_world(&"buggy")
	var car: PlayableVehicle = setup[1]
	var tricks := {}
	car.trick_landed.connect(func(found: Dictionary, points: int, _clean: bool) -> void:
		tricks.merge(found, true)
		tricks["points"] = points)
	car.place(Transform3D(Basis.IDENTITY, Vector3(0, 28, 0)), 15.0)
	car.linear_velocity.y = 8.0
	var turned := 0.0
	for i in 240:
		if car.airtime > 0.0 and turned < TAU * 0.96:
			car.input.pitch = 1.0
			turned += car.angular_velocity.length() / 60.0
		else:
			car.input.pitch = 0.0
		await get_tree().physics_frame
	check(tricks.get("flip", 0) >= 1 and tricks.get("points", 0) > 300, "a full rotation lands as a flip")
	check(car.global_basis.y.y > 0.8, "the car lands and stays upright")
	car.place(Transform3D(Basis(Vector3.BACK, PI), Vector3(0, 1.2, 0)))
	await _ticks(320)
	check(car.global_basis.y.y > 0.8 and car.grounded, "a flipped car rights itself")
	var hits := [0]
	car.crashed.connect(func(_s: float) -> void: hits[0] += 1)
	var wall := StaticBody3D.new()
	wall.collision_layer = ArcadeVehicle.LAYER_WORLD
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	(shape.shape as BoxShape3D).size = Vector3(60, 20, 2)
	wall.add_child(shape)
	wall.position = Vector3(500, 0, -40)
	setup[0].add_child(wall)
	car.place(Transform3D(Basis.IDENTITY, Vector3(500, 0.05, 0)), 32.0)
	await _ticks(120)
	check(hits[0] >= 1 and car.health < 100.0, "hitting a wall is a crash and does damage")
	var weak := 100.0 - car.health
	car.setup(car.definition, VehicleStats.compute(car.definition, {"durability": 5}))
	car.health = 100.0
	car.place(Transform3D(Basis.IDENTITY, Vector3(500, 0.05, 0)), 32.0)
	await _ticks(120)
	check(100.0 - car.health < weak * 0.8, "a durability upgrade reduces damage")
	setup[0].queue_free()


func _test_launch() -> void:
	check(LaunchStation.rate(0.90)[1] == "PERFECT" and LaunchStation.rate(0.99)[1] == "GREAT" and LaunchStation.rate(0.2)[1] == "WEAK", "timing decides the launch rating")
	var def := Catalog.vehicle(&"go_kart")
	var stock := VehicleStats.compute(def, {})
	check(LaunchStation.launch_speed(1.0, stock) > LaunchStation.launch_speed(0.5, stock) * 1.3, "a perfect launch is much faster than a weak one")
	check(LaunchStation.launch_speed(1.0, VehicleStats.compute(def, {"engine": 5, "turbo": 5, "weight": 5})) > LaunchStation.launch_speed(1.0, stock) * 1.15, "upgrades launch faster")


# --- Input and UI ------------------------------------------------------------------

func _test_input() -> void:
	for action: String in ["accelerate", "brake", "steer_left", "steer_right", "handbrake", "boost", "reset", "pause"]:
		var events := InputMap.action_get_events(action)
		var has_key := events.any(func(e: InputEvent) -> bool: return e is InputEventKey)
		var has_pad := events.any(func(e: InputEvent) -> bool: return e is InputEventJoypadButton or e is InputEventJoypadMotion)
		check(has_key and has_pad, "%s works on keyboard and controller" % action)
	SaveManager.data["settings"]["touch_controls"] = 0
	var motion := InputEventJoypadMotion.new()
	motion.axis = JOY_AXIS_TRIGGER_RIGHT
	motion.axis_value = 0.8
	Input.parse_input_event(motion)
	Input.flush_buffered_events()
	check(InputRouter.device == InputRouter.Device.GAMEPAD and not InputRouter.show_touch_controls(), "a controller is detected and hides touch controls")
	check(Input.get_action_strength("accelerate") > 0.6, "the right trigger is analog")
	motion = motion.duplicate()
	motion.axis_value = 0.0
	Input.parse_input_event(motion)

	var layer := CanvasLayer.new()
	add_child(layer)
	var pads := TouchControls.new()
	layer.add_child(pads)
	await get_tree().process_frame
	_touch(1, pads._pads["gas"]["center"], true)
	_touch(2, pads._pads["left"]["center"], true)
	_touch(3, pads._pads["boost"]["center"], true)
	check(InputRouter.device == InputRouter.Device.TOUCH and InputRouter.show_touch_controls(), "a touch is detected and shows touch controls")
	check(Input.is_action_pressed("accelerate") and Input.is_action_pressed("steer_left") and Input.is_action_pressed("boost"), "three fingers press three controls at once")
	_touch(2, Vector2.ZERO, false)
	check(not Input.is_action_pressed("steer_left") and Input.is_action_pressed("accelerate"), "lifting one finger releases only its control")
	pads.release_all()
	check(not Input.is_action_pressed("accelerate"), "pausing releases every control")
	SaveManager.data["settings"]["touch_steering"] = 1
	pads._layout()
	_touch(4, pads._steer_center + Vector2(pads._steer_radius * 0.5, 0), true)
	var half := Input.get_action_strength("steer_right")
	check(half > 0.2 and half < 0.8, "the thumb stick steers in proportion")
	_touch(4, Vector2.ZERO, false)
	check(Input.get_action_strength("steer_right") == 0.0, "the thumb stick centres on release")
	layer.queue_free()
	var key := InputEventKey.new()
	key.physical_keycode = KEY_W
	key.pressed = true
	Input.parse_input_event(key)
	Input.flush_buffered_events()
	check(InputRouter.device == InputRouter.Device.KEYBOARD, "a key press switches back to keyboard")
	key = key.duplicate()
	key.pressed = false
	Input.parse_input_event(key)
	_fresh_save()


func _touch(finger: int, at: Vector2, down: bool) -> void:
	var event := InputEventScreenTouch.new()
	event.index = finger
	event.position = get_viewport().get_final_transform() * at
	event.pressed = down
	Input.parse_input_event(event)
	Input.flush_buffered_events()


func _test_buttons() -> void:
	SaveManager.data["level"] = 20
	SaveManager.data["coins"] = 500000
	SaveManager.data["parts"] = 99
	for path: String in [Game.MAIN_MENU, Game.GARAGE, Game.LEVEL_SELECT, Game.CHALLENGES, Game.SETTINGS]:
		var tabs: Array = ["vehicles", "upgrades", "customize"] if path == Game.GARAGE else [""]
		for tab: String in tabs:
			Game.garage_tab = tab
			var screen: Node = (load(path) as PackedScene).instantiate()
			add_child(screen)
			await get_tree().process_frame
			var buttons := screen.find_children("*", "Button", true, false)
			# Each button carries its click sound plus at least one real action.
			var dead := buttons.filter(func(b: Button) -> bool: return b.pressed.get_connections().size() < 2)
			check(buttons.size() > 0 and dead.is_empty(), "%s %s: all %d buttons do something" % [path.get_file().get_basename(), tab, buttons.size()])
			screen.queue_free()
			await get_tree().process_frame

	Game.garage_tab = "vehicles"
	var garage: Garage = (load(Game.GARAGE) as PackedScene).instantiate()
	add_child(garage)
	await get_tree().process_frame
	garage.view(Catalog.vehicle(&"hover"))
	garage._holder.get_child(0)._refresh()
	garage._holder.get_child(0)._action.pressed.emit()
	check(Progression.owns(&"hover"), "the garage's Buy button buys")
	garage.open_tab("upgrades")
	await get_tree().process_frame
	for b: Button in garage._holder.find_children("*", "Button", true, false):
		if b.has_meta("upgrade") and b.get_meta("upgrade") == &"turbo":
			b.pressed.emit()
			break
	check(Progression.upgrade_level(&"hover", &"turbo") == 2, "the shop's upgrade button upgrades")
	garage.open_tab("customize")
	await get_tree().process_frame
	var menu: Node = garage._holder.get_child(0)
	menu._look["stripe"] = 2
	menu._apply()
	menu._save_preset(0)
	menu._look["stripe"] = 0
	menu._apply()
	menu._load_preset(0)
	check(int(Customization.for_vehicle(Catalog.vehicle(&"hover"))["stripe"]) == 2, "looks and presets save and load")
	garage.queue_free()
	await get_tree().process_frame
	var errors := 0
	for def in Catalog.vehicles:
		for key: String in Customization.OPTIONS:
			for i: int in Customization.OPTIONS[key].size():
				var look := Customization.defaults(def)
				look[key] = i
				var visual := VehicleVisual.new()
				add_child(visual)
				visual.build(def, look)
				if visual.chassis.get_child_count() == 0:
					errors += 1
				visual.free()
	check(errors == 0, "every custom part builds on every vehicle")
	_fresh_save()


# --- Maps and full runs ------------------------------------------------------------

func _start(map_id: StringName, mode_id: StringName, vehicle_id: StringName, level := 1) -> GameSession:
	if String(vehicle_id) not in SaveManager.data["owned_vehicles"]:
		SaveManager.data["owned_vehicles"].append(String(vehicle_id))
	SaveManager.data["selected_vehicle"] = String(vehicle_id)
	var upgrades := {}
	for def in Catalog.upgrades:
		upgrades[String(def.id)] = level
	SaveManager.data["upgrades"][String(vehicle_id)] = upgrades
	Game.map = Catalog.map(map_id)
	Game.mode = Catalog.mode(mode_id)
	var session: GameSession = (load(Game.GAMEPLAY) as PackedScene).instantiate()
	add_child(session)
	return session


func _test_maps() -> void:
	for def in Catalog.maps:
		var s := _start(def.id, &"free_roam", &"go_kart")
		check(s.map.checkpoints.size() >= 5 and s.map.coin_total >= 100 and s.map.secrets.size() == 3 and s.map.course.branches.size() >= 2 and s.map.boost_pads.size() >= 3,
			"%s: %d m, %d checkpoints, %d coins, 3 secrets, %d extra routes" % [def.display_name, s.map.course.length, s.map.checkpoints.size(), s.map.coin_total, s.map.course.branches.size()])
		await _ticks(3)
		var buried := s.map.secrets.filter(func(g: SecretGem) -> bool: return g.global_position.y < s.map.ground_height(g.global_position) or g.global_position.y < s.map.water_level)
		check(buried.is_empty(), "%s: no secret is buried" % def.display_name)
		s.queue_free()
		await get_tree().process_frame
	_fresh_save()


func _drive(s: GameSession, limit: float, route: Course.Route = null, until := INF) -> BotDriver:
	var bot := BotDriver.new()
	s.add_child(bot)
	bot.attach(s)
	bot.route = route
	var t := 0.0
	while s.phase != GameSession.Phase.FINISHED and t < limit and s.progress < until:
		await get_tree().physics_frame
		t += 1.0 / 60.0
	return bot


func _test_courses() -> void:
	for car: StringName in [&"go_kart", &"monster_truck", &"supercar", &"hover"]:
		for def in Catalog.maps:
			var s := _start(def.id, &"time_trial", car)
			s.award_rewards = false
			await _drive(s, 180.0)
			check(s.results()["finished"], "%s finishes %s in %.1f s" % [Catalog.vehicle(car).display_name, def.display_name, s.time])
			s.queue_free()
			await get_tree().process_frame
	_fresh_save()


func _test_branches() -> void:
	for def in Catalog.maps:
		for i in 3:
			var s := _start(def.id, &"free_roam", &"compact")
			var route := s.map.course.branches[i]
			var from := route.distances[0]
			var to := route.distances[route.size() - 1]
			s.vehicle.place(s.map.course.at(from - 20.0, 0, 0.3), 24.0)
			s.vehicle.boost_fuel = s.vehicle.stats.boost_capacity
			s._index = s.map.course.index_at(from - 20.0)
			s.progress = from - 20.0
			var bot := BotDriver.new()
			s.add_child(bot)
			bot.attach(s)
			bot.route = route
			var on_route := 0
			var t := 0.0
			while t < 25.0 and s.progress < to:
				await get_tree().physics_frame
				t += 1.0 / 60.0
				var middle := route.points[clampi(int(remap(s.progress, from, to, 0, route.size() - 1)), 0, route.size() - 1)]
				if s.vehicle.global_position.distance_to(middle) < 8.0:
					on_route += 1
			check(s.progress >= to and on_route > t * 60.0 * 0.75, "%s route %d drives through in %.1f s" % [def.display_name, i + 1, t])
			s.queue_free()
			await get_tree().process_frame
	_fresh_save()


func _test_modes() -> void:
	for mode in Catalog.modes:
		_fresh_save()
		var s := _start(&"backyard", mode.id, &"go_kart")
		var before := Progression.coins
		if mode.metric == ModeDef.Metric.NONE:
			await _drive(s, 15.0)
			s.end_early()
		else:
			await _drive(s, 220.0)
		check(s.phase == GameSession.Phase.FINISHED and Progression.coins > before, "%s ends with %s, medal %d, +%d coins, +%d XP" % [
			mode.display_name, UIKit.metric_text(mode, s.metric_value()), s.summary.get("medal", 0), s.summary.get("coins_earned", 0), s.summary.get("xp_earned", 0)])
		check(s.hud._results.visible, "%s shows the results screen" % mode.display_name)
		s.queue_free()
		await get_tree().process_frame
	_fresh_save()


## A scripted drive that depends only on physics ticks. Run it with --fixed-fps 60 and 30: the output must match.
func _signature() -> void:
	var setup: Array = await _flat_world(&"rally_car")
	var car: PlayableVehicle = setup[1]
	car.place(Transform3D(Basis.IDENTITY, Vector3(0, 0.05, 0)))
	var tick := [0]
	var step := func() -> void:
		var t: int = tick[0]
		car.input.throttle = 1.0
		car.input.steer = sin(t * 0.03)
		car.input.handbrake = t % 200 > 160
		car.input.boost = t % 300 > 240
		tick[0] += 1
	get_tree().physics_frame.connect(step)
	while tick[0] < 600:
		await get_tree().physics_frame
	print("signature after 600 ticks: %s speed %.4f" % [car.global_position.snappedf(0.001), car.speed])
