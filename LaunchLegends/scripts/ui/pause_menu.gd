class_name PauseMenu
extends Control
## Pause overlay with settings.

var session: GameSession

var _body: VBoxContainer
var _resume: Button


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	visible = false


func open() -> void:
	if visible:
		return
	get_tree().paused = true
	Toasts.clear()
	visible = true
	_show_main()


func close() -> void:
	visible = false
	get_tree().paused = false


func _frame(width: float, height := 0.0) -> void:
	UIKit.clear(self)
	var shade := ColorRect.new()
	shade.color = Color(UIKit.INK, 0.72)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(shade)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var panel := UIKit.panel(UIKit.NAVY, 26, 28)
	panel.custom_minimum_size = Vector2(width, height)
	center.add_child(panel)
	_body = UIKit.column(12)
	panel.add_child(_body)


func _show_main() -> void:
	_frame(430)
	var heading := UIKit.title("Paused", 46, UIKit.SUN)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_body.add_child(heading)
	_resume = UIKit.button("Resume", close, UIKit.LIME)
	_body.add_child(_resume)
	_body.add_child(UIKit.button("Settings", _show_settings, UIKit.SKY))
	_body.add_child(UIKit.button("Restart", func() -> void: Game.play(session.map_def, session.mode), UIKit.SUN))
	_body.add_child(UIKit.button("Leave" if session.phase == GameSession.Phase.READY else "End run and collect rewards", func() -> void:
		close()
		session.end_early(), UIKit.CORAL))
	UIKit.focus(_resume)


func _show_settings() -> void:
	_frame(minf(1000.0, size.x - 60.0), minf(640.0, size.y - 40.0))
	var top := UIKit.row()
	top.add_child(UIKit.title("Settings", 38, UIKit.SUN))
	top.add_child(UIKit.spacer())
	top.add_child(UIKit.button("Done", _show_main, UIKit.LIME, 22))
	_body.add_child(top)
	_body.add_child(SettingsPanel.new())


func _unhandled_input(event: InputEvent) -> void:
	if visible and (event.is_action_pressed("ui_cancel") or event.is_action_pressed("pause")):
		get_viewport().set_input_as_handled()
		close()
