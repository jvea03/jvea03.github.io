class_name PlayableVehicle
extends ArcadeVehicle
## The complete in-game vehicle: physics plus its visual, effects and audio children.

@onready var visual: VehicleVisual = $Visual
@onready var effects: VehicleEffects = $Effects
@onready var audio: VehicleAudio = $Audio


func assemble(def: VehicleDef, computed: VehicleStats, look: Dictionary) -> void:
	setup(def, computed)
	visual.build(def, look)
	effects.setup(self, visual)
	audio.setup(self)


func _process(delta: float) -> void:
	if definition:
		visual.animate(delta, self)
