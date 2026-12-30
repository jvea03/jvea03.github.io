extends VBoxContainer
## Vehicle list with purchase, selection and stat comparison.

var garage: Garage

var _list: GridContainer
var _stats: GridContainer
var _action: Button
var _info: Label
var _compare: Label


func _ready() -> void:
	add_theme_constant_override("separation", 10)
	_info = UIKit.label("", 18, UIKit.MUTED, true)
	_info.custom_minimum_size.y = 52
	add_child(_info)
	_stats = GridContainer.new()
	_stats.columns = 4
	_stats.add_theme_constant_override("h_separation", 10)
	_stats.add_theme_constant_override("v_separation", 3)
	add_child(_stats)
	_compare = UIKit.label("", 16, UIKit.MUTED)
	add_child(_compare)
	_action = UIKit.button("", _on_action, UIKit.LIME, 26)
	add_child(_action)
	_list = GridContainer.new()
	_list.columns = 2
	_list.add_theme_constant_override("h_separation", 8)
	_list.add_theme_constant_override("v_separation", 8)
	add_child(UIKit.scroll(_list))
	Events.wallet_changed.connect(func(_c: int, _p: int) -> void: _refresh())
	_build_list()
	_refresh()


func _build_list() -> void:
	UIKit.clear(_list)
	for def in Catalog.vehicles:
		var owned := Progression.owns(def.id)
		var price := "Selected" if def.id == Progression.selected_vehicle else ("Owned" if owned else (UIKit.comma(def.price) if Progression.level >= def.unlock_level else "Level %d" % def.unlock_level))
		var b := UIKit.button("%s\n%s" % [def.display_name, price], Callable(), UIKit.SKY if def.id == garage.viewed.id else UIKit.PANEL_LIGHT, 19)
		b.custom_minimum_size = Vector2(0, 74)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if not owned:
			b.icon = UIKit.icon("coin" if Progression.level >= def.unlock_level else "lock")
			b.add_theme_constant_override("icon_max_width", 26)
		b.pressed.connect(func() -> void:
			garage.view(def)
			if owned:
				Progression.select_vehicle(def.id)
			_build_list()
			_refresh())
		_list.add_child(b)
		if def.id == garage.viewed.id:
			UIKit.focus.call_deferred(b)


func _refresh() -> void:
	var def := garage.viewed
	_info.text = def.description
	var stats := Progression.stats_for(def.id)
	var mine := Progression.stats_for(Progression.selected_vehicle)
	var comparing := def.id != Progression.selected_vehicle
	UIKit.clear(_stats)
	for name_: String in VehicleStats.RATINGS:
		var text := UIKit.label(name_, 17, UIKit.CREAM)
		text.custom_minimum_size.x = 104
		_stats.add_child(text)
		_stats.add_child(UIKit.bar(mine.rating(name_), UIKit.SKY, 13, stats.rating(name_) if comparing else -1.0))
	_compare.text = "Green is better and red is worse than your %s" % Catalog.vehicle(Progression.selected_vehicle).display_name if comparing else "Weight %s kg, top speed %d mph" % [UIKit.comma(stats.mass), int(stats.top_speed * 2.23694)]
	if Progression.owns(def.id):
		_action.text = "Race with this car"
		_action.icon = null
		UIKit.paint_button(_action, UIKit.LIME)
		_action.disabled = false
	else:
		var blocker := Progression.purchase_blocker(def.id)
		_action.text = "Buy for %s" % UIKit.comma(def.price) if blocker == "" else blocker
		_action.icon = UIKit.icon("coin" if blocker == "" else "lock")
		_action.add_theme_constant_override("icon_max_width", 30)
		UIKit.paint_button(_action, UIKit.SUN)
		_action.disabled = blocker != ""


func _on_action() -> void:
	var def := garage.viewed
	if Progression.owns(def.id):
		Progression.select_vehicle(def.id)
		Game.goto(Game.LEVEL_SELECT)
	elif Progression.purchase_vehicle(def.id):
		Events.toast.emit("%s is yours!" % def.display_name, UIKit.LIME)
		_build_list()
		_refresh()
