extends VBoxContainer
## Buys upgrades for the vehicle on show. Highlighting a row previews its effect on the real stats.

var garage: Garage

var _rows: VBoxContainer
var _stats: GridContainer
var _bars := {}
var _hint: Label
var _preview: StringName


func _ready() -> void:
	add_theme_constant_override("separation", 10)
	_stats = GridContainer.new()
	_stats.columns = 4
	_stats.add_theme_constant_override("h_separation", 10)
	_stats.add_theme_constant_override("v_separation", 3)
	add_child(_stats)
	for name_: String in VehicleStats.RATINGS:
		var text := UIKit.label(name_, 17)
		text.custom_minimum_size.x = 104
		_stats.add_child(text)
		var bar: StatBar = UIKit.bar(0.0, UIKit.SKY, 13)
		_stats.add_child(bar)
		_bars[name_] = bar
	_hint = UIKit.label("", 17, UIKit.MUTED, true)
	_hint.custom_minimum_size.y = 50
	add_child(_hint)
	_rows = UIKit.column(8)
	add_child(UIKit.scroll(_rows))
	_preview = Catalog.upgrades[0].id
	_build()


func _build() -> void:
	UIKit.clear(_rows)
	for def in Catalog.upgrades:
		_rows.add_child(_row(def))
	_show_preview(_preview)


func _row(def: UpgradeDef) -> Control:
	var id := garage.viewed.id
	var level := Progression.upgrade_level(id, def.id)
	var panel := UIKit.panel(UIKit.PANEL, 10, 16)
	panel.mouse_filter = Control.MOUSE_FILTER_PASS
	panel.mouse_entered.connect(_show_preview.bind(def.id))
	panel.gui_input.connect(func(event: InputEvent) -> void:
		if event is InputEventMouseButton and event.pressed:
			_show_preview(def.id))
	var line := UIKit.row(10)
	panel.add_child(line)
	var texts := UIKit.column(2)
	texts.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	texts.mouse_filter = Control.MOUSE_FILTER_IGNORE
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	line.add_child(texts)
	texts.add_child(UIKit.title(def.display_name, 22))
	var pips := UIKit.row(5)
	pips.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for i in UpgradeDef.MAX_LEVEL:
		var pip := Panel.new()
		pip.custom_minimum_size = Vector2(30, 9)
		pip.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pip.add_theme_stylebox_override("panel", UIKit.box(UIKit.SUN if i < level else UIKit.PANEL_LIGHT, 5, 0))
		pips.add_child(pip)
	texts.add_child(pips)
	var blocker := Progression.upgrade_blocker(id, def.id)
	var maxed := level >= UpgradeDef.MAX_LEVEL
	var cost := UIKit.comma(def.coin_cost(level, garage.viewed))
	if def.parts_needed(level) > 0:
		cost += "  +%d parts" % def.parts_needed(level)
	var b := UIKit.button("Max" if maxed else (blocker if blocker.begins_with("Reach") else cost), Callable(), UIKit.LIME, 20, "" if maxed or blocker.begins_with("Reach") else "coin")
	b.custom_minimum_size = Vector2(190, 58)
	b.disabled = maxed or blocker.begins_with("Reach")
	if blocker != "" and not b.disabled:
		UIKit.paint_button(b, UIKit.PANEL_LIGHT)
	b.focus_entered.connect(_show_preview.bind(def.id))
	b.pressed.connect(func() -> void:
		_preview = def.id
		if Progression.purchase_upgrade(id, def.id):
			Events.toast.emit("%s is now level %d" % [def.display_name, level + 1], UIKit.LIME)
			_build()
			_refocus(def)
		else:
			AudioManager.play("denied")
			Events.toast.emit(Progression.upgrade_blocker(id, def.id), UIKit.CORAL))
	line.add_child(b)
	b.set_meta("upgrade", def.id)
	return panel


func _refocus(def: UpgradeDef) -> void:
	for b: Button in _rows.find_children("*", "Button", true, false):
		if b.get_meta("upgrade") == def.id:
			UIKit.focus(b)


func _show_preview(upgrade_id: StringName) -> void:
	_preview = upgrade_id
	var def := Catalog.upgrade(upgrade_id)
	var id := garage.viewed.id
	var level := Progression.upgrade_level(id, upgrade_id)
	var next := Progression.upgrades_for(id).duplicate()
	next[String(upgrade_id)] = mini(level + 1, UpgradeDef.MAX_LEVEL)
	var now := Progression.stats_for(id)
	var then := VehicleStats.compute(garage.viewed, next)
	for name_: String in _bars:
		_bars[name_].fill = now.rating(name_)
		_bars[name_].preview = then.rating(name_) if level < UpgradeDef.MAX_LEVEL else -1.0
	_hint.text = "%s: %s Level %d of %d." % [def.display_name, def.description, level, UpgradeDef.MAX_LEVEL]
