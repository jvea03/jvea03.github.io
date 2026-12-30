extends ScreenBase
## Map and mode picker.

var _map: MapDef
var _mode: ModeDef
var _cards: HBoxContainer
var _modes: HBoxContainer
var _details: VBoxContainer
var _play: Button


func _ready() -> void:
	AudioManager.play_music("menu")
	_map = Game.map
	_mode = Game.mode
	build_frame("Choose a map")
	_cards = UIKit.row(12)
	var strip := ScrollContainer.new()
	strip.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	strip.follow_focus = true
	strip.custom_minimum_size.y = 222
	var pad := MarginContainer.new()
	for side: String in ["left", "right", "top", "bottom"]:
		pad.add_theme_constant_override("margin_" + side, 8)
	pad.add_child(_cards)
	strip.add_child(pad)
	content.add_child(strip)
	_modes = UIKit.row(8)
	content.add_child(_modes)
	var bottom := UIKit.row(16)
	bottom.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content.add_child(bottom)
	var panel := UIKit.panel(Color(UIKit.NAVY, 0.92), 18, 22)
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bottom.add_child(panel)
	_details = UIKit.column(6)
	panel.add_child(_details)
	var side_ := UIKit.column(10)
	side_.alignment = BoxContainer.ALIGNMENT_END
	side_.custom_minimum_size.x = 270
	bottom.add_child(side_)
	var car := UIKit.button(Catalog.vehicle(Progression.selected_vehicle).display_name, func() -> void: Game.open_garage(), UIKit.PANEL_LIGHT, 22)
	side_.add_child(car)
	_play = UIKit.button("Launch!", func() -> void: Game.play(_map, _mode), UIKit.LIME, 38)
	_play.custom_minimum_size.y = 92
	side_.add_child(_play)
	_refresh()
	UIKit.focus(_play)


func _refresh() -> void:
	UIKit.clear(_cards)
	for def in Catalog.maps:
		_cards.add_child(_card(def))
	UIKit.clear(_modes)
	for def in Catalog.modes:
		var chip := UIKit.chip(def.display_name, def == _mode, func() -> void:
			_mode = def
			_refresh(), UIKit.SUN, 20)
		chip.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_modes.add_child(chip)
	UIKit.clear(_details)
	_details.add_child(UIKit.title("%s: %s" % [_map.display_name, _mode.display_name], 28))
	_details.add_child(UIKit.label(_map.description, 19, UIKit.CREAM, true))
	_details.add_child(UIKit.label(_mode.description, 19, UIKit.SUN, true))
	var facts := UIKit.row(22)
	_details.add_child(facts)
	facts.add_child(UIKit.label("Difficulty %d of 6" % _map.difficulty, 18, UIKit.MUTED))
	facts.add_child(UIKit.label("Rewards x%.1f" % _map.reward_multiplier, 18, UIKit.MUTED))
	facts.add_child(UIKit.label("Secrets %d of 3" % (SaveManager.data["secrets"].get(String(_map.id), []) as Array).size(), 18, UIKit.MUTED))
	var best := Progression.record(_map.id, _mode.id)
	if _mode.metric != ModeDef.Metric.NONE:
		facts.add_child(UIKit.label("Best: %s" % (UIKit.metric_text(_mode, best) if best >= 0.0 else "none yet"), 18, UIKit.SKY))


func _card(def: MapDef) -> Control:
	var open := Progression.is_map_unlocked(def.id)
	var b := Button.new()
	b.custom_minimum_size = Vector2(190, 200)
	b.clip_contents = true
	UIKit.paint_button(b, UIKit.SUN if def == _map else UIKit.PANEL)
	b.disabled = not open
	b.add_theme_stylebox_override("disabled", UIKit.box(UIKit.PANEL, 16, 12, UIKit.INK, 6))
	UIKit.wire(b, func() -> void:
		_map = def
		_refresh())
	var inner := UIKit.column(4)
	inner.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 8)
	inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(inner)
	var picture := TextureRect.new()
	picture.custom_minimum_size = Vector2(174, 116)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if ResourceLoader.exists(def.thumbnail):
		picture.texture = load(def.thumbnail)
	inner.add_child(picture)
	var text := UIKit.label(def.display_name, 18, UIKit.INK if def == _map else UIKit.CREAM)
	text.add_theme_font_override("font", load(UIKit.DISPLAY_FONT))
	text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	inner.add_child(text)
	if open:
		var medals := UIKit.row(4)
		medals.alignment = BoxContainer.ALIGNMENT_CENTER
		medals.mouse_filter = Control.MOUSE_FILTER_IGNORE
		for m in Catalog.modes:
			if m.metric != ModeDef.Metric.NONE:
				var dot := UIKit.icon_rect("medal", 24)
				var won := Progression.medal(def.id, m.id)
				dot.modulate = UIKit.medal_color(won) if won > 0 or def != _map else Color(UIKit.INK, 0.3)
				medals.add_child(dot)
		inner.add_child(medals)
	else:
		picture.modulate = Color(0.35, 0.4, 0.55)
		var lock := UIKit.label("Unlocks at level %d" % def.unlock_level, 17, UIKit.MUTED)
		lock.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		inner.add_child(lock)
	return b
