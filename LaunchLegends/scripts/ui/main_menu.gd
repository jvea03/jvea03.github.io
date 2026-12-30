extends Node3D
## Title screen over the player's own car.

@onready var showroom: Showroom = $Showroom


func _ready() -> void:
	AudioManager.play_music("menu")
	var def := Catalog.vehicle(Progression.selected_vehicle)
	showroom.show_vehicle(def, Customization.for_vehicle(def))
	showroom.shift = -0.30
	showroom._shift_now = -0.30
	var layer := CanvasLayer.new()
	add_child(layer)
	var safe := SafeArea.new()
	safe.padding = 28
	layer.add_child(safe)
	var screen := UIKit.row(0)
	screen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	safe.add_child(screen)

	var left := UIKit.column(10)
	left.custom_minimum_size.x = 360
	left.alignment = BoxContainer.ALIGNMENT_CENTER
	screen.add_child(left)
	var logo := UIKit.column(-26)
	logo.add_child(UIKit.title("LAUNCH", 84, UIKit.SUN))
	logo.add_child(UIKit.title("LEGENDS", 84, UIKit.CREAM))
	left.add_child(logo)
	var play := UIKit.button("Play", func() -> void: Game.goto(Game.LEVEL_SELECT), UIKit.LIME, 38)
	play.custom_minimum_size.y = 82
	left.add_child(play)
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	left.add_child(grid)
	var items: Array = [
		["Garage", func() -> void: Game.open_garage("vehicles"), UIKit.SKY],
		["Upgrades", func() -> void: Game.open_garage("upgrades"), UIKit.SUN],
		["Customize", func() -> void: Game.open_garage("customize"), UIKit.VIOLET],
		["Challenges", func() -> void: Game.goto(Game.CHALLENGES), UIKit.CORAL],
		["Settings", func() -> void: Game.goto(Game.SETTINGS), UIKit.PANEL_LIGHT],
	]
	# iOS apps are not allowed to quit themselves.
	if not OS.has_feature("ios") and not OS.has_feature("web"):
		items.append(["Exit", Game.quit, UIKit.PANEL_LIGHT])
	for item: Array in items:
		var b := UIKit.button(item[0], item[1], item[2], 24)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		grid.add_child(b)

	screen.add_child(UIKit.spacer())
	var right := UIKit.column(0)
	right.mouse_filter = Control.MOUSE_FILTER_IGNORE
	screen.add_child(right)
	right.add_child(WalletBar.new())
	right.add_child(UIKit.spacer())
	var car := UIKit.title(def.display_name, 34)
	car.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	right.add_child(car)
	UIKit.focus(play)
	match SaveManager.last_load_status:
		"recovered": Events.toast.emit("Your save was damaged. Restored from backup.", UIKit.SUN)
		"reset": Events.toast.emit("Your save could not be read. Started fresh, damaged copy kept.", UIKit.CORAL)
	SaveManager.last_load_status = "ok"
