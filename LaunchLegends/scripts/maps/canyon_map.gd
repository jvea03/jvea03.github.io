extends MapBase
## Map 4: desert canyon. Big climbs, wide gaps and steep walls close to the road.

var _rock: StandardMaterial3D


func _configure() -> void:
	music = "race_dusty"
	sky = {"top": Color("3f8fd8"), "horizon": Color("ffe3b8"), "ground": Color("d99a62"), "cloud": Color("fff4e4"), "clouds": 0.28, "stars": 0.0}
	sun_angles = Vector2(-38, 55)
	sun_color = Color("ffe0b0")
	sun_energy = 1.45
	ambient_energy = 0.7
	fog_color = Color("ffdcae")
	fog_density = 0.0014
	terrain = {"ground": "sand", "cliff": "rock", "a": Color("eeb476"), "b": Color("f7cb8c"), "side": Color("d0703f"), "bands": 0.22, "surface": "sand"}
	terrain_margin = 170.0
	styles = {
		"sand": {"texture": "sand", "tint": Color("f1c081"), "side": Color("cf955c"), "surface": "sand"},
		"road": {"texture": "asphalt", "tint": Color("8d7f7c"), "side": Color("b77248"), "surface": "road", "edge": "line", "a": Color("ffe7b0"), "center": 1.0},
		"rock": {"texture": "rock", "tint": Color("dc8a58"), "side": Color("b8633a"), "surface": "rock"},
		"ramp": {"texture": "wood", "tint": Color("d99a5b"), "side": Color("8f5c34"), "surface": "wood", "edge": "curb", "a": Color("fff1d8"), "b": Color("e2542f"), "scale": 0.13},
	}
	_rock = Shapes.textured("rock", Color("d47a4a"), 0.06)


func _layout(c: Course) -> void:
	c._pos = Vector3(0, 60, 0)
	c.style("ramp", 16).road(66).ramp(17, 5).gap(12, 6, 5).style("road", 16).road(170, 0, -16).road(120, 60, -4)
	c.style("ramp", 15).ramp(16, 4).gap(24, 5, 14).style("rock", 18).road(110, 0, -5).road(120, -75, 6)
	c.style("sand", 19).road(90, 0, 8).road(60, 0, -8).road(70, 0, 7).road(60, 0, -7)
	c.style("ramp", 15).ramp(17, 5).gap(28, 7, 18).style("road", 17).road(130, 0, -8).road(120, 55, 8).road(70, 0, 6)
	c.style("rock", 16).road(100, -50, 6).style("ramp", 15).ramp(17, 5).gap(30, 9, 22).style("sand", 20).road(130, 0, -14).road(100, 40)
	c.style("ramp", 15).road(40, 0, 3).ramp(17, 5).gap(26, 8, 16).style("road", 17).road(120, -30, -6).road(170)


func _branches(c: Course) -> void:
	c.branch(180, 400, -20, 5, 11, "rock", true)
	c.branch(590, 780, 23, 3, 9, "rock")
	c.branch(1010, 1240, -23, -4, 9, "sand")


func _terrain_offset(_x: float, _z: float, dist: float, noise: float) -> float:
	# Terraced walls: noise decides how close each step comes to the road.
	var wall := smoothstep(34.0, 58.0, dist + noise * 26.0) * 26.0 + smoothstep(74.0, 100.0, dist + noise * 40.0) * 30.0
	return wall + noise * 3.0


func _obstacle(xform: Transform3D) -> void:
	if rng.randf() < 0.65:
		Props.rock(self, xform, rng.randf_range(1.4, 2.2), _rock)
	else:
		Props.cactus(self, xform, rng.randf_range(3.6, 5.0))


func _decorate() -> void:
	coins(35, 60)
	coins(83, 140, 0, 0, 6)
	coins(170, 240, 4, -4)
	coins(395, 445, 0, 0, 4)
	coins(500, 580, -4, 4)
	coins(660, 860, 0, 0)
	coins(945, 1000, 0, 0, 4)
	coins(1060, 1130, 4, -4)
	coins(1420, 1475, 0, 0, 4)
	coins(1520, 1580, -5, 5)
	branch_coins(0)
	branch_coins(1, 0.2, 0.8, 3)
	branch_coins(2, 0.2, 0.8, 3)
	for d: float in [155, 365, 900, 1355, 1385, 1650]:
		boost_pad(d)
	secret(course.branches[0].points[int(course.branches[0].size() * 0.6)] + Vector3(0, 2.2, 0))
	secret_beside(700, -30, 2.2)
	secret(course.branches[2].points[int(course.branches[2].size() * 0.45)] + Vector3(0, 2.0, 0))
	hazard(MovingHazard.Kind.SLIDER, _calm_near(560), Color("e2542f"))
	hazard(MovingHazard.Kind.HAMMER, _calm_near(1180), Color("ffb02e"))
	for d: float in [505, 925, 1540]:
		Props.arch_rock(self, Transform3D(Basis(course.sample(d).right, Vector3.UP, (course.sample(d).right as Vector3).cross(Vector3.UP)), course.sample(d).position - Vector3(0, 2, 0)), course.sample(d).width * 0.5 + 3.0, 21, _rock)
	scatter(70, 14, 55, 3.5, func(f: Transform3D) -> void: Props.cactus(self, f, rng.randf_range(4, 11)))
	scatter(110, 13, 90, 4, func(f: Transform3D) -> void: Props.rock(self, f, rng.randf_range(1.0, 7.0), _rock))
	scatter(26, 60, 160, 30, _hoodoo)
	var dry := ShaderMaterial.new()
	dry.shader = preload("res://assets/materials/foliage.gdshader")
	dry.set_shader_parameter("root_color", Color("a8803f"))
	dry.set_shader_parameter("tip_color", Color("ead28a"))
	ground_cover(1700, 3, 45, MapBase.blade_tuft(7, 0.8, 0.07), dry, Vector2(0.9, 2.0), 80)
	for i in 5:
		var d := _calm_near(200.0 + i * 300.0)
		for k in 5:
			loose(Shapes.cylinder(0.65, 0.65, 1.7, 14), _barrel_shape(), course.at(d + (k % 2) * 1.6, (4.5 if i % 2 else -4.5) + (k - 2) * 1.5, 0.95), Shapes.mat([Color("e2542f"), Color("ffb02e")][k % 2], 0.5, 0.2), 22)
	for i in 4:
		_billboard(beside(300.0 + i * 370.0, 38 if i % 2 else -38), ["BIG AIR", "SEND IT", "FULL TILT", "NO BRAKES"][i], i % 2 == 1)


func _barrel_shape() -> Shape3D:
	var shape := CylinderShape3D.new()
	shape.radius = 0.65
	shape.height = 1.7
	return shape


func _hoodoo(f: Transform3D) -> void:
	var h := rng.randf_range(26, 60)
	var y := -4.0
	var r := h * 0.22
	for i in 5:
		var step := h / 5.0
		dress(Shapes.cylinder(r, r * rng.randf_range(0.78, 1.05), step * 1.04, 11), f * Transform3D(Basis(Vector3.UP, i), Vector3(0, y + step * 0.5, 0)), _rock)
		y += step
		r *= rng.randf_range(0.76, 0.98)
	dress(Shapes.cylinder(r * 1.5, r * 1.35, h * 0.10, 11), f * Transform3D(Basis.IDENTITY, Vector3(0, y, 0)), Shapes.textured("rock", Color("f0a873"), 0.06))


func _billboard(f: Transform3D, text: String, right_side: bool) -> void:
	f.basis = f.basis * Basis(Vector3.UP, -0.45 if right_side else 0.45)
	for x: float in [-5, 5]:
		pillar(0.35, 0.35, 11, f * Transform3D(Basis.IDENTITY, Vector3(x, 5, 0)), Shapes.mat(Color("6f4a30"), 0.9), 8)
	dress(Shapes.rounded_box(Vector3(14, 5.6, 0.5), 0.2), f * Transform3D(Basis.IDENTITY, Vector3(0, 9, 0.3)), Shapes.mat(Color("fff1d8"), 0.8))
	Props.sign_text(self, f * Transform3D(Basis.IDENTITY, Vector3(0, 9, 0.6)), text, 3.0, Color("d3431f"))
