class_name UIKit
extends RefCounted
## Colors, text helpers and widget builders, so every screen shares one look.

const NAVY := Color("17233f")
const INK := Color("0f1930")
const PANEL := Color("1e2d52")
const PANEL_LIGHT := Color("2b3d6b")
const CREAM := Color("fff6e4")
const MUTED := Color("a9b8dc")
const SUN := Color("ffc62b")
const CORAL := Color("ff5f52")
const SKY := Color("49b8ff")
const LIME := Color("8ee04a")
const VIOLET := Color("9b7bff")

const DISPLAY_FONT := "res://assets/fonts/LilitaOne-Regular.ttf"


static func comma(value: float) -> String:
	var text := str(absi(int(value)))
	var out := ""
	while text.length() > 3:
		out = "," + text.right(3) + out
		text = text.left(text.length() - 3)
	return ("-" if value < 0 else "") + text + out


static func clock(seconds: float) -> String:
	var s := maxf(0.0, seconds)
	return "%d:%05.2f" % [int(s) / 60, fmod(s, 60.0)]


static func metric_text(mode: ModeDef, value: float) -> String:
	match mode.metric:
		ModeDef.Metric.DISTANCE: return "%s m" % comma(value)
		ModeDef.Metric.TIME: return clock(value)
		ModeDef.Metric.STUNT_SCORE: return "%s pts" % comma(value)
		ModeDef.Metric.COINS: return "%s coins" % comma(value)
	return ""


static func icon(name: String) -> Texture2D:
	return load("res://assets/icons/%s.svg" % name)


static func icon_rect(name: String, size := 28.0) -> TextureRect:
	var rect := TextureRect.new()
	rect.texture = icon(name)
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	rect.custom_minimum_size = Vector2(size, size)
	rect.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return rect


static func title(text: String, size := 40, color := CREAM) -> Label:
	var node := Label.new()
	node.text = text
	node.add_theme_font_override("font", load(DISPLAY_FONT))
	node.add_theme_font_size_override("font_size", size)
	node.add_theme_color_override("font_color", color)
	node.add_theme_color_override("font_outline_color", INK)
	node.add_theme_constant_override("outline_size", maxi(4, size / 6))
	node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return node


static func label(text: String, size := 20, color := CREAM, wrap := false) -> Label:
	var node := Label.new()
	node.text = text
	node.add_theme_font_size_override("font_size", size)
	node.add_theme_color_override("font_color", color)
	node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if wrap:
		node.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return node


static func box(color: Color, radius := 16, padding := 14, edge := Color.TRANSPARENT, edge_bottom := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = color
	s.set_corner_radius_all(radius)
	s.set_content_margin_all(padding)
	if edge_bottom > 0:
		s.border_color = edge
		s.border_width_bottom = edge_bottom
	elif edge.a > 0.0:
		s.border_color = edge
		s.set_border_width_all(3)
	return s


static func panel(color := PANEL, padding := 16, radius := 20) -> PanelContainer:
	var node := PanelContainer.new()
	node.add_theme_stylebox_override("panel", box(color, radius, padding))
	return node


## Chunky button with a darker lower lip that sinks when pressed.
static func button(text: String, action: Callable, color := SUN, size := 26, icon_name := "") -> Button:
	var node := Button.new()
	node.text = text
	node.custom_minimum_size = Vector2(0, 60)
	node.add_theme_font_override("font", load(DISPLAY_FONT))
	node.add_theme_font_size_override("font_size", size)
	paint_button(node, color)
	if icon_name != "":
		node.icon = icon(icon_name)
		node.expand_icon = false
		node.add_theme_constant_override("icon_max_width", int(size * 1.2))
		node.add_theme_constant_override("h_separation", 10)
	wire(node, action)
	return node


static func paint_button(node: Button, color: Color) -> void:
	var ink := INK if color.get_luminance() > 0.33 else CREAM
	for state: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]:
		node.add_theme_color_override(state, ink)
	node.add_theme_color_override("font_disabled_color", Color(MUTED, 0.8))
	node.add_theme_stylebox_override("normal", box(color, 16, 12, color.darkened(0.32), 6))
	node.add_theme_stylebox_override("hover", box(color.lightened(0.14), 16, 12, color.darkened(0.25), 6))
	var down := box(color.darkened(0.08), 16, 12, color.darkened(0.32), 2)
	down.content_margin_top = 16
	node.add_theme_stylebox_override("pressed", down)
	node.add_theme_stylebox_override("hover_pressed", down)
	node.add_theme_stylebox_override("disabled", box(PANEL_LIGHT, 16, 12, PANEL_LIGHT.darkened(0.3), 6))
	var ring := StyleBoxFlat.new()
	ring.draw_center = false
	ring.set_corner_radius_all(20)
	ring.set_border_width_all(4)
	ring.border_color = Color.WHITE
	ring.set_expand_margin_all(5)
	node.add_theme_stylebox_override("focus", ring)


## Adds the shared sounds and behaviour to any button.
static func wire(node: BaseButton, action: Callable) -> void:
	node.mouse_entered.connect(func() -> void:
		if not node.disabled and InputRouter.device != InputRouter.Device.TOUCH:
			AudioManager.play("hover", 0.5))
	node.pressed.connect(func() -> void: AudioManager.play("click"))
	if action.is_valid():
		node.pressed.connect(action)


## Selectable tab or chip.
static func chip(text: String, selected: bool, action: Callable, color := SKY, size := 22) -> Button:
	var node := button(text, action, color if selected else PANEL_LIGHT, size)
	node.custom_minimum_size = Vector2(0, 54)
	return node


static func spacer(size := 0.0) -> Control:
	var node := Control.new()
	node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if size > 0.0:
		node.custom_minimum_size = Vector2(size, size)
	else:
		node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		node.size_flags_vertical = Control.SIZE_EXPAND_FILL
	return node


static func row(gap := 12) -> HBoxContainer:
	var node := HBoxContainer.new()
	node.add_theme_constant_override("separation", gap)
	return node


static func column(gap := 12) -> VBoxContainer:
	var node := VBoxContainer.new()
	node.add_theme_constant_override("separation", gap)
	return node


static func scroll(content: Control) -> ScrollContainer:
	var node := ScrollContainer.new()
	node.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	node.follow_focus = true
	node.size_flags_vertical = Control.SIZE_EXPAND_FILL
	node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	# Room for focus rings, which scroll containers would otherwise clip.
	var margin := MarginContainer.new()
	for side: String in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 8)
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	margin.add_child(content)
	node.add_child(margin)
	return node


static func clear(node: Node) -> void:
	for child in node.get_children():
		node.remove_child(child)
		child.queue_free()


## Gives keyboard and gamepad players a starting point without forcing a ring on touch users.
static func focus(node: Control) -> void:
	if node and node.is_inside_tree() and InputRouter.device != InputRouter.Device.TOUCH:
		node.grab_focus()


static func bar(fill: float, color: Color, height := 14.0, preview := -1.0) -> Control:
	var node := StatBar.new()
	node.fill = fill
	node.color = color
	node.preview = preview
	node.custom_minimum_size = Vector2(60, height)
	node.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	node.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return node


static func medal_color(medal: int) -> Color:
	return [Color(MUTED, 0.35), Color("d98a4e"), Color("dfe7f2"), SUN][medal]
