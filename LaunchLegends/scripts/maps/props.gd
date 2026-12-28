class_name Props
extends RefCounted
## Scenery models shared by the maps. Each function adds one prop to a map at a ground frame.

const T := Transform3D.IDENTITY


static func _o(frame: Transform3D, x: float, y: float, z: float, basis := Basis.IDENTITY) -> Transform3D:
	return frame * Transform3D(basis, Vector3(x, y, z))


static func rock_mesh(seed_value: int, squash := 0.75) -> Mesh:
	return Shapes._cached(["rock", seed_value, squash], func() -> Mesh:
		var arrays := (Shapes.sphere(1.0, 9) as SphereMesh).get_mesh_arrays()
		var noise := FastNoiseLite.new()
		noise.seed = seed_value
		noise.frequency = 0.75
		var v: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
		for i in v.size():
			var p := v[i]
			var bump := 1.0 + noise.get_noise_3dv(p * 1.5) * 0.75
			# Rounding the radius into steps gives chiselled faces.
			v[i] = Vector3(p.x, p.y * squash, p.z) * bump
		var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
		return Shapes._mesh(v, Shapes.smooth_normals(v, idx), arrays[Mesh.ARRAY_TEX_UV], idx))


static func rock(map: MapBase, frame: Transform3D, size: float, material: Material, solid := true) -> void:
	var mesh := rock_mesh(map.rng.randi() % 6)
	var x := Transform3D(frame.basis * Basis.from_scale(Vector3.ONE * size), frame.origin + Vector3.UP * size * 0.25)
	if solid:
		map.solid_mesh(mesh, x, material, "rock")
	else:
		map.dress(mesh, x, material)


static func flower(map: MapBase, frame: Transform3D, height: float, petal: Color) -> void:
	var stem := Shapes.mat(Color("3f9a3a"), 0.8)
	map.pillar(height * 0.035, height * 0.028, height, _o(frame, 0, height * 0.5, 0), stem, 8)
	var tilt := Basis(Vector3.RIGHT, 0.5)
	var head := _o(frame, 0, height, 0, tilt)
	var r := height * 0.16
	for i in 7:
		var b := Basis(Vector3.UP, TAU * i / 7.0)
		map.dress(Shapes.sphere(1.0, 7), head * Transform3D(b * Basis.from_scale(Vector3(r * 0.62, r * 0.22, r)), b * Vector3(0, 0, r * 1.25)), Shapes.mat(petal, 0.6))
	map.dress(Shapes.sphere(1.0, 8), head * Transform3D(Basis.from_scale(Vector3(r * 0.72, r * 0.45, r * 0.72)), Vector3(0, r * 0.1, 0)), Shapes.mat(Color("ffc928"), 0.8))
	for side: float in [-1.0, 1.0]:
		map.dress(Shapes.sphere(1.0, 6), _o(frame, side * height * 0.13, height * 0.36, 0, Basis(Vector3.FORWARD, side * -0.6) * Basis.from_scale(Vector3(height * 0.15, height * 0.02, height * 0.06))), stem)


static func mushroom(map: MapBase, frame: Transform3D, height: float, cap: Color) -> void:
	map.pillar(height * 0.18, height * 0.13, height * 0.75, _o(frame, 0, height * 0.36, 0), Shapes.mat(Color("f6ead2"), 0.8), 14)
	var dome := Shapes.lathe([Vector2(0.55, 0.001), Vector2(0.50, 0.26), Vector2(0.34, 0.44), Vector2(0.10, 0.52), Vector2(0.0, 0.48), Vector2(0.02, 0.10)], 22)
	map.dress(dome, _o(frame, 0, height * 0.62, 0, Basis(Vector3.BACK, PI * 0.5) * Basis.from_scale(Vector3.ONE * height)), Shapes.mat(cap, 0.45))
	for i in 6:
		var a := TAU * i / 6.0
		map.dress(Shapes.sphere(height * 0.055, 6), _o(frame, cos(a) * height * 0.33, height * 1.02, sin(a) * height * 0.33), Shapes.mat(Color.WHITE, 0.6))


static func tree(map: MapBase, frame: Transform3D, height: float, leaf: Color) -> void:
	map.pillar(height * 0.055, height * 0.035, height * 0.55, _o(frame, 0, height * 0.26, 0), Shapes.mat(Color("7d5434"), 0.9), 10)
	for p: Array in [[0.0, 0.72, 0.0, 0.27], [0.17, 0.60, 0.06, 0.20], [-0.16, 0.62, 0.10, 0.19], [0.04, 0.60, -0.18, 0.20], [0.02, 0.88, 0.04, 0.18]]:
		map.dress(Shapes.sphere(1.0, 9), _o(frame, p[0] * height, p[1] * height, p[2] * height, Basis.from_scale(Vector3(1, 0.85, 1) * p[3] * height)), Shapes.mat(leaf.lightened(p[1] * 0.12), 0.85))


static func pine(map: MapBase, frame: Transform3D, height: float, snowy: bool) -> void:
	map.pillar(height * 0.05, height * 0.035, height * 0.3, _o(frame, 0, height * 0.14, 0), Shapes.mat(Color("6b4a34"), 0.9), 8)
	var green := Shapes.mat(Color("2c7d5b"), 0.85)
	var white := Shapes.mat(Color("f4f9ff"), 0.7)
	for i in 4:
		var y := height * (0.32 + i * 0.18)
		var r := height * (0.27 - i * 0.055)
		map.dress(Shapes.cylinder(r, r * 0.12, height * 0.27, 12), _o(frame, 0, y, 0), green)
		if snowy:
			map.dress(Shapes.cylinder(r * 0.70, r * 0.10, height * 0.18, 12), _o(frame, 0, y + height * 0.056, 0), white)


static func palm(map: MapBase, frame: Transform3D, height: float) -> void:
	var bark := Shapes.mat(Color("a87b4d"), 0.9)
	var leaf := Shapes.mat(Color("35a552"), 0.75)
	var lean := map.rng.randf_range(0.08, 0.26) * height
	var last := Vector3.ZERO
	for i in 7:
		var t := (i + 1) / 7.0
		var next := Vector3(lean * t * t, height * t, 0)
		map.dress(Shapes.cylinder(height * 0.034, height * 0.026, 1.0, 9), frame * Shapes.between(last, next), bark)
		last = next
	var shape := CylinderShape3D.new()
	shape.radius = height * 0.04
	shape.height = height
	map._collide(shape, _o(frame, lean * 0.3, height * 0.5, 0), "wood")
	var blade := Shapes._cached(["palm_leaf"], func() -> Mesh:
		var v := PackedVector3Array()
		var idx := PackedInt32Array()
		for i in 7:
			var t := i / 6.0
			var w := 0.17 * sin(PI * (t * 0.86 + 0.10))
			var c := Vector3(0, 0.30 * sin(t * PI * 0.8) - 0.55 * t * t, -t)
			v.append_array([c + Vector3(-w, -w * 0.5, 0), c, c + Vector3(w, -w * 0.5, 0)])
			if i > 0:
				var k := i * 3
				for s in 2:
					idx.append_array([k + s - 3, k + s, k + s - 2, k + s - 2, k + s, k + s + 1])
					idx.append_array([k + s - 3, k + s - 2, k + s, k + s - 2, k + s + 1, k + s])
		var n := PackedVector3Array()
		n.resize(v.size())
		n.fill(Vector3(0, 1, 0))
		var uv := PackedVector2Array()
		uv.resize(v.size())
		return Shapes._mesh(v, n, uv, idx))
	for i in 9:
		var b := Basis(Vector3.UP, TAU * i / 9.0) * Basis(Vector3.RIGHT, 0.12 if i % 2 else -0.22)
		map.dress(blade, frame * Transform3D(b * Basis.from_scale(Vector3.ONE * height * 0.48), last), leaf)
	for i in 3:
		var a := TAU * i / 3.0
		map.dress(Shapes.sphere(height * 0.032, 8), frame * Transform3D(Basis.IDENTITY, last + Vector3(cos(a) * height * 0.04, -height * 0.035, sin(a) * height * 0.04)), Shapes.mat(Color("6d4527"), 0.8))


static func cactus(map: MapBase, frame: Transform3D, height: float) -> void:
	var m := Shapes.mat(Color("4c9a4f"), 0.8)
	map.pillar(height * 0.10, height * 0.10, height * 0.86, _o(frame, 0, height * 0.42, 0), m, 12)
	map.dress(Shapes.sphere(height * 0.10, 8), _o(frame, 0, height * 0.85, 0), m)
	for side: float in [-1.0, 1.0]:
		var y := height * (0.42 if side > 0 else 0.54)
		var r := height * 0.062
		map.dress(Shapes.cylinder(r, r, height * 0.22, 10), _o(frame, side * height * 0.17, y, 0, Basis(Vector3.BACK, PI * 0.5)), m)
		map.dress(Shapes.sphere(r, 8), _o(frame, side * height * 0.27, y, 0), m)
		map.dress(Shapes.cylinder(r, r, height * 0.24, 10), _o(frame, side * height * 0.27, y + height * 0.12, 0), m)
		map.dress(Shapes.sphere(r, 8), _o(frame, side * height * 0.27, y + height * 0.24, 0), m)
	map.dress(Shapes.sphere(height * 0.05, 7), _o(frame, 0, height * 0.96, 0), Shapes.mat(Color("ff5f8f"), 0.6))


static func toy_block(map: MapBase, frame: Transform3D, size: float, color: Color, letter: String) -> void:
	map.block(Vector3.ONE * size, _o(frame, 0, size * 0.5, 0), Shapes.mat(color, 0.55), size * 0.08)
	for i in 4:
		var b := Basis(Vector3.UP, PI * 0.5 * i)
		map.dress(Shapes.rounded_box(Vector3(size * 0.74, size * 0.74, size * 0.04), size * 0.02), _o(frame, 0, size * 0.5, 0) * Transform3D(b, b * Vector3(0, 0, size * 0.49)), Shapes.mat(Color("fff6e0"), 0.6))
		sign_text(map, _o(frame, 0, size * 0.5, 0) * Transform3D(b, b * Vector3(0, 0, size * 0.52)), letter, size * 0.62, color)


static func sign_text(map: MapBase, frame: Transform3D, text: String, height: float, color: Color) -> void:
	var label := Label3D.new()
	label.text = text
	label.font = load("res://assets/fonts/LilitaOne-Regular.ttf")
	label.font_size = 128
	label.pixel_size = height / 128.0
	label.outline_size = 0
	label.modulate = color
	label.double_sided = false
	label.transform = frame
	label.visibility_range_end = 260.0
	map.add_child(label)


static func pencil(map: MapBase, frame: Transform3D, length: float, color: Color) -> void:
	var r := length * 0.04
	var lying := _o(frame, 0, r, 0, Basis(Vector3.RIGHT, PI * 0.5))
	map.pillar(r, r, length, lying, Shapes.mat(color, 0.5), 6, "wood")
	map.dress(Shapes.cylinder(r, r * 0.25, length * 0.10, 6), lying * Transform3D(T.basis, Vector3(0, length * 0.55, 0)), Shapes.mat(Color("f0cf9c"), 0.8))
	map.dress(Shapes.cylinder(r * 0.25, 0.01, length * 0.03, 6), lying * Transform3D(T.basis, Vector3(0, length * 0.615, 0)), Shapes.mat(Color("30323a"), 0.5))
	map.dress(Shapes.cylinder(r * 1.03, r * 1.03, length * 0.06, 12), lying * Transform3D(T.basis, Vector3(0, -length * 0.50, 0)), Shapes.mat(Color("c9ced6"), 0.3, 0.7))
	map.dress(Shapes.cylinder(r * 0.98, r * 0.98, length * 0.05, 12), lying * Transform3D(T.basis, Vector3(0, -length * 0.55, 0)), Shapes.mat(Color("ff8fa8"), 0.8))


static func mug(map: MapBase, frame: Transform3D, height: float, color: Color) -> void:
	var r := height * 0.42
	var up := Basis(Vector3.BACK, PI * 0.5)
	map.dress(Shapes.lathe([Vector2(0, 0.001), Vector2(0, r * 0.9), Vector2(height * 0.05, r), Vector2(height, r), Vector2(height, r * 0.88), Vector2(height * 0.82, r * 0.88), Vector2(height * 0.82, 0.001)], 28), Transform3D(frame.basis * up, frame.origin), Shapes.mat(color, 0.3))
	map.dress(Shapes.cylinder(r * 0.87, r * 0.87, 0.05, 28), _o(frame, 0, height * 0.84, 0), Shapes.mat(Color("5a3420"), 0.25))
	map.dress(Shapes.torus(height * 0.20, height * 0.30, 20, 10), _o(frame, r * 1.12, height * 0.5, 0, Basis(Vector3.RIGHT, PI * 0.5)), Shapes.mat(color, 0.3))
	var shape := CylinderShape3D.new()
	shape.radius = r
	shape.height = height
	map._collide(shape, _o(frame, 0, height * 0.5, 0), "tile")


static func book(map: MapBase, frame: Transform3D, size: Vector3, color: Color) -> void:
	map.block(size, _o(frame, 0, size.y * 0.5, 0), Shapes.mat(color, 0.6), minf(size.y * 0.12, 0.2))
	map.dress(Shapes.box(Vector3(size.x * 0.97, size.y * 0.76, size.z * 1.005)), _o(frame, size.x * 0.03, size.y * 0.5, 0), Shapes.mat(Color("f7efdc"), 0.9))


static func chair(map: MapBase, frame: Transform3D, s: float, wood: Material, cushion: Color) -> void:
	for x: float in [-1.0, 1.0]:
		for z: float in [-1.0, 1.0]:
			var h := 2.2 if z > 0 else 1.0
			map.block(Vector3(0.13, h, 0.13) * s, _o(frame, x * 0.45 * s, h * 0.5 * s, z * 0.45 * s), wood, 0.03 * s)
	map.block(Vector3(1.1, 0.12, 1.1) * s, _o(frame, 0, 1.0 * s, 0), wood, 0.05 * s)
	map.block(Vector3(0.96, 0.16, 0.96) * s, _o(frame, 0, 1.13 * s, 0), Shapes.mat(cushion, 0.9), 0.08 * s, "carpet")
	for y: float in [1.45, 1.8, 2.12]:
		map.dress(Shapes.rounded_box(Vector3(0.9, 0.16, 0.07) * s, 0.03 * s), _o(frame, 0, y * s, 0.45 * s), wood)


static func lamp(map: MapBase, frame: Transform3D, height: float, shade: Color) -> void:
	map.pillar(height * 0.16, height * 0.14, height * 0.04, _o(frame, 0, height * 0.02, 0), Shapes.mat(Color("3c4150"), 0.4, 0.4), 24)
	map.pillar(height * 0.018, height * 0.018, height * 0.8, _o(frame, 0, height * 0.42, 0), Shapes.mat(Color("d9b45b"), 0.3, 0.7), 10)
	map.dress(Shapes.cylinder(height * 0.20, height * 0.12, height * 0.24, 28), _o(frame, 0, height * 0.88, 0), Shapes.mat(shade, 0.8, 0.0, 0.55))


static func tower(map: MapBase, frame: Transform3D, size: Vector3, material: Material, trim: Color) -> void:
	map.dress(Shapes.box(size), _o(frame, 0, size.y * 0.5, 0), material)
	var shape := BoxShape3D.new()
	shape.size = size
	map._collide(shape, _o(frame, 0, size.y * 0.5, 0), "metal")
	var glow := Shapes.mat(trim, 0.4, 0.0, 2.0)
	map.dress(Shapes.box(Vector3(size.x + 0.6, 0.7, size.z + 0.6)), _o(frame, 0, size.y, 0), glow)
	map.dress(Shapes.box(Vector3(size.x * 0.5, size.y * 0.12, size.z * 0.5)), _o(frame, 0, size.y * 1.06, 0), Shapes.mat(Color("1a1f3a"), 0.5))
	map.dress(Shapes.cylinder(0.25, 0.08, size.y * 0.16, 6), _o(frame, 0, size.y * 1.2, 0), glow)


static func arch_rock(map: MapBase, frame: Transform3D, half: float, height: float, material: Material) -> void:
	const N := 9
	for i in N:
		var a := PI * (i + 0.5) / N
		var size := height * map.rng.randf_range(0.26, 0.34)
		var p := _o(frame, cos(a) * (half + size * 0.7), sin(a) * height, map.rng.randf_range(-1.0, 1.0), Basis(Vector3.BACK, a))
		var x := Transform3D(p.basis * Basis.from_scale(Vector3(size * 0.9, size * 1.25, size * 1.4)), p.origin)
		if sin(a) * height < height * 0.62:
			map.solid_mesh(rock_mesh(i % 6, 1.0), x, material, "rock")
		else:
			map.dress(rock_mesh(i % 6, 1.0), x, material)


static func snowman(map: MapBase, frame: Transform3D, s: float) -> void:
	var snow := Shapes.mat(Color("f8fbff"), 0.8)
	map.ball(1.0 * s, _o(frame, 0, 0.85 * s, 0), snow, "snow")
	map.dress(Shapes.sphere(0.72 * s, 12), _o(frame, 0, 2.2 * s, 0), snow)
	map.dress(Shapes.sphere(0.5 * s, 12), _o(frame, 0, 3.2 * s, 0), snow)
	map.dress(Shapes.cylinder(0.09 * s, 0.01, 0.6 * s, 8), _o(frame, 0, 3.2 * s, 0.7 * s, Basis(Vector3.RIGHT, PI * 0.5)), Shapes.mat(Color("ff8a2b"), 0.7))
	for x: float in [-0.17, 0.17]:
		map.dress(Shapes.sphere(0.065 * s, 6), _o(frame, x * s, 3.34 * s, 0.45 * s), Shapes.mat(Color("22252e"), 0.5))
	map.dress(Shapes.torus(0.40 * s, 0.62 * s, 18, 8), _o(frame, 0, 2.78 * s, 0), Shapes.mat(Color("e8413c"), 0.9))
	map.dress(Shapes.cylinder(0.42 * s, 0.40 * s, 0.55 * s, 16), _o(frame, 0, 3.85 * s, 0), Shapes.mat(Color("2c3350"), 0.7))
	map.dress(Shapes.cylinder(0.65 * s, 0.65 * s, 0.07 * s, 18), _o(frame, 0, 3.58 * s, 0), Shapes.mat(Color("2c3350"), 0.7))


static func cabin(map: MapBase, frame: Transform3D, s: float) -> void:
	var logs := Shapes.textured("wood", Color("a8693c"), 0.12)
	map.block(Vector3(8, 4.4, 7) * s, _o(frame, 0, 2.2 * s, 0), logs, 0.15)
	var roof := Shapes.extrude([Vector2(-5.2, 0), Vector2(5.2, 0), Vector2(0, 3.8)], 8.4)
	map.dress(roof, _o(frame, 0, 4.2 * s, 0, Basis.from_scale(Vector3.ONE * s)), Shapes.mat(Color("f3f8ff"), 0.8))
	map.dress(Shapes.box(Vector3(1.5, 2.6, 0.2) * s), _o(frame, 0, 1.3 * s, 3.55 * s), Shapes.mat(Color("5b3a26"), 0.8))
	for x: float in [-2.5, 2.5]:
		map.dress(Shapes.box(Vector3(1.4, 1.3, 0.2) * s), _o(frame, x * s, 2.4 * s, 3.55 * s), Shapes.mat(Color("ffd98a"), 0.3, 0.0, 1.4))
	map.dress(Shapes.box(Vector3(1.1, 3.2, 1.1) * s), _o(frame, 2.4 * s, 6.8 * s, -1.5 * s), Shapes.mat(Color("8c8f9c"), 0.9))
