extends MapBase
## Map 1: a giant backyard seen from toy-car height. Wide, forgiving roads.

const TOYS: Array[Color] = [Color("ef4b3f"), Color("ffb81c"), Color("3aa0f2"), Color("55c04b"), Color("a65ee0")]


func _configure() -> void:
	music = "race_sunny"
	sky = {"top": Color("2583e6"), "horizon": Color("c4ebff"), "ground": Color("9fcf7c"), "cloud": Color.WHITE, "clouds": 0.58, "stars": 0.0}
	terrain = {"ground": "grass", "cliff": "dirt", "a": Color("539c3b"), "b": Color("7fb842"), "side": Color("8a5f3a"), "surface": "grass"}
	styles = {
		"dirt": {"texture": "dirt", "tint": Color("b87f4c"), "scale": 0.07, "side": Color("8f6238"), "surface": "dirt"},
		"wood": {"texture": "wood", "tint": Color("e6ab62"), "side": Color("a8713a"), "surface": "wood", "edge": "curb", "a": Color("fff3dc"), "b": Color("ef4b3f"), "scale": 0.12},
		"stone": {"texture": "concrete", "tint": Color("cfc8bb"), "side": Color("9b9488"), "surface": "road", "edge": "line", "a": Color("fff8e6")},
	}


func _layout(c: Course) -> void:
	c.style("wood", 16).road(66).ramp(16, 4.2).gap(10, 4.5, 3).style("dirt", 17).road(150, 0, -5)
	c.road(110, 55, 3).road(50).style("wood").ramp(14, 3.2).gap(15, 3, 4).style("dirt").road(90, 0, -2).road(120, -80, 4)
	c.style("stone", 15).road(100, 0, 5).road(60, 20).style("wood").ramp(15, 4).gap(20, 5, 6).style("dirt", 17).road(110, 0, -8)
	c.road(130, 65).road(60, 0, 3).style("wood", 14).elevated().road(40, 0, 5).road(80, -35).ramp(14, 3).gap(18, 8.5, 5).ground()
	c.style("dirt", 17).road(110, 0, -3).road(120, -60, 5).style("stone", 15).road(80).style("wood").ramp(16, 4.5).gap(24, 5, 6)
	c.style("dirt", 18).road(120, 0, -6).road(110, 35).road(150)


func _branches(c: Course) -> void:
	c.branch(255, 480, 23, 7, 9, "wood", true, [[0.46, 0.53]])
	c.branch(640, 860, -23, 2, 9, "dirt")
	c.branch(1290, 1490, 23, 6, 9, "wood", true, [[0.5, 0.56]])


func _obstacle(xform: Transform3D) -> void:
	if rng.randf() < 0.5:
		Props.toy_block(self, xform, rng.randf_range(2.2, 3.0), TOYS.pick_random(), "LAUNCHGO"[rng.randi() % 8])
	else:
		Props.mushroom(self, xform, rng.randf_range(3.0, 4.2), Color("ef4b3f"))


func _decorate() -> void:
	# Coins: warm-up line, jump arcs, corners and the high routes.
	coins(35, 60)
	coins(82, 130, 0, 0, 5)
	coins(170, 235, -4, 4)
	coins(395, 440, 0, 0, 3)
	coins(470, 540, 4, -4)
	coins(735, 775, 0, 0, 3)
	coins(900, 960, -4, 4)
	coins(1100, 1150, 0, 0, 3)
	coins(1260, 1320, 3, -3)
	coins(1425, 1470, 0, 0, 3)
	coins(1540, 1620, -4, 4)
	branch_coins(0)
	branch_coins(1, 0.2, 0.8, 3)
	branch_coins(2)
	for d: float in [150, 370, 700, 1060, 1385]:
		boost_pad(d)
	secret(course.branches[0].points[int(course.branches[0].size() * 0.62)] + Vector3(0, 2.2, 0))
	secret_beside(790, 52, 2.0)
	secret_beside(1330, -48, 2.0)
	hazard(MovingHazard.Kind.HAMMER, _calm_near(930), TOYS[0])
	hazard(MovingHazard.Kind.SLIDER, _calm_near(1215), TOYS[2])

	supports(960, 1200, 22, 0.8, Shapes.textured("wood", Color("c78d50"), 0.12))
	for spot: Array in [[200, 5, 0], [330, -5, 1], [560, 5, 2], [1010, -5, 3], [1560, 5, 4]]:
		Props.toy_block(self, course.at(_calm_near(spot[0]), spot[1]), 2.6, TOYS[spot[2]], "LEGND"[spot[2]])

	var blade := MapBase.blade_tuft(5, 1.0, 0.10)
	var grass := ShaderMaterial.new()
	grass.shader = preload("res://assets/materials/foliage.gdshader")
	grass.set_shader_parameter("root_color", Color("3d8a31"))
	grass.set_shader_parameter("tip_color", Color("93c944"))
	ground_cover(9000, 2.5, 46, blade, grass, Vector2(1.0, 3.0), 90)
	ground_cover(900, 14, 60, blade, grass, Vector2(5.0, 9.0), 170)

	scatter(46, 16, 60, 5, func(f: Transform3D) -> void: Props.flower(self, f, rng.randf_range(8, 17), [Color("ff6f91"), Color("fff6e8"), Color("ffb02e"), Color("a878f0"), Color("ff4f4f")].pick_random()))
	scatter(26, 14, 50, 4, func(f: Transform3D) -> void: Props.mushroom(self, f, rng.randf_range(3, 8), [Color("ef4b3f"), Color("ff9a3c"), Color("c1543c")].pick_random()))
	scatter(26, 20, 70, 6, func(f: Transform3D) -> void: Props.rock(self, f, rng.randf_range(1.5, 4.5), Shapes.textured("rock", Color("b9b3a8"), 0.12)))
	scatter(16, 18, 48, 6, func(f: Transform3D) -> void: Props.toy_block(self, f, rng.randf_range(4, 8), TOYS.pick_random(), "ABCDEFGH"[rng.randi() % 8]))
	scatter(16, 80, 135, 16, func(f: Transform3D) -> void: Props.tree(self, f, rng.randf_range(42, 70), Color("4fa83d")))
	scatter(12, 22, 46, 8, func(f: Transform3D) -> void: _pot(f, rng.randf_range(8, 13)))
	scatter(9, 24, 46, 9, func(f: Transform3D) -> void: Props.pencil(self, f, rng.randf_range(16, 26), TOYS.pick_random()))
	for i in 14:
		var d := rng.randf_range(180, finish_distance)
		var r := rng.randf_range(1.6, 3.4)
		loose_ball(r, beside(d, (1 if i % 2 else -1) * rng.randf_range(13, 20), r + 0.3), Shapes.mat(TOYS.pick_random(), 0.4), 10)
	for i in 5:
		var d := _calm_near(210.0 + i * 270.0)
		for k in 6:
			var row: Array = [[-1.4, 0], [0, 0], [1.4, 0], [-0.7, 1.35], [0.7, 1.35], [0, 2.7]][k]
			loose_box(Vector3(1.25, 1.25, 1.25), course.at(d, (4.5 if i % 2 else -4.5) + row[0], 0.65 + row[1]), Shapes.mat(TOYS[(k + i) % 5], 0.5), 14)
	_fence()
	_house()
	_watering_can(beside(560, 44))
	_watering_can(beside(1480, -46))


func _pot(f: Transform3D, h: float) -> void:
	var clay := Shapes.mat(Color("d2703f"), 0.85)
	pillar(h * 0.30, h * 0.44, h, f * Transform3D(Basis.IDENTITY, Vector3(0, h * 0.5, 0)), clay, 24)
	dress(Shapes.torus(h * 0.40, h * 0.52, 28, 8), f * Transform3D(Basis.IDENTITY, Vector3(0, h * 0.95, 0)), clay)
	dress(Shapes.cylinder(h * 0.41, h * 0.41, 0.2, 24), f * Transform3D(Basis.IDENTITY, Vector3(0, h * 0.97, 0)), Shapes.mat(Color("5b3b26"), 0.95))
	for i in 3:
		Props.flower(self, f * Transform3D(Basis(Vector3.UP, i * 2.1), Vector3(cos(i * 2.1) * h * 0.2, h * 0.95, sin(i * 2.1) * h * 0.2)), h * 0.9, [Color("ff6f91"), Color("fff6e8"), Color("ffb02e")][i])


func _fence() -> void:
	var white := Shapes.textured("wood", Color("fbf6ea"), 0.05)
	for side: float in [-1.0, 1.0]:
		var d := 0.0
		while d < course.length:
			var f := beside(d, side * 118.0)
			if course.clearance(f.origin) > 60.0:
				f.origin.y -= 6.0
				dress(Shapes.rounded_box(Vector3(1.2, 46, 9.5), 0.5), f * Transform3D(Basis.IDENTITY, Vector3(0, 23, 0)), white)
				dress(Shapes.box(Vector3(1.0, 3.0, 13)), f * Transform3D(Basis.IDENTITY, Vector3(side * 1.0, 34, 0)), white)
			d += 11.5


func _house() -> void:
	var f := course.at(course.length, 0)
	f = Transform3D(Basis(course.sample(course.length).right, Vector3.UP, (course.sample(course.length).right as Vector3).cross(Vector3.UP)), f.origin)
	var wall := Shapes.textured("wood", Color("ffe6b8"), 0.02)
	dress(Shapes.box(Vector3(210, 110, 30)), f * Transform3D(Basis.IDENTITY, Vector3(0, 40, -90)), wall)
	dress(Shapes.extrude([Vector2(-120, 0), Vector2(120, 0), Vector2(0, 70)], 44), f * Transform3D(Basis.IDENTITY, Vector3(0, 95, -90)), Shapes.mat(Color("d8583f"), 0.8))
	dress(Shapes.box(Vector3(34, 72, 2)), f * Transform3D(Basis.IDENTITY, Vector3(0, 30, -74)), Shapes.mat(Color("2f7fc1"), 0.6))
	for x: float in [-65, 65]:
		dress(Shapes.box(Vector3(38, 34, 2)), f * Transform3D(Basis.IDENTITY, Vector3(x, 48, -74)), Shapes.mat(Color("8fd3f5"), 0.1, 0.3))
		dress(Shapes.box(Vector3(42, 4, 4)), f * Transform3D(Basis.IDENTITY, Vector3(x, 30, -73)), Shapes.mat(Color.WHITE, 0.6))
	block(Vector3(80, 7, 4), f * Transform3D(Basis.IDENTITY, Vector3(0, 1, -34)), Shapes.textured("concrete", Color("d8d2c5"), 0.08), 0.4)


func _watering_can(f: Transform3D) -> void:
	var tin := Shapes.mat(Color("3fb6a8"), 0.35, 0.2)
	pillar(9, 8, 17, f * Transform3D(Basis.IDENTITY, Vector3(0, 8.5, 0)), tin, 28)
	dress(Shapes.cylinder(1.8, 1.2, 1.0, 14), f * Shapes.between(Vector3(7, 5, 0), Vector3(20, 20, 0)), tin)
	dress(Shapes.cylinder(1.2, 3.4, 1.0, 18), f * Shapes.between(Vector3(19.4, 19.3, 0), Vector3(22, 22.4, 0)), tin)
	dress(Shapes.torus(6.2, 7.8, 28, 10), f * Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3(-7, 14, 0)), tin)
