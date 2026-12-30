class_name VehicleStats
extends RefCounted
## Final physics numbers for a vehicle after its upgrades. ArcadeVehicle reads only this object,
## so anything an upgrade changes here changes how the car really drives.

var mass := 1000.0
var top_speed := 40.0 # m/s
var acceleration := 9.0
var braking := 22.0
var handling := 1.0
var traction := 26.0
var offroad := 0.3
var jump := 1.0
var air_control := 1.0
var durability := 1.0
var launch_power := 1.0
var boost_power := 12.0
var boost_capacity := 2.5
var suspension_travel := 0.35
var suspension_stiffness := 1.0
var suspension_damping := 0.6
## 0..1, how strongly the car rights itself for a clean landing.
var landing_stability := 0.4

## Bars shown in the garage: label -> [property, value at 0%, value at 100%].
const RATINGS := {
	"Acceleration": [&"acceleration", 4.0, 24.0],
	"Top speed": [&"top_speed", 22.0, 105.0],
	"Handling": [&"handling", 0.4, 1.8],
	"Traction": [&"traction", 12.0, 48.0],
	"Off-road": [&"offroad", 0.0, 1.0],
	"Suspension": [&"landing_stability", 0.1, 1.2],
	"Boost": [&"boost_power", 5.0, 32.0],
	"Fuel": [&"boost_capacity", 1.0, 7.5],
	"Jump": [&"jump", 0.75, 1.55],
	"Air control": [&"air_control", 0.4, 2.2],
	"Braking": [&"braking", 10.0, 50.0],
	"Durability": [&"durability", 0.4, 3.4],
}


static func compute(def: VehicleDef, upgrades: Dictionary) -> VehicleStats:
	var s := VehicleStats.new()
	s.mass = def.mass
	s.top_speed = def.top_speed / 3.6
	s.acceleration = def.acceleration
	s.braking = def.braking
	s.handling = def.handling
	s.traction = def.traction
	s.offroad = def.offroad
	s.jump = def.jump
	s.air_control = def.air_control
	s.durability = def.durability
	s.launch_power = def.launch_power
	s.boost_power = def.boost_power
	s.boost_capacity = def.boost_capacity
	s.suspension_travel = def.suspension_travel
	s.suspension_stiffness = def.suspension_stiffness
	s.suspension_damping = def.suspension_damping
	s.landing_stability = clampf(def.suspension_travel * 0.8 + def.suspension_damping * 0.4, 0.1, 1.0)
	for upgrade: UpgradeDef in Catalog.upgrades:
		var steps := clampi(int(upgrades.get(String(upgrade.id), 1)), 1, UpgradeDef.MAX_LEVEL) - 1
		if steps == 0:
			continue
		for key: StringName in upgrade.effects:
			var bonus: float = upgrade.effects[key] * steps
			if key == &"offroad":
				s.offroad = clampf(s.offroad + bonus, 0.0, 1.0)
			else:
				s.set(key, float(s.get(key)) * (1.0 + bonus))
	return s


## 0..1 bar fill for one of the RATINGS labels.
func rating(label: String) -> float:
	var r: Array = RATINGS[label]
	return clampf(inverse_lerp(r[1], r[2], float(get(r[0]))), 0.03, 1.0)
