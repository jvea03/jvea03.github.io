extends MapBase
## Map 2: a giant house. Countertops, tables and shelves linked by jumps, with the floor far below.

const PAINTED: Array[Color] = [Color("e8574a"), Color("f4a934"), Color("3c93d6"), Color("4fae72"), Color("8a63c9")]


func _configure() -> void:
	music = "race_sunny"
	fall_limit = 7.0
	sky = {"top": Color("f1cf9d"), "horizon": Color("ffe2b4"), "ground": Color("c49a6a"), "cloud": Color("fff8ec"), "clouds": 0.15, "stars": 0.0}
	sun_color = Color("ffe9c7")
	sun_angles = Vector2(-56, -28)
	ambient_energy = 0.55
	sun_energy = 0.95
	fog_color = Color("f6d3a0")
	fog_density = 0.0006
	flat_floor = {"texture": "wood", "tint": Color("d79c60"), "scale": 0.018, "surface": "wood", "y": 0.0, "rough": 0.45}
	styles = {
		"counter": {"texture": "marble", "tint": Color("cfc9bd"), "side": Color("6fa3b8"), "surface": "tile", "scale": 0.05, "rough": 0.25, "skirt": 2.2, "edge": "line", "a": Color("c9b48a")},
		"table": {"texture": "wood", "tint": Color("c9803f"), "side": Color("9a5c2b"), "surface": "wood", "scale": 0.08, "skirt": 2.0, "rough": 0.4},
		"book": {"texture": "wood", "tint": Color("e8574a"), "side": Color("f7efdc"), "surface": "wood", "scale": 0.03, "skirt": 3.0, "edge": "line", "a": Color("ffd98a")},
		"carpet": {"texture": "carpet", "tint": Color("5b7fd1"), "side": Color("41599c"), "surface": "carpet", "scale": 0.10, "edge": "curb", "a": Color("fff3dc"), "b": Color("f4a934"), "skirt": 1.6},
		"quilt": {"texture": "carpet", "tint": Color("ea7fa0"), "side": Color("c65f80"), "surface": "carpet", "scale": 0.05, "edge": "curb", "a": Color("fff6ef"), "b": Color("8a63c9"), "skirt": 9.0},
		"shelf": {"texture": "wood", "tint": Color("f0d2a4"), "side": Color("c9a26c"), "surface": "wood", "scale": 0.10, "skirt": 1.8},
	}


func _layout(c: Course) -> void:
	c._pos = Vector3(0, 34, 0)
	# Kitchen: counter, sink gap, dining table.
	c.elevated().style("counter", 18).road(66).style("book").ramp(16, 4).gap(10, 4.5).style("counter", 20).road(150)
	c.style("book", 16).ramp(14, 3).gap(16, 4).style("counter", 20).road(120, 0, -1).road(80, 25)
	c.style("book", 15).ramp(14, 3.2).gap(20, 6).style("table", 26).road(170)
	c.style("book", 15).ramp(14, 3).gap(18, 7).style("table", 17).road(70, -50, -2)
	# Living room: sofa back down to the rug and up the bookcase.
	c.style("carpet", 18).road(130, 0, -11).road(110, 60, -4).road(90)
	c.style("shelf", 14).road(90, 0, 8).road(80, -60, 6).ramp(14, 3).gap(18, 5).road(90, 0, 2)
	# Bedroom: desk, bed and the last leap to the toy shelf.
	c.style("book", 15).ramp(15, 3.8).gap(24, 6).style("quilt", 24).road(150, 25)
	c.style("shelf", 14).road(60, 0, 4).style("book").ramp(14, 3.4).gap(20, 5).style("table", 20).road(110).road(140)


func _branches(c: Course) -> void:
	c.branch(250, 420, 23, 5, 9, "shelf", true, [[0.48, 0.55]])
	c.branch(770, 960, -23, -5, 9, "book", true)
	c.branch(1240, 1420, 23, 6, 9, "shelf", true, [[0.46, 0.54]])


func _obstacle(xform: Transform3D) -> void:
	match rng.randi() % 3:
		0: Props.mug(self, xform, rng.randf_range(2.6, 3.6), PAINTED.pick_random())
		1: Props.book(self, xform, Vector3(3.4, 1.8, 2.4), PAINTED.pick_random())
		2: Props.toy_block(self, xform, 2.6, PAINTED.pick_random(), "HOUSE"[rng.randi() % 5])


func _decorate() -> void:
	coins(35, 60)
	coins(82, 130, 0, 0, 5)
	coins(160, 220, -5, 5)
	coins(250, 285, 0, 0, 3)
	coins(320, 400, 5, -5)
	coins(485, 525, 0, 0, 3)
	coins(560, 640, -8, 8)
	coins(700, 740, 0, 0, 3)
	coins(840, 900, 4, -4)
	coins(1000, 1060, -4, 4)
	coins(1190, 1225, 0, 0, 3)
	coins(1330, 1375, 0, 0, 3)
	coins(1420, 1500, -7, 7)
	branch_coins(0)
	branch_coins(1, 0.2, 0.8, 3)
	branch_coins(2)
	for d: float in [150, 215, 440, 655, 1155, 1290]:
		boost_pad(d)
	secret(course.branches[1].points[int(course.branches[1].size() * 0.5)] + Vector3(0, 2.0, 0))
	secret(course.at(620, -11, 2.0).origin)
	secret(course.at(1450, 10.0, 2.0).origin)
	hazard(MovingHazard.Kind.SLIDER, _calm_near(380), PAINTED[1])
	hazard(MovingHazard.Kind.SPINNER, _calm_near(940), PAINTED[4])

	# Furniture under the road, so counters and tables read as furniture instead of floating strips.
	_cabinets(0, 445)
	_legs(500, 660, 3.0)
	_legs(720, 790, 2.2)
	supports(1040, 1250, 26, 1.0, Shapes.mat(Color("6c7a89"), 0.5, 0.3))
	_cabinets(1530, course.length)

	for spot: Array in [[185, -7], [345, 7], [590, 9], [615, -9], [1465, -9]]:
		Props.mug(self, course.at(_calm_near(spot[0]), spot[1]), 4.2, PAINTED.pick_random())
	for i in 4:
		var d := _calm_near([200.0, 560.0, 900.0, 1500.0][i])
		for k in 6:
			var row: Array = [[-1.4, 0], [0, 0], [1.4, 0], [-0.7, 1.35], [0.7, 1.35], [0, 2.7]][k]
			loose_box(Vector3(1.25, 1.25, 1.25), course.at(d, (5.0 if i % 2 else -5.0) + row[0], 0.65 + row[1]), Shapes.mat(Color("fffaf0") if k % 2 else Color("f3e3c8"), 0.6), 10)
	_plates(630, 0)
	for spot: Array in [[880, 34, "f4a934"], [1090, -44, "e8574a"], [1420, 52, "8a63c9"]]:
		Props.lamp(self, beside(spot[0], spot[1]), 74, Color(spot[2] as String).lightened(0.45))
	for spot: Array in [[540, 46, 0.4], [640, -46, 3.4], [610, 48, -0.2]]:
		var f := beside(spot[0], spot[1])
		f.basis = f.basis * Basis(Vector3.UP, spot[2] + (PI * 0.5 if spot[1] > 0 else 0.0))
		Props.chair(self, f, 17, Shapes.textured("wood", Color("b06d35"), 0.04), PAINTED[int(absf(spot[0])) % 5])
	_fridge(beside(120, 62))
	_stove(beside(250, -52))
	_sofa(beside(860, 72))
	_bookcase(beside(1130, 60))
	_bed(1390)
	scatter(22, 40, 90, 14, func(f: Transform3D) -> void: Props.toy_block(self, f, rng.randf_range(7, 12), PAINTED.pick_random(), "PLAYTOY"[rng.randi() % 7]))
	scatter(14, 40, 90, 14, func(f: Transform3D) -> void: Props.book(self, f, Vector3(20, rng.randf_range(4, 9), 14), PAINTED.pick_random()))
	scatter(8, 40, 90, 14, func(f: Transform3D) -> void: Props.pencil(self, f, 34, PAINTED.pick_random()))
	_rooms()


## Room walls that follow the course, with a doorway where the road passes between rooms.
func _rooms() -> void:
	var colors: Array[Color] = [Color("8fcfc3"), Color("f2b866"), Color("a3b4ea")]
	var bounds: Array[float] = [-60.0, 745.0, 1255.0, course.length + 40.0]
	for room in 3:
		var paint := Shapes.mat(colors[room], 0.9)
		var trim := Shapes.mat(Color("fffaf0"), 0.7)
		for side: float in [-1.0, 1.0]:
			var d := maxf(bounds[room], 0.0)
			while d < minf(bounds[room + 1], course.length):
				var f := beside(d, side * 128.0)
				if course.clearance(f.origin) > 70.0:
					dress(Shapes.box(Vector3(2, 130, 44)), f * Transform3D(Basis.IDENTITY, Vector3(0, 65, 0)), paint)
					dress(Shapes.box(Vector3(3, 9, 44)), f * Transform3D(Basis.IDENTITY, Vector3(-side * 0.8, 4.5, 0)), trim)
					if int(d / 38.0) % 4 == 1:
						_window(f * Transform3D(Basis.IDENTITY, Vector3(-side * 1.6, 72, 0)))
					elif int(d / 38.0) % 4 == 3:
						_picture(f * Transform3D(Basis(Vector3.UP, -side * PI * 0.5), Vector3(-side * 1.6, 70, 0)))
				d += 38.0
		if room > 0:
			_doorway(bounds[room], paint, trim)
	for d: float in [0.0, course.length]:
		var f := beside(d, 0)
		dress(Shapes.box(Vector3(280, 130, 2)), f * Transform3D(Basis.IDENTITY, Vector3(0, 65, 62 if d == 0.0 else -62)), Shapes.mat(colors[0 if d == 0.0 else 2], 0.9))


func _doorway(d: float, paint: Material, trim: Material) -> void:
	var f := beside(d, 0)
	for side: float in [-1.0, 1.0]:
		dress(Shapes.box(Vector3(94, 130, 3)), f * Transform3D(Basis.IDENTITY, Vector3(side * 81, 65, 0)), paint)
		dress(Shapes.box(Vector3(4, 86, 6)), f * Transform3D(Basis.IDENTITY, Vector3(side * 33, 43, 0)), trim)
	dress(Shapes.box(Vector3(70, 46, 3)), f * Transform3D(Basis.IDENTITY, Vector3(0, 107, 0)), paint)
	dress(Shapes.box(Vector3(70, 4, 6)), f * Transform3D(Basis.IDENTITY, Vector3(0, 86, 0)), trim)


func _window(f: Transform3D) -> void:
	dress(Shapes.box(Vector3(1, 40, 30)), f, Shapes.mat(Color("bfe9ff"), 0.1, 0.0, 0.9))
	var white := Shapes.mat(Color("ffffff"), 0.6)
	for z: float in [-15, 0, 15]:
		dress(Shapes.box(Vector3(2, 42, 1.6)), f * Transform3D(Basis.IDENTITY, Vector3(0, 0, z)), white)
	for y: float in [-20, 0, 20]:
		dress(Shapes.box(Vector3(2, 1.6, 32)), f * Transform3D(Basis.IDENTITY, Vector3(0, y, 0)), white)


func _picture(f: Transform3D) -> void:
	dress(Shapes.box(Vector3(26, 20, 1.2)), f, Shapes.mat(Color("8a5a2f"), 0.5))
	dress(Shapes.box(Vector3(22, 16, 1.6)), f, Shapes.mat(Color("fff6e2"), 0.8))
	dress(Shapes.sphere(1.0, 12), f * Transform3D(Basis.from_scale(Vector3(4, 4, 0.6)), Vector3(4, 3, 1.0)), Shapes.mat(PAINTED[1], 0.7))
	dress(Shapes.extrude([Vector2(-9, -7), Vector2(9, -7), Vector2(3, 0), Vector2(0, -2.5), Vector2(-4, 3)], 0.5), f * Transform3D(Basis.IDENTITY, Vector3(0, 0, 1.0)), Shapes.mat(PAINTED[3], 0.7))


func _cabinets(from: float, to: float) -> void:
	var body := Shapes.mat(Color("7fb4c6"), 0.6)
	var door := Shapes.mat(Color("93c6d6"), 0.55)
	var knob := Shapes.mat(Color("e0bd6a"), 0.3, 0.7)
	var d := from + 11.0
	while d < to:
		var s := course.sample(d)
		if s.solid and course.sample(d - 9).solid and course.sample(d + 9).solid:
			var h: float = s.position.y - 3.0
			var f := beside(d, 0)
			var w: float = s.width - 2.5
			block(Vector3(w, h, 20.5), f * Transform3D(Basis.IDENTITY, Vector3(0, h * 0.5, 0)), body, 0.2)
			for side: float in [-1.0, 1.0]:
				for z: float in [-5.0, 5.0]:
					dress(Shapes.rounded_box(Vector3(0.6, h * 0.8, 8.8), 0.25), f * Transform3D(Basis.IDENTITY, Vector3(side * (w * 0.5 + 0.2), h * 0.5, z)), door)
					dress(Shapes.sphere(0.6, 8), f * Transform3D(Basis.IDENTITY, Vector3(side * (w * 0.5 + 0.9), h * 0.7, z * 0.3)), knob)
		d += 21.0


func _legs(from: float, to: float, r: float) -> void:
	supports(from, to, (to - from) * 0.96, r, Shapes.textured("wood", Color("9a5c2b"), 0.05), 2.5)


func _plates(d: float, lateral: float) -> void:
	var x := course.at(d, lateral, 0.05)
	dress(Shapes.lathe([Vector2(0, 0.001), Vector2(0.05, 3.2), Vector2(0.5, 5.0), Vector2(0.35, 3.2), Vector2(0.25, 0.001)], 36), Transform3D(x.basis * Basis(Vector3.BACK, PI * 0.5), x.origin), Shapes.mat(Color("ffffff"), 0.2))


func _fridge(f: Transform3D) -> void:
	var white := Shapes.mat(Color("f2f6f8"), 0.3)
	block(Vector3(44, 104, 40), f * Transform3D(Basis.IDENTITY, Vector3(0, 52, 0)), white, 3.0, "tile")
	dress(Shapes.box(Vector3(0.6, 0.8, 40.2)), f * Transform3D(Basis.IDENTITY, Vector3(-22, 66, 0)), Shapes.mat(Color("9fb0ba"), 0.5))
	for y: float in [50, 80]:
		dress(Shapes.rounded_box(Vector3(2.5, 18, 2), 0.8), f * Transform3D(Basis.IDENTITY, Vector3(-24, y, 15)), Shapes.mat(Color("b7c4cc"), 0.25, 0.8))
	for i in 5:
		dress(Shapes.rounded_box(Vector3(0.8, 4, 4), 0.3), f * Transform3D(Basis(Vector3.RIGHT, i * 0.7), Vector3(-22.4, 56 + (i * 7) % 30, -14 + i * 5)), Shapes.mat(PAINTED[i], 0.5))


func _stove(f: Transform3D) -> void:
	var steel := Shapes.mat(Color("dfe5ea"), 0.3, 0.4)
	block(Vector3(38, 36, 40), f * Transform3D(Basis.IDENTITY, Vector3(0, 18, 0)), steel, 1.5, "tile")
	dress(Shapes.box(Vector3(0.6, 18, 28)), f * Transform3D(Basis.IDENTITY, Vector3(19.2, 16, 0)), Shapes.mat(Color("20242c"), 0.1, 0.3))
	for x: float in [-9, 9]:
		for z: float in [-10, 10]:
			dress(Shapes.torus(4.0, 5.4, 28, 8), f * Transform3D(Basis.IDENTITY, Vector3(x, 36.6, z)), Shapes.mat(Color("30343c"), 0.5))
	pillar(8, 9, 13, f * Transform3D(Basis.IDENTITY, Vector3(9, 43.5, 10)), Shapes.mat(PAINTED[0], 0.3), 28)


func _sofa(f: Transform3D) -> void:
	var cloth := Shapes.textured("carpet", Color("4fae9a"), 0.05)
	block(Vector3(34, 14, 92), f * Transform3D(Basis.IDENTITY, Vector3(0, 9, 0)), cloth, 3.0, "carpet")
	block(Vector3(14, 38, 92), f * Transform3D(Basis.IDENTITY, Vector3(18, 22, 0)), cloth, 4.0, "carpet")
	for z: float in [-46, 46]:
		block(Vector3(36, 25, 12), f * Transform3D(Basis.IDENTITY, Vector3(0, 14, z)), cloth, 4.0, "carpet")
	for i in 3:
		dress(Shapes.rounded_box(Vector3(8, 18, 18), 3.0), f * Transform3D(Basis(Vector3.FORWARD, 0.3), Vector3(8, 25, -27 + i * 27)), Shapes.mat(PAINTED[i + 1], 0.9))


func _bookcase(f: Transform3D) -> void:
	var wood := Shapes.textured("wood", Color("9c6233"), 0.03)
	for z: float in [-40, 40]:
		block(Vector3(18, 96, 3), f * Transform3D(Basis.IDENTITY, Vector3(0, 48, z)), wood, 0.5)
	for y: float in [2, 25, 48, 71, 95]:
		block(Vector3(18, 2.5, 82), f * Transform3D(Basis.IDENTITY, Vector3(0, y, 0)), wood, 0.4)
	for shelf in 4:
		var z := -36.0
		while z < 34.0:
			var w := rng.randf_range(2.5, 5.0)
			var h := rng.randf_range(13, 19)
			dress(Shapes.rounded_box(Vector3(12, h, w), 0.4), f * Transform3D(Basis.IDENTITY, Vector3(0, 3.4 + shelf * 23 + h * 0.5, z)), Shapes.mat(PAINTED[rng.randi() % 5].lerp(Color.WHITE, rng.randf() * 0.25), 0.7))
			z += w + 0.4


func _bed(d: float) -> void:
	var wood := Shapes.textured("wood", Color("b87a45"), 0.03)
	var s := course.sample(d)
	var f := beside(d, -34)
	var h: float = s.position.y
	block(Vector3(44, h - 6, 120), f * Transform3D(Basis.IDENTITY, Vector3(0, (h - 6) * 0.5, -10)), Shapes.textured("carpet", Color("f6e7ee"), 0.04), 4.0, "carpet")
	block(Vector3(48, h + 26, 5), f * Transform3D(Basis.IDENTITY, Vector3(0, (h + 26) * 0.5, -74)), wood, 1.5)
	for x: float in [-10, 12]:
		dress(Shapes.rounded_box(Vector3(20, 9, 26), 4.0), f * Transform3D(Basis.IDENTITY, Vector3(x, h - 1, -54)), Shapes.mat(Color("ffffff"), 0.9))
