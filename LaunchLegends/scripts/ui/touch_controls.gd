class_name TouchControls
extends Control
## Multi-touch driving controls. They press the same Input Map actions as keys and gamepads,
## so the driving code doesn't know or care which one is used. Dragging elsewhere turns the camera.

const MOUSE_FINGER := 99

## Set by the HUD.
var rig: CameraRig

var _pads := {} # id -> {action, icon, center, radius, color}
var _fingers := {} # finger -> pad id, "steer" or "look"
var _steer_center := Vector2.ZERO
var _steer_radius := 105.0
var _steer := Vector2.ZERO
var _held := {}


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	resized.connect(_layout)
	Events.settings_changed.connect(_layout)
	visibility_changed.connect(func() -> void:
		if not is_visible_in_tree():
			release_all())
	_layout()


func _notification(what: int) -> void:
	if what == NOTIFICATION_PAUSED or what == NOTIFICATION_EXIT_TREE or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		release_all()


func _slider_mode() -> bool:
	return int(SaveManager.setting("touch_steering")) == 1


func _layout() -> void:
	release_all()
	var inset := SafeArea.insets(get_viewport())
	var k := clampf(float(SaveManager.setting("touch_scale")), 0.7, 1.4)
	var w := size.x - inset.z
	var h := size.y - inset.w
	var left := inset.x
	_pads.clear()
	if _slider_mode():
		_steer_radius = 105.0 * k
		_steer_center = Vector2(left + 40 + _steer_radius, h - 40 - _steer_radius)
	else:
		_pad("left", "steer_left", "left", Vector2(left + 88 * k, h - 100 * k), 66 * k, UIKit.SKY)
		_pad("right", "steer_right", "right", Vector2(left + 238 * k, h - 100 * k), 66 * k, UIKit.SKY)
	_pad("gas", "accelerate", "gas", Vector2(w - 92 * k, h - 104 * k), 74 * k, UIKit.LIME)
	_pad("brake", "brake", "brake", Vector2(w - 238 * k, h - 86 * k), 56 * k, UIKit.CORAL)
	_pad("boost", "boost", "boost", Vector2(w - 88 * k, h - 254 * k), 58 * k, UIKit.SUN)
	_pad("drift", "handbrake", "drift", Vector2(w - 218 * k, h - 214 * k), 48 * k, UIKit.VIOLET)
	_pad("hop", "hop", "hop", Vector2(left + 80 * k, h - 238 * k) if not _slider_mode() else Vector2(left + 80 * k, h - 310 * k), 42 * k, UIKit.VIOLET)
	_pad("reset", "reset", "reset", Vector2(w - 136, 48 + inset.y), 32, UIKit.PANEL_LIGHT)
	_pad("camera", "change_camera", "camera", Vector2(w - 218, 48 + inset.y), 32, UIKit.PANEL_LIGHT)
	queue_redraw()


func _pad(id: String, action: String, icon_name: String, center: Vector2, radius: float, color: Color) -> void:
	_pads[id] = {"action": action, "icon": UIKit.icon(icon_name), "center": center, "radius": radius, "color": color}


func _input(event: InputEvent) -> void:
	if not is_visible_in_tree() or get_tree().paused:
		return
	var to_local_ := get_global_transform_with_canvas().affine_inverse()
	if event is InputEventScreenTouch:
		if event.pressed:
			_down(event.index, to_local_ * event.position)
		else:
			_up(event.index)
	elif event is InputEventScreenDrag:
		_move(event.index, to_local_ * event.position, event.relative)
	# Lets the controls be tried with a mouse on PC when they are set to always show.
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_down(MOUSE_FINGER, to_local_ * event.position)
		else:
			_up(MOUSE_FINGER)
	elif event is InputEventMouseMotion and event.device != InputEvent.DEVICE_ID_EMULATION and _fingers.has(MOUSE_FINGER):
		_move(MOUSE_FINGER, to_local_ * event.position, event.relative)


func _pad_at(p: Vector2) -> String:
	var best := ""
	var best_d := INF
	for id: String in _pads:
		# A generous hit area: thumbs rarely land dead centre.
		var d: float = p.distance_to(_pads[id]["center"]) / (_pads[id]["radius"] * 1.28)
		if d < 1.0 and d < best_d:
			best = id
			best_d = d
	return best


func _down(finger: int, p: Vector2) -> void:
	if _slider_mode() and p.distance_to(_steer_center) < _steer_radius * 1.6:
		_fingers[finger] = "steer"
		_set_steer(p)
		return
	var id := _pad_at(p)
	if id != "":
		_fingers[finger] = id
		_refresh()
	elif p.y > 90.0:
		_fingers[finger] = "look"


func _move(finger: int, p: Vector2, relative: Vector2) -> void:
	if not _fingers.has(finger):
		return
	match _fingers[finger]:
		"steer":
			_set_steer(p)
		"look":
			if rig:
				rig.look_by(relative)
		_:
			# Sliding from one pad to its neighbour moves the press with the thumb.
			var id := _pad_at(p)
			if id != "" and id != _fingers[finger] and id not in ["reset", "camera"]:
				_fingers[finger] = id
				_refresh()


func _up(finger: int) -> void:
	if not _fingers.has(finger):
		return
	var was: String = _fingers[finger]
	_fingers.erase(finger)
	if was == "steer":
		_steer = Vector2.ZERO
		for action: String in ["steer_left", "steer_right", "pitch_up", "pitch_down"]:
			Input.action_release(action)
		queue_redraw()
	_refresh()


func _set_steer(p: Vector2) -> void:
	_steer = ((p - _steer_center) / _steer_radius).limit_length(1.0)
	for pair: Array in [["steer_left", -_steer.x], ["steer_right", _steer.x], ["pitch_down", -_steer.y], ["pitch_up", _steer.y]]:
		var strength := smoothstep(0.08, 0.92, pair[1]) if pair[1] > 0.0 else 0.0
		if strength > 0.0:
			Input.action_press(pair[0], strength)
		else:
			Input.action_release(pair[0])
	queue_redraw()


## Presses exactly the pads that have a finger on them.
func _refresh() -> void:
	var now := {}
	for finger: int in _fingers:
		if _pads.has(_fingers[finger]):
			now[_fingers[finger]] = true
	for id: String in now:
		if not _held.has(id):
			Input.action_press(_pads[id]["action"])
			if SaveManager.setting("vibration"):
				Input.vibrate_handheld(12)
	for id: String in _held:
		if not now.has(id):
			Input.action_release(_pads[id]["action"])
	_held = now
	queue_redraw()


func release_all() -> void:
	for id: String in _held:
		if _pads.has(id):
			Input.action_release(_pads[id]["action"])
	if _steer != Vector2.ZERO:
		for action: String in ["steer_left", "steer_right", "pitch_up", "pitch_down"]:
			Input.action_release(action)
	_held.clear()
	_fingers.clear()
	_steer = Vector2.ZERO
	queue_redraw()


func _draw() -> void:
	if _slider_mode():
		draw_circle(_steer_center, _steer_radius, Color(UIKit.INK, 0.45), true, -1.0, true)
		draw_arc(_steer_center, _steer_radius, 0, TAU, 48, Color(UIKit.SKY, 0.8), 5.0, true)
		draw_circle(_steer_center + _steer * _steer_radius * 0.62, _steer_radius * 0.40, Color(UIKit.SKY, 0.85), true, -1.0, true)
	for id: String in _pads:
		var pad: Dictionary = _pads[id]
		var down := _held.has(id)
		var c: Vector2 = pad["center"]
		var r: float = pad["radius"] * (0.94 if down else 1.0)
		var color: Color = pad["color"]
		draw_circle(c, r, Color(color, 0.85) if down else Color(UIKit.INK, 0.50), true, -1.0, true)
		draw_arc(c, r, 0, TAU, 40, Color(color.lightened(0.2), 0.95), 5.0, true)
		var s := Vector2.ONE * r * 1.0
		draw_texture_rect(pad["icon"], Rect2(c - s * 0.5, s), false, Color(1, 1, 1, 0.95))
