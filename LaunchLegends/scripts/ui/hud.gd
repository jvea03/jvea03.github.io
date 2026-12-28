class_name Hud
extends CanvasLayer
## Gameplay HUD. Hosts the launch meter, touch controls, pause menu and results screen.

var session: GameSession

var _root: Control
var _touch: TouchControls
var _speedo: Speedometer
var _meter: LaunchMeter
var _meter_box: Control
var _hint: Label
var _coins: Label
var _distance: Label
var _air: Label
var _air_box: Control
var _progress: ProgressStrip
var _main_value: Label
var _main_label: Label
var _fuel_box: Control
var _fuel_bar: StatBar
var _lives: HBoxContainer
var _banner: Label
var _fps: Label
var _pause: PauseMenu
var _results: ResultsScreen
var _pause_button: Button


func setup(game: GameSession) -> void:
	session = game
	_build()
	InputRouter.device_changed.connect(func(_d: InputRouter.Device) -> void: _refresh_layout())
	Events.settings_changed.connect(_refresh_layout)
	Events.coin_collected.connect(func(_p: Vector3, _t: int) -> void: _pop(_coins))
	_refresh_layout()


func _build() -> void:
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	_touch = TouchControls.new()
	_touch.rig = session.camera
	_root.add_child(_touch)

	var safe := SafeArea.new()
	safe.padding = 16
	_root.add_child(safe)
	var frame := Control.new()
	frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	safe.add_child(frame)

	# Top left: run totals.
	var totals := UIKit.column(4)
	totals.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(totals)
	_distance = _stat(totals, "flag")
	_coins = _stat(totals, "coin")
	_lives = UIKit.row(4)
	totals.add_child(_lives)
	for i in session.mode.lives:
		_lives.add_child(UIKit.icon_rect("heart", 30))

	# Top centre: the number this mode is about, and course progress.
	var middle := UIKit.column(2)
	middle.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	middle.grow_horizontal = Control.GROW_DIRECTION_BOTH
	middle.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(middle)
	_progress = ProgressStrip.new()
	_progress.setup(session)
	middle.add_child(_progress)
	_main_value = UIKit.title("", 38)
	_main_value.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	middle.add_child(_main_value)
	_main_label = UIKit.label("", 18, UIKit.CREAM)
	_main_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_main_label.add_theme_constant_override("outline_size", 6)
	_main_label.add_theme_color_override("font_outline_color", UIKit.INK)
	middle.add_child(_main_label)
	_fuel_box = UIKit.row(8)
	_fuel_box.add_child(UIKit.title("FUEL", 18, UIKit.LIME))
	_fuel_bar = UIKit.bar(1.0, UIKit.LIME, 14)
	_fuel_bar.custom_minimum_size.x = 220
	_fuel_box.add_child(_fuel_bar)
	middle.add_child(_fuel_box)
	_fuel_box.visible = session.mode.uses_fuel

	_pause_button = UIKit.button("", toggle_pause, UIKit.PANEL_LIGHT, 22, "pause")
	_pause_button.custom_minimum_size = Vector2(66, 62)
	_pause_button.focus_mode = Control.FOCUS_NONE
	_pause_button.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	_pause_button.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	frame.add_child(_pause_button)

	_speedo = Speedometer.new()
	frame.add_child(_speedo)

	# Airtime counter, shown only in the air.
	_air_box = UIKit.column(-6)
	_air_box.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_air_box.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_air_box.offset_top = -150
	frame.add_child(_air_box)
	_air = UIKit.title("", 40, UIKit.SKY)
	_air.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_air_box.add_child(_air)
	var air_label := UIKit.title("AIRTIME", 18)
	air_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_air_box.add_child(air_label)

	_meter_box = UIKit.column(8)
	_meter_box.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	_meter_box.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_meter_box.offset_top = 104
	frame.add_child(_meter_box)
	_hint = UIKit.title("", 26)
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_meter_box.add_child(_hint)
	_meter = LaunchMeter.new()
	_meter.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_meter_box.add_child(_meter)

	_banner = UIKit.title("", 84, UIKit.SUN)
	_banner.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_banner.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_banner.grow_vertical = Control.GROW_DIRECTION_BOTH
	_banner.visible = false
	frame.add_child(_banner)
	_fps = UIKit.label("", 16, UIKit.LIME)
	_fps.position = Vector2(0, 130)
	frame.add_child(_fps)

	_pause = (load("res://scenes/ui/pause_menu.tscn") as PackedScene).instantiate()
	_pause.session = session
	add_child(_pause)
	_results = (load("res://scenes/ui/results_screen.tscn") as PackedScene).instantiate()
	add_child(_results)


func _stat(parent: Node, icon_name: String) -> Label:
	var panel := UIKit.panel(Color(UIKit.INK, 0.62), 7, 14)
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	var line := UIKit.row(8)
	line.add_child(UIKit.icon_rect(icon_name, 26))
	var value := UIKit.title("0", 26)
	line.add_child(value)
	panel.add_child(line)
	parent.add_child(panel)
	return value


func _refresh_layout() -> void:
	if session == null or _touch == null:
		return
	var touch := InputRouter.show_touch_controls()
	_touch.visible = touch and session.phase != GameSession.Phase.FINISHED
	# Thumbs own the bottom corners on phones, so the dial moves to the middle.
	_speedo.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM if touch else Control.PRESET_BOTTOM_RIGHT)
	_speedo.grow_horizontal = Control.GROW_DIRECTION_BOTH if touch else Control.GROW_DIRECTION_BEGIN
	_speedo.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_speedo.unit = "MPH" if SaveManager.setting("use_mph") else "KM/H"
	_speedo.max_speed = session.vehicle.stats.top_speed * 1.35 * (2.23694 if SaveManager.setting("use_mph") else 3.6)
	_fps.visible = SaveManager.setting("show_fps")
	var what := {"accelerate": ["W", "RT", "the accelerator"]}
	_hint.text = "Hold %s, release in the gold zone" % what["accelerate"][InputRouter.device if not touch else 2]


func _process(_delta: float) -> void:
	if session == null:
		return
	var v := session.vehicle
	_speedo.speed = v.speed * (2.23694 if SaveManager.setting("use_mph") else 3.6)
	_speedo.boost = v.boost_fuel / v.stats.boost_capacity
	_speedo.boosting = v.is_boosting
	_speedo.health = v.health / ArcadeVehicle.MAX_HEALTH
	_speedo.queue_redraw()
	_distance.text = "%s m" % UIKit.comma(session.distance())
	_coins.text = str(session.coins)
	_air_box.visible = not v.grounded and v.airtime > 0.45 and session.phase == GameSession.Phase.RUNNING
	_air.text = "%.1f s" % v.airtime
	var waiting := session.station != null and not session.station.done and session.phase != GameSession.Phase.FINISHED
	_meter_box.visible = waiting
	if waiting:
		_meter.power = session.station.power
		_meter.active = session.station.charging
		_meter.queue_redraw()
	_update_main()
	for i in _lives.get_child_count():
		(_lives.get_child(i) as TextureRect).modulate = Color.WHITE if i < session.lives_left else Color(0, 0, 0, 0.4)
	if _fps.visible:
		_fps.text = "%d FPS" % Engine.get_frames_per_second()


func _update_main() -> void:
	match session.mode.metric:
		ModeDef.Metric.DISTANCE:
			_main_value.text = ""
			_main_value.visible = false
			_main_label.text = "Lap %d" % (session.lap + 1) if session.lap > 0 else ""
			_fuel_bar.fill = session.fuel / session.fuel_max
			_fuel_bar.color = UIKit.CORAL if session.fuel < session.fuel_max * 0.25 else UIKit.LIME
		ModeDef.Metric.TIME:
			_main_value.text = UIKit.clock(session.time)
			_main_label.text = _next_medal()
		ModeDef.Metric.STUNT_SCORE:
			_main_value.text = UIKit.clock(session.time_left)
			_main_label.text = "%s pts   %s" % [UIKit.comma(session.stunt_score), _next_medal()]
		ModeDef.Metric.COINS:
			_main_value.text = UIKit.clock(session.time_left)
			_main_label.text = _next_medal()
		_:
			_main_value.visible = false
			_main_label.text = "Free roam"


func _next_medal() -> String:
	var now := session.mode.medal_for(session.metric_value(), session.medal_targets)
	if session.mode.lower_is_better():
		return "%s until %s" % [["", "Bronze", "Silver", "Gold"][now], UIKit.clock(session.medal_targets[now - 1])] if now > 0 else "No medal pace"
	return "%s at %s" % [["Bronze", "Silver", "Gold"][now], UIKit.comma(session.medal_targets[now])] if now < 3 else "Gold reached"


func _pop(node: Control) -> void:
	node.pivot_offset = node.size * 0.5
	var tween := node.create_tween()
	tween.tween_property(node, "scale", Vector2.ONE * 1.25, 0.05)
	tween.tween_property(node, "scale", Vector2.ONE, 0.12)


func show_objective(text: String) -> void:
	if text != "":
		Events.toast.emit(text, UIKit.CREAM)


func show_banner(text: String) -> void:
	_banner.text = text
	_banner.visible = true
	_banner.pivot_offset = _banner.size * 0.5
	_banner.scale = Vector2.ONE * 0.4
	create_tween().tween_property(_banner, "scale", Vector2.ONE, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func show_results(summary: Dictionary) -> void:
	_banner.visible = false
	_root.visible = false
	_results.open(summary)


func toggle_pause() -> void:
	if session.phase == GameSession.Phase.FINISHED or Game.changing:
		return
	if _pause.visible:
		_pause.close()
	else:
		_pause.open()


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause"):
		get_viewport().set_input_as_handled()
		toggle_pause()


func _notification(what: int) -> void:
	# Pause when a call or another app interrupts, and on Android's back gesture.
	if session == null or _pause == null or _pause.visible or session.phase == GameSession.Phase.FINISHED:
		return
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_GO_BACK_REQUEST:
		_pause.open()
