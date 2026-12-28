extends Node
## Detects which device the player is using and switches prompts and touch controls to match.

signal device_changed(device: Device)

enum Device { KEYBOARD, GAMEPAD, TOUCH }

var device := Device.KEYBOARD


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if is_mobile():
		device = Device.TOUCH
	if not Input.get_connected_joypads().is_empty():
		device = Device.GAMEPAD
	Input.joy_connection_changed.connect(_on_joy_connection_changed)


static func is_mobile() -> bool:
	return OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")


func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch or event is InputEventScreenDrag:
		_set_device(Device.TOUCH)
	elif event is InputEventJoypadButton:
		_set_device(Device.GAMEPAD)
	elif event is InputEventJoypadMotion:
		# Ignore stick drift.
		if absf(event.axis_value) > 0.45:
			_set_device(Device.GAMEPAD)
	elif event is InputEventKey:
		_set_device(Device.KEYBOARD)
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION:
		if device == Device.GAMEPAD:
			_set_device(Device.KEYBOARD)


func _on_joy_connection_changed(_id: int, connected: bool) -> void:
	if connected:
		_set_device(Device.GAMEPAD)
		Events.toast.emit("Controller connected", UIKit.SKY)
	elif Input.get_connected_joypads().is_empty():
		_set_device(Device.TOUCH if is_mobile() else Device.KEYBOARD)
		Events.toast.emit("Controller disconnected", UIKit.CORAL)


func _set_device(value: Device) -> void:
	if value != device:
		device = value
		device_changed.emit(device)


## 0 = automatic, 1 = always show, 2 = never show.
func show_touch_controls() -> bool:
	match int(SaveManager.setting("touch_controls")):
		1: return true
		2: return false
	return device == Device.TOUCH


## The button to show for an action on the current device.
func prompt(action: String) -> String:
	var table := {
		"launch": ["W", "RT", "GO"], "boost": ["Shift", "B", "BOOST"], "reset": ["R", "Y", "RESET"],
		"camera": ["C", "RB", "CAM"], "pause": ["Esc", "Start", "II"], "hop": ["F", "X", "HOP"],
		"handbrake": ["Space", "A", "DRIFT"],
	}
	return table.get(action, ["", "", ""])[device]
