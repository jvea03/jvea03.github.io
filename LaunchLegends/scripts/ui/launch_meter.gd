class_name LaunchMeter
extends Control
## Power meter for the launch station, with the perfect zone marked.

var power := 0.0
var active := false


func _init() -> void:
	custom_minimum_size = Vector2(520, 74)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _draw() -> void:
	var frame := StyleBoxFlat.new()
	frame.bg_color = Color(UIKit.INK, 0.88)
	frame.set_corner_radius_all(22)
	draw_style_box(frame, Rect2(Vector2.ZERO, size))
	var pad := 14.0
	var w := size.x - pad * 2.0
	var h := size.y - pad * 2.0
	for zone: Array in [[0.0, 0.40, Color("50639a")], [0.40, 0.70, UIKit.SKY], [0.70, LaunchStation.PERFECT_FROM, UIKit.LIME], [LaunchStation.PERFECT_FROM, LaunchStation.PERFECT_TO, UIKit.SUN], [LaunchStation.PERFECT_TO, 1.0, UIKit.CORAL]]:
		var color: Color = zone[2]
		if power < zone[0] and active:
			color = color.darkened(0.45)
		draw_rect(Rect2(pad + w * zone[0] + 1.0, pad, w * (zone[1] - zone[0]) - 2.0, h), color)
	var x := pad + w * power
	draw_rect(Rect2(x - 4.0, 4.0, 8.0, size.y - 8.0), Color.WHITE)
	draw_colored_polygon([Vector2(x - 13, 0), Vector2(x + 13, 0), Vector2(x, 16)], Color.WHITE)
