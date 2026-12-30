extends Node
## Persistent player data as versioned JSON in user://, with a backup copy and recovery.

const VERSION := 2
const STARTER_VEHICLE := "go_kart"

var path := "user://save.json"
var data: Dictionary = {}
## "new", "ok", "recovered" (backup used) or "reset" (both copies unreadable).
var last_load_status := "new"

var _dirty := false


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	load_game()


func _process(_delta: float) -> void:
	if _dirty:
		save_game()


func _notification(what: int) -> void:
	if what in [NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_GO_BACK_REQUEST]:
		if not data.is_empty():
			save_game()


static func default_data() -> Dictionary:
	return {
		"version": VERSION,
		"coins": 500,
		"parts": 0,
		"xp": 0,
		"level": 1,
		"owned_vehicles": [STARTER_VEHICLE],
		"selected_vehicle": STARTER_VEHICLE,
		"upgrades": {},
		"customization": {},
		"presets": {},
		"unlocked_maps": ["backyard"],
		"secrets": {},
		"daily": {"date": "", "items": []},
		"completed_challenges": [],
		"achievements": [],
		"stats": {},
		"records": {},
		"last_map": "backyard",
		"last_mode": "distance",
		"settings": {
			"master_volume": 0.9,
			"music_volume": 0.55,
			"sfx_volume": 0.9,
			"quality": 2,
			"frame_mode": 1 if InputRouter.is_mobile() else 0,
			"fullscreen": false,
			"vsync": true,
			"render_scale": 1.0,
			"steer_sensitivity": 1.0,
			"camera_sensitivity": 1.0,
			"camera_shake": 1.0,
			"use_mph": true,
			"touch_controls": 0,
			"touch_steering": 0,
			"touch_scale": 1.0,
			"vibration": true,
			"show_fps": false,
		},
	}


## Marks data as changed. The write happens once, on the next frame.
func mark_dirty() -> void:
	_dirty = true


func save_game() -> bool:
	_dirty = false
	data["version"] = VERSION
	var tmp := path + ".tmp"
	var file := FileAccess.open(tmp, FileAccess.WRITE)
	if file == null:
		push_error("Save failed: %s" % error_string(FileAccess.get_open_error()))
		return false
	file.store_string(JSON.stringify(data, "\t"))
	var write_error := file.get_error()
	file.close()
	if write_error != OK:
		push_error("Save failed while writing: %s" % error_string(write_error))
		return false
	# Keep the last good save as a backup, then swap the finished file in.
	if FileAccess.file_exists(path) and not _read(path).is_empty():
		DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".bak"))
	var err := DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(path))
	if err != OK:
		push_error("Save failed while replacing the file: %s" % error_string(err))
	return err == OK


func load_game() -> void:
	var raw := {}
	last_load_status = "new"
	if FileAccess.file_exists(path):
		raw = _read(path)
		last_load_status = "ok"
		if raw.is_empty():
			# Keep the damaged file so nothing is lost for good, then try the backup.
			DirAccess.copy_absolute(ProjectSettings.globalize_path(path), ProjectSettings.globalize_path(path + ".corrupt"))
			raw = _read(path + ".bak")
			last_load_status = "reset" if raw.is_empty() else "recovered"
			push_warning("Save file was unreadable: %s" % last_load_status)
	elif FileAccess.file_exists(path + ".bak"):
		raw = _read(path + ".bak")
		last_load_status = "new" if raw.is_empty() else "recovered"
	data = _sanitize(_migrate(raw))
	if last_load_status != "ok":
		mark_dirty()


func reset_progress() -> void:
	var settings: Dictionary = data.get("settings", {})
	data = default_data()
	data["settings"] = settings
	save_game()


func setting(key: String) -> Variant:
	return data["settings"][key]


func set_setting(key: String, value: Variant) -> void:
	data["settings"][key] = value
	mark_dirty()


func _read(file_path: String) -> Dictionary:
	if not FileAccess.file_exists(file_path):
		return {}
	var json := JSON.new()
	if json.parse(FileAccess.get_file_as_string(file_path)) != OK:
		return {}
	return json.data if json.data is Dictionary and json.data.has("version") else {}


## Upgrades old save layouts one version at a time.
func _migrate(raw: Dictionary) -> Dictionary:
	if raw.is_empty():
		return raw
	var version := int(raw.get("version", 1))
	if version < 2:
		# Version 1 stored parts under "materials" and one flat record per map.
		if raw.has("materials"):
			raw["parts"] = raw["materials"]
			raw.erase("materials")
		var records := {}
		var old: Variant = raw.get("records", {})
		if old is Dictionary:
			for key: String in old:
				records[key if ":" in key else key + ":distance"] = old[key]
		raw["records"] = records
	return raw


## Fills in missing keys and repairs wrong types, so a partly damaged save still loads.
func _sanitize(raw: Dictionary) -> Dictionary:
	var out: Dictionary = _merge(default_data(), raw)
	out["coins"] = maxi(0, out["coins"])
	out["parts"] = maxi(0, out["parts"])
	out["xp"] = maxi(0, out["xp"])
	out["level"] = maxi(1, out["level"])
	var owned := []
	for id: Variant in out["owned_vehicles"]:
		if id is String and Catalog.vehicle(id) and id not in owned:
			owned.append(id)
	if STARTER_VEHICLE not in owned:
		owned.push_front(STARTER_VEHICLE)
	out["owned_vehicles"] = owned
	if out["selected_vehicle"] not in owned:
		out["selected_vehicle"] = STARTER_VEHICLE
	for id: Variant in out["upgrades"].keys():
		if out["upgrades"][id] is not Dictionary:
			out["upgrades"].erase(id)
	for id: Variant in out["customization"].keys():
		if out["customization"][id] is not Dictionary:
			out["customization"].erase(id)
	for id: Variant in out["records"].keys():
		if out["records"][id] is not float and out["records"][id] is not int:
			out["records"].erase(id)
	if "backyard" not in out["unlocked_maps"]:
		out["unlocked_maps"].append("backyard")
	return out


func _merge(defaults: Dictionary, raw: Dictionary) -> Dictionary:
	var out := defaults.duplicate(true)
	for key: Variant in raw:
		var value: Variant = raw[key]
		if not out.has(key):
			out[key] = value
			continue
		var base: Variant = out[key]
		if base is Dictionary:
			if value is Dictionary:
				out[key] = value if base.is_empty() else _merge(base, value)
		elif base is int:
			if value is float or value is int:
				out[key] = int(value)
		elif base is float:
			if value is float or value is int:
				out[key] = float(value)
		elif typeof(base) == typeof(value):
			out[key] = value
	return out
