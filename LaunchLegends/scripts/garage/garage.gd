class_name Garage
extends Node3D
## Garage screen: one 3D showroom shared by the vehicle, upgrade and customization panels.

const PANELS := {
	"vehicles": "res://scenes/garage/vehicle_panel.tscn",
	"upgrades": "res://scenes/garage/upgrade_shop.tscn",
	"customize": "res://scenes/garage/customization_menu.tscn",
}

@onready var showroom: Showroom = $Showroom

## The vehicle on the turntable. It may not be owned yet.
var viewed: VehicleDef

var _tabs: HBoxContainer
var _holder: Control
var _name: Label


func _ready() -> void:
	AudioManager.play_music("menu")
	viewed = Catalog.vehicle(Progression.selected_vehicle)
	showroom.shift = 0.32
	showroom._shift_now = 0.32
	var layer := CanvasLayer.new()
	add_child(layer)
	var safe := SafeArea.new()
	safe.padding = 20
	layer.add_child(safe)
	var column := UIKit.column(12)
	column.mouse_filter = Control.MOUSE_FILTER_IGNORE
	safe.add_child(column)
	var top := UIKit.row(10)
	top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	column.add_child(top)
	var back := UIKit.button("", func() -> void: Game.goto(Game.MAIN_MENU), UIKit.PANEL_LIGHT, 22, "back")
	back.custom_minimum_size = Vector2(66, 56)
	top.add_child(back)
	_tabs = UIKit.row(8)
	top.add_child(_tabs)
	top.add_child(UIKit.spacer())
	top.add_child(WalletBar.new())
	var body := UIKit.row(0)
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.mouse_filter = Control.MOUSE_FILTER_IGNORE
	column.add_child(body)
	var stage := UIKit.column(0)
	stage.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	body.add_child(stage)
	stage.add_child(UIKit.spacer())
	_name = UIKit.title("", 40)
	_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stage.add_child(_name)
	_holder = UIKit.panel(Color(UIKit.NAVY, 0.94), 16, 24)
	_holder.custom_minimum_size.x = 540
	body.add_child(_holder)
	view(viewed)
	open_tab(Game.garage_tab)


func view(def: VehicleDef) -> void:
	viewed = def
	_name.text = def.display_name
	showroom.show_vehicle(def, Customization.for_vehicle(def))


func open_tab(tab: String) -> void:
	Game.garage_tab = tab
	# Upgrades and paint apply to cars you own, so step back to the selected one.
	if tab != "vehicles" and not Progression.owns(viewed.id):
		view(Catalog.vehicle(Progression.selected_vehicle))
	UIKit.clear(_tabs)
	for item: Array in [["Vehicles", "vehicles"], ["Upgrades", "upgrades"], ["Customize", "customize"]]:
		var chip := UIKit.chip(item[0], item[1] == tab, open_tab.bind(item[1]), UIKit.SUN)
		_tabs.add_child(chip)
	UIKit.clear(_holder)
	var panel: Control = (load(PANELS[tab]) as PackedScene).instantiate()
	panel.set("garage", self)
	_holder.add_child(panel)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel"):
		Game.goto(Game.MAIN_MENU)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		Game.goto(Game.MAIN_MENU)
