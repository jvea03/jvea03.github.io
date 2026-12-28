extends MapBase
## Map 3: tropical island. Beach roads, plank bridges over open water, and a cave.


func _configure() -> void:
	music = "race_sunny"
	water_level = 0.0
	fall_limit = 60.0
	sky = {"top": Color("1c8fe0"), "horizon": Color("a6e8fb"), "ground": Color("6ccfd8"), "cloud": Color.WHITE, "clouds": 0.50, "stars": 0.0}
	sun_angles = Vector2(-52, 48)
	sun_energy = 1.12
	ambient_energy = 0.52
	fog_color = Color("c2f2fb")
	terrain_margin = 200.0
	terrain = {"ground": "sand", "cliff": "rock", "a": Color("59a841"), "b": Color("7fbd48"), "side": Color("a58b6f"), "low": Color("e9ca86"), "low_height": 4.5, "surface": "sand"}
	styles = {
		"sand": {"texture": "sand", "tint": Color("e6c27c"), "side": Color("d9b877"), "surface": "sand"},
		"path": {"texture": "dirt", "tint": Color("dfae74"), "side": Color("b98852"), "surface": "dirt"},
		"plank": {"texture": "wood", "tint": Color("d99f5c"), "side": Color("8e5e31"), "surface": "wood", "scale": 0.13, "skirt": 0.9},
		"ramp": {"texture": "wood", "tint": Color("f2bd6d"), "side": Color("a8713a"), "surface": "wood", "edge": "curb", "a": Color("fff6e0"), "b": Color("16b8b0"), "scale": 0.13},
	}


func rail_material() -> Material:
	return Shapes.textured("wood", Color("b9793f"), 0.3)


func _layout(c: Course) -> void:
	c._pos = Vector3(0, 9, 0)
	c.style("ramp", 16).road(66).ramp(16, 4).gap(10, 5, 2.5).style("sand", 18).road(140, 0, -5).road(110, -55)
	c.style("plank", 13).elevated(true).road(130, 0, 2).road(70, 30).elevated().style("ramp", 13).ramp(14, 3).gap(18, 4).elevated(true).style("plank", 14).road(70).ground()
	c.style("path", 16).road(110, 45, 8).road(80, 0, 6).road(110, -60, 2).road(120, 0, -3)
	c.style("ramp", 14).ramp(15, 3.8).gap(22, 6, 6).style("path", 17).road(100, 0, -5).road(110, 60, -4)
	c.style("sand", 18).road(120, 0, -2).road(90, -40)
	c.style("plank", 12).elevated(true).road(90).elevated().style("ramp", 12).ramp(14, 3.2).gap(20, 3.5).elevated(true).style("plank", 12).road(60).elevated().style("ramp").ramp(14, 3).gap(18, 3.5).elevated(true).style("plank", 14).road(60).ground()
	c.style("sand", 18).road(100, 25, 2).road(160)


func _branches(c: Course) -> void:
	c.branch(150, 330, 23, 1, 9, "sand")
	c.branch(585, 835, 21, 5, 11, "plank", true, [[0.50, 0.555]])
	c.branch(1130, 1330, -23, 1, 9, "sand")


func _terrain_offset(x: float, _z: float, dist: float, noise: float) -> float:
	# Land falls into the sea away from the road, with hills on one side.
	var hills := smoothstep(20.0, 80.0, dist) * (6.0 + noise * 26.0)
	return hills - smoothstep(35.0, 150.0, dist) * 22.0 + noise * 2.0


func _obstacle(xform: Transform3D) -> void:
	if rng.randf() < 0.5:
		Props.rock(self, xform, rng.randf_range(1.3, 2.0), Shapes.textured("rock", Color("b8a890"), 0.15))
	else:
		_crate(xform, 2.3)


func _decorate() -> void:
	coins(35, 60)
	coins(82, 130, 0, 0, 5)
	coins(160, 220, 4, -4)
	coins(330, 420, -3, 3)
	coins(525, 565, 0, 0, 3)
	coins(660, 740, -4, 4)
	coins(850, 930, 4, -4)
	coins(1040, 1085, 0, 0, 3)
	coins(1130, 1190, -4, 4)
	coins(1300, 1380, 4, -4)
	coins(1490, 1530, 0, 0, 3)
	coins(1580, 1620, 0, 0, 3)
	branch_coins(0, 0.2, 0.8, 3)
	branch_coins(1)
	branch_coins(2, 0.2, 0.8, 3)
	for d: float in [150, 490, 780, 990, 1440]:
		boost_pad(d)
	secret_beside(270, 48, 2.0)
	secret(course.branches[1].points[int(course.branches[1].size() * 0.6)] + Vector3(0, 2.2, 0))
	secret(course.branches[2].points[int(course.branches[2].size() * 0.5)] + Vector3(0, 2.0, 0))
	hazard(MovingHazard.Kind.HAMMER, _calm_near(720), Color("16b8b0"))
	hazard(MovingHazard.Kind.SPINNER, _calm_near(1240), Color("ff7a4d"))
	supports(290, 620, 13, 0.45, Shapes.textured("wood", Color("8e5e31"), 0.15), 0.6)
	supports(1330, 1700, 13, 0.45, Shapes.textured("wood", Color("8e5e31"), 0.15), 0.6)

	var stone := Shapes.textured("rock", Color("b39d84"), 0.08)
	stone.cull_mode = BaseMaterial3D.CULL_DISABLED
	# A cave over the inland climb, and a second one hiding the shortcut's gem.
	tunnel(850, 925, 13.5, stone, 1.3)
	var hidden := course.branches[2]
	var cave := hidden.points[int(hidden.size() * 0.5)]
	Props.arch_rock(self, Transform3D(Basis(hidden.rights[int(hidden.size() * 0.5)], Vector3.UP, hidden.rights[int(hidden.size() * 0.5)].cross(Vector3.UP)), cave - Vector3(0, 1, 0)), 6.5, 9, stone)

	var grass := ShaderMaterial.new()
	grass.shader = preload("res://assets/materials/foliage.gdshader")
	grass.set_shader_parameter("root_color", Color("2f8f3f"))
	grass.set_shader_parameter("tip_color", Color("b8e35a"))
	ground_cover(3800, 3, 60, MapBase.blade_tuft(6, 1.0, 0.13), grass, Vector2(0.9, 2.2), 90)

	scatter(110, 13, 70, 3.5, func(f: Transform3D) -> void: Props.palm(self, f, rng.randf_range(10, 19)))
	scatter(55, 14, 80, 4, func(f: Transform3D) -> void: Props.rock(self, f, rng.randf_range(1.2, 5.5), Shapes.textured("rock", Color("b8a890"), 0.12)))
	scatter(34, 13, 50, 3, func(f: Transform3D) -> void: Props.flower(self, f, rng.randf_range(3, 5), [Color("ff4f7b"), Color("ffb02e"), Color("ff7a4d")].pick_random()))
	scatter(9, 24, 50, 9, _hut)
	for i in 5:
		var d := _calm_near(190.0 + i * 290.0)
		for k in 6:
			var row: Array = [[-1.5, 0], [0, 0], [1.5, 0], [-0.75, 1.4], [0.75, 1.4], [0, 2.8]][k]
			loose_box(Vector3(1.3, 1.3, 1.3), course.at(d, (4.0 if i % 2 else -4.0) + row[0], 0.7 + row[1]), Shapes.textured("wood", Color("d9a566"), 0.3), 16)
	for i in 9:
		loose_ball(1.6, beside(rng.randf_range(160, 420), rng.randf_range(12, 20) * (1 if i % 2 else -1), 2.5), Shapes.mat([Color("ff5f5f"), Color("ffffff"), Color("ffd23c")][i % 3], 0.4), 6)
	for i in 7:
		var s := course.sample(300.0 + i * 190.0)
		var p: Vector3 = s.position + s.right * (150.0 if i % 2 else -150.0)
		_boat(Transform3D(Basis(Vector3.UP, i * 1.3), Vector3(p.x, 0.3, p.z)))


func _crate(xform: Transform3D, size: float) -> void:
	block(Vector3.ONE * size, xform * Transform3D(Basis.IDENTITY, Vector3(0, size * 0.5, 0)), Shapes.textured("wood", Color("d9a566"), 0.2), 0.1)
	for y: float in [0.08, 0.92]:
		dress(Shapes.box(Vector3(size * 1.06, size * 0.13, size * 1.06)), xform * Transform3D(Basis.IDENTITY, Vector3(0, size * y, 0)), Shapes.mat(Color("9a6636"), 0.8))


func _hut(f: Transform3D) -> void:
	pillar(5, 5, 6, f * Transform3D(Basis.IDENTITY, Vector3(0, 3, 0)), Shapes.textured("wood", Color("e2b678"), 0.15), 14)
	dress(Shapes.cylinder(7.5, 0.3, 5.5, 14), f * Transform3D(Basis.IDENTITY, Vector3(0, 8.4, 0)), Shapes.textured("grass", Color("dcb45c"), 0.3))
	dress(Shapes.box(Vector3(2.4, 4, 0.4)), f * Transform3D(Basis.IDENTITY, Vector3(0, 2, 5)), Shapes.mat(Color("6d4527"), 0.8))


func _boat(f: Transform3D) -> void:
	dress(Shapes.loft([Vector4(-9, 1.6, 2.6, 0.2), Vector4(-6, 0, 2.4, 2.2), Vector4(0, -0.6, 2.2, 3.0), Vector4(7, -0.2, 2.3, 2.6), Vector4(8, 0.2, 2.4, 2.2)], 3.0), f, Shapes.mat(Color("ffffff"), 0.4))
	dress(Shapes.cylinder(0.2, 0.15, 17, 8), f * Transform3D(Basis.IDENTITY, Vector3(0, 9.5, -1)), Shapes.mat(Color("a8713a"), 0.7))
	dress(Shapes.extrude([Vector2(0.4, 3.5), Vector2(8, 3.5), Vector2(0.4, 17)], 0.12), f * Transform3D(Basis(Vector3.UP, -PI * 0.5), Vector3(0, 0, -1)), Shapes.mat([Color("ff5f5f"), Color("ffb02e"), Color("2a8cf0")][rng.randi() % 3], 0.8))
