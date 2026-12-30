class_name ProgressStrip
extends Control
## Course progress with checkpoint ticks.

var _session: GameSession


func setup(session: GameSession) -> void:
	_session = session
	custom_minimum_size = Vector2(380, 26)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(_delta: float) -> void:
	queue_redraw()


func _draw() -> void:
	var total := _session.map.course.length - 70.0
	var y := size.y * 0.5
	var w := size.x - 20.0
	draw_line(Vector2(10, y), Vector2(10 + w, y), Color(UIKit.INK, 0.8), 14.0, true)
	var amount := clampf(_session.progress / total, 0.0, 1.0)
	draw_line(Vector2(10, y), Vector2(10 + w * amount, y), UIKit.SKY, 8.0, true)
	for i in _session.map.checkpoints.size():
		var x := 10 + w * _session.map.checkpoints[i] / total
		draw_circle(Vector2(x, y), 6.0, UIKit.LIME if i < _session.checkpoint else UIKit.CREAM, true, -1.0, true)
	draw_circle(Vector2(10 + w, y), 9.0, UIKit.SUN, true, -1.0, true)
	draw_circle(Vector2(10 + w * amount, y), 10.0, Color.WHITE, true, -1.0, true)
	draw_circle(Vector2(10 + w * amount, y), 6.0, UIKit.CORAL, true, -1.0, true)
