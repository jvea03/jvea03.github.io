class_name Shapes
extends RefCounted
## Procedural mesh building blocks. Results are cached, so repeated props share data.

static var _cache := {}
static var _materials := {}


static func box(size: Vector3) -> Mesh:
	return _cached(["box", size], func() -> Mesh:
		var m := BoxMesh.new()
		m.size = size
		return m)


static func sphere(radius: float, rings := 10) -> Mesh:
	return _cached(["sphere", radius, rings], func() -> Mesh:
		var m := SphereMesh.new()
		m.radius = radius
		m.height = radius * 2.0
		m.radial_segments = rings * 2
		m.rings = rings
		return m)


static func cylinder(bottom: float, top: float, height: float, sides := 16) -> Mesh:
	return _cached(["cyl", bottom, top, height, sides], func() -> Mesh:
		var m := CylinderMesh.new()
		m.bottom_radius = bottom
		m.top_radius = top
		m.height = height
		m.radial_segments = sides
		m.rings = 1
		return m)


static func torus(inner: float, outer: float, rings := 24, sides := 10) -> Mesh:
	return _cached(["torus", inner, outer, rings, sides], func() -> Mesh:
		var m := TorusMesh.new()
		m.inner_radius = inner
		m.outer_radius = outer
		m.rings = rings
		m.ring_segments = sides
		return m)


## A box with soft edges, which catches light much better than a hard cube.
static func rounded_box(size: Vector3, radius := 0.08, steps := 2) -> Mesh:
	return _cached(["rbox", size, radius, steps], func() -> Mesh:
		var r := minf(radius, minf(size.x, minf(size.y, size.z)) * 0.499)
		var inner := size * 0.5 - Vector3.ONE * r
		var verts := PackedVector3Array()
		var normals := PackedVector3Array()
		var uvs := PackedVector2Array()
		var indices := PackedInt32Array()
		# Each face is a grid that is dense along its rim, where the curve is.
		var stops: Array[float] = []
		for i in steps + 1:
			stops.append(-1.0 - (steps - i))
		for i in steps + 1:
			stops.append(1.0 + i)
		for axis in 3:
			for side: float in [-1.0, 1.0]:
				var base := verts.size()
				var u := (axis + 1) % 3
				var w := (axis + 2) % 3
				for a in stops.size():
					for b in stops.size():
						var p := Vector3.ZERO
						var d := Vector3.ZERO
						p[axis] = inner[axis] * side
						d[axis] = side
						for pair: Array in [[u, stops[a]], [w, stops[b]]]:
							var s: float = pair[1]
							p[pair[0]] = inner[pair[0]] * signf(s)
							d[pair[0]] = signf(s) * tan((absf(s) - 1.0) / steps * PI * 0.25)
						d = d.normalized()
						verts.append(p + d * r)
						normals.append(d)
						uvs.append(Vector2(p[u], p[w]))
				var n := stops.size()
				for a in n - 1:
					for b in n - 1:
						var i0 := base + a * n + b
						var quad := [i0, i0 + n, i0 + n + 1, i0, i0 + n + 1, i0 + 1]
						if side > 0.0:
							quad.reverse()
						indices.append_array(quad)
		return _mesh(verts, normals, uvs, indices))


## Smooth body through superellipse sections given as (z, bottom, top, half width).
static func loft(sections: PackedVector4Array, squareness := 4.0, sides := 28, subdivisions := 4) -> Mesh:
	return _cached(["loft", sections, squareness, sides, subdivisions], func() -> Mesh:
		var rows: Array[Vector4] = []
		for i in sections.size() - 1:
			var p0 := sections[maxi(i - 1, 0)]
			var p1 := sections[i]
			var p2 := sections[i + 1]
			var p3 := sections[mini(i + 2, sections.size() - 1)]
			for s in subdivisions:
				var t := float(s) / subdivisions
				var row := Vector4.ZERO
				row.x = lerpf(p1.x, p2.x, t)
				for c in [1, 2, 3]:
					# Monotone-limited cubic: smooth without overshooting the drawn profile.
					var m1 := _slope(p0, p1, p2, c)
					var m2 := _slope(p1, p2, p3, c)
					var h := p2.x - p1.x
					row[c] = (2*t*t*t - 3*t*t + 1) * p1[c] + (t*t*t - 2*t*t + t) * h * m1 + (-2*t*t*t + 3*t*t) * p2[c] + (t*t*t - t*t) * h * m2
				rows.append(row)
		rows.append(sections[sections.size() - 1])
		var verts := PackedVector3Array()
		var indices := PackedInt32Array()
		var power := 2.0 / squareness
		for row in rows:
			var mid := (row.y + row.z) * 0.5
			var half := (row.z - row.y) * 0.5
			for k in sides:
				var a := TAU * k / sides
				var c := cos(a)
				var s := sin(a)
				verts.append(Vector3(signf(c) * pow(absf(c), power) * row.w, mid + signf(s) * pow(absf(s), power) * half, row.x))
		for r in rows.size() - 1:
			for k in sides:
				var a := r * sides + k
				var b := r * sides + (k + 1) % sides
				indices.append_array([a, a + sides, b, b, a + sides, b + sides])
		var normals := smooth_normals(verts, indices)
		# Flat end caps with their own vertices.
		for end in 2:
			var row: Vector4 = rows[0] if end == 0 else rows[-1]
			var first := 0 if end == 0 else (rows.size() - 1) * sides
			var n := Vector3(0, 0, -1 if end == 0 else 1)
			var centre := verts.size()
			verts.append(Vector3(0, (row.y + row.z) * 0.5, row.x))
			normals.append(n)
			for k in sides:
				verts.append(verts[first + k])
				normals.append(n)
			for k in sides:
				var a := centre + 1 + k
				var b := centre + 1 + (k + 1) % sides
				indices.append_array([centre, a, b] if end == 0 else [centre, b, a])
		var uvs := PackedVector2Array()
		uvs.resize(verts.size())
		return _mesh(verts, normals, uvs, indices))


static func _slope(a: Vector4, b: Vector4, c: Vector4, i: int) -> float:
	var s1 := (b[i] - a[i]) / maxf(b.x - a.x, 0.001) if b.x > a.x else 0.0
	var s2 := (c[i] - b[i]) / maxf(c.x - b.x, 0.001) if c.x > b.x else 0.0
	if s1 * s2 <= 0.0:
		return 0.0
	return 2.0 * s1 * s2 / (s1 + s2)


## Surface of revolution around the X axis. Points are (x, radius).
static func lathe(profile: PackedVector2Array, sides := 24) -> Mesh:
	return _cached(["lathe", profile, sides], func() -> Mesh:
		var verts := PackedVector3Array()
		var indices := PackedInt32Array()
		var uvs := PackedVector2Array()
		for p in profile:
			for k in sides + 1:
				var a := TAU * k / sides
				verts.append(Vector3(p.x, cos(a) * p.y, sin(a) * p.y))
				uvs.append(Vector2(float(k) / sides, p.y))
		var n := sides + 1
		for r in profile.size() - 1:
			for k in sides:
				var a := r * n + k
				indices.append_array([a, a + n, a + 1, a + 1, a + n, a + n + 1])
		return _mesh(verts, smooth_normals(verts, indices), uvs, indices))


## Any polygon outline extruded along Z and centred on it.
static func extrude(outline: PackedVector2Array, depth: float) -> Mesh:
	return _cached(["extrude", outline, depth], func() -> Mesh:
		var pts := outline.duplicate()
		if Geometry2D.is_polygon_clockwise(pts):
			pts.reverse()
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var tris := Geometry2D.triangulate_polygon(pts)
		for side: float in [-1.0, 1.0]:
			st.set_normal(Vector3(0, 0, side))
			for i in range(0, tris.size(), 3):
				var order := [0, 1, 2]
				var a := pts[tris[i]]
				var b := pts[tris[i + 1]]
				var c := pts[tris[i + 2]]
				var ccw := (b - a).cross(c - a) > 0.0
				if ccw == (side > 0.0):
					order = [0, 2, 1]
				for k: int in order:
					var p := pts[tris[i + k]]
					st.set_uv(p)
					st.add_vertex(Vector3(p.x, p.y, side * depth * 0.5))
		for i in pts.size():
			var a := pts[i]
			var b := pts[(i + 1) % pts.size()]
			var d := (b - a).normalized()
			st.set_normal(Vector3(d.y, -d.x, 0))
			for v: Vector3 in [Vector3(a.x, a.y, 1), Vector3(b.x, b.y, -1), Vector3(b.x, b.y, 1), Vector3(a.x, a.y, 1), Vector3(a.x, a.y, -1), Vector3(b.x, b.y, -1)]:
				st.set_uv(Vector2(v.x + v.y, v.z * depth * 0.5))
				st.add_vertex(Vector3(v.x, v.y, v.z * depth * 0.5))
		return st.commit())


## Transform that stretches a unit-height Y cylinder between two points.
static func between(a: Vector3, b: Vector3) -> Transform3D:
	var up := b - a
	var length := up.length()
	var y := up / maxf(length, 0.0001)
	var x := y.cross(Vector3.FORWARD if absf(y.z) < 0.9 else Vector3.RIGHT).normalized()
	return Transform3D(Basis(x, y * length, x.cross(y)), (a + b) * 0.5)


static func smooth_normals(verts: PackedVector3Array, indices: PackedInt32Array) -> PackedVector3Array:
	var normals := PackedVector3Array()
	normals.resize(verts.size())
	for i in range(0, indices.size(), 3):
		var a := indices[i]
		var b := indices[i + 1]
		var c := indices[i + 2]
		var n := (verts[c] - verts[a]).cross(verts[b] - verts[a])
		normals[a] += n
		normals[b] += n
		normals[c] += n
	# Weld normals across duplicated seam vertices.
	var seen := {}
	for i in verts.size():
		var key := verts[i].snappedf(0.0005)
		seen[key] = seen.get(key, Vector3.ZERO) + normals[i]
	for i in verts.size():
		normals[i] = (seen[verts[i].snappedf(0.0005)] as Vector3).normalized()
	return normals


## Shared solid-color material.
static func mat(color: Color, roughness := 0.7, metallic := 0.0, glow := 0.0) -> StandardMaterial3D:
	var key := [color, roughness, metallic, glow]
	if not _materials.has(key):
		var m := StandardMaterial3D.new()
		m.albedo_color = color
		m.roughness = roughness
		m.metallic = metallic
		if glow > 0.0:
			m.emission_enabled = true
			m.emission = color
			m.emission_energy_multiplier = glow
		_materials[key] = m
	return _materials[key]


## Shared textured material projected in world space, so it needs no UVs.
static func textured(texture: String, tint: Color, scale := 0.15, roughness := 0.85) -> StandardMaterial3D:
	var key := [texture, tint, scale, roughness]
	if not _materials.has(key):
		var m := StandardMaterial3D.new()
		m.albedo_color = tint
		m.albedo_texture = load("res://assets/textures/%s.png" % texture)
		m.uv1_triplanar = true
		m.uv1_world_triplanar = true
		m.uv1_scale = Vector3.ONE * scale
		m.roughness = roughness
		_materials[key] = m
	return _materials[key]


static func clear_cache() -> void:
	_cache.clear()
	_materials.clear()


static func _mesh(verts: PackedVector3Array, normals: PackedVector3Array, uvs: PackedVector2Array, indices: PackedInt32Array) -> ArrayMesh:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	arrays[Mesh.ARRAY_INDEX] = indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return mesh


static func _cached(key: Array, make: Callable) -> Mesh:
	if not _cache.has(key):
		_cache[key] = make.call()
	return _cache[key]
