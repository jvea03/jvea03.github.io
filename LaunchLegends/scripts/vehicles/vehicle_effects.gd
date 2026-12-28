class_name VehicleEffects
extends Node3D
## Particles attached to a driven vehicle: tire smoke, dust, boost flames, exhaust and damage smoke.

static var _circle: GradientTexture2D

var _vehicle: ArcadeVehicle
var _visual: VehicleVisual
var _dust: Array[GPUParticles3D] = []
var _flames: Array[GPUParticles3D] = []
var _exhaust: Array[GPUParticles3D] = []
var _damage: GPUParticles3D
var _boost_light: OmniLight3D


static func soft_circle() -> GradientTexture2D:
	if _circle == null:
		_circle = GradientTexture2D.new()
		var g := Gradient.new()
		g.offsets = [0.0, 0.45, 1.0]
		g.colors = [Color(1, 1, 1, 1), Color(1, 1, 1, 0.55), Color(1, 1, 1, 0)]
		_circle.gradient = g
		_circle.width = 64
		_circle.height = 64
		_circle.fill = GradientTexture2D.FILL_RADIAL
		_circle.fill_from = Vector2(0.5, 0.5)
		_circle.fill_to = Vector2(0.5, 0.0)
	return _circle


## Shared recipe for every soft-sprite particle system in the game.
static func particles(amount: int, lifetime: float, size: float, color: Color, additive := false) -> GPUParticles3D:
	var node := GPUParticles3D.new()
	node.amount = maxi(4, int(amount * lerpf(0.4, 1.0, minf(SettingsManager.density, 1.0))))
	node.lifetime = lifetime
	node.fixed_fps = 0
	node.interpolate = false
	node.visibility_aabb = AABB(Vector3.ONE * -12.0, Vector3.ONE * 24.0)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var quad := QuadMesh.new()
	quad.size = Vector2.ONE * size
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if additive else BaseMaterial3D.BLEND_MODE_MIX
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	mat.billboard_keep_scale = true
	mat.vertex_color_use_as_albedo = true
	mat.albedo_texture = soft_circle()
	mat.disable_receive_shadows = true
	quad.material = mat
	node.draw_pass_1 = quad
	var p := ParticleProcessMaterial.new()
	p.color = color
	p.gravity = Vector3.ZERO
	p.spread = 25.0
	p.scale_min = 0.7
	p.scale_max = 1.3
	var fade := Gradient.new()
	fade.offsets = [0.0, 0.15, 1.0]
	fade.colors = [Color(1, 1, 1, 0), Color(1, 1, 1, 1), Color(1, 1, 1, 0)]
	var ramp := GradientTexture1D.new()
	ramp.gradient = fade
	p.color_ramp = ramp
	node.process_material = p
	return node


static func set_growth(node: GPUParticles3D, from: float, to: float) -> void:
	var curve := Curve.new()
	curve.max_value = maxf(from, to)
	curve.add_point(Vector2(0, from))
	curve.add_point(Vector2(1, to))
	var texture := CurveTexture.new()
	texture.curve = curve
	(node.process_material as ParticleProcessMaterial).scale_curve = texture


func setup(vehicle: ArcadeVehicle, visual: VehicleVisual) -> void:
	_vehicle = vehicle
	_visual = visual
	var def := vehicle.definition
	for i in 2:
		var dust := particles(28, 0.9, 0.9, Color(1, 1, 1, 0.5))
		var p: ParticleProcessMaterial = dust.process_material
		p.direction = Vector3(0, 0.6, 1)
		p.initial_velocity_min = 0.8
		p.initial_velocity_max = 2.4
		p.gravity = Vector3(0, 0.7, 0)
		set_growth(dust, 0.5, 2.4)
		dust.position = Vector3(def.track_width * (0.5 if i else -0.5), 0.15, def.wheel_base * 0.5 + 0.1)
		dust.emitting = false
		add_child(dust)
		_dust.append(dust)
	var color := visual.boost_color()
	for point in visual.exhaust_points:
		var flame := particles(26, 0.22, 0.42, Color(color, 0.9), true)
		flame.local_coords = true
		var p: ParticleProcessMaterial = flame.process_material
		p.direction = Vector3(0, 0, 1)
		p.spread = 6.0
		p.initial_velocity_min = 6.0
		p.initial_velocity_max = 9.0
		set_growth(flame, 1.0, 0.15)
		flame.position = point
		flame.emitting = false
		add_child(flame)
		_flames.append(flame)
		var style := int(visual.look["exhaust"])
		if style > 0:
			_exhaust.append(_make_exhaust(style, point))
	_damage = particles(22, 1.3, 0.8, Color(0.16, 0.16, 0.18, 0.7))
	var dp: ParticleProcessMaterial = _damage.process_material
	dp.direction = Vector3.UP
	dp.initial_velocity_min = 1.2
	dp.initial_velocity_max = 2.4
	set_growth(_damage, 0.6, 2.6)
	_damage.position = Vector3(0, def.wheel_radius + def.hull_size.y * 0.8, -def.hull_size.z * 0.35)
	_damage.emitting = false
	add_child(_damage)
	_boost_light = OmniLight3D.new()
	_boost_light.light_color = color
	_boost_light.omni_range = 7.0
	_boost_light.light_energy = 0.0
	_boost_light.position = Vector3(0, 0.6, def.hull_size.z * 0.5 + 0.6)
	add_child(_boost_light)


func _make_exhaust(style: int, point: Vector3) -> GPUParticles3D:
	var node: GPUParticles3D
	match style:
		1:
			node = particles(16, 1.0, 0.35, Color(0.55, 0.56, 0.60, 0.5))
			set_growth(node, 0.5, 2.6)
		2:
			node = particles(18, 0.5, 0.07, Color(1.0, 0.75, 0.25, 1.0), true)
			(node.process_material as ParticleProcessMaterial).gravity = Vector3(0, -7, 0)
		_:
			node = particles(12, 1.4, 0.20, Color(0.65, 0.92, 1.0, 0.8))
			(node.process_material as ParticleProcessMaterial).gravity = Vector3(0, 1.4, 0)
	var p: ParticleProcessMaterial = node.process_material
	p.direction = Vector3(0, 0.3, 1)
	p.initial_velocity_min = 1.0
	p.initial_velocity_max = 2.6
	node.position = point
	add_child(node)
	return node


func _process(_delta: float) -> void:
	if _vehicle == null:
		return
	var loose := SurfaceTable.is_loose(_vehicle.surface) and _vehicle.speed > 6.0
	var skidding := _vehicle.is_drifting or (_vehicle.input.handbrake and _vehicle.speed > 6.0)
	var burning := _vehicle.is_boosting and _vehicle.speed < 16.0
	var kick := _vehicle.grounded and (loose or skidding or burning)
	for node in _dust:
		if kick:
			var c := SurfaceTable.dust(_vehicle.surface)
			c.a = 0.55 if skidding else 0.38
			(node.process_material as ParticleProcessMaterial).color = c
		node.emitting = kick
	for node in _flames:
		node.emitting = _vehicle.is_boosting
	for node in _exhaust:
		node.emitting = _vehicle.input.throttle > 0.1 or _vehicle.speed < 3.0
	_boost_light.light_energy = move_toward(_boost_light.light_energy, 2.6 if _vehicle.is_boosting else 0.0, 0.3)
	_damage.emitting = _vehicle.health < 40.0
	_visual.set_damage(1.0 - _vehicle.health / ArcadeVehicle.MAX_HEALTH)
