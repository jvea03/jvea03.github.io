class_name VehicleVisual
extends Node3D
## Builds the visible car from a VehicleDef and a customization dictionary. Used in the garage and in play.

const PAINT_SHADER := preload("res://assets/materials/vehicle_paint.gdshader")

var def: VehicleDef
var look: Dictionary
var chassis: Node3D
var wheels: Array[Node3D] = []
var exhaust_points: Array[Vector3] = []
var glow_light: OmniLight3D

var _paint: ShaderMaterial
var _cabin: ShaderMaterial
var _glow_mat: StandardMaterial3D
var _glow_mesh: MeshInstance3D
var _spin_angle := 0.0
var _lean := Vector2.ZERO
var _time := 0.0
var _length := 4.0


func build(vehicle: VehicleDef, customization: Dictionary) -> void:
	def = vehicle
	look = customization
	for child in get_children():
		child.queue_free()
		remove_child(child)
	wheels.clear()
	exhaust_points.clear()
	glow_light = null
	_length = def.hull_size.z
	_make_paint()

	chassis = Node3D.new()
	chassis.name = "Chassis"
	add_child(chassis)
	var batch := MeshBatch.new()
	_build_body(batch)
	match def.body_style:
		VehicleDef.BodyStyle.KART: _build_kart(batch)
		VehicleDef.BodyStyle.BUGGY: _build_buggy(batch)
		VehicleDef.BodyStyle.PICKUP: _build_pickup(batch)
		VehicleDef.BodyStyle.MONSTER: _build_monster(batch)
		VehicleDef.BodyStyle.HOVER: _build_hover(batch)
		_: _build_car_details(batch)
	_build_spoiler(batch)
	_build_kit(batch)
	_build_exhaust(batch)
	chassis.add_child(batch.instance())
	_build_plate()
	_build_wheels()
	_build_underglow()


func set_damage(amount: float) -> void:
	for m: ShaderMaterial in [_paint, _cabin]:
		m.set_shader_parameter("damage", clampf(amount, 0.0, 1.0))


## Boost effect color picked in the garage.
func boost_color() -> Color:
	return Color(Customization.OPTIONS["boost"][int(look["boost"])]["color"])


## Follows the physics body: wheel travel, spin, steering and body lean.
func animate(delta: float, vehicle: ArcadeVehicle) -> void:
	_spin_angle = fmod(_spin_angle + vehicle.forward_speed / def.wheel_radius * delta, TAU)
	for i in wheels.size():
		var wheel := wheels[i]
		var drop := (vehicle.wheel_compression[i] - 0.5) * vehicle.stats.suspension_travel
		wheel.position.y = lerpf(wheel.position.y, def.wheel_radius + drop, minf(1.0, delta * 22.0))
		var steer := -vehicle.steer_angle * 0.5 if i < 2 else 0.0
		wheel.basis = Basis(Vector3.UP, steer) * Basis(Vector3.RIGHT, -_spin_angle)
		if i % 2 == 0:
			wheel.basis *= Basis(Vector3.UP, PI)
	var target := Vector2.ZERO
	if vehicle.grounded:
		target.x = clampf(vehicle.steer_angle * vehicle.speed * 0.0032, -0.11, 0.11) * (-1.6 if def.is_hover else 1.0)
		target.y = clampf((vehicle.input.throttle - vehicle.input.brake) * 0.025 + (0.03 if vehicle.is_boosting else 0.0), -0.06, 0.06)
	_lean = _lean.lerp(target, minf(1.0, delta * 7.0))
	chassis.rotation = Vector3(_lean.y, 0, _lean.x)
	if def.is_hover:
		chassis.position.y = sin(_time * 2.4) * 0.05
	tick(delta)


## Time-based looks that also run in the garage.
func tick(delta: float) -> void:
	_time += delta
	if int(look.get("underglow", 0)) == 5 and glow_light:
		var c := Color.from_hsv(fmod(_time * 0.18, 1.0), 0.8, 1.0)
		glow_light.light_color = c
		_glow_mat.albedo_color = Color(c, 0.75)


# --- Materials ----------------------------------------------------------------

func _make_paint() -> void:
	_paint = ShaderMaterial.new()
	_paint.shader = PAINT_SHADER
	var low := 10.0
	var high := -10.0
	for s in def.body_sections:
		low = minf(low, s.y)
		high = maxf(high, s.z)
	var finish: Array = [[0.22, 0.0], [0.85, 0.0], [0.30, 0.55], [0.05, 0.95]][int(look["finish"])]
	var values := {
		"paint": Color(look["paint"]), "accent": Color(look["accent"]), "stripe": int(look["stripe"]), "decal": int(look["decal"]),
		"rough": finish[0], "metal": finish[1], "mid_y": (low + high) * 0.5,
		"half_size": Vector3(def.hull_size.x * 0.5, (high - low) * 0.5, def.hull_size.z * 0.5),
	}
	for key: String in values:
		_paint.set_shader_parameter(key, values[key])
	_cabin = _paint.duplicate()
	_cabin.set_shader_parameter("cabin", true)
	if not def.cabin_sections.is_empty():
		var top := 0.0
		var z_sum := 0.0
		for s in def.cabin_sections:
			top = maxf(top, s.z)
			z_sum += s.x
		_cabin.set_shader_parameter("roof_y", top - 0.075)
		_cabin.set_shader_parameter("pillar_z", z_sum / def.cabin_sections.size() + 0.05)


func _dark() -> Material: return Shapes.mat(Color(0.09, 0.10, 0.12), 0.65)
func _chrome() -> Material: return Shapes.mat(Color(0.80, 0.83, 0.88), 0.22, 0.9)
func _head() -> Material: return Shapes.mat(Color(1.0, 0.97, 0.85), 0.2, 0.0, 1.6)
func _tail() -> Material: return Shapes.mat(Color(1.0, 0.10, 0.08), 0.3, 0.0, 1.3)


func _put(batch: MeshBatch, mesh: Mesh, position_: Vector3, material: Material, rotation_ := Vector3.ZERO, scale_ := Vector3.ONE) -> void:
	batch.add(mesh, Transform3D(Basis.from_euler(rotation_) * Basis.from_scale(scale_), position_), material)


func _mirror(batch: MeshBatch, mesh: Mesh, p: Vector3, material: Material, r := Vector3.ZERO) -> void:
	_put(batch, mesh, p, material, r)
	_put(batch, mesh, Vector3(-p.x, p.y, p.z), material, Vector3(r.x, -r.y, -r.z))


func _tube(batch: MeshBatch, a: Vector3, b: Vector3, radius: float, material: Material) -> void:
	batch.add(Shapes.cylinder(radius, radius, 1.0, 8), Shapes.between(a, b), material)


## Interpolated body cross-section at z.
func _section(z: float) -> Vector4:
	var s := def.body_sections
	for i in s.size() - 1:
		if z <= s[i + 1].x:
			return s[i].lerp(s[i + 1], clampf(inverse_lerp(s[i].x, s[i + 1].x, z), 0.0, 1.0))
	return s[s.size() - 1]


# --- Bodies -------------------------------------------------------------------

func _build_body(batch: MeshBatch) -> void:
	batch.add(Shapes.loft(def.body_sections, def.squareness), Transform3D.IDENTITY, _paint)
	if not def.cabin_sections.is_empty():
		batch.add(Shapes.loft(def.cabin_sections, 3.6), Transform3D.IDENTITY, _cabin)
	if def.is_hover:
		return
	# Painted fenders over dark wheel wells.
	if def.body_style in [VehicleDef.BodyStyle.CAR, VehicleDef.BodyStyle.PICKUP]:
		var wide := 0.10 if int(look["kit"]) == 3 else 0.035
		var r := def.wheel_radius
		for sx: float in [-1.0, 1.0]:
			for sz: float in [-1.0, 1.0]:
				var p := Vector3(sx * (def.track_width * 0.5 - 0.02), r, sz * def.wheel_base * 0.5)
				batch.add(Shapes.lathe([Vector2(-def.wheel_width * 0.75, 0.01), Vector2(-def.wheel_width * 0.75, r * 1.10), Vector2(def.wheel_width * 0.38, r * 1.10)], 24),
					Transform3D(Basis(Vector3.UP, 0.0 if sx > 0 else PI), p), _dark())
				batch.add(_fender(r * 1.20, r * 1.40, def.wheel_width + wide * 2.0), Transform3D(Basis.IDENTITY, p + Vector3(sx * wide * 0.4, 0, 0)), _paint)


## Half ring over a wheel, extruded across X.
func _fender(inner: float, outer: float, width: float) -> Mesh:
	var outline := PackedVector2Array()
	var steps := 14
	for i in steps + 1:
		var a := lerpf(-0.12, PI + 0.12, float(i) / steps)
		outline.append(Vector2(cos(a), sin(a)) * outer)
	for i in steps + 1:
		var a := lerpf(PI + 0.12, -0.12, float(i) / steps)
		outline.append(Vector2(cos(a), sin(a)) * inner)
	var batch := MeshBatch.new()
	batch.add(Shapes.extrude(outline, width), Transform3D(Basis(Vector3.UP, PI * 0.5), Vector3.ZERO), _paint)
	return batch.commit()


## Point on the nose or tail skin. `side` is -1..1 across, `height` 0..1 up the section.
func _skin(front: bool, side: float, height: float, depth := 0.35) -> Vector3:
	var s := def.body_sections
	var tip := s[0] if front else s[s.size() - 1]
	var next := s[1] if front else s[s.size() - 2]
	var at := tip.lerp(next, depth)
	return Vector3(at.w * side, lerpf(at.y, at.z, height), at.x)


func _lights(batch: MeshBatch, size := Vector3(0.32, 0.13, 0.16)) -> void:
	_mirror(batch, Shapes.rounded_box(size, 0.05), _skin(true, 0.74, 0.70), _head(), Vector3(0, -0.30, 0))
	_mirror(batch, Shapes.rounded_box(size * Vector3(1.1, 0.95, 1), 0.04), _skin(false, 0.70, 0.72), _tail(), Vector3(0, 0.25, 0))


func _build_car_details(batch: MeshBatch) -> void:
	_lights(batch)
	var front := def.body_sections[1]
	var back := def.body_sections[def.body_sections.size() - 2]
	_put(batch, Shapes.rounded_box(Vector3(front.w * 0.95, (front.z - front.y) * 0.30, 0.10), 0.04), _skin(true, 0, 0.32, 0.12), _dark())
	_put(batch, Shapes.rounded_box(Vector3(front.w * 1.9, 0.12, 0.16), 0.05), Vector3(0, front.y + 0.05, front.x + 0.02), _dark())
	_put(batch, Shapes.rounded_box(Vector3(back.w * 1.9, 0.14, 0.16), 0.05), Vector3(0, back.y + 0.06, back.x - 0.02), _dark())
	if not def.cabin_sections.is_empty():
		var c := def.cabin_sections[1]
		_mirror(batch, Shapes.rounded_box(Vector3(0.20, 0.12, 0.10), 0.04), Vector3(c.w + 0.16, c.y + 0.20, c.x + 0.05), _paint)
	match String(def.id):
		"muscle_car":
			_put(batch, Shapes.rounded_box(Vector3(0.52, 0.20, 0.62), 0.07), Vector3(0, _section(-1.0).z + 0.05, -1.0), _dark())
			_put(batch, Shapes.rounded_box(Vector3(0.38, 0.10, 0.05), 0.03), Vector3(0, _section(-1.0).z + 0.08, -1.32), _chrome())
		"rally_car":
			for x: float in [-0.42, -0.14, 0.14, 0.42]:
				_put(batch, Shapes.sphere(0.11, 8), Vector3(x, _section(-1.8).z + 0.03, -1.88), _head())
			_put(batch, Shapes.rounded_box(Vector3(0.42, 0.12, 0.42), 0.05), Vector3(0, 1.56, 0.1), _dark())
			for sz: float in [-1.0, 1.0]:
				_mirror(batch, Shapes.rounded_box(Vector3(0.30, 0.26, 0.03), 0.01), Vector3(def.track_width * 0.5, 0.26, sz * def.wheel_base * 0.5 + def.wheel_radius * 1.35), Shapes.mat(Color(look["accent"]), 0.8))
		"sports_car":
			_mirror(batch, Shapes.rounded_box(Vector3(0.10, 0.20, 0.42), 0.04), Vector3(_section(0.55).w - 0.01, 0.62, 0.62), _dark())
		"supercar":
			_mirror(batch, Shapes.rounded_box(Vector3(0.12, 0.26, 0.60), 0.05), Vector3(_section(0.7).w - 0.02, 0.60, 0.62), _dark())
			for i in 4:
				_put(batch, Shapes.rounded_box(Vector3(0.80, 0.03, 0.10), 0.01), Vector3(0, _section(1.0 + i * 0.2).z + 0.03, 1.0 + i * 0.2), _dark(), Vector3(-0.3, 0, 0))
			_put(batch, Shapes.rounded_box(Vector3(1.5, 0.03, 0.06), 0.01), Vector3(0, 0.74, back.x + 0.06), _tail())


func _driver(batch: MeshBatch, seat: Vector3) -> void:
	var suit := Shapes.mat(Color(look["accent"]).lerp(Color(0.2, 0.25, 0.4), 0.45), 0.8)
	_put(batch, Shapes.rounded_box(Vector3(0.44, 0.50, 0.30), 0.12), seat + Vector3(0, 0.28, 0), suit, Vector3(-0.15, 0, 0))
	_put(batch, Shapes.sphere(0.22, 12), seat + Vector3(0, 0.74, -0.02), _paint)
	_put(batch, Shapes.rounded_box(Vector3(0.33, 0.13, 0.14), 0.05), seat + Vector3(0, 0.76, -0.16), Shapes.mat(Color(0.06, 0.09, 0.16), 0.08, 0.4))
	_mirror(batch, Shapes.cylinder(0.055, 0.055, 0.46, 8), seat + Vector3(0.22, 0.34, -0.26), suit, Vector3(-1.25, 0.25, 0))
	_put(batch, Shapes.torus(0.12, 0.155, 16, 6), seat + Vector3(0, 0.36, -0.50), _dark(), Vector3(1.0, 0, 0))


func _build_kart(batch: MeshBatch) -> void:
	_put(batch, Shapes.rounded_box(Vector3(0.95, 0.06, 1.9), 0.03), Vector3(0, 0.20, 0.05), _dark())
	_put(batch, Shapes.rounded_box(Vector3(0.52, 0.50, 0.10), 0.05), Vector3(0, 0.55, 0.50), _dark(), Vector3(-0.2, 0, 0))
	_put(batch, Shapes.rounded_box(Vector3(0.52, 0.08, 0.44), 0.04), Vector3(0, 0.32, 0.26), _dark())
	_mirror(batch, Shapes.rounded_box(Vector3(0.24, 0.20, 0.92), 0.08), Vector3(0.52, 0.30, 0.05), _paint)
	_put(batch, Shapes.rounded_box(Vector3(1.10, 0.13, 0.18), 0.06), Vector3(0, 0.24, -1.12), Shapes.mat(Color(look["accent"]), 0.5))
	_put(batch, Shapes.rounded_box(Vector3(0.36, 0.26, 0.30), 0.05), Vector3(0.34, 0.42, 0.78), _dark())
	_put(batch, Shapes.cylinder(0.10, 0.10, 0.14, 12), Vector3(0.34, 0.60, 0.78), _chrome())
	for z: float in [-def.wheel_base * 0.5, def.wheel_base * 0.5]:
		_tube(batch, Vector3(-def.track_width * 0.5, def.wheel_radius, z), Vector3(def.track_width * 0.5, def.wheel_radius, z), 0.035, _chrome())
	_mirror(batch, Shapes.sphere(0.07, 8), Vector3(0.22, 0.42, -0.98), _head())
	_mirror(batch, Shapes.rounded_box(Vector3(0.12, 0.07, 0.04), 0.02), Vector3(0.18, 0.34, 0.98), _tail())
	_driver(batch, Vector3(0, 0.34, 0.30))


func _build_buggy(batch: MeshBatch) -> void:
	var cage := Shapes.mat(Color(look["accent"]), 0.4, 0.2)
	var x := 0.62
	for sx: float in [-1.0, 1.0]:
		var a := Vector3(sx * x, 0.78, -0.62)
		var b := Vector3(sx * x * 0.86, 1.62, -0.10)
		var c := Vector3(sx * x * 0.86, 1.62, 0.72)
		var d := Vector3(sx * x, 0.80, 1.45)
		for pair: Array in [[a, b], [b, c], [c, d], [c, Vector3(sx * x, 0.70, 0.55)], [a, Vector3(sx * x, 0.62, 0.55)]]:
			_tube(batch, pair[0], pair[1], 0.045, cage)
		for sz: float in [-1.0, 1.0]:
			var hub := Vector3(sx * (def.track_width * 0.5 - 0.1), def.wheel_radius, sz * def.wheel_base * 0.5)
			_tube(batch, hub, Vector3(sx * 0.34, 0.60, sz * def.wheel_base * 0.42), 0.04, _dark())
			_tube(batch, hub, Vector3(sx * 0.40, 0.95, sz * def.wheel_base * 0.40), 0.055, Shapes.mat(Color(1.0, 0.78, 0.12), 0.4))
	for z: float in [-0.10, 0.72]:
		_tube(batch, Vector3(-x * 0.86, 1.62, z), Vector3(x * 0.86, 1.62, z), 0.045, cage)
	for lx: float in [-0.36, -0.12, 0.12, 0.36]:
		_put(batch, Shapes.sphere(0.085, 8), Vector3(lx, 1.72, -0.12), _head())
	_put(batch, Shapes.rounded_box(Vector3(0.62, 0.42, 0.50), 0.06), Vector3(0, 0.92, 1.15), _dark())
	_mirror(batch, Shapes.cylinder(0.07, 0.07, 0.34, 10), Vector3(0.18, 1.22, 1.15), _chrome())
	_put(batch, Shapes.rounded_box(Vector3(0.56, 0.62, 0.12), 0.05), Vector3(0, 0.98, 0.56), _dark(), Vector3(-0.15, 0, 0))
	_tube(batch, Vector3(-0.55, 0.52, -1.72), Vector3(0.55, 0.52, -1.72), 0.05, cage)
	_lights(batch, Vector3(0.18, 0.12, 0.08))
	_driver(batch, Vector3(0, 0.68, 0.30))


func _bed(batch: MeshBatch, z0: float, z1: float, y: float, w: float, h: float) -> void:
	var length := z1 - z0
	var mid := (z0 + z1) * 0.5
	_mirror(batch, Shapes.rounded_box(Vector3(0.12, h, length), 0.04), Vector3(w - 0.06, y + h * 0.5, mid), _paint)
	_put(batch, Shapes.rounded_box(Vector3(w * 2.0, h, 0.12), 0.04), Vector3(0, y + h * 0.5, z1 - 0.06), _paint)
	_put(batch, Shapes.box(Vector3(w * 1.9, 0.03, length * 0.98)), Vector3(0, y + 0.02, mid), _dark())


func _build_pickup(batch: MeshBatch) -> void:
	_build_car_details(batch)
	_bed(batch, 0.72, 2.32, 0.90, 0.90, 0.36)
	_put(batch, Shapes.rounded_box(Vector3(1.0, 0.44, 0.62), 0.08), Vector3(0, 1.12, 1.1), Shapes.mat(Color(0.55, 0.38, 0.22), 0.8))


func _build_monster(batch: MeshBatch) -> void:
	_build_car_details(batch)
	_bed(batch, 0.70, 2.15, 1.98, 0.92, 0.34)
	var steel := Shapes.mat(Color(0.30, 0.33, 0.38), 0.45, 0.6)
	var shock := Shapes.mat(Color(1.0, 0.76, 0.10), 0.4)
	for sz: float in [-1.0, 1.0]:
		var z := sz * def.wheel_base * 0.5
		_tube(batch, Vector3(-def.track_width * 0.5, def.wheel_radius, z), Vector3(def.track_width * 0.5, def.wheel_radius, z), 0.11, steel)
		_put(batch, Shapes.sphere(0.24, 10), Vector3(0, def.wheel_radius, z), steel)
		for sx: float in [-1.0, 1.0]:
			_tube(batch, Vector3(sx * 0.80, def.wheel_radius + 0.05, z), Vector3(sx * 0.62, 1.55, z * 0.82), 0.09, shock)
			_tube(batch, Vector3(sx * 0.62, def.wheel_radius, z), Vector3(sx * 0.40, 1.25, z * 0.25), 0.055, steel)
	_put(batch, Shapes.rounded_box(Vector3(1.0, 0.20, 3.4), 0.06), Vector3(0, 1.28, 0), steel)
	for x: float in [-0.48, -0.16, 0.16, 0.48]:
		_put(batch, Shapes.sphere(0.12, 8), Vector3(x, 2.86, 0.0), _head())
	_tube(batch, Vector3(-0.75, 2.0, 0.78), Vector3(-0.75, 2.78, 0.70), 0.05, steel)
	_tube(batch, Vector3(0.75, 2.0, 0.78), Vector3(0.75, 2.78, 0.70), 0.05, steel)
	_tube(batch, Vector3(-0.75, 2.78, 0.70), Vector3(0.75, 2.78, 0.70), 0.05, steel)


func _build_hover(batch: MeshBatch) -> void:
	var glow := Shapes.mat(boost_color(), 0.3, 0.0, 2.2)
	for sx: float in [-1.0, 1.0]:
		for sz: float in [-1.0, 1.0]:
			var p := Vector3(sx * def.track_width * 0.5, 0.42, sz * def.wheel_base * 0.5)
			_put(batch, Shapes.torus(0.26, 0.46, 24, 10), p, _paint)
			_put(batch, Shapes.cylinder(0.27, 0.27, 0.07, 20), p, glow)
			_put(batch, Shapes.sphere(0.13, 8), p + Vector3(0, 0.03, 0), _dark())
			_tube(batch, p, Vector3(sx * 0.45, 0.55, p.z * 0.8), 0.09, _dark())
	_mirror(batch, Shapes.rounded_box(Vector3(0.07, 0.42, 0.80), 0.03), Vector3(0.62, 1.06, 1.62), _paint, Vector3(0.25, 0, -0.35))
	_put(batch, Shapes.rounded_box(Vector3(1.0, 0.04, 0.06), 0.015), Vector3(0, 0.62, -2.10), glow)
	_put(batch, Shapes.rounded_box(Vector3(1.1, 0.10, 0.10), 0.04), Vector3(0, 0.66, 2.06), _tail())


# --- Custom parts -------------------------------------------------------------

func _build_spoiler(batch: MeshBatch) -> void:
	var style := int(look["spoiler"])
	if style == 0:
		return
	var tail := def.body_sections[def.body_sections.size() - 2]
	var y := tail.z
	var z := tail.x - 0.12
	var w := tail.w
	match def.body_style:
		VehicleDef.BodyStyle.KART: y = 0.62; z = 0.95; w = 0.52
		VehicleDef.BodyStyle.BUGGY: y = 1.55; z = 1.30; w = 0.62
		VehicleDef.BodyStyle.PICKUP: y = 1.26; z = 2.18
		VehicleDef.BodyStyle.MONSTER: y = 2.32; z = 2.02
	var accent := Shapes.mat(Color(look["accent"]), 0.35)
	match style:
		1:
			_put(batch, Shapes.rounded_box(Vector3(w * 1.75, 0.07, 0.24), 0.03), Vector3(0, y + 0.06, z), _paint, Vector3(0.28, 0, 0))
		2, 3:
			var h := 0.36
			_mirror(batch, Shapes.rounded_box(Vector3(0.05, h, 0.18), 0.02), Vector3(w * 0.55, y + h * 0.5, z), _dark())
			_put(batch, Shapes.rounded_box(Vector3(w * 2.05, 0.06, 0.36), 0.025), Vector3(0, y + h, z + 0.04), _paint, Vector3(0.16, 0, 0))
			_mirror(batch, Shapes.rounded_box(Vector3(0.04, 0.24, 0.42), 0.02), Vector3(w * 1.03, y + h, z + 0.04), accent)
			if style == 3:
				_put(batch, Shapes.rounded_box(Vector3(w * 1.9, 0.05, 0.26), 0.02), Vector3(0, y + h * 0.5, z + 0.10), accent, Vector3(0.22, 0, 0))


func _build_kit(batch: MeshBatch) -> void:
	var kit := int(look["kit"])
	if kit == 0:
		return
	var front := def.body_sections[0]
	var mid := _section(0.0)
	var accent := Shapes.mat(Color(look["accent"]), 0.4)
	var skirt_length := def.wheel_base - def.wheel_radius * 2.7
	match kit:
		1, 3:
			_put(batch, Shapes.rounded_box(Vector3(mid.w * 2.0, 0.05, 0.42), 0.02), Vector3(0, front.y - 0.03, front.x + 0.06), accent)
			if skirt_length > 0.3:
				_mirror(batch, Shapes.rounded_box(Vector3(0.12, 0.11, skirt_length), 0.04), Vector3(mid.w + 0.02, mid.y + 0.05, 0), accent)
			if kit == 3:
				var back := def.body_sections[def.body_sections.size() - 1]
				for i in 5:
					_put(batch, Shapes.box(Vector3(0.03, 0.14, 0.34)), Vector3((i - 2) * mid.w * 0.32, back.y - 0.04, back.x - 0.10), _dark())
				_mirror(batch, Shapes.rounded_box(Vector3(0.05, 0.16, 0.34), 0.02), Vector3(mid.w * 0.98, front.y + 0.08, front.x + 0.10), accent, Vector3(0.3, 0, 0))
		2:
			var steel := Shapes.mat(Color(0.25, 0.27, 0.31), 0.5, 0.5)
			var y0 := front.y + 0.02
			var zf := front.x - 0.14
			for sx: float in [-1.0, 1.0]:
				_tube(batch, Vector3(sx * mid.w * 0.55, y0, zf), Vector3(sx * mid.w * 0.55, y0 + 0.52, zf + 0.06), 0.045, steel)
			for h: float in [0.12, 0.50]:
				_tube(batch, Vector3(-mid.w * 0.85, y0 + h, zf), Vector3(mid.w * 0.85, y0 + h, zf), 0.045, steel)
			if skirt_length > 0.3:
				_mirror(batch, Shapes.cylinder(0.05, 0.05, skirt_length, 8), Vector3(mid.w + 0.10, mid.y + 0.04, 0), steel, Vector3(PI * 0.5, 0, 0))
			if not def.cabin_sections.is_empty():
				var top := 0.0
				var zc := 0.0
				for s in def.cabin_sections:
					if s.z > top:
						top = s.z
						zc = s.x
				for x: float in [-0.42, 0.42]:
					_tube(batch, Vector3(x, top + 0.09, zc - 0.55), Vector3(x, top + 0.09, zc + 0.65), 0.03, steel)
				for z: float in [-0.5, 0.0, 0.5]:
					_tube(batch, Vector3(-0.5, top + 0.09, zc + z), Vector3(0.5, top + 0.09, zc + z), 0.03, steel)
				_put(batch, Shapes.rounded_box(Vector3(0.62, 0.20, 0.42), 0.06), Vector3(0, top + 0.21, zc + 0.2), Shapes.mat(Color(0.86, 0.55, 0.18), 0.8))


func _build_exhaust(batch: MeshBatch) -> void:
	if def.is_hover:
		exhaust_points = [Vector3(-0.42, 0.60, 2.16), Vector3(0.42, 0.60, 2.16)]
		for p in exhaust_points:
			_put(batch, Shapes.lathe([Vector2(-0.25, 0.20), Vector2(0.10, 0.17), Vector2(0.10, 0.13), Vector2(-0.10, 0.02)], 16), p - Vector3(0, 0, 0.1), _chrome(), Vector3(0, -PI * 0.5, 0))
		return
	var back := def.body_sections[def.body_sections.size() - 1]
	var x := back.w * 0.62
	var p := Vector3(x, back.y + 0.03, back.x + 0.10)
	match def.body_style:
		VehicleDef.BodyStyle.KART: p = Vector3(0.34, 0.34, 1.10)
		VehicleDef.BodyStyle.BUGGY: p = Vector3(0.24, 0.95, 1.62)
		VehicleDef.BodyStyle.MONSTER: p = Vector3(0.45, 1.50, 2.30)
	exhaust_points = [p, Vector3(-p.x, p.y, p.z)]
	for q in exhaust_points:
		_put(batch, Shapes.lathe([Vector2(-0.22, 0.062), Vector2(0.06, 0.075), Vector2(0.06, 0.055), Vector2(-0.10, 0.01)], 14), q, _chrome(), Vector3(0, -PI * 0.5, 0))


func _build_plate() -> void:
	var back := def.body_sections[def.body_sections.size() - 1]
	var y := lerpf(back.y, back.z, 0.34)
	var z := back.x + 0.05
	match def.body_style:
		VehicleDef.BodyStyle.KART: y = 0.66; z = 0.60
		VehicleDef.BodyStyle.BUGGY: y = 0.70; z = 1.55
	var plate := MeshInstance3D.new()
	plate.mesh = Shapes.rounded_box(Vector3(0.52, 0.17, 0.02), 0.01, 1)
	plate.material_override = Shapes.mat(Color(0.97, 0.97, 0.94), 0.5)
	plate.position = Vector3(0, y, z)
	chassis.add_child(plate)
	var text := Label3D.new()
	text.text = String(look["plate"])
	text.font = load("res://assets/fonts/LilitaOne-Regular.ttf")
	text.font_size = 48
	text.pixel_size = 0.0024
	text.outline_size = 0
	text.modulate = Color(0.10, 0.16, 0.38)
	text.position = Vector3(0, 0, 0.014)
	text.double_sided = false
	plate.add_child(text)


func _build_wheels() -> void:
	if def.is_hover:
		return
	var mesh := WheelFactory.build(def.wheel_radius, def.wheel_width, int(look["wheel"]), int(look["tire"]), Color(look["accent"]))
	for i in 4:
		var wheel := Node3D.new()
		var instance := MeshInstance3D.new()
		instance.mesh = mesh
		wheel.add_child(instance)
		wheel.position = Vector3(def.track_width * (0.5 if i % 2 else -0.5), def.wheel_radius, def.wheel_base * (-0.5 if i < 2 else 0.5))
		if i % 2 == 0:
			wheel.basis = Basis(Vector3.UP, PI)
		# Wheels move every rendered frame, so physics interpolation must leave them alone.
		wheel.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
		add_child(wheel)
		wheels.append(wheel)
	chassis.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF


func _build_underglow() -> void:
	var style := int(look["underglow"])
	if style == 0:
		return
	var color := Color(Customization.OPTIONS["underglow"][style]["color"])
	_glow_mat = StandardMaterial3D.new()
	_glow_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_glow_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_glow_mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	_glow_mat.albedo_texture = VehicleEffects.soft_circle()
	_glow_mat.albedo_color = Color(color, 0.75)
	_glow_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_glow_mesh = MeshInstance3D.new()
	var quad := PlaneMesh.new()
	quad.size = Vector2(def.hull_size.x * 2.3, def.hull_size.z * 1.5)
	_glow_mesh.mesh = quad
	_glow_mesh.material_override = _glow_mat
	_glow_mesh.position.y = 0.06
	_glow_mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_glow_mesh)
	glow_light = OmniLight3D.new()
	glow_light.light_color = color
	glow_light.light_energy = 1.6
	glow_light.omni_range = def.hull_size.z * 0.9
	glow_light.position.y = 0.3
	add_child(glow_light)
