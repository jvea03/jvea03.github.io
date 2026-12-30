class_name CoinMesh
extends RefCounted
## Shared coin model: a thick disc with a raised rim.

static var _mesh: ArrayMesh


static func get_mesh() -> ArrayMesh:
	if _mesh == null:
		var material := ShaderMaterial.new()
		material.shader = preload("res://assets/materials/coin.gdshader")
		var batch := MeshBatch.new()
		batch.add(Shapes.lathe([Vector2(-0.05, 0.001), Vector2(-0.05, 0.52), Vector2(-0.12, 0.56), Vector2(-0.12, 0.68), Vector2(0, 0.74),
			Vector2(0.12, 0.68), Vector2(0.12, 0.56), Vector2(0.05, 0.52), Vector2(0.05, 0.001)], 20), Transform3D.IDENTITY, material)
		_mesh = batch.commit()
	return _mesh
