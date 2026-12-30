class_name CheckpointArch
extends Node3D
## Inflatable-style gate over the road. Lights up when passed.

var _glow: StandardMaterial3D
var _label: Label3D


func setup(road_width: float, text: String, is_finish: bool) -> void:
	var half := road_width * 0.5 + 1.6
	var color := UIKit.SUN if is_finish else UIKit.SKY
	_glow = StandardMaterial3D.new()
	_glow.albedo_color = color
	_glow.roughness = 0.45
	_glow.emission_enabled = true
	_glow.emission = color
	_glow.emission_energy_multiplier = 0.25
	var white := Shapes.mat(Color(0.97, 0.97, 0.99), 0.5)
	var batch := MeshBatch.new()
	const SEGMENTS := 14
	var height := 9.5
	for i in SEGMENTS:
		var points := []
		for k in 2:
			var a := PI * (i + k) / SEGMENTS
			# A squashed ellipse reads as an arch and leaves headroom at the kerbs.
			points.append(Vector3(cos(a) * half, pow(sin(a), 0.6) * height - 1.0, 0))
		batch.add(Shapes.cylinder(0.75, 0.75, 1.04, 12), Shapes.between(points[0], points[1]), _glow if i % 2 == 0 else white)
	for x: float in [-half, half]:
		batch.add(Shapes.rounded_box(Vector3(2.4, 2.0, 2.4), 0.3), Transform3D(Basis.IDENTITY, Vector3(x, -0.4, 0)), white)
	add_child(batch.instance())
	var banner := MeshInstance3D.new()
	banner.mesh = Shapes.rounded_box(Vector3(9.0 if is_finish else 4.2, 2.6, 0.4), 0.2)
	banner.material_override = Shapes.mat(UIKit.NAVY, 0.6)
	banner.position.y = height - 1.6
	add_child(banner)
	_label = Label3D.new()
	_label.text = text
	_label.font = load("res://assets/fonts/LilitaOne-Regular.ttf")
	_label.font_size = 160
	_label.pixel_size = 0.013
	_label.outline_size = 0
	_label.modulate = color.lightened(0.3)
	_label.position = Vector3(0, height - 1.6, 0.24)
	add_child(_label)
	for x: float in [-half, half]:
		var body := StaticBody3D.new()
		body.collision_layer = ArcadeVehicle.LAYER_WORLD
		body.collision_mask = 0
		var shape := CollisionShape3D.new()
		shape.shape = BoxShape3D.new()
		(shape.shape as BoxShape3D).size = Vector3(1.8, 3.0, 2.0)
		shape.position = Vector3(x, 0.5, 0)
		body.add_child(shape)
		add_child(body)


func light_up() -> void:
	_glow.albedo_color = UIKit.LIME
	_glow.emission = UIKit.LIME
	_glow.emission_energy_multiplier = 0.9
	_label.modulate = UIKit.LIME


func reset(is_finish := false) -> void:
	var color := UIKit.SUN if is_finish else UIKit.SKY
	_glow.albedo_color = color
	_glow.emission = color
	_glow.emission_energy_multiplier = 0.25
	_label.modulate = color.lightened(0.3)
