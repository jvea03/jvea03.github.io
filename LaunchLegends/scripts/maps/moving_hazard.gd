class_name MovingHazard
extends AnimatableBody3D
## Moving obstacle: a swinging hammer, a rotating bar or a sliding wall. Always leaves a way past.

enum Kind { HAMMER, SPINNER, SLIDER }

var kind := Kind.HAMMER
var speed := 1.0
var _time := 0.0
var _width := 14.0
var _rest: Transform3D


func setup(hazard_kind: Kind, road_width: float, color: Color, rate: float) -> void:
	kind = hazard_kind
	speed = rate
	_width = road_width
	sync_to_physics = true
	collision_layer = ArcadeVehicle.LAYER_WORLD
	collision_mask = 0
	var paint := Shapes.mat(color, 0.45)
	var steel := Shapes.mat(Color(0.30, 0.33, 0.40), 0.4, 0.5)
	var batch := MeshBatch.new()
	match kind:
		Kind.HAMMER:
			batch.add(Shapes.cylinder(0.18, 0.18, 9.0, 10), Transform3D(Basis.IDENTITY, Vector3(0, -4.5, 0)), steel)
			batch.add(Shapes.cylinder(1.5, 1.5, 3.0, 20), Transform3D(Basis(Vector3.FORWARD, PI * 0.5), Vector3(0, -9.4, 0)), paint)
			_box(Vector3(3.0, 2.8, 2.8), Vector3(0, -9.4, 0))
		Kind.SPINNER:
			batch.add(Shapes.cylinder(0.7, 0.55, 2.0, 16), Transform3D(Basis.IDENTITY, Vector3(0, 0.6, 0)), steel)
			batch.add(Shapes.rounded_box(Vector3(_width * 0.62, 0.7, 0.7), 0.3), Transform3D(Basis.IDENTITY, Vector3(0, 1.1, 0)), paint)
			_box(Vector3(_width * 0.62, 0.7, 0.7), Vector3(0, 1.1, 0))
		Kind.SLIDER:
			batch.add(Shapes.rounded_box(Vector3(_width * 0.34, 2.2, 1.4), 0.25), Transform3D(Basis.IDENTITY, Vector3(0, 1.1, 0)), paint)
			batch.add(Shapes.rounded_box(Vector3(_width * 0.30, 0.4, 1.5), 0.1), Transform3D(Basis.IDENTITY, Vector3(0, 1.4, 0)), Shapes.mat(Color.WHITE, 0.5))
			_box(Vector3(_width * 0.34, 2.2, 1.4), Vector3(0, 1.1, 0))
	add_child(batch.instance())


func _box(size: Vector3, offset: Vector3) -> void:
	var node := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	node.shape = shape
	node.position = offset
	add_child(node)


func _ready() -> void:
	_rest = transform
	if kind == Kind.HAMMER:
		# The gantry stays still, so it lives beside the moving body.
		var frame := MeshBatch.new()
		var steel := Shapes.mat(Color(0.30, 0.33, 0.40), 0.4, 0.5)
		var half := _width * 0.5 + 1.2
		for x: float in [-half, half]:
			frame.add(Shapes.cylinder(0.35, 0.35, 12.5, 10), Transform3D(Basis.IDENTITY, Vector3(x, 5.2, 0)), steel)
		frame.add(Shapes.cylinder(0.3, 0.3, half * 2.0, 10), Transform3D(Basis(Vector3.FORWARD, PI * 0.5), Vector3(0, 11.3, 0)), steel)
		var node := frame.instance()
		node.transform = _rest
		get_parent().add_child.call_deferred(node)


func _physics_process(delta: float) -> void:
	_time += delta * speed
	match kind:
		Kind.HAMMER:
			transform = _rest * Transform3D(Basis(Vector3.BACK, sin(_time * 1.7) * 0.75), Vector3(0, 11.3, 0))
		Kind.SPINNER:
			transform = _rest * Transform3D(Basis(Vector3.UP, _time * 1.1), Vector3.ZERO)
		Kind.SLIDER:
			transform = _rest * Transform3D(Basis.IDENTITY, Vector3(sin(_time * 1.2) * _width * 0.32, 0, 0))
