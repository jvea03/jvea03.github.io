extends Node
## Loads every definition resource once. Drop a new .tres in the matching folder and it appears in game.

var vehicles: Array[VehicleDef] = []
var upgrades: Array[UpgradeDef] = []
var maps: Array[MapDef] = []
var modes: Array[ModeDef] = []
var challenges: Array[ChallengeDef] = []
var achievements: Array[AchievementDef] = []


func _init() -> void:
	vehicles.assign(_load_dir("res://resources/vehicles"))
	upgrades.assign(_load_dir("res://resources/upgrades"))
	maps.assign(_load_dir("res://resources/maps"))
	modes.assign(_load_dir("res://resources/modes"))
	challenges.assign(_load_dir("res://resources/challenges"))
	achievements.assign(_load_dir("res://resources/achievements"))


func vehicle(id: StringName) -> VehicleDef:
	return _find(vehicles, id)


func upgrade(id: StringName) -> UpgradeDef:
	return _find(upgrades, id)


func map(id: StringName) -> MapDef:
	return _find(maps, id)


func mode(id: StringName) -> ModeDef:
	return _find(modes, id)


func challenge(id: StringName) -> ChallengeDef:
	return _find(challenges, id)


func _find(list: Array, id: StringName) -> Resource:
	for item: Resource in list:
		if item.id == id:
			return item
	return null


func _load_dir(path: String) -> Array:
	var out := []
	# ResourceLoader.list_directory also works in exported builds, where .tres files are remapped.
	for file in ResourceLoader.list_directory(path):
		if file.get_extension() in ["tres", "res"]:
			var res := load(path.path_join(file))
			if res:
				out.append(res)
			else:
				push_error("Could not load definition %s/%s" % [path, file])
	out.sort_custom(func(a: Resource, b: Resource) -> bool:
		if "sort_order" in a and a.sort_order != b.sort_order:
			return a.sort_order < b.sort_order
		return String(a.id) < String(b.id))
	return out
