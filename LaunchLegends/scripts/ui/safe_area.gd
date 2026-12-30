class_name SafeArea
extends MarginContainer
## Full-screen container that keeps content clear of notches, rounded corners and home bars.

@export var padding := 24


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	get_viewport().size_changed.connect(refresh)
	refresh()


func refresh() -> void:
	var inset := insets(get_viewport())
	add_theme_constant_override("margin_left", padding + int(inset.x))
	add_theme_constant_override("margin_top", padding + int(inset.y))
	add_theme_constant_override("margin_right", padding + int(inset.z))
	add_theme_constant_override("margin_bottom", padding + int(inset.w))


## Unsafe pixels at left, top, right and bottom, in UI units.
static func insets(viewport: Viewport) -> Vector4:
	if not InputRouter.is_mobile():
		return Vector4.ZERO
	var window := Vector2(DisplayServer.window_get_size())
	if window.x <= 0.0 or window.y <= 0.0:
		return Vector4.ZERO
	var safe := Rect2(DisplayServer.get_display_safe_area())
	var scale_ := viewport.get_visible_rect().size / window
	return Vector4(
		maxf(0.0, safe.position.x) * scale_.x, maxf(0.0, safe.position.y) * scale_.y,
		maxf(0.0, window.x - safe.end.x) * scale_.x, maxf(0.0, window.y - safe.end.y) * scale_.y)
