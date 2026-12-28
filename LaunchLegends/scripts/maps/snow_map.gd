extends MapBase
## Map 5: snow mountain. A long descent with sheet ice, frozen lakes and big drops.


func _configure() -> void:
	music = "race_dusty"
	sky = {"top": Color("3a78cf"), "horizon": Color("e3f0ff"), "ground": Color("c8dcf2"), "cloud": Color.WHITE, "clouds": 0.62, "stars": 0.0}
	sun_angles = Vector2(-34, -40)
	sun_color = Color("fff0dc")
	sun_energy = 1.05
	ambient_energy = 0.72
	fog_color = Color("dbeafc")
	fog_density = 0.0022
	terrain = {"ground": "snow", "cliff": "rock", "a": Color("e9f2fd"), "b": Color("f8fbff"), "side": Color("8593aa"), "surface": "snow"}
	terrain_margin = 170.0
	styles = {
		"snow": {"texture": "snow", "tint": Color("d3e2f4"), "side": Color("eef5ff"), "surface": "snow"},
		"plowed": {"texture": "asphalt", "tint": Color("8794a8"), "side": Color("eef5ff"), "surface": "road", "edge": "curb", "a": Color("ffffff"), "b": Color("e8413c")},
		"ice": {"texture": "ice", "tint": Color("9edcf5"), "side": Color("eef5ff"), "surface": "ice", "rough": 0.08, "scale": 0.05},
		"ramp": {"texture": "ice", "tint": Color("73c8f2"), "side": Color("a9def5"), "surface": "tile", "edge": "curb", "a": Color("ffffff"), "b": Color("2a8cf0"), "rough": 0.15, "scale": 0.08},
	}


func _layout(c: Course) -> void:
	c._pos = Vector3(0, 150, 0)
	c.style("ramp", 16).road(66).ramp(17, 5).gap(12, 7, 5).style("plowed", 17).road(180, 0, -20).road(120, -65, -8)
	c.style("ice", 22).road(110, 0, -3).style("snow", 17).road(110, 70, -6).road(60, 0, -4)
	c.style("ramp", 15).ramp(16, 4).gap(26, 9, 9).style("snow", 19).road(130, 0, -14).road(110, -60, -6)
	c.style("ice", 26).road(150, 20, -1).style("plowed", 16).road(80, 0, 5).road(100, 55, -4)
	c.style("ramp", 15).ramp(17, 5).gap(32, 12, 14).style("snow", 20).road(140, 0, -18).road(120, -45, -7)
	c.style("ice", 20).road(90, 0, -3).style("plowed", 16).road(50).style("ramp", 15).ramp(17, 5).gap(30, 10, 10).style("snow", 20).road(130, 0, -10).road(170, 0, -2)


func _branches(c: Course) -> void:
	c.branch(200, 400, 23, 5, 11, "plowed", true)
	c.branch(470, 640, -23, 2, 9, "plowed")
	c.branch(930, 1160, 23, 6, 9, "ramp", true, [[0.46, 0.53]])


func _terrain_offset(_x: float, _z: float, dist: float, noise: float) -> float:
	return smoothstep(28.0, 150.0, dist) * (18.0 + noise * 60.0) + noise * 5.0


func _obstacle(xform: Transform3D) -> void:
	if rng.randf() < 0.4:
		Props.snowman(self, xform, rng.randf_range(0.9, 1.3))
	else:
		Props.rock(self, xform, rng.randf_range(1.3, 2.0), Shapes.textured("ice", Color("a9d8f2"), 0.12))


func _decorate() -> void:
	coins(35, 60)
	coins(83, 145, 0, 0, 6)
	coins(170, 250, 4, -4)
	coins(410, 490, -7, 7)
	coins(690, 740, 0, 0, 4)
	coins(780, 850, 4, -4)
	coins(960, 1080, -8, 8)
	coins(1310, 1375, 0, 0, 4)
	coins(1420, 1490, -5, 5)
	coins(1770, 1830, 0, 0, 4)
	branch_coins(0)
	branch_coins(1, 0.2, 0.8, 3)
	branch_coins(2)
	for d: float in [155, 640, 1240, 1700]:
		boost_pad(d)
	secret(course.branches[2].points[int(course.branches[2].size() * 0.62)] + Vector3(0, 2.2, 0))
	secret_beside(565, 40, 2.4)
	secret_beside(1500, -42, 2.4)
	hazard(MovingHazard.Kind.SPINNER, _calm_near(850), Color("e8413c"))
	hazard(MovingHazard.Kind.HAMMER, _calm_near(1560), Color("2a8cf0"))
	scatter(190, 13, 110, 3.5, func(f: Transform3D) -> void: Props.pine(self, f, rng.randf_range(9, 24), true))
	scatter(55, 14, 100, 4, func(f: Transform3D) -> void: Props.rock(self, f, rng.randf_range(1.2, 6), Shapes.textured("rock", Color("a4b2c8"), 0.1)))
	scatter(16, 13, 34, 4, func(f: Transform3D) -> void: Props.snowman(self, f, rng.randf_range(1.1, 2.4)))
	scatter(8, 28, 60, 11, func(f: Transform3D) -> void: Props.cabin(self, f, 1.3))
	var crystal := Shapes.mat(Color("8fdcff"), 0.05, 0.2, 0.25)
	scatter(26, 14, 40, 4, func(f: Transform3D) -> void:
		for i in 4:
			var h := rng.randf_range(3, 8)
			dress(Shapes.cylinder(h * 0.16, 0.05, h, 6), f * Transform3D(Basis.from_euler(Vector3(rng.randf_range(-0.4, 0.4), 0, rng.randf_range(-0.4, 0.4))), Vector3(i - 1.5, h * 0.4, rng.randf_range(-1, 1))), crystal))
	for i in 5:
		var d := _calm_near(220.0 + i * 330.0)
		for k in 6:
			var row: Array = [[-1.4, 0], [0, 0], [1.4, 0], [-0.7, 1.35], [0.7, 1.35], [0, 2.7]][k]
			loose_ball(0.7, course.at(d, (4.5 if i % 2 else -4.5) + row[0], 0.75 + row[1]), Shapes.mat(Color("fafdff"), 0.8), 8)
	_poles()
	_snowfall()


## Red marker poles show where the road goes through the fog.
func _poles() -> void:
	var d := 160.0
	while d < course.length - 20:
		var s := course.sample(d)
		if s.solid:
			for side: float in [-1.0, 1.0]:
				var f := beside(d, side * (s.width * 0.5 + 1.8))
				if course.clearance(f.origin) > 0.8:
					dress(Shapes.cylinder(0.09, 0.09, 3.4, 6), f * Transform3D(Basis.IDENTITY, Vector3(0, 1.5, 0)), Shapes.mat(Color("ff6a2b"), 0.6))
					dress(Shapes.cylinder(0.10, 0.10, 0.5, 6), f * Transform3D(Basis.IDENTITY, Vector3(0, 2.8, 0)), Shapes.mat(Color.WHITE, 0.6))
		d += 24.0


func _snowfall() -> void:
	var snow := VehicleEffects.particles(420, 5.0, 0.16, Color(1, 1, 1, 0.9))
	snow.name = "FollowCamera"
	snow.visibility_aabb = AABB(Vector3(-60, -60, -60), Vector3(120, 120, 120))
	var p: ParticleProcessMaterial = snow.process_material
	p.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	p.emission_box_extents = Vector3(38, 14, 38)
	p.direction = Vector3(0.3, -1, 0)
	p.initial_velocity_min = 4.0
	p.initial_velocity_max = 7.0
	snow.preprocess = 4.0
	snow.add_to_group("follow_camera")
	add_child(snow)
