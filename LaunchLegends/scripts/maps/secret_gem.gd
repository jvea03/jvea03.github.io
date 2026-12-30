class_name SecretGem
extends Node3D
## Hidden one-time reward. Found gems stay as a faint outline.

const RADIUS := 4.5

var map_id: StringName
var index := 0
var found := false

var _mesh: MeshInstance3D


func setup(map: StringName, number: int) -> void:
	map_id = map
	index = number
	found = Progression.is_secret_found(map, number)


func _ready() -> void:
	var color := Color("ff4fd0")
	var material := StandardMaterial3D.new()
	material.albedo_color = Color(color, 0.25 if found else 1.0)
	material.roughness = 0.1
	material.metallic = 0.2
	material.emission_enabled = not found
	material.emission = color
	material.emission_energy_multiplier = 0.9
	if found:
		material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mesh = MeshInstance3D.new()
	var batch := MeshBatch.new()
	batch.add(Shapes.cylinder(0.02, 1.0, 1.3, 6), Transform3D(Basis.IDENTITY, Vector3(0, -0.45, 0)), material)
	batch.add(Shapes.cylinder(1.0, 0.55, 0.5, 6), Transform3D(Basis.IDENTITY, Vector3(0, 0.45, 0)), material)
	_mesh.mesh = batch.commit()
	add_child(_mesh)
	if not found:
		var light := OmniLight3D.new()
		light.light_color = color
		light.omni_range = 9.0
		light.light_energy = 1.4
		light.distance_fade_enabled = true
		light.distance_fade_begin = 60.0
		add_child(light)


func _process(delta: float) -> void:
	_mesh.rotate_y(delta * 1.6)


## Returns true the first time a car touches it.
func try_collect(p: Vector3) -> bool:
	if found or p.distance_squared_to(global_position) > RADIUS * RADIUS:
		return false
	found = true
	visible = false
	return Progression.collect_secret(map_id, index)
