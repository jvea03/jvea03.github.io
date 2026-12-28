extends MapBase
## Map 6: futuristic city at night. Elevated highways, rooftop jumps and little room for error.

const NEON: Array[Color] = [Color("22e4ff"), Color("ff3fc4"), Color("8a5cff"), Color("ffcf3a"), Color("3dffa2")]


func _configure() -> void:
	music = "race_neon"
	fall_limit = 9.0
	sky = {"top": Color("0c1030"), "horizon": Color("6a3a9c"), "ground": Color("1a1440"), "cloud": Color("7d4bb0"), "clouds": 0.30, "stars": 1.0}
	sun_angles = Vector2(-42, 30)
	sun_color = Color("cdd4ff")
	sun_energy = 1.15
	ambient_energy = 1.05
	fog_color = Color("4a2f86")
	fog_density = 0.0018
	flat_floor = {"texture": "metal", "tint": Color("2a2d52"), "scale": 0.02, "surface": "road", "y": 0.0, "rough": 0.35}
	styles = {
		"neon": {"texture": "asphalt", "tint": Color("4d5270"), "side": Color("20244a"), "surface": "road", "edge": "neon", "a": Color("22e4ff"), "center": 1.0, "skirt": 1.8, "rough": 0.45},
		"pink": {"texture": "metal", "tint": Color("5a5478"), "side": Color("2a2355"), "surface": "metal", "edge": "neon", "a": Color("ff3fc4"), "skirt": 1.8, "rough": 0.35},
		"roof": {"texture": "concrete", "tint": Color("5c627f"), "side": Color("1c2148"), "surface": "road", "edge": "neon", "a": Color("ffcf3a"), "skirt_to": 0.0, "windows": 1.1, "scale": 0.08},
		"ramp": {"texture": "metal", "tint": Color("6d5cb0"), "side": Color("35248a"), "surface": "metal", "edge": "neon", "a": Color("3dffa2"), "skirt": 2.2, "rough": 0.3},
	}


func rail_material() -> Material:
	return Shapes.mat(Color("5b63a8"), 0.35, 0.4)


func _layout(c: Course) -> void:
	c._pos = Vector3(0, 70, 0)
	c.elevated().style("ramp", 16).road(66).ramp(17, 5).gap(12, 7).style("roof", 24).road(130, 0, -3)
	c.elevated(true).style("neon", 15).road(130, 60, -6).road(80).elevated().style("ramp", 14).ramp(16, 4).gap(26, 7).style("roof", 24).road(110)
	c.style("ramp", 14).ramp(15, 3.6).gap(24, 6).style("roof", 22).road(80).elevated(true).style("pink", 14).road(130, -70, 8).road(90, 0, 4)
	c.elevated().style("ramp", 14).ramp(16, 4.4).gap(30, 8).style("neon", 16).elevated(true).road(120, 0, -8).road(130, 70, 4).road(60)
	c.elevated().style("ramp", 14).ramp(16, 4).gap(28, 6).style("roof", 24).road(90).style("ramp", 14).ramp(16, 4).gap(28, 7).style("roof", 24).road(90)
	c.elevated(true).style("pink", 14).road(130, -55, -6).elevated().style("ramp", 14).ramp(17, 5).gap(34, 10).style("neon", 18).road(130, 0, -6).road(160)


func _branches(c: Course) -> void:
	c.branch(250, 420, 23, 7, 9, "pink", true, [[0.47, 0.54]])
	c.branch(700, 900, 22, 6, 11, "neon", true, [[0.40, 0.45]])
	c.branch(1500, 1640, 23, 6, 9, "ramp", true)


func _obstacle(xform: Transform3D) -> void:
	var color: Color = NEON.pick_random()
	block(Vector3(3.6, 1.7, 0.9), xform * Transform3D(Basis.IDENTITY, Vector3(0, 0.85, 0)), Shapes.mat(Color("272c58"), 0.4), 0.2, "metal")
	dress(Shapes.box(Vector3(3.3, 0.35, 1.0)), xform * Transform3D(Basis.IDENTITY, Vector3(0, 1.1, 0)), Shapes.mat(color, 0.4, 0.0, 1.8))


func _decorate() -> void:
	coins(35, 60)
	coins(83, 145, 0, 0, 6)
	coins(160, 210, -6, 6)
	coins(260, 340, 4, -4)
	coins(440, 490, 0, 0, 4)
	coins(610, 655, 0, 0, 4)
	coins(760, 840, -4, 4)
	coins(945, 1000, 0, 0, 4)
	coins(1080, 1160, 4, -4)
	coins(1300, 1350, 0, 0, 4)
	coins(1435, 1485, 0, 0, 4)
	coins(1560, 1620, -4, 4)
	coins(1700, 1760, 0, 0, 5)
	branch_coins(0)
	branch_coins(1)
	branch_coins(2, 0.2, 0.8, 2)
	for d: float in [150, 405, 580, 905, 1275, 1405, 1655]:
		boost_pad(d)
	secret(course.branches[0].points[int(course.branches[0].size() * 0.6)] + Vector3(0, 2.2, 0))
	secret(course.at(560, 10.0, 2.0).origin)
	secret(course.at(1370, -10.5, 2.0).origin)
	hazard(MovingHazard.Kind.SPINNER, _calm_near(345), NEON[1], 1.2)
	hazard(MovingHazard.Kind.SLIDER, _calm_near(800), NEON[3], 1.3)
	hazard(MovingHazard.Kind.HAMMER, _calm_near(1140), NEON[0], 1.2)
	supports(225, 1660, 42, 1.4, Shapes.mat(Color("2b2f5c"), 0.4, 0.4), 3.0)

	var walls: Array[ShaderMaterial] = []
	for i in 4:
		var m := ShaderMaterial.new()
		m.shader = preload("res://assets/materials/building.gdshader")
		m.set_shader_parameter("wall", [Color("171b3d"), Color("221a48"), Color("14233f"), Color("2a1c4c")][i])
		m.set_shader_parameter("light_a", NEON[i % 5])
		m.set_shader_parameter("light_b", [Color("ffd27a"), Color("ff7ad0"), Color("ffd27a"), Color("9ad8ff")][i])
		walls.append(m)
	scatter(150, 44, 210, 24, func(f: Transform3D) -> void:
		var w := rng.randf_range(20, 36)
		f.basis = Basis(Vector3.UP, (rng.randi() % 4) * PI * 0.5 + rng.randf_range(-0.1, 0.1))
		Props.tower(self, f, Vector3(w, rng.randf_range(50, 210), rng.randf_range(20, 36)), walls[rng.randi() % 4], NEON.pick_random()))
	_rings()
	_signs()
	_traffic()
	for i in 4:
		var d := _calm_near([185.0, 545.0, 1100.0, 1385.0][i])
		for k in 5:
			loose_box(Vector3(1.3, 1.3, 1.3), course.at(d, (5.0 if i % 2 else -5.0) + (k % 3 - 1) * 1.45, 0.7 + int(k / 3) * 1.4), Shapes.mat(NEON[k % 5], 0.3, 0.0, 0.7), 14)


## Light rings over the jumps.
func _rings() -> void:
	for r in course.ramp_starts:
		var f := course.at(minf(r + 27.0, course.length), 0, 5.5)
		dress(Shapes.torus(9.0, 9.7, 40, 8), f * Transform3D(Basis(Vector3.RIGHT, PI * 0.5), Vector3.ZERO), Shapes.mat(NEON[int(r) % 5], 0.3, 0.0, 2.4))


func _signs() -> void:
	var words: PackedStringArray = ["NOVA", "SKYLINE", "ZERO-G", "PULSE", "ORBIT", "VOLT", "HYPER", "LUMEN"]
	for i in words.size():
		var side := 1.0 if i % 2 else -1.0
		var d := 190.0 + i * 185.0
		var f := beside(d, side * 30.0)
		f.origin.y = (course.sample(d).position as Vector3).y + 12.0
		f.basis = f.basis * Basis(Vector3.UP, -side * 0.6)
		var color := NEON[i % 5]
		dress(Shapes.rounded_box(Vector3(17, 5.4, 0.5), 0.2), f, Shapes.mat(Color("0e1130"), 0.4))
		for y: float in [-2.9, 2.9]:
			dress(Shapes.box(Vector3(17.4, 0.25, 0.7)), f * Transform3D(Basis.IDENTITY, Vector3(0, y, 0)), Shapes.mat(color, 0.4, 0.0, 2.2))
		Props.sign_text(self, f * Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.35)), words[i], 3.6, color.lightened(0.35))
		dress(Shapes.cylinder(0.5, 0.5, f.origin.y - 3.0, 8), Transform3D(Basis.IDENTITY, Vector3(f.origin.x, (f.origin.y - 3.0) * 0.5, f.origin.z)), Shapes.mat(Color("2b2f5c"), 0.4, 0.4))


## Streams of flying traffic between the towers.
func _traffic() -> void:
	for i in 3:
		var lane := FlyingTraffic.new()
		var s := course.sample(300.0 + i * 480.0)
		lane.position = (s.position as Vector3) + Vector3(0, 24 + i * 9, 0)
		lane.basis = Basis(Vector3.UP, i * 0.9 + 0.7)
		lane.color = NEON[i]
		add_child(lane)
