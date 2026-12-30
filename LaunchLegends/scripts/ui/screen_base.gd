class_name ScreenBase
extends Control
## Full-screen menu page with a header, back button and wallet.

var content: VBoxContainer
var back_button: Button


func build_frame(heading: String) -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var back := TextureRect.new()
	back.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var gradient := Gradient.new()
	gradient.colors = [Color("1c6fd0"), Color("17305f")]
	var texture := GradientTexture2D.new()
	texture.gradient = gradient
	texture.fill_to = Vector2(0.35, 1.0)
	back.texture = texture
	back.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	add_child(back)
	var safe := SafeArea.new()
	add_child(safe)
	content = UIKit.column(14)
	safe.add_child(content)
	var top := UIKit.row(14)
	back_button = UIKit.button("", go_back, UIKit.PANEL_LIGHT, 22, "back")
	back_button.custom_minimum_size = Vector2(66, 58)
	top.add_child(back_button)
	top.add_child(UIKit.title(heading, 42, UIKit.SUN))
	top.add_child(UIKit.spacer())
	top.add_child(WalletBar.new())
	content.add_child(top)


func go_back() -> void:
	Game.goto(Game.MAIN_MENU)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel"):
		go_back()


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		go_back()
