class_name SurfaceTable
extends RefCounted
## Grip (0..1), rolling drag (m/s^2) and dust color for each surface name.

const DATA := {
	"road": [1.0, 0.0, Color(0.85, 0.85, 0.88)],
	"wood": [0.95, 0.2, Color(0.80, 0.65, 0.45)],
	"tile": [0.92, 0.0, Color(0.95, 0.95, 0.95)],
	"metal": [0.90, 0.0, Color(0.75, 0.85, 1.0)],
	"carpet": [0.94, 1.0, Color(0.80, 0.70, 0.70)],
	"dirt": [0.74, 0.8, Color(0.62, 0.44, 0.28)],
	"grass": [0.66, 2.2, Color(0.48, 0.62, 0.28)],
	"rock": [0.78, 0.8, Color(0.75, 0.55, 0.42)],
	"sand": [0.58, 2.4, Color(0.93, 0.80, 0.54)],
	"snow": [0.52, 1.8, Color(0.96, 0.98, 1.0)],
	"ice": [0.22, 0.0, Color(0.80, 0.93, 1.0)],
}


static func grip(surface: String) -> float:
	return DATA.get(surface, DATA["road"])[0]


static func drag(surface: String) -> float:
	return DATA.get(surface, DATA["road"])[1]


static func dust(surface: String) -> Color:
	return DATA.get(surface, DATA["road"])[2]


static func is_loose(surface: String) -> bool:
	return surface in ["dirt", "grass", "rock", "sand", "snow"]
