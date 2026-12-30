class_name SettingsPanel
extends VBoxContainer
## Every player setting. Used by the settings screen and the pause menu.

var _tab := "Graphics"


func _ready() -> void:
	add_theme_constant_override("separation", 12)
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	_build()


func _build() -> void:
	UIKit.clear(self)
	var tabs := UIKit.row(10)
	for tab_name: String in ["Graphics", "Audio", "Controls", "Game"]:
		var tab := UIKit.chip(tab_name, tab_name == _tab, func() -> void:
			_tab = tab_name
			_build())
		tab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tabs.add_child(tab)
		if tab_name == _tab:
			UIKit.focus.call_deferred(tab)
	add_child(tabs)
	var list := UIKit.column(12)
	add_child(UIKit.scroll(list))
	match _tab:
		"Graphics":
			_choice(list, "Quality", "quality", ["Low", "Medium", "High", "Ultra"], "Shadows, grass and particles. The map picks up grass changes on the next run.")
			_choice(list, "Frame rate", "frame_mode", ["Unlimited", "60 FPS", "30 FPS"], "30 FPS saves battery and heat on phones. Handling stays the same.")
			_slider(list, "3D resolution", "render_scale", 0.5, 1.0, 0.05, "%d%%", 100.0)
			_toggle(list, "Vertical sync", "vsync")
			if not InputRouter.is_mobile():
				_toggle(list, "Fullscreen", "fullscreen")
			_toggle(list, "Show FPS", "show_fps")
		"Audio":
			_slider(list, "Master volume", "master_volume", 0.0, 1.0, 0.05, "%d%%", 100.0)
			_slider(list, "Music", "music_volume", 0.0, 1.0, 0.05, "%d%%", 100.0)
			_slider(list, "Sound effects", "sfx_volume", 0.0, 1.0, 0.05, "%d%%", 100.0)
		"Controls":
			_slider(list, "Steering sensitivity", "steer_sensitivity", 0.4, 2.0, 0.1, "%.1fx", 1.0)
			_slider(list, "Camera sensitivity", "camera_sensitivity", 0.3, 2.5, 0.1, "%.1fx", 1.0)
			_slider(list, "Camera shake", "camera_shake", 0.0, 1.0, 0.1, "%d%%", 100.0)
			_choice(list, "Touch controls", "touch_controls", ["Automatic", "Always", "Never"], "Automatic shows them on touch and hides them for a controller or keyboard.")
			_choice(list, "Touch steering", "touch_steering", ["Buttons", "Thumb stick"], "The thumb stick also tilts the car in the air.")
			_slider(list, "Touch button size", "touch_scale", 0.7, 1.4, 0.1, "%d%%", 100.0)
			_toggle(list, "Vibration", "vibration")
		"Game":
			_choice(list, "Speed unit", "use_mph", ["km/h", "mph"])
			var note := UIKit.label("Your save is stored on this device.", 18, UIKit.MUTED)
			list.add_child(note)
			var wipe := UIKit.button("Erase all progress", Callable(), UIKit.CORAL, 22)
			wipe.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			wipe.set_meta("armed", false)
			wipe.pressed.connect(func() -> void:
				if not wipe.get_meta("armed"):
					wipe.set_meta("armed", true)
					wipe.text = "Tap again to erase everything"
					return
				SaveManager.reset_progress()
				Progression.refresh_daily()
				Events.wallet_changed.emit(Progression.coins, Progression.parts)
				Events.xp_changed.emit(Progression.xp, Progression.level)
				Game.goto(Game.MAIN_MENU))
			list.add_child(wipe)


func _line(parent: Node, text: String, note := "") -> HBoxContainer:
	var line := UIKit.row(16)
	var texts := UIKit.column(0)
	texts.custom_minimum_size.x = 330
	texts.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	texts.add_child(UIKit.label(text, 22))
	if note != "":
		texts.add_child(UIKit.label(note, 16, UIKit.MUTED, true))
	line.add_child(texts)
	parent.add_child(line)
	return line


func _choice(parent: Node, text: String, key: String, names: Array, note := "") -> void:
	var line := _line(parent, text, note)
	var current := int(SaveManager.setting(key))
	var buttons: Array[Button] = []
	for i in names.size():
		var b := UIKit.chip(names[i], i == current, Callable(), UIKit.SKY, 19)
		b.custom_minimum_size = Vector2(96, 52)
		b.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		b.pressed.connect(func() -> void:
			var is_bool := SaveManager.setting(key) is bool
			SettingsManager.change(key, (i == 1) if is_bool else i)
			for k in buttons.size():
				UIKit.paint_button(buttons[k], UIKit.SKY if k == i else UIKit.PANEL_LIGHT))
		buttons.append(b)
		line.add_child(b)


func _toggle(parent: Node, text: String, key: String) -> void:
	_choice(parent, text, key, ["Off", "On"])


func _slider(parent: Node, text: String, key: String, low: float, high: float, step: float, format: String, factor: float) -> void:
	var line := _line(parent, text)
	var slider := HSlider.new()
	slider.min_value = low
	slider.max_value = high
	slider.step = step
	slider.value = float(SaveManager.setting(key))
	slider.custom_minimum_size = Vector2(300, 52)
	slider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var value := UIKit.title("", 22)
	value.custom_minimum_size.x = 76
	value.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	value.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var show := func(v: float) -> void:
		value.text = format % (int(round(v * factor)) if "%d" in format else v * factor)
	show.call(slider.value)
	slider.value_changed.connect(func(v: float) -> void:
		show.call(v)
		SettingsManager.change(key, v))
	line.add_child(slider)
	line.add_child(value)
