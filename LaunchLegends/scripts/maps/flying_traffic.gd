class_name FlyingTraffic
extends MultiMeshInstance3D
## A lane of hover traffic drawn in one call. Decoration only.

const COUNT := 12
const LANE := 520.0

var color := Color.CYAN
var _time := 0.0


func _ready() -> void:
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	var batch := MeshBatch.new()
	batch.add(Shapes.rounded_box(Vector3(2.6, 1.3, 6.0), 0.55), Transform3D.IDENTITY, Shapes.mat(Color("39407a"), 0.3, 0.3))
	batch.add(Shapes.box(Vector3(2.2, 0.3, 0.3)), Transform3D(Basis.IDENTITY, Vector3(0, 0, -3.0)), Shapes.mat(Color("fff3d0"), 0.3, 0.0, 3.0))
	batch.add(Shapes.box(Vector3(2.2, 0.3, 0.3)), Transform3D(Basis.IDENTITY, Vector3(0, 0, 3.0)), Shapes.mat(color, 0.3, 0.0, 3.0))
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = batch.commit()
	multimesh.instance_count = COUNT
	custom_aabb = AABB(Vector3(-20, -10, -LANE * 0.5), Vector3(40, 20, LANE))
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_process(0.0)


func _process(delta: float) -> void:
	_time += delta
	for i in COUNT:
		var z := LANE * 0.5 - fposmod(_time * 34.0 + i * LANE / COUNT + sin(i * 7.0) * 12.0, LANE)
		multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(sin(i * 3.0) * 4.0, sin(_time + i) * 0.8, z)))
