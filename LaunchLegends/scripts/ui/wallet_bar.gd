class_name WalletBar
extends HBoxContainer
## Coins, parts and level, kept current through signals.

var _coins: Label
var _parts: Label
var _level: Label
var _xp: StatBar


func _ready() -> void:
	add_theme_constant_override("separation", 10)
	size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var level_box := _pill()
	level_box.add_child(UIKit.icon_rect("star", 26))
	_level = UIKit.title("", 22)
	level_box.add_child(_level)
	_xp = UIKit.bar(0.0, UIKit.SUN, 10)
	_xp.custom_minimum_size.x = 80
	_xp.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	level_box.add_child(_xp)
	var part_box := _pill()
	part_box.add_child(UIKit.icon_rect("part", 26))
	_parts = UIKit.title("", 22)
	part_box.add_child(_parts)
	var coin_box := _pill()
	coin_box.add_child(UIKit.icon_rect("coin", 26))
	_coins = UIKit.title("", 22)
	coin_box.add_child(_coins)
	Events.wallet_changed.connect(func(_c: int, _p: int) -> void: _refresh())
	Events.xp_changed.connect(func(_x: int, _l: int) -> void: _refresh())
	_refresh()


func _pill() -> HBoxContainer:
	var panel := UIKit.panel(Color(UIKit.NAVY, 0.92), 9, 18)
	var inner := UIKit.row(8)
	panel.add_child(inner)
	add_child(panel)
	return inner


func _refresh() -> void:
	_coins.text = UIKit.comma(Progression.coins)
	_parts.text = str(Progression.parts)
	_level.text = "Lv %d" % Progression.level
	_xp.fill = float(Progression.xp) / Progression.xp_to_next(Progression.level)
