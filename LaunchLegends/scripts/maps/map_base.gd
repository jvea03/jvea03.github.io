class_name MapBase
extends Node3D
## Base class for maps. A subclass describes its look in _configure(), its road in _layout()
## and its scenery in _decorate(). This class builds meshes, collision, coins and checkpoints from that.

const COIN_RADIUS := 3.4
const CELL := 6.0

@export var map_id: StringName

# Set these in _configure().
var sky := {"top": Color("2a86e8"), "horizon": Color("bfe7ff"), "ground": Color("8fb58a"), "cloud": Color.WHITE, "clouds": 0.55, "stars": 0.0}
var sun_angles := Vector2(-48, 35)
var sun_color := Color("fff1d6")
var sun_energy := 1.25
var ambient_energy := 0.62
var fog_color := Color("c9e8ff")
var fog_density := 0.0011
var music := "race_sunny"
var styles := {}
## Empty for maps with a flat floor. Keys: ground, cliff (textures), a, b, side, low (colors), low_height, bands, surface.
var terrain := {}
var terrain_margin := 150.0
var flat_floor := {} # {texture, tint, scale, surface, y}
## Below this height a non-hover car is in the water. -INF means there is none.
var water_level := -INF
var water_colors: Array[Color] = [Color("39cfd0"), Color("0a6aa8")]
## How far below the road a car can drop before it is put back. Large values allow driving off-road.
var fall_limit := 60.0
var checkpoint_count := 7

var course: Course
var rng := RandomNumberGenerator.new()
var mode: ModeDef
var finish_distance := 0.0
var checkpoints: PackedFloat32Array = []
var checkpoint_arches: Array[Node3D] = []
var secrets: Array[SecretGem] = []
var boost_pads: Array[Dictionary] = []
var coin_total := 0
var environment: Environment
var sun: DirectionalLight3D

var _coins: MultiMeshInstance3D
var _coin_positions := PackedVector3Array()
var _coin_taken := PackedByteArray()
var _coin_grid := {}
var _batches := {}
var _bodies := {}
var _heights := PackedFloat32Array()
var _origin := Vector2.ZERO
var _cols := 0
var _rows := 0
var _track_materials := {}
var _style_surfaces := {}


# --- Overridden by maps --------------------------------------------------------

func _configure() -> void:
	pass


func _layout(_c: Course) -> void:
	pass


func _branches(_c: Course) -> void:
	pass


## Terrain height above the surrounding road level, for a point `dist` metres from the road.
func _terrain_offset(_x: float, _z: float, dist: float, noise: float) -> float:
	return noise * 5.0 + clampf(dist - 60.0, 0.0, 200.0) * 0.06


func _decorate() -> void:
	pass


## Places one themed obstacle on the road.
func _obstacle(xform: Transform3D) -> void:
	block(Vector3(2.2, 1.4, 2.2), xform * Transform3D(Basis.IDENTITY, Vector3(0, 0.7, 0)), Shapes.mat(Color.ORANGE), 0.15)


# --- Building ------------------------------------------------------------------

func build(game_mode: ModeDef) -> void:
	mode = game_mode
	rng.seed = hash(String(map_id))
	_configure()
	_build_environment()
	course = Course.new()
	_layout(course)
	course.finish()
	finish_distance = course.length - 70.0
	_branches(course)
	if not terrain.is_empty():
		_build_terrain()
	if not flat_floor.is_empty():
		_build_floor()
	if water_level > -1000.0:
		_build_water()
	_build_route(course.main)
	for route in course.branches:
		_build_route(route)
	_place_checkpoints()
	_decorate()
	if mode.extra_obstacles:
		_add_obstacle_run()
	if mode.extra_ramps:
		_add_stunt_ramps()
	if mode.extra_coins:
		_add_coin_run()
	_commit_batches()
	_build_coins()


func _build_environment() -> void:
	environment = Environment.new()
	var sky_material := ShaderMaterial.new()
	sky_material.shader = preload("res://assets/materials/stylized_sky.gdshader")
	for pair: Array in [["top_color", "top"], ["horizon_color", "horizon"], ["ground_color", "ground"], ["cloud_color", "cloud"], ["cloud_amount", "clouds"], ["stars", "stars"]]:
		sky_material.set_shader_parameter(pair[0], sky[pair[1]])
	var sky_resource := Sky.new()
	sky_resource.sky_material = sky_material
	sky_resource.radiance_size = Sky.RADIANCE_SIZE_64
	sky_resource.process_mode = Sky.PROCESS_MODE_QUALITY
	environment.background_mode = Environment.BG_SKY
	environment.sky = sky_resource
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = (sky["horizon"] as Color).lerp(Color.WHITE, 0.35)
	environment.ambient_light_energy = ambient_energy
	environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	environment.tonemap_white = 5.0
	environment.adjustment_enabled = true
	environment.adjustment_saturation = 1.12
	environment.adjustment_contrast = 1.06
	environment.fog_enabled = true
	environment.fog_light_color = fog_color
	environment.fog_density = fog_density
	environment.fog_sky_affect = 0.0
	environment.glow_intensity = 0.5
	environment.glow_bloom = 0.02
	environment.glow_hdr_threshold = 1.1
	var world := WorldEnvironment.new()
	world.environment = environment
	add_child(world)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(sun_angles.x, sun_angles.y, 0)
	sun.light_color = sun_color
	sun.light_energy = sun_energy
	sun.shadow_blur = 1.4
	sun.shadow_bias = 0.06
	sun.shadow_normal_bias = 1.6
	add_child(sun)
	if RenderingServer.get_current_rendering_method() == "gl_compatibility":
		# The OpenGL fallback renders these lights hotter than the Vulkan renderers.
		sun.light_energy *= 0.68
		environment.ambient_light_energy *= 0.72
	SettingsManager.apply_to_world(environment, sun)


## Road styles. Keys: texture, tint, side, edge ("curb", "neon", "line", "none"), a, b, center, scale, surface, skirt, windows.
func _style_material(name: String) -> ShaderMaterial:
	if _track_materials.has(name):
		return _track_materials[name]
	var s: Dictionary = styles[name]
	var m := ShaderMaterial.new()
	m.shader = preload("res://assets/materials/track.gdshader")
	var edge: String = s.get("edge", "none")
	m.set_shader_parameter("detail", load("res://assets/textures/%s.png" % s["texture"]))
	m.set_shader_parameter("tint", s["tint"])
	m.set_shader_parameter("side_tint", s.get("side", (s["tint"] as Color).darkened(0.35)))
	m.set_shader_parameter("edge_a", s.get("a", Color.WHITE))
	m.set_shader_parameter("edge_b", s.get("b", s.get("a", Color.WHITE)))
	m.set_shader_parameter("edge_width", {"curb": 0.8, "neon": 0.35, "line": 0.3, "none": 0.0}[edge])
	m.set_shader_parameter("edge_glow", 1.8 if edge == "neon" else 0.0)
	m.set_shader_parameter("center_line", s.get("center", 0.0))
	m.set_shader_parameter("tex_scale", s.get("scale", 0.16))
	m.set_shader_parameter("rough", s.get("rough", 0.9))
	m.set_shader_parameter("windows", s.get("windows", 0.0))
	_track_materials[name] = m
	return m


func _build_route(route: Course.Route) -> void:
	var start := 0
	while start < route.size() - 1:
		if not route.solid[start] or not route.solid[start + 1]:
			start += 1
			continue
		var end := start + 1
		while end < route.size() - 1 and end - start < 40 and route.solid[end + 1] and route.styles[end + 1] == route.styles[start + 1]:
			end += 1
		_build_strip(route, start, end)
		start = end


func _build_strip(route: Course.Route, a: int, b: int) -> void:
	var style_name := route.styles[b]
	var style: Dictionary = styles[style_name]
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var uv := PackedVector2Array()
	var uv2 := PackedVector2Array()
	var idx := PackedInt32Array()
	var rail := MeshBatch.new()
	var stride := 8
	for i in range(a, b + 1):
		var p := route.points[i]
		var r := route.rights[i]
		var half := route.widths[i] * 0.5
		var d := route.distances[i]
		var left := p - r * half + Vector3.UP * maxf(0.0, -route.bank[i])
		var right := p + r * half + Vector3.UP * maxf(0.0, route.bank[i])
		var before := route.points[maxi(i - 1, a)]
		var after := route.points[mini(i + 1, b)]
		var up := (right - left).cross(after - before).normalized()
		var high: bool = route.elevated[i] == 1
		var skirt: float = style.get("skirt", 1.6) if high else 1.8
		var flare := 0.0 if high else 2.4
		var drop := Vector3.DOWN * skirt
		if high and style.has("skirt_to"):
			drop = Vector3.DOWN * maxf(1.0, p.y - float(style["skirt_to"]))
		var left_low := left - r * flare + drop + Vector3.DOWN * maxf(0.0, -route.bank[i])
		var right_low := right + r * flare + drop + Vector3.DOWN * maxf(0.0, route.bank[i])
		var side_up := 0.0 if high else 0.75
		var ln := (-r * (1.0 - side_up) + up * side_up).normalized()
		var rn := (r * (1.0 - side_up) + up * side_up).normalized()
		v.append_array([left, right, left_low, left, right, right_low, left_low, right_low])
		n.append_array([up, up, ln, ln, rn, rn, Vector3.DOWN, Vector3.DOWN])
		uv.append_array([Vector2(-half, d), Vector2(half, d), Vector2(-drop.y, d), Vector2(0, d), Vector2(0, d), Vector2(-drop.y, d), Vector2(-half, d), Vector2(half, d)])
		var top := Vector2(half, 1.0)
		var side := Vector2(half, 0.0)
		uv2.append_array([top, top, side, side, side, side, side, side])
		if i > a:
			var k := (i - a) * stride
			var j := k - stride
			idx.append_array([j, k, j + 1, j + 1, k, k + 1])
			idx.append_array([j + 2, k + 2, j + 3, j + 3, k + 2, k + 3])
			idx.append_array([j + 4, k + 4, j + 5, j + 5, k + 4, k + 5])
			if high:
				idx.append_array([j + 7, k + 7, j + 6, j + 6, k + 7, k + 6])
			if route.rails[i] and route.rails[i - 1]:
				var pl := route.points[i - 1] - route.rights[i - 1] * route.widths[i - 1] * 0.5 + Vector3.UP * maxf(0.0, -route.bank[i - 1])
				var pr := route.points[i - 1] + route.rights[i - 1] * route.widths[i - 1] * 0.5 + Vector3.UP * maxf(0.0, route.bank[i - 1])
				if not route.no_rail_left[i]:
					_rail_piece(rail, pl, left, r * 0.2)
				if not route.no_rail_right[i]:
					_rail_piece(rail, pr, right, -r * 0.2)
	# Close the ends, so gaps show a solid edge.
	for end: Array in [[a, 0, 1.0], [b, (b - a) * stride, -1.0]]:
		var e: int = end[1]
		var facing: Vector3 = route.rights[end[0]].cross(Vector3.UP) * -float(end[2])
		var base := v.size()
		for corner: int in [0, 1, 7, 6]:
			v.append(v[e + corner])
			n.append(facing)
			uv.append(uv[e + corner])
			uv2.append(Vector2(route.widths[end[0]] * 0.5, 0.0))
		idx.append_array([base, base + 1, base + 2, base, base + 2, base + 3] if end[2] > 0.0 else [base, base + 2, base + 1, base, base + 3, base + 2])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = v
	arrays[Mesh.ARRAY_NORMAL] = n
	arrays[Mesh.ARRAY_TEX_UV] = uv
	arrays[Mesh.ARRAY_TEX_UV2] = uv2
	arrays[Mesh.ARRAY_INDEX] = idx
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	mesh.surface_set_material(0, _style_material(style_name))
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	add_child(instance)
	var body := StaticBody3D.new()
	body.collision_layer = ArcadeVehicle.LAYER_WORLD
	body.collision_mask = 0
	body.set_meta("surface", style["surface"])
	body.add_child(_trimesh(mesh))
	if not rail.is_empty():
		var rails := rail.instance()
		instance.add_child(rails)
		body.add_child(_trimesh(rails.mesh))
	add_child(body)


func _rail_piece(batch: MeshBatch, a: Vector3, b: Vector3, inset: Vector3) -> void:
	var f := b - a
	var basis := Basis.looking_at(f.normalized())
	batch.add(Shapes.box(Vector3(0.28, 0.75, 1.0)), Transform3D(basis * Basis.from_scale(Vector3(1, 1, f.length() * 1.06)), (a + b) * 0.5 + inset + Vector3.UP * 0.34), rail_material())


func rail_material() -> Material:
	return Shapes.mat(Color(0.95, 0.96, 0.98), 0.5)


func _trimesh(mesh: Mesh) -> CollisionShape3D:
	var shape := ConcavePolygonShape3D.new()
	shape.set_faces(mesh.get_faces())
	shape.backface_collision = true
	var node := CollisionShape3D.new()
	node.shape = shape
	return node


# --- Terrain -------------------------------------------------------------------

func _build_terrain() -> void:
	var low := Vector2(INF, INF)
	var high := -low
	var routes: Array[Course.Route] = [course.main]
	routes.append_array(course.branches)
	for route in routes:
		for p in route.points:
			low = low.min(Vector2(p.x, p.z))
			high = high.max(Vector2(p.x, p.z))
	_origin = low - Vector2.ONE * terrain_margin
	var size := high - low + Vector2.ONE * terrain_margin * 2.0
	_cols = int(size.x / CELL) + 2
	_rows = int(size.y / CELL) + 2
	var count := _cols * _rows
	_heights.resize(count)

	# Broad ground level: the road's own height, blended smoothly between distant parts of the course.
	const COARSE := 5
	var ccols := _cols / COARSE + 2
	var crows := _rows / COARSE + 2
	var region := PackedFloat32Array()
	var region_dist := PackedFloat32Array()
	region.resize(ccols * crows)
	region_dist.resize(ccols * crows)
	var picks := PackedVector3Array()
	for i in range(0, course.main.size(), 9):
		picks.append(course.main.points[i])
	for r in crows:
		for c in ccols:
			var x := _origin.x + c * COARSE * CELL
			var z := _origin.y + r * COARSE * CELL
			var sum := 0.0
			var weight := 0.0
			var near := INF
			for p in picks:
				var q := (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)
				near = minf(near, q)
				var w := 1.0 / (q * q + 1.0)
				sum += p.y * w
				weight += w
			region[r * ccols + c] = sum / weight
			region_dist[r * ccols + c] = sqrt(near)
	var noise := FastNoiseLite.new()
	noise.seed = rng.seed % 100000
	noise.frequency = 0.012
	noise.fractal_octaves = 3
	for r in _rows:
		for c in _cols:
			var fr := float(r) / COARSE
			var fc := float(c) / COARSE
			var x := _origin.x + c * CELL
			var z := _origin.y + r * CELL
			_heights[r * _cols + c] = _bilinear(region, ccols, fr, fc) - 0.6 + _terrain_offset(x, z, _bilinear(region_dist, ccols, fr, fc), noise.get_noise_2d(x, z))

	# Shape the ground to the road: level with it nearby, open beneath gaps, always below bridges.
	var nearest_dist := PackedFloat32Array()
	var target := PackedFloat32Array()
	nearest_dist.resize(count)
	nearest_dist.fill(INF)
	target.resize(count)
	var caps := {}
	const REACH := 40.0
	for route in routes:
		for i in route.size():
			var p := route.points[i]
			var inner := route.widths[i] * 0.5 + 3.0
			var high_road: bool = route.elevated[i] == 1
			var reach := inner + 7.0 if high_road else REACH
			var goal := p.y - 0.55
			if not route.solid[i]:
				goal = p.y - route.gap_depth[i]
			var c0 := maxi(0, int((p.x - reach - _origin.x) / CELL))
			var c1 := mini(_cols - 1, int((p.x + reach - _origin.x) / CELL) + 1)
			var r0 := maxi(0, int((p.z - reach - _origin.y) / CELL))
			var r1 := mini(_rows - 1, int((p.z + reach - _origin.y) / CELL) + 1)
			for r in range(r0, r1 + 1):
				var dz := _origin.y + r * CELL - p.z
				for c in range(c0, c1 + 1):
					var dx := _origin.x + c * CELL - p.x
					var d := maxf(0.0, sqrt(dx * dx + dz * dz) - inner)
					var k := r * _cols + c
					if high_road:
						if d < 7.0:
							caps[k] = minf(caps.get(k, INF), p.y - 3.5)
					elif d < nearest_dist[k]:
						nearest_dist[k] = d
						target[k] = goal
					elif d <= 0.01 and goal < target[k]:
						target[k] = goal
	for k in count:
		if nearest_dist[k] < REACH:
			_heights[k] = lerpf(target[k], _heights[k], smoothstep(2.0, REACH - 6.0, nearest_dist[k]))
	for k: int in caps:
		_heights[k] = minf(_heights[k], caps[k])

	var material := ShaderMaterial.new()
	material.shader = preload("res://assets/materials/terrain.gdshader")
	material.set_shader_parameter("ground_tex", load("res://assets/textures/%s.png" % terrain["ground"]))
	material.set_shader_parameter("cliff_tex", load("res://assets/textures/%s.png" % terrain["cliff"]))
	for pair: Array in [["ground_a", "a"], ["ground_b", "b"], ["cliff", "side"], ["low_color", "low"], ["low_height", "low_height"], ["band_strength", "bands"]]:
		if terrain.has(pair[1]):
			material.set_shader_parameter(pair[0], terrain[pair[1]])
	const CHUNK := 28
	for r in range(0, _rows - 1, CHUNK):
		for c in range(0, _cols - 1, CHUNK):
			_terrain_chunk(r, c, mini(r + CHUNK, _rows - 1), mini(c + CHUNK, _cols - 1), material)


func _terrain_chunk(r0: int, c0: int, r1: int, c1: int, material: Material) -> void:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var idx := PackedInt32Array()
	var w := c1 - c0 + 1
	for r in range(r0, r1 + 1):
		for c in range(c0, c1 + 1):
			v.append(Vector3(_origin.x + c * CELL, _heights[r * _cols + c], _origin.y + r * CELL))
			var dx := _heights[r * _cols + mini(c + 1, _cols - 1)] - _heights[r * _cols + maxi(c - 1, 0)]
			var dz := _heights[mini(r + 1, _rows - 1) * _cols + c] - _heights[maxi(r - 1, 0) * _cols + c]
			n.append(Vector3(-dx, CELL * 2.0, -dz).normalized())
	for r in r1 - r0:
		for c in c1 - c0:
			var k := r * w + c
			idx.append_array([k, k + 1, k + w, k + 1, k + w + 1, k + w])
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = v
	arrays[Mesh.ARRAY_NORMAL] = n
	arrays[Mesh.ARRAY_INDEX] = idx
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	mesh.surface_set_material(0, material)
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	add_child(instance)
	var body := StaticBody3D.new()
	body.collision_layer = ArcadeVehicle.LAYER_WORLD
	body.collision_mask = 0
	body.set_meta("surface", terrain["surface"])
	body.add_child(_trimesh(mesh))
	add_child(body)


func _bilinear(grid: PackedFloat32Array, cols: int, r: float, c: float) -> float:
	var r0 := int(r)
	var c0 := int(c)
	var fr := r - r0
	var fc := c - c0
	var k := r0 * cols + c0
	var top := lerpf(grid[k], grid[k + 1], fc)
	return lerpf(top, lerpf(grid[k + cols], grid[k + cols + 1], fc), fr)


## Ground height under a point, ignoring roads and props.
func ground_height(p: Vector3) -> float:
	if _heights.is_empty():
		return flat_floor.get("y", 0.0)
	var c := clampf((p.x - _origin.x) / CELL, 0.0, _cols - 1.01)
	var r := clampf((p.z - _origin.y) / CELL, 0.0, _rows - 1.01)
	return _bilinear(_heights, _cols, r, c)


func _build_floor() -> void:
	var low := Vector2(INF, INF)
	var high := -low
	for p in course.main.points:
		low = low.min(Vector2(p.x, p.z))
		high = high.max(Vector2(p.x, p.z))
	low -= Vector2.ONE * 700.0
	high += Vector2.ONE * 700.0
	var size := high - low
	var centre := (low + high) * 0.5
	var mesh := PlaneMesh.new()
	mesh.size = size
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.material_override = Shapes.textured(flat_floor["texture"], flat_floor["tint"], flat_floor.get("scale", 0.05), flat_floor.get("rough", 0.6))
	node.position = Vector3(centre.x, flat_floor["y"], centre.y)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	var body := StaticBody3D.new()
	body.collision_layer = ArcadeVehicle.LAYER_WORLD
	body.collision_mask = 0
	body.set_meta("surface", flat_floor["surface"])
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	(shape.shape as BoxShape3D).size = Vector3(size.x, 4.0, size.y)
	shape.position = node.position - Vector3(0, 2.0, 0)
	body.add_child(shape)
	add_child(body)


func _build_water() -> void:
	var middle := course.sample(course.length * 0.5).position as Vector3
	var node := MeshInstance3D.new()
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(5200, 5200)
	node.mesh = mesh
	var material := ShaderMaterial.new()
	material.shader = preload("res://assets/materials/water.gdshader")
	material.set_shader_parameter("ripple", load("res://assets/textures/snow.png"))
	material.set_shader_parameter("shallow", water_colors[0])
	material.set_shader_parameter("deep", water_colors[1])
	node.material_override = material
	node.position = Vector3(middle.x, water_level, middle.z)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	# Only hover vehicles collide with this layer.
	var body := StaticBody3D.new()
	body.collision_layer = ArcadeVehicle.LAYER_WATER
	body.collision_mask = 0
	body.set_meta("surface", "metal")
	var shape := CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	(shape.shape as BoxShape3D).size = Vector3(5200, 2, 5200)
	shape.position = node.position - Vector3(0, 1.0, 0)
	body.add_child(shape)
	add_child(body)


# --- Prop helpers used by _decorate() ------------------------------------------

func _chunk_key(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x / 140.0), floori(p.z / 140.0))


func _batch_at(p: Vector3) -> MeshBatch:
	var key := _chunk_key(p)
	if not _batches.has(key):
		_batches[key] = MeshBatch.new()
	return _batches[key]


## Adds a mesh without collision. It is merged with its neighbours into one draw call per material.
func dress(mesh: Mesh, xform: Transform3D, material: Material) -> void:
	_batch_at(xform.origin).add(mesh, xform, material)


func _collide(shape: Shape3D, xform: Transform3D, surface: String) -> void:
	var key := [_chunk_key(xform.origin), surface]
	if not _bodies.has(key):
		var body := StaticBody3D.new()
		body.collision_layer = ArcadeVehicle.LAYER_WORLD
		body.collision_mask = 0
		body.set_meta("surface", surface)
		add_child(body)
		_bodies[key] = body
	var node := CollisionShape3D.new()
	node.shape = shape
	node.transform = Transform3D(xform.basis.orthonormalized(), xform.origin)
	(_bodies[key] as StaticBody3D).add_child(node)


func block(size: Vector3, xform: Transform3D, material: Material, radius := 0.1, surface := "wood") -> void:
	dress(Shapes.rounded_box(size, radius), xform, material)
	var shape := BoxShape3D.new()
	shape.size = size
	_collide(shape, xform, surface)


func ball(radius: float, xform: Transform3D, material: Material, surface := "road") -> void:
	dress(Shapes.sphere(radius, 14), xform, material)
	var shape := SphereShape3D.new()
	shape.radius = radius
	_collide(shape, xform, surface)


func pillar(bottom: float, top: float, height: float, xform: Transform3D, material: Material, sides := 18, surface := "road") -> void:
	dress(Shapes.cylinder(bottom, top, height, sides), xform, material)
	var shape := CylinderShape3D.new()
	shape.radius = maxf(bottom, top) * 0.95
	shape.height = height
	_collide(shape, xform, surface)


## Solid mesh of any form, using its convex outline for collision.
func solid_mesh(mesh: Mesh, xform: Transform3D, material: Material, surface := "road") -> void:
	dress(mesh, xform, material)
	var shape := ConvexPolygonShape3D.new()
	var points := PackedVector3Array()
	var faces := mesh.get_faces()
	var stride := maxi(1, faces.size() / 240)
	for i in range(0, faces.size(), stride):
		points.append(xform.basis * faces[i])
	shape.points = points
	_collide(shape, Transform3D(Basis.IDENTITY, xform.origin), surface)


## A wedge to jump from, on or beside the road.
func kicker(d: float, lateral: float, width: float, run: float, height: float, material: Material, surface := "wood") -> void:
	var outline := PackedVector2Array([Vector2(-run * 0.5, 0), Vector2(run * 0.5, 0), Vector2(run * 0.5, height), Vector2(run * 0.2, height * 0.66), Vector2(-run * 0.1, height * 0.30)])
	var mesh := Shapes.extrude(outline, width)
	var frame := course.at(d, lateral, -0.03)
	solid_mesh(mesh, frame * Transform3D(Basis(Vector3.UP, PI * 0.5), Vector3.ZERO), material, surface)


## A prop that cars can knock over.
func loose(mesh: Mesh, shape: Shape3D, xform: Transform3D, material: Material, weight: float) -> void:
	var body := RigidBody3D.new()
	body.mass = weight
	body.collision_layer = ArcadeVehicle.LAYER_PROPS
	body.collision_mask = ArcadeVehicle.LAYER_WORLD | ArcadeVehicle.LAYER_PROPS | ArcadeVehicle.LAYER_VEHICLE
	body.gravity_scale = 1.8
	body.sleeping = true
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.material_override = material
	node.visibility_range_end = 220.0
	body.add_child(node)
	var collider := CollisionShape3D.new()
	collider.shape = shape
	body.add_child(collider)
	body.transform = xform
	add_child(body)


func loose_box(size: Vector3, xform: Transform3D, material: Material, weight := 25.0) -> void:
	var shape := BoxShape3D.new()
	shape.size = size
	loose(Shapes.rounded_box(size, 0.08), shape, xform, material, weight)


func loose_ball(radius: float, xform: Transform3D, material: Material, weight := 12.0) -> void:
	var shape := SphereShape3D.new()
	shape.radius = radius
	loose(Shapes.sphere(radius, 14), shape, xform, material, weight)


## Upright frame standing on the ground (not the road) beside the course.
func beside(d: float, lateral: float, up := 0.0) -> Transform3D:
	var s := course.sample(clampf(d, 0.0, course.length))
	var p: Vector3 = s.position + s.right * lateral
	p.y = ground_height(p) + up
	return Transform3D(Basis(s.right, Vector3.UP, s.right.cross(Vector3.UP)), p)


## Calls `place.call(frame)` for random ground spots beside the course that keep `margin` metres off every road.
func scatter(count: int, near: float, far: float, margin: float, place: Callable) -> void:
	for i in count:
		var side := -1.0 if rng.randf() < 0.5 else 1.0
		var frame := beside(rng.randf_range(0.0, course.length), side * rng.randf_range(near, far))
		if course.clearance(frame.origin) < margin or frame.origin.y < water_level + 0.4:
			continue
		frame.basis = Basis(Vector3.UP, rng.randf() * TAU)
		place.call(frame)


## GPU-instanced ground cover in chunks that fade out with distance.
func ground_cover(count: int, near: float, far: float, mesh: Mesh, material: Material, size_range: Vector2, fade := 120.0, tint := 0.15) -> void:
	var groups := {}
	for i in int(count * SettingsManager.density):
		var side := -1.0 if rng.randf() < 0.5 else 1.0
		var spread := near + (far - near) * pow(rng.randf(), 1.6)
		var d := rng.randf_range(0.0, course.length)
		var s := course.sample(d)
		var p: Vector3 = s.position + s.right * side * (s.width * 0.5 + spread)
		p.y = ground_height(p) - 0.1
		if p.y < water_level + 0.5 or (not course.branches.is_empty() and course.clearance(p) < 1.6):
			continue
		var key := _chunk_key(p)
		if not groups.has(key):
			groups[key] = []
		var scale_ := rng.randf_range(size_range.x, size_range.y)
		groups[key].append([Transform3D(Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3.ONE * scale_), p), Color.WHITE.darkened(rng.randf() * tint)])
	for key: Vector2i in groups:
		var items: Array = groups[key]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = mesh
		mm.instance_count = items.size()
		var centre: Vector3 = (items[0][0] as Transform3D).origin
		for i in items.size():
			var x: Transform3D = items[i][0]
			x.origin -= centre
			mm.set_instance_transform(i, x)
			mm.set_instance_color(i, items[i][1])
		var node := MultiMeshInstance3D.new()
		node.multimesh = mm
		node.material_override = material
		node.position = centre
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		node.visibility_range_end = fade + 110.0
		node.visibility_range_end_margin = 10.0
		add_child(node)


## A tuft of tapered blades for ground_cover().
static func blade_tuft(blades := 5, height := 1.0, width := 0.12) -> ArrayMesh:
	var v := PackedVector3Array()
	var n := PackedVector3Array()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	for b in blades:
		var a := TAU * b / blades + b * 0.7
		var out := Vector3(cos(a), 0, sin(a))
		var side := Vector3(-out.z, 0, out.x)
		var h := height * (0.75 + 0.25 * sin(b * 2.4))
		var base := v.size()
		for i in 4:
			var t := i / 3.0
			var centre := out * (0.06 + 0.30 * t * t * height) + Vector3.UP * h * t
			var w := width * (1.0 - t * t)
			v.append_array([centre - side * w, centre + side * w])
			n.append_array([out, out])
			uv.append_array([Vector2(0, t), Vector2(1, t)])
			if i > 0:
				var k := base + i * 2
				idx.append_array([k - 2, k - 1, k, k - 1, k + 1, k])
	return Shapes._mesh(v, n, uv, idx)


## Arched tunnel over the road from `from` to `to`.
func tunnel(from: float, to: float, radius: float, material: Material, rough := 0.0) -> void:
	var steps := maxi(2, int((to - from) / 6.0))
	var v := PackedVector3Array()
	var idx := PackedInt32Array()
	const SIDES := 12
	for i in steps + 1:
		var s := course.sample(lerpf(from, to, float(i) / steps))
		for shell in 2:
			var rad := radius + shell * 2.4
			for k in SIDES + 1:
				var a := PI * k / SIDES
				var bump := rng.randf_range(-rough, rough) * (1.0 if shell else 0.35)
				v.append(s.position + s.right * cos(a) * (rad + bump) + Vector3.UP * (sin(a) * (rad + bump) * 0.85 - 1.2))
	var ring := (SIDES + 1) * 2
	for i in steps:
		for k in SIDES:
			var a := i * ring + k
			var b := a + SIDES + 1
			idx.append_array([a, a + 1, a + ring, a + 1, a + ring + 1, a + ring])
			idx.append_array([b, b + ring, b + 1, b + 1, b + ring, b + ring + 1])
	for end: int in [0, steps]:
		for k in SIDES:
			var a := end * ring + k
			var b := a + SIDES + 1
			idx.append_array([a, b, a + 1, a + 1, b, b + 1] if end == 0 else [a, a + 1, b, a + 1, b + 1, b])
	var uvs := PackedVector2Array()
	uvs.resize(v.size())
	var mesh := Shapes._mesh(v, Shapes.smooth_normals(v, idx), uvs, idx)
	mesh.surface_set_material(0, material)
	var node := MeshInstance3D.new()
	node.mesh = mesh
	add_child(node)
	var body := StaticBody3D.new()
	body.collision_layer = ArcadeVehicle.LAYER_WORLD
	body.collision_mask = 0
	body.set_meta("surface", "rock")
	body.add_child(_trimesh(mesh))
	add_child(body)


## Legs under raised road, every `spacing` metres.
func supports(from: float, to: float, spacing: float, radius: float, material: Material, inset := 1.2) -> void:
	var d := from
	while d <= to:
		var s := course.sample(d)
		if s.solid:
			for side: float in [-1.0, 1.0]:
				var p: Vector3 = s.position + s.right * side * (s.width * 0.5 - inset)
				var bottom := ground_height(p) - 1.0
				var height: float = p.y - 0.8 - bottom
				if height > 1.0:
					pillar(radius, radius, height, Transform3D(Basis.IDENTITY, Vector3(p.x, bottom + height * 0.5, p.z)), material, 12)
		d += spacing


func hazard(kind: MovingHazard.Kind, d: float, color: Color, speed := 1.0) -> void:
	var node := MovingHazard.new()
	node.setup(kind, course.sample(d).width, color, speed)
	node.transform = course.at(d)
	node.basis = Basis(course.sample(d).right, Vector3.UP, (course.sample(d).right as Vector3).cross(Vector3.UP))
	add_child(node)


## Nearest plain road to a distance, so nothing blocks a run-up or landing.
func _calm_near(d: float) -> float:
	for k in 40:
		for s: float in [1.0, -1.0]:
			if course.is_calm(d + s * k * 4.0, 24.0, 40.0):
				return d + s * k * 4.0
	return d


# --- Coins, secrets, pads, checkpoints -------------------------------------------

## A line of coins on the road. `arc` lifts the middle, which suits jumps.
func coins(from: float, to: float, lateral_from := 0.0, lateral_to := 0.0, arc := 0.0, spacing := 5.0) -> void:
	var n := maxi(1, int((to - from) / spacing))
	for i in n + 1:
		var t := float(i) / n
		_coin_positions.append(course.at(lerpf(from, to, t), lerpf(lateral_from, lateral_to, t), 1.3 + 4.0 * arc * t * (1.0 - t)).origin)


## Coins along a branch, following its own height.
func branch_coins(index: int, from := 0.25, to := 0.75, spacing := 2) -> void:
	var route := course.branches[index]
	for i in range(int(route.size() * from), int(route.size() * to), spacing):
		_coin_positions.append(route.points[i] + Vector3.UP * (1.4 if route.solid[i] else 2.6))


func coin_ring(centre: Vector3, radius: float, count: int) -> void:
	for i in count:
		var a := TAU * i / count
		_coin_positions.append(centre + Vector3(cos(a) * radius, 1.3, sin(a) * radius))


func secret(position_: Vector3) -> void:
	var gem := SecretGem.new()
	gem.setup(map_id, secrets.size())
	gem.position = position_
	add_child(gem)
	secrets.append(gem)


## Hidden gem on the ground beside the course.
func secret_beside(d: float, lateral: float, up := 1.8) -> void:
	secret(beside(d, lateral, up).origin)


func boost_pad(d: float, lateral := 0.0) -> void:
	var mesh := PlaneMesh.new()
	mesh.size = Vector2(4.5, 7.0)
	var node := MeshInstance3D.new()
	node.mesh = mesh
	var material := ShaderMaterial.new()
	material.shader = preload("res://assets/materials/boost_pad.gdshader")
	node.material_override = material
	node.transform = course.at(d, lateral, 0.12)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	boost_pads.append({"position": node.position, "direction": -node.basis.z, "ready_at": 0.0})


func _place_checkpoints() -> void:
	checkpoints.clear()
	for i in range(1, checkpoint_count + 1):
		var d := finish_distance * i / (checkpoint_count + 1.0)
		# Slide forward to plain road, so an arch never stands on a ramp.
		for k in 40:
			if course.is_calm(d):
				break
			d += 4.0
		if d < finish_distance - 40.0 and (checkpoints.is_empty() or d > checkpoints[-1] + 40.0):
			checkpoints.append(d)
	for i in checkpoints.size():
		var arch := CheckpointArch.new()
		arch.setup(course.sample(checkpoints[i]).width, str(i + 1), false)
		_stand(arch, checkpoints[i])
		checkpoint_arches.append(arch)
	var goal := CheckpointArch.new()
	goal.setup(course.sample(finish_distance).width, "FINISH", true)
	_stand(goal, finish_distance)
	checkpoint_arches.append(goal)


func _stand(node: Node3D, d: float) -> void:
	var s := course.sample(d)
	node.transform = Transform3D(Basis(s.right, Vector3.UP, (s.right as Vector3).cross(Vector3.UP)), s.position)
	add_child(node)


func _add_obstacle_run() -> void:
	var d := 170.0
	var side := 1.0
	while d < finish_distance - 30.0:
		if course.is_calm(d, 30.0, 45.0):
			var half: float = course.sample(d).width * 0.5
			_obstacle(course.at(d, side * rng.randf_range(half * 0.12, half * 0.72)))
			side = -side
			d += rng.randf_range(16.0, 26.0)
		else:
			d += 6.0


func _add_stunt_ramps() -> void:
	var d := 190.0
	var side := 1.0
	var material := Shapes.mat(Color("ff5a7a"), 0.5)
	while d < finish_distance - 80.0:
		if course.is_calm(d, 60.0, 50.0):
			var half: float = course.sample(d).width * 0.5
			kicker(d, side * half * 0.42, minf(6.0, half * 0.95), 9.0, 2.7, material)
			coins(d + 8.0, d + 34.0, side * half * 0.42, side * half * 0.42, 4.0, 6.5)
			side = -side
			d += 75.0
		else:
			d += 8.0


func _add_coin_run() -> void:
	var d := 90.0
	while d < finish_distance - 20.0:
		if course.is_calm(d, 0.0, 10.0):
			var half: float = course.sample(d).width * 0.5 - 1.6
			var a := rng.randf_range(-half, half)
			coins(d, d + 24.0, a, clampf(a + rng.randf_range(-6, 6), -half, half), 0.0, 4.0)
			d += 32.0
		else:
			d += 8.0


func _commit_batches() -> void:
	var reach: float = [380.0, 560.0, 900.0, 0.0][SettingsManager.quality]
	for key: Vector2i in _batches:
		var node: MeshInstance3D = (_batches[key] as MeshBatch).instance()
		node.visibility_range_end = reach
		add_child(node)
	_batches.clear()


func _build_coins() -> void:
	coin_total = _coin_positions.size()
	_coin_taken.resize(coin_total)
	if coin_total == 0:
		return
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = CoinMesh.get_mesh()
	mm.instance_count = coin_total
	for i in coin_total:
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, _coin_positions[i]))
		var p := _coin_positions[i]
		var key := Vector2i(floori(p.x / 10.0), floori(p.z / 10.0))
		if not _coin_grid.has(key):
			_coin_grid[key] = PackedInt32Array()
		_coin_grid[key].append(i)
	_coins = MultiMeshInstance3D.new()
	_coins.multimesh = mm
	_coins.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Instances span the whole map; this stops the engine from culling them with a stale box.
	_coins.custom_aabb = AABB(Vector3(-4000, -500, -4000), Vector3(8000, 1000, 8000))
	add_child(_coins)


## Picks up coins near a car. Returns the positions taken this tick.
func collect_coins(p: Vector3) -> PackedVector3Array:
	var taken := PackedVector3Array()
	var cx := floori(p.x / 10.0)
	var cz := floori(p.z / 10.0)
	for x in range(cx - 1, cx + 2):
		for z in range(cz - 1, cz + 2):
			for i: int in _coin_grid.get(Vector2i(x, z), PackedInt32Array()):
				if _coin_taken[i] == 0 and _coin_positions[i].distance_squared_to(p) < COIN_RADIUS * COIN_RADIUS:
					_coin_taken[i] = 1
					_coins.multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * 0.0001), _coin_positions[i]))
					taken.append(_coin_positions[i])
	return taken


## Puts every coin back, for the next lap of an endless run.
func restore_coins() -> void:
	for i in coin_total:
		if _coin_taken[i]:
			_coin_taken[i] = 0
			_coins.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, _coin_positions[i]))
