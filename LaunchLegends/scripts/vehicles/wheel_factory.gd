class_name WheelFactory
extends RefCounted
## Builds a wheel mesh for a rim design and tire style. The outer face points along +X.


static func build(radius: float, width: float, rim_style: int, tire_style: int, accent: Color) -> Mesh:
	var batch := MeshBatch.new()
	var rubber := Shapes.mat(Color(0.075, 0.078, 0.088), 0.92)
	var rim := Shapes.mat(Color(0.82, 0.85, 0.90), 0.28, 0.85)
	var dark := Shapes.mat(Color(0.14, 0.15, 0.18), 0.5, 0.5)
	var hub_cap := Shapes.mat(accent, 0.35, 0.1)
	var w := width * 0.5
	var rim_r := radius * (0.60 if tire_style == 1 else 0.68)
	var tread := radius * (0.94 if tire_style == 1 else 1.0)
	batch.add(Shapes.lathe([
		Vector2(-w * 0.80, rim_r), Vector2(-w, rim_r + (tread - rim_r) * 0.45), Vector2(-w * 0.94, tread * 0.95), Vector2(-w * 0.72, tread),
		Vector2(0, tread * 1.005), Vector2(w * 0.72, tread), Vector2(w * 0.94, tread * 0.95), Vector2(w, rim_r + (tread - rim_r) * 0.45), Vector2(w * 0.80, rim_r)], 28),
		Transform3D.IDENTITY, rubber)
	match tire_style:
		1:
			for i in 16:
				var a := TAU * i / 16.0
				for side: float in [-1.0, 1.0]:
					var basis := Basis(Vector3.RIGHT, a + side * 0.09)
					batch.add(Shapes.rounded_box(Vector3(w * 0.85, radius * 0.13, radius * 0.17), 0.015, 1),
						Transform3D(basis, basis * Vector3(side * w * 0.52, radius * 0.94, 0)), rubber)
		2, 3:
			var band := Shapes.mat(Color(0.94, 0.94, 0.92) if tire_style == 2 else accent, 0.7)
			batch.add(Shapes.lathe([Vector2(w * 0.96, rim_r + (tread - rim_r) * 0.22), Vector2(w * 1.03, rim_r + (tread - rim_r) * 0.38), Vector2(w * 1.02, rim_r + (tread - rim_r) * 0.62)], 28), Transform3D.IDENTITY, band)

	# Barrel and back plate.
	batch.add(Shapes.lathe([Vector2(-w * 0.80, rim_r * 0.98), Vector2(w * 0.55, rim_r * 0.90), Vector2(w * 0.86, rim_r * 1.0), Vector2(w * 0.90, rim_r * 1.02)], 28), Transform3D.IDENTITY, rim)
	batch.add(Shapes.lathe([Vector2(-w * 0.5, rim_r * 0.99), Vector2(-w * 0.1, 0.001)], 20), Transform3D.IDENTITY, dark)
	match rim_style:
		0:
			_spokes(batch, 5, Vector3(w * 0.36, rim_r * 0.96, rim_r * 0.24), w * 0.62, rim)
		1:
			_spokes(batch, 11, Vector3(w * 0.42, rim_r * 0.96, rim_r * 0.10), w * 0.60, rim, 0.45)
		2:
			batch.add(Shapes.lathe([Vector2(w * 0.86, rim_r * 0.98), Vector2(w * 0.05, rim_r * 0.62), Vector2(w * 0.05, rim_r * 0.3), Vector2(w * 0.25, 0.001)], 24), Transform3D.IDENTITY, rim)
			for i in 8:
				var b := Basis(Vector3.RIGHT, TAU * i / 8.0)
				batch.add(Shapes.sphere(rim_r * 0.055, 4), Transform3D(b, b * Vector3(w * 0.10, rim_r * 0.5, 0)), dark)
		3:
			for i in 5:
				var b := Basis(Vector3.RIGHT, TAU * i / 5.0)
				batch.add(Shapes.cylinder(rim_r * 0.30, rim_r * 0.05, rim_r * 0.96, 4), Transform3D(b.scaled(Vector3(1, 1, 1)) * Basis.from_scale(Vector3(0.35, 1, 1)), b * Vector3(w * 0.62, rim_r * 0.48, 0)), rim)
		4:
			batch.add(Shapes.lathe([Vector2(w * 0.84, rim_r * 0.98), Vector2(w * 1.02, rim_r * 0.55), Vector2(w * 1.06, 0.001)], 28), Transform3D.IDENTITY, hub_cap)
	if rim_style != 4:
		batch.add(Shapes.lathe([Vector2(w * 0.55, rim_r * 0.24), Vector2(w * 0.88, rim_r * 0.20), Vector2(w * 0.95, 0.001)], 16), Transform3D.IDENTITY, hub_cap)
	return batch.commit()


static func _spokes(batch: MeshBatch, count: int, size: Vector3, x: float, material: Material, twist := 0.0) -> void:
	for i in count:
		var b := Basis(Vector3.RIGHT, TAU * i / count)
		batch.add(Shapes.rounded_box(size, 0.02, 1), Transform3D(b * Basis(Vector3.UP, twist), b * Vector3(x, size.y * 0.5, 0)), material)
