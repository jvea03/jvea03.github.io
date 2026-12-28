class_name Speedometer
extends Control
## Dial with speed, a boost arc and a health strip.

var speed := 0.0
var max_speed := 100.0
var boost := 1.0
var boosting := false
var health := 1.0
var unit := "MPH"

const START := PI * 0.78
const SWEEP := PI * 1.44


func _init() -> void:
	custom_minimum_size = Vector2(190, 172)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _draw() -> void:
	var c := Vector2(size.x * 0.5, size.y * 0.54)
	var r := minf(size.x, size.y) * 0.47
	draw_circle(c, r * 1.03, Color(UIKit.INK, 0.72), true, -1.0, true)
	draw_arc(c, r * 0.90, START, START + SWEEP, 48, Color(UIKit.PANEL_LIGHT, 0.9), r * 0.13, true)
	var amount := clampf(speed / max_speed, 0.0, 1.0)
	if amount > 0.005:
		var tint := UIKit.SKY.lerp(UIKit.CORAL, smoothstep(0.65, 1.0, amount))
		draw_arc(c, r * 0.90, START, START + SWEEP * amount, 48, tint, r * 0.13, true)
	draw_arc(c, r * 0.70, START, START + SWEEP, 40, Color(UIKit.PANEL_LIGHT, 0.9), r * 0.11, true)
	if boost > 0.005:
		draw_arc(c, r * 0.70, START, START + SWEEP * boost, 40, Color.WHITE if boosting else UIKit.SUN, r * 0.11, true)
	var font: Font = load(UIKit.DISPLAY_FONT)
	_center(font, str(int(speed)), c + Vector2(0, r * 0.16), int(r * 0.58), UIKit.CREAM)
	_center(font, unit, c + Vector2(0, r * 0.44), int(r * 0.20), UIKit.MUTED)
	_center(font, "BOOST", c + Vector2(0, r * 0.78), int(r * 0.17), UIKit.SUN)
	if health < 0.995:
		var w := r * 0.8
		var at := c + Vector2(-w * 0.5, r * 0.86)
		draw_rect(Rect2(at, Vector2(w, 7)), Color(UIKit.INK, 0.9))
		draw_rect(Rect2(at, Vector2(w * health, 7)), UIKit.CORAL if health < 0.4 else UIKit.LIME)


func _center(font: Font, text: String, at: Vector2, font_size: int, color: Color) -> void:
	var w := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x
	draw_string(font, at - Vector2(w * 0.5, 0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)
