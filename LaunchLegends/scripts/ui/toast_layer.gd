extends CanvasLayer
## Short messages at the top of the screen. An autoload, so every scene can show them.

const MAX_VISIBLE := 4

## While true, new messages are dropped. The results screen lists rewards itself.
var muted := false

var _list: VBoxContainer


func _ready() -> void:
	layer = 60
	process_mode = Node.PROCESS_MODE_ALWAYS
	_list = UIKit.column(6)
	_list.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
	_list.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_list.offset_top = 128
	_list.alignment = BoxContainer.ALIGNMENT_CENTER
	_list.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_list)
	Events.toast.connect(show_toast)
	Events.achievement_unlocked.connect(func(def: AchievementDef) -> void: show_toast("Achievement: %s  +%d coins" % [def.title, def.reward_coins], UIKit.VIOLET))
	Events.challenge_completed.connect(func(def: ChallengeDef) -> void: show_toast("Daily challenge done: %s" % def.title, UIKit.LIME))
	Events.level_up.connect(func(level: int, _unlocks: Array[String]) -> void: show_toast("Level %d!" % level, UIKit.SUN))


func clear() -> void:
	UIKit.clear(_list)


func show_toast(text: String, color: Color) -> void:
	if muted:
		return
	if _list.get_child_count() >= MAX_VISIBLE:
		var oldest := _list.get_child(0)
		_list.remove_child(oldest)
		oldest.queue_free()
	var node := UIKit.panel(Color(UIKit.INK, 0.80), 8, 16)
	(node.get_theme_stylebox("panel") as StyleBoxFlat).content_margin_left = 20
	(node.get_theme_stylebox("panel") as StyleBoxFlat).content_margin_right = 20
	node.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	node.add_child(UIKit.title(text, 24, color))
	node.modulate.a = 0.0
	_list.add_child(node)
	var tween := node.create_tween()
	tween.tween_property(node, "modulate:a", 1.0, 0.12)
	tween.tween_interval(1.7)
	tween.tween_property(node, "modulate:a", 0.0, 0.35)
	tween.tween_callback(node.queue_free)
