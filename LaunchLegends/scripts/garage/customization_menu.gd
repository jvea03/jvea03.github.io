extends VBoxContainer
## Cosmetic options with a live preview, three preset slots and a license plate.

const PRESET_SLOTS := 3

var garage: Garage

var _look: Dictionary
var _category := "paint"
var _tabs: HFlowContainer
var _options: Container
var _scroll_box: VBoxContainer


func _ready() -> void:
	add_theme_constant_override("separation", 10)
	_look = Customization.for_vehicle(garage.viewed)
	_tabs = HFlowContainer.new()
	_tabs.add_theme_constant_override("h_separation", 6)
	_tabs.add_theme_constant_override("v_separation", 6)
	add_child(_tabs)
	_scroll_box = UIKit.column(12)
	add_child(UIKit.scroll(_scroll_box))
	var presets := UIKit.row(8)
	presets.add_child(UIKit.label("Presets", 18, UIKit.MUTED))
	for i in PRESET_SLOTS:
		var use := UIKit.button("Load %d" % (i + 1), _load_preset.bind(i), UIKit.PANEL_LIGHT, 16)
		use.custom_minimum_size = Vector2(0, 48)
		var keep := UIKit.button("Save %d" % (i + 1), _save_preset.bind(i), UIKit.SKY, 16)
		keep.custom_minimum_size = Vector2(0, 48)
		use.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		keep.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		presets.add_child(use)
		presets.add_child(keep)
	add_child(presets)
	_build()


func _build() -> void:
	UIKit.clear(_tabs)
	var names := {"paint": "Paint"}
	names.merge(Customization.TITLES)
	names["plate"] = "Plate"
	for key: String in names:
		var tab := UIKit.chip(names[key], key == _category, func() -> void:
			_category = key
			_build(), UIKit.SUN, 17)
		tab.custom_minimum_size = Vector2(0, 46)
		_tabs.add_child(tab)
		if key == _category:
			UIKit.focus.call_deferred(tab)
	UIKit.clear(_scroll_box)
	match _category:
		"paint":
			_swatches("Main color", "paint")
			_swatches("Accent color", "accent")
		"plate":
			_scroll_box.add_child(UIKit.label("Up to 8 letters", 18, UIKit.MUTED))
			var edit := LineEdit.new()
			edit.text = _look["plate"]
			edit.max_length = 8
			edit.custom_minimum_size.y = 64
			edit.alignment = HORIZONTAL_ALIGNMENT_CENTER
			edit.add_theme_font_size_override("font_size", 32)
			edit.text_changed.connect(func(text: String) -> void:
				_look["plate"] = text.to_upper()
				_apply())
			_scroll_box.add_child(edit)
		_:
			if _category in ["stripe", "decal"]:
				_scroll_box.add_child(UIKit.label("Uses your accent color.", 18, UIKit.MUTED))
			var grid := GridContainer.new()
			grid.columns = 2
			grid.add_theme_constant_override("h_separation", 8)
			grid.add_theme_constant_override("v_separation", 8)
			_scroll_box.add_child(grid)
			var options: Array = Customization.OPTIONS[_category]
			for i in options.size():
				var need := int(options[i].get("level", 1))
				var locked := Progression.level < need
				var b := UIKit.button("%s\nLevel %d" % [options[i]["name"], need] if locked else options[i]["name"], Callable(), UIKit.SKY if int(_look[_category]) == i else UIKit.PANEL_LIGHT, 20, "lock" if locked else "")
				b.custom_minimum_size = Vector2(0, 68)
				b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				b.disabled = locked
				b.pressed.connect(func() -> void:
					_look[_category] = i
					_apply()
					for k in grid.get_child_count():
						UIKit.paint_button(grid.get_child(k), UIKit.SKY if k == i else UIKit.PANEL_LIGHT))
				grid.add_child(b)


func _swatches(heading: String, key: String) -> void:
	_scroll_box.add_child(UIKit.label(heading, 20))
	var grid := GridContainer.new()
	grid.columns = 8
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	_scroll_box.add_child(grid)
	for html in Customization.PAINTS:
		var b := Button.new()
		b.custom_minimum_size = Vector2(50, 50)
		_paint_swatch(b, html, _look[key] == html)
		UIKit.wire(b, func() -> void:
			_look[key] = html
			_apply()
			for i in grid.get_child_count():
				_paint_swatch(grid.get_child(i), Customization.PAINTS[i], Customization.PAINTS[i] == html))
		grid.add_child(b)


func _paint_swatch(b: Button, html: String, selected: bool) -> void:
	var color := Color(html)
	UIKit.paint_button(b, color)
	for state: String in ["normal", "hover", "pressed"]:
		b.add_theme_stylebox_override(state, UIKit.box(color if state != "hover" else color.lightened(0.15), 14, 4, Color.WHITE if selected else Color(UIKit.INK, 0.6)))


func _apply() -> void:
	Customization.save_for(garage.viewed, _look)
	garage.showroom.show_vehicle(garage.viewed, _look)


func _save_preset(slot: int) -> void:
	Customization.save_preset(garage.viewed, slot, _look)
	Events.toast.emit("Saved to preset %d" % (slot + 1), UIKit.LIME)


func _load_preset(slot: int) -> void:
	var preset := Customization.load_preset(garage.viewed, slot)
	if preset.is_empty():
		Events.toast.emit("Preset %d is empty. Save a look first." % (slot + 1), UIKit.CORAL)
		return
	_look = preset
	_apply()
	_build()
