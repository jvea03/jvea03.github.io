class_name StatBar
extends Control
## Rounded bar. `preview` shows a second value: gains in lime, losses in coral.

var fill := 0.5:
	set(v):
		fill = v
		queue_redraw()
var preview := -1.0:
	set(v):
		preview = v
		queue_redraw()
var color := UIKit.SKY:
	set(v):
		color = v
		queue_redraw()


func _draw() -> void:
	_pill(1.0, Color(UIKit.INK, 0.75))
	if preview >= 0.0 and preview > fill:
		_pill(preview, UIKit.LIME)
		_pill(fill, color)
	elif preview >= 0.0 and preview < fill:
		_pill(fill, UIKit.CORAL)
		_pill(preview, color)
	else:
		_pill(fill, color)


func _pill(amount: float, c: Color) -> void:
	var w := maxf(size.y, size.x * clampf(amount, 0.0, 1.0))
	if amount <= 0.0:
		return
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_corner_radius_all(int(size.y * 0.5))
	draw_style_box(s, Rect2(0, 0, w, size.y))
