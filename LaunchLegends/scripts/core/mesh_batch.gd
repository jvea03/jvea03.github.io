class_name MeshBatch
extends RefCounted
## Merges many small meshes into one mesh with one surface per material, to keep draw calls low on phones.

var _groups: Dictionary[Material, Dictionary] = {}


func add(mesh: Mesh, xform: Transform3D, material: Material) -> void:
	for surface in mesh.get_surface_count():
		add_arrays(mesh.surface_get_arrays(surface), xform, material)


func add_arrays(arrays: Array, xform: Transform3D, material: Material) -> void:
	if not _groups.has(material):
		_groups[material] = {"v": PackedVector3Array(), "n": PackedVector3Array(), "u": PackedVector2Array(), "i": PackedInt32Array()}
	var g: Dictionary = _groups[material]
	var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var uvs: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV] if arrays[Mesh.ARRAY_TEX_UV] != null else PackedVector2Array()
	var indices: PackedInt32Array = arrays[Mesh.ARRAY_INDEX] if arrays[Mesh.ARRAY_INDEX] != null else PackedInt32Array(range(verts.size()))
	var base: int = g["v"].size()
	if uvs.size() != verts.size():
		uvs.resize(verts.size())
	g["v"].append_array(xform * verts)
	g["n"].append_array(Transform3D(xform.basis.inverse().transposed(), Vector3.ZERO) * normals)
	g["u"].append_array(uvs)
	var out: PackedInt32Array = g["i"]
	var start := out.size()
	out.resize(start + indices.size())
	if xform.basis.determinant() < 0.0:
		# Mirrored parts need their winding flipped back.
		for i in range(0, indices.size(), 3):
			out[start + i] = base + indices[i]
			out[start + i + 1] = base + indices[i + 2]
			out[start + i + 2] = base + indices[i + 1]
	else:
		for i in indices.size():
			out[start + i] = base + indices[i]
	g["i"] = out


func is_empty() -> bool:
	return _groups.is_empty()


func commit() -> ArrayMesh:
	var mesh := ArrayMesh.new()
	for material in _groups:
		var g := _groups[material]
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = g["v"]
		var normals: PackedVector3Array = g["n"]
		for i in normals.size():
			normals[i] = normals[i].normalized()
		arrays[Mesh.ARRAY_NORMAL] = normals
		arrays[Mesh.ARRAY_TEX_UV] = g["u"]
		arrays[Mesh.ARRAY_INDEX] = g["i"]
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		mesh.surface_set_material(mesh.get_surface_count() - 1, material)
	return mesh


func instance() -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = commit()
	return node
