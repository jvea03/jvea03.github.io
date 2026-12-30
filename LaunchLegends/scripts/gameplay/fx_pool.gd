class_name FxPool
extends Node3D
## Reusable one-shot particle bursts, created once so nothing is allocated during play.

var _pools := {}
var _next := {}


func _ready() -> void:
	_make("coin", 6, 14, 0.55, 0.26, UIKit.SUN, 5.0, 8.0, -9.0, true)
	_make("land", 3, 26, 0.9, 1.0, Color(0.92, 0.88, 0.80, 0.6), 3.0, 7.0, 0.5, false, 88.0)
	_make("crash", 3, 24, 0.6, 0.16, Color(1.0, 0.72, 0.25), 6.0, 13.0, -16.0, true)
	_make("launch", 2, 60, 1.1, 1.5, Color(1.0, 0.92, 0.80, 0.8), 6.0, 16.0, 0.8, false, 60.0)
	_make("sparkle", 3, 40, 1.0, 0.34, UIKit.SKY, 6.0, 12.0, -6.0, true)
	_make("splash", 2, 50, 1.0, 0.8, Color(0.80, 0.96, 1.0, 0.9), 7.0, 14.0, -20.0, false, 40.0)


func _make(id: String, count: int, amount: int, life: float, size: float, color: Color, speed_min: float, speed_max: float, gravity: float, additive: bool, spread := 70.0) -> void:
	var list: Array[GPUParticles3D] = []
	for i in count:
		var node := VehicleEffects.particles(amount, life, size, color, additive)
		node.one_shot = true
		node.explosiveness = 0.92
		node.emitting = false
		var p: ParticleProcessMaterial = node.process_material
		p.direction = Vector3.UP
		p.spread = spread
		p.initial_velocity_min = speed_min
		p.initial_velocity_max = speed_max
		p.gravity = Vector3(0, gravity, 0)
		p.damping_min = 1.0
		p.damping_max = 3.0
		VehicleEffects.set_growth(node, 1.0, 0.2 if additive else 2.2)
		add_child(node)
		list.append(node)
	_pools[id] = list
	_next[id] = 0


func burst(id: String, where: Vector3, color := Color(0, 0, 0, 0)) -> void:
	var list: Array = _pools[id]
	var node: GPUParticles3D = list[_next[id]]
	_next[id] = (_next[id] + 1) % list.size()
	node.global_position = where
	if color.a > 0.0:
		(node.process_material as ParticleProcessMaterial).color = color
	node.restart()
	node.emitting = true
