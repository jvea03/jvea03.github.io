class_name VehicleDef
extends Resource
## Data for one vehicle. Create a new .tres of this type in res://resources/vehicles/ to add a car.

enum BodyStyle { KART, CAR, BUGGY, PICKUP, MONSTER, HOVER }

@export var id: StringName
@export var display_name := ""
@export_multiline var description := ""
@export var sort_order := 0
@export var price := 0
@export var unlock_level := 1

@export_group("Performance")
@export_range(200, 6000) var mass := 1000.0
## Top speed in km/h without boost.
@export_range(60, 400) var top_speed := 140.0
## Peak engine acceleration in m/s^2.
@export_range(3, 30) var acceleration := 9.0
## Braking deceleration in m/s^2.
@export_range(5, 50) var braking := 22.0
## Steering response. 1.0 is neutral.
@export_range(0.3, 2.0) var handling := 1.0
## Maximum sideways grip in m/s^2 on a perfect surface.
@export_range(8, 50) var traction := 26.0
## How much of a loose surface's grip penalty is ignored (0 = none, 1 = all).
@export_range(0, 1) var offroad := 0.3
@export_range(0.5, 2.0) var jump := 1.0
@export_range(0.3, 2.5) var air_control := 1.0
@export_range(0.3, 3.0) var durability := 1.0
@export_range(0.5, 2.0) var launch_power := 1.0

@export_group("Boost")
## Extra acceleration while boosting, in m/s^2.
@export_range(2, 40) var boost_power := 12.0
## Seconds of boost in a full tank.
@export_range(0.5, 10) var boost_capacity := 2.5

@export_group("Suspension")
@export_range(0.1, 1.2) var suspension_travel := 0.35
@export_range(0.5, 2.0) var suspension_stiffness := 1.0
@export_range(0.2, 1.5) var suspension_damping := 0.6
## Hover vehicles ignore surface grip and can cross water.
@export var is_hover := false

@export_group("Dimensions")
@export var wheel_radius := 0.34
@export var wheel_width := 0.26
@export var wheel_base := 2.4
@export var track_width := 1.5
## Hull collider (width, height, length), used for body contact.
@export var hull_size := Vector3(1.6, 0.8, 3.8)

@export_group("Appearance")
@export var body_style := BodyStyle.CAR
## Body cross-sections from nose to tail: (z, bottom y, top y, half width).
@export var body_sections := PackedVector4Array()
## Cabin cross-sections, same format. Empty for open vehicles.
@export var cabin_sections := PackedVector4Array()
## Cross-section squareness: 2 = ellipse, 6 = nearly a box.
@export_range(2, 8) var squareness := 4.0
@export var default_paint := Color(0.9, 0.2, 0.2)
@export var default_accent := Color.WHITE
@export var default_spoiler := 0
@export var default_tire := 0
@export var default_wheel := 0
@export_enum("small", "sport", "v8", "hover") var engine_sound := "small"
