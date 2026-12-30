class_name Showroom
extends Node3D
## 3D stage with a turntable. Drag, use the right stick, or let it turn by itself.

@onready var turntable: Node3D = $Turntable
@onready var visual: VehicleVisual = $Turntable/Visual
@onready var camera: Camera3D = $Camera3D

## Moves the car sideways on screen to leave room for a panel. -1..1 of half the view.
var shift := 0.0
var spin_speed := 0.35

var _velocity := 0.0
var _idle := 9.0
var _dragging := false
var _shift_now := 0.0


func _ready() -> void:
	_build_stage()
	turntable.rotation.y = 0.65


func _build_stage() -> void:
	var env := Environment.new()
	var sky_material := ShaderMaterial.new()
	sky_material.shader = preload("res://assets/materials/stylized_sky.gdshader")
	sky_material.set_shader_parameter("top_color", Color("2a7fe0"))
	sky_material.set_shader_parameter("horizon_color", Color("8fd6ff"))
	sky_material.set_shader_parameter("ground_color", Color("2f6fc4"))
	sky_material.set_shader_parameter("cloud_amount", 0.45)
	env.sky = Sky.new()
	env.sky.sky_material = sky_material
	env.sky.radiance_size = Sky.RADIANCE_SIZE_64
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("dcefff")
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_white = 5.0
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.12
	env.adjustment_contrast = 1.06
	var world := WorldEnvironment.new()
	world.environment = env
	add_child(world)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-46, -38, 0)
	sun.light_color = Color("fff0d2")
	sun.light_energy = 1.4
	sun.shadow_blur = 1.6
	add_child(sun)
	SettingsManager.apply_to_world(env, sun)
	var fill := DirectionalLight3D.new()
	fill.rotation_degrees = Vector3(-18, 130, 0)
	fill.light_color = Color("a9d4ff")
	fill.light_energy = 0.45
	add_child(fill)

	var batch := MeshBatch.new()
	batch.add(Shapes.cylinder(60, 60, 1, 64), Transform3D(Basis.IDENTITY, Vector3(0, -0.98, 0)), Shapes.mat(Color("2f6fc4"), 0.8))
	batch.add(Shapes.cylinder(5.4, 5.2, 0.34, 64), Transform3D(Basis.IDENTITY, Vector3(0, -0.29, 0)), Shapes.mat(Color("17233f"), 0.5))
	batch.add(Shapes.torus(5.15, 5.42, 64, 10), Transform3D(Basis.IDENTITY, Vector3(0, -0.12, 0)), Shapes.mat(UIKit.SUN, 0.4, 0.0, 0.25))
	# Ramp and arch silhouettes give the stage some depth.
	for i in 9:
		var a := lerpf(-1.25, 1.25, i / 8.0)
		var p := Vector3(sin(a) * 34.0, -0.6, -cos(a) * 34.0)
		var color: Color = [UIKit.SKY, UIKit.CORAL, UIKit.SUN][i % 3]
		var h := 3.2 + 2.6 * absf(sin(i * 2.3))
		var wedge := Shapes.extrude([Vector2(-6, 0), Vector2(5, 0), Vector2(5, h), Vector2(2, h * 0.62), Vector2(-2, h * 0.22)], 7.0)
		batch.add(wedge, Transform3D(Basis(Vector3.UP, -a + (0.5 if i % 2 else 2.6)), p), Shapes.mat(color.lerp(Color("3f86d8"), 0.35), 0.7))
	add_child(batch.instance())
	var top := MeshInstance3D.new()
	top.mesh = Shapes.cylinder(4.9, 4.9, 0.1, 64)
	top.material_override = Shapes.mat(Color("33456f"), 0.35, 0.2)
	top.position.y = -0.08
	turntable.add_child(top)
	for i in 12:
		var mark := MeshInstance3D.new()
		mark.mesh = Shapes.box(Vector3(0.14, 0.02, 0.6))
		mark.material_override = Shapes.mat(UIKit.CREAM, 0.6)
		mark.position = Vector3(sin(TAU * i / 12.0) * 4.4, -0.02, cos(TAU * i / 12.0) * 4.4)
		mark.rotation.y = TAU * i / 12.0
		turntable.add_child(mark)


func show_vehicle(def: VehicleDef, look: Dictionary) -> void:
	visual.build(def, look)
	visual.set_damage(0.0)


func _unhandled_input(event: InputEvent) -> void:
	# Touch drags reach this as mouse events through Godot's touch emulation.
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		_dragging = event.pressed
	elif event is InputEventMouseMotion and _dragging:
		turntable.rotation.y += event.relative.x * 0.011
		_velocity = event.relative.x * 0.35
		_idle = 0.0


func _process(delta: float) -> void:
	visual.tick(delta)
	var stick := Input.get_axis("look_left", "look_right")
	if absf(stick) > 0.15:
		_velocity = stick * 3.0
		_idle = 0.0
	_idle += delta
	if not _dragging:
		_velocity = lerpf(_velocity, spin_speed if _idle > 2.5 else 0.0, minf(1.0, delta * 3.0))
		turntable.rotation.y += _velocity * delta
	_shift_now = lerpf(_shift_now, shift, minf(1.0, delta * 6.0))
	if visual.def:
		var reach := maxf(visual.def.hull_size.z, visual.def.hull_size.y * 2.4)
		var target := Vector3(0, 1.15 + reach * 0.27, 2.6 + reach * 0.92)
		camera.position = camera.position.lerp(target, minf(1.0, delta * 5.0))
		camera.look_at(Vector3(0, 0.35 + visual.def.hull_size.y * 0.42, 0))
		# Frustum shift keeps the car undistorted while it sits off centre.
		var view := get_viewport().get_visible_rect().size
		camera.h_offset = _shift_now * tan(deg_to_rad(camera.fov * 0.5)) * camera.position.length() * view.x / maxf(view.y, 1.0)
