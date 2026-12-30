extends Node
## Scene flow: remembers what to play, changes scenes with a fade.

const MAIN_MENU := "res://scenes/main_menu/main_menu.tscn"
const GARAGE := "res://scenes/garage/garage.tscn"
const LEVEL_SELECT := "res://scenes/ui/level_select.tscn"
const GAMEPLAY := "res://scenes/gameplay/gameplay.tscn"
const CHALLENGES := "res://scenes/ui/challenges.tscn"
const SETTINGS := "res://scenes/ui/settings_screen.tscn"

var map: MapDef
var mode: ModeDef
## Which garage tab to open: "vehicles", "upgrades" or "customize".
var garage_tab := "vehicles"
var changing := false

var _fade: ColorRect
var _label: Label


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	map = Catalog.map(StringName(SaveManager.data["last_map"]))
	if map == null or not Progression.is_map_unlocked(map.id):
		map = Catalog.maps[0]
	mode = Catalog.mode(StringName(SaveManager.data["last_mode"]))
	if mode == null:
		mode = Catalog.modes[0]
	var layer := CanvasLayer.new()
	layer.layer = 100
	add_child(layer)
	_fade = ColorRect.new()
	_fade.color = Color("101a33")
	_fade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_fade.modulate.a = 0.0
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(_fade)
	_label = UIKit.title("", 44)
	_label.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_fade.add_child(_label)


func play(new_map: MapDef, new_mode: ModeDef) -> void:
	map = new_map
	mode = new_mode
	SaveManager.data["last_map"] = String(map.id)
	SaveManager.data["last_mode"] = String(mode.id)
	SaveManager.mark_dirty()
	goto(GAMEPLAY, map.display_name)


func open_garage(tab := "vehicles") -> void:
	garage_tab = tab
	goto(GARAGE)


func goto(scene_path: String, loading_text := "") -> void:
	if changing:
		return
	changing = true
	# Looping 3D sounds stop now and are deleted after the fade. Godot 4.5's mixer thread can crash if one is deleted mid-play.
	Events.scene_closing.emit()
	_label.text = loading_text
	_fade.mouse_filter = Control.MOUSE_FILTER_STOP
	var tween := create_tween()
	tween.tween_property(_fade, "modulate:a", 1.0, 0.18)
	await tween.finished
	# One drawn frame, so the loading text is on screen while the next scene builds.
	await get_tree().process_frame
	await get_tree().process_frame
	get_tree().paused = false
	Engine.time_scale = 1.0
	var err := get_tree().change_scene_to_file(scene_path)
	if err != OK:
		push_error("Could not open %s: %s" % [scene_path, error_string(err)])
	await get_tree().process_frame
	await get_tree().process_frame
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	changing = false
	tween = create_tween()
	tween.tween_property(_fade, "modulate:a", 0.0, 0.3)


func quit() -> void:
	SaveManager.save_game()
	get_tree().quit()
