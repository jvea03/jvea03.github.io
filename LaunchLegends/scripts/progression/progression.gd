extends Node
## Wallet, XP, levels, purchases, records, daily challenges and achievements.

const MAX_LEVEL := 50
const DAILY_COUNT := 3

## Seams for tests, so the daily roll can be checked without waiting a day.
var today_override := ""


func _ready() -> void:
	refresh_daily()
	_unlock_maps_for_level()


# --- Wallet -----------------------------------------------------------------

var coins: int:
	get: return SaveManager.data["coins"]

var parts: int:
	get: return SaveManager.data["parts"]

var level: int:
	get: return SaveManager.data["level"]

var xp: int:
	get: return SaveManager.data["xp"]


func add_coins(amount: int, extra_parts := 0) -> void:
	SaveManager.data["coins"] = maxi(0, coins + amount)
	SaveManager.data["parts"] = maxi(0, parts + extra_parts)
	SaveManager.mark_dirty()
	Events.wallet_changed.emit(coins, parts)


func spend(coin_amount: int, part_amount := 0) -> bool:
	if coins < coin_amount or parts < part_amount:
		return false
	add_coins(-coin_amount, -part_amount)
	return true


# --- Levels -----------------------------------------------------------------

static func xp_to_next(at_level: int) -> int:
	return 250 + 110 * (at_level - 1)


## Returns the names of everything unlocked by levels gained.
func add_xp(amount: int) -> Array[String]:
	var unlocks: Array[String] = []
	SaveManager.data["xp"] = xp + amount
	while level < MAX_LEVEL and xp >= xp_to_next(level):
		SaveManager.data["xp"] = xp - xp_to_next(level)
		SaveManager.data["level"] = level + 1
		var gained := _unlocks_at(level)
		# Milestone: every level pays out, every fifth pays more.
		var big := level % 5 == 0
		add_coins(1000 if big else 200, 5 if big else 1)
		unlocks.append_array(gained)
		Events.level_up.emit(level, gained)
	_unlock_maps_for_level()
	SaveManager.mark_dirty()
	Events.xp_changed.emit(xp, level)
	return unlocks


func _unlocks_at(at_level: int) -> Array[String]:
	var out: Array[String] = []
	for v in Catalog.vehicles:
		if v.unlock_level == at_level:
			out.append("%s available" % v.display_name)
	for m in Catalog.maps:
		if m.unlock_level == at_level:
			out.append("%s unlocked" % m.display_name)
	for tier: int in [4, 7]:
		if tier == at_level:
			out.append("Tier %d upgrades" % (4 if tier == 4 else 5))
	for category: String in Customization.OPTIONS:
		for option: Dictionary in Customization.OPTIONS[category]:
			if int(option.get("level", 1)) == at_level and at_level > 1:
				out.append("%s: %s" % [Customization.TITLES[category], option["name"]])
	return out


func _unlock_maps_for_level() -> void:
	for m in Catalog.maps:
		if m.unlock_level <= level and String(m.id) not in SaveManager.data["unlocked_maps"]:
			SaveManager.data["unlocked_maps"].append(String(m.id))
			SaveManager.mark_dirty()


func is_map_unlocked(id: StringName) -> bool:
	return String(id) in SaveManager.data["unlocked_maps"]


# --- Vehicles ---------------------------------------------------------------

var selected_vehicle: StringName:
	get: return StringName(SaveManager.data["selected_vehicle"])


func owns(id: StringName) -> bool:
	return String(id) in SaveManager.data["owned_vehicles"]


func select_vehicle(id: StringName) -> bool:
	if not owns(id):
		return false
	SaveManager.data["selected_vehicle"] = String(id)
	SaveManager.mark_dirty()
	Events.vehicle_selected.emit(id)
	return true


## "" when the vehicle can be bought, otherwise the reason it can't.
func purchase_blocker(id: StringName) -> String:
	var def := Catalog.vehicle(id)
	if def == null:
		return "Unknown vehicle"
	if owns(id):
		return "Already owned"
	if level < def.unlock_level:
		return "Reach level %d" % def.unlock_level
	if coins < def.price:
		return "Need %s more coins" % UIKit.comma(def.price - coins)
	return ""


func purchase_vehicle(id: StringName) -> bool:
	if purchase_blocker(id) != "" or not spend(Catalog.vehicle(id).price):
		return false
	SaveManager.data["owned_vehicles"].append(String(id))
	select_vehicle(id)
	bump_stat(&"vehicles_owned", SaveManager.data["owned_vehicles"].size(), true)
	Events.vehicle_purchased.emit(id)
	return true


func upgrades_for(id: StringName) -> Dictionary:
	return SaveManager.data["upgrades"].get(String(id), {})


func upgrade_level(vehicle_id: StringName, upgrade_id: StringName) -> int:
	return clampi(int(upgrades_for(vehicle_id).get(String(upgrade_id), 1)), 1, UpgradeDef.MAX_LEVEL)


func upgrade_blocker(vehicle_id: StringName, upgrade_id: StringName) -> String:
	var def := Catalog.upgrade(upgrade_id)
	var vehicle := Catalog.vehicle(vehicle_id)
	if def == null or vehicle == null or not owns(vehicle_id):
		return "Buy this vehicle first"
	var current := upgrade_level(vehicle_id, upgrade_id)
	if current >= UpgradeDef.MAX_LEVEL:
		return "Maxed out"
	if level < def.player_level_needed(current):
		return "Reach level %d" % def.player_level_needed(current)
	if parts < def.parts_needed(current):
		return "Need %d parts" % def.parts_needed(current)
	if coins < def.coin_cost(current, vehicle):
		return "Not enough coins"
	return ""


func purchase_upgrade(vehicle_id: StringName, upgrade_id: StringName) -> bool:
	if upgrade_blocker(vehicle_id, upgrade_id) != "":
		return false
	var def := Catalog.upgrade(upgrade_id)
	var current := upgrade_level(vehicle_id, upgrade_id)
	if not spend(def.coin_cost(current, Catalog.vehicle(vehicle_id)), def.parts_needed(current)):
		return false
	var all: Dictionary = SaveManager.data["upgrades"]
	if not all.has(String(vehicle_id)):
		all[String(vehicle_id)] = {}
	all[String(vehicle_id)][String(upgrade_id)] = current + 1
	bump_stat(&"upgrades_bought", 1)
	SaveManager.mark_dirty()
	Events.vehicle_upgraded.emit(vehicle_id, upgrade_id, current + 1)
	return true


func stats_for(id: StringName) -> VehicleStats:
	return VehicleStats.compute(Catalog.vehicle(id), upgrades_for(id))


# --- Lifetime stats and achievements ----------------------------------------

func stat(key: StringName) -> float:
	return float(SaveManager.data["stats"].get(String(key), 0.0))


## Adds to a lifetime total, or keeps the highest value when `best` is true.
func bump_stat(key: StringName, amount: float, best := false) -> void:
	SaveManager.data["stats"][String(key)] = maxf(stat(key), amount) if best else stat(key) + amount
	for def in Catalog.achievements:
		if def.stat == key and not has_achievement(def.id) and stat(key) >= def.target:
			SaveManager.data["achievements"].append(String(def.id))
			add_coins(def.reward_coins, def.reward_parts)
			Events.achievement_unlocked.emit(def)
	SaveManager.mark_dirty()


func has_achievement(id: StringName) -> bool:
	return String(id) in SaveManager.data["achievements"]


# --- Daily challenges -------------------------------------------------------

func _today() -> String:
	return today_override if today_override != "" else Time.get_date_string_from_system()


## Rolls three challenges for today. The same date always gives the same roll at the same level.
func refresh_daily() -> void:
	var daily: Dictionary = SaveManager.data["daily"]
	if daily.get("date", "") == _today() and (daily.get("items", []) as Array).size() > 0:
		return
	var pool: Array[ChallengeDef] = Catalog.challenges.filter(func(c: ChallengeDef) -> bool: return c.min_level <= level)
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(_today())
	var items := []
	var used_stats := {}
	while items.size() < DAILY_COUNT and not pool.is_empty():
		var pick: ChallengeDef = pool.pop_at(rng.randi_range(0, pool.size() - 1))
		if used_stats.has(pick.stat):
			continue
		used_stats[pick.stat] = true
		items.append({"id": String(pick.id), "progress": 0.0, "done": false})
	SaveManager.data["daily"] = {"date": _today(), "items": items}
	SaveManager.mark_dirty()


func daily_items() -> Array:
	refresh_daily()
	return SaveManager.data["daily"]["items"]


func _advance_daily(results: Dictionary) -> Array[ChallengeDef]:
	var completed: Array[ChallengeDef] = []
	for item: Dictionary in daily_items():
		var def := Catalog.challenge(StringName(str(item.get("id", ""))))
		if def == null or item["done"]:
			continue
		var value := float(results.get(String(def.stat), 0.0))
		item["progress"] = minf(def.target, float(item["progress"]) + value) if def.cumulative else maxf(float(item["progress"]), minf(value, def.target))
		if float(item["progress"]) >= def.target:
			item["done"] = true
			SaveManager.data["completed_challenges"].append("%s:%s" % [_today(), def.id])
			add_coins(def.reward_coins, def.reward_parts)
			completed.append(def)
			Events.challenge_completed.emit(def)
	return completed


# --- Records and run rewards ------------------------------------------------

## Best value for a map and mode, or -1 when there is none.
func record(map_id: StringName, mode_id: StringName) -> float:
	return float(SaveManager.data["records"].get("%s:%s" % [map_id, mode_id], -1.0))


func medal(map_id: StringName, mode_id: StringName) -> int:
	return int(SaveManager.data["records"].get("%s:%s:medal" % [map_id, mode_id], 0))


## Returns true when `value` beats the stored record.
func submit_record(map_id: StringName, mode: ModeDef, value: float) -> bool:
	if mode.metric == ModeDef.Metric.NONE:
		return false
	var old := record(map_id, mode.id)
	if old >= 0.0 and ((value >= old) if mode.lower_is_better() else (value <= old)):
		return false
	SaveManager.data["records"]["%s:%s" % [map_id, mode.id]] = value
	SaveManager.mark_dirty()
	return true


func is_secret_found(map_id: StringName, index: int) -> bool:
	return (SaveManager.data["secrets"].get(String(map_id), []) as Array).any(func(v: Variant) -> bool: return int(v) == index)


func collect_secret(map_id: StringName, index: int) -> bool:
	if is_secret_found(map_id, index):
		return false
	var secrets: Dictionary = SaveManager.data["secrets"]
	if not secrets.has(String(map_id)):
		secrets[String(map_id)] = []
	secrets[String(map_id)].append(index)
	add_coins(400, 3)
	bump_stat(&"secrets_found", 1)
	Events.secret_found.emit(map_id, index)
	return true


## Turns raw run results into rewards, records, XP and challenge progress. Called once per run.
func process_run(results: Dictionary, map: MapDef, mode: ModeDef) -> Dictionary:
	var lines: Array = []
	var add := func(label: String, amount: float) -> void:
		var value := int(round(amount * map.reward_multiplier))
		if value > 0:
			lines.append([label, value])
	add.call("Distance", results["distance"] * mode.distance_value)
	add.call("Airtime", results["airtime"] * 8.0)
	add.call("Stunts", results["stunt_score"] * mode.stunt_value)
	add.call("Clean landings", results["clean_landings"] * 15.0)
	add.call("Coins picked up", results["coins"] * mode.coin_value)
	add.call("Checkpoints", results["checkpoints"] * 25.0)

	var value := float(results["metric_value"])
	var qualifies: bool = mode.metric != ModeDef.Metric.NONE and (mode.metric != ModeDef.Metric.TIME or results["finished"])
	var new_medal := mode.medal_for(value, results["medal_targets"]) if qualifies else 0
	if new_medal > 0:
		add.call(["", "Bronze", "Silver", "Gold"][new_medal] + " medal", mode.medal_rewards[new_medal - 1])
	var is_record := qualifies and value > 0.0 and submit_record(map.id, mode, value)
	if is_record:
		add.call("Personal best", 150.0)
	if new_medal > medal(map.id, mode.id):
		SaveManager.data["records"]["%s:%s:medal" % [map.id, mode.id]] = new_medal
	if new_medal == 3:
		bump_stat(&"gold_medals", 1)

	var total := 0
	for line: Array in lines:
		total += line[1]
	var new_parts := new_medal + (1 if results["finished"] else 0)
	add_coins(total, new_parts)

	var had: Array = SaveManager.data["achievements"].duplicate()
	for key: StringName in [&"distance", &"airtime", &"flips", &"coins", &"checkpoints", &"perfect_launches", &"drift_time"]:
		bump_stat(key, float(results[String(key)]))
	bump_stat(&"runs", 1)
	bump_stat(&"best_speed_mph", float(results["max_speed_mph"]), true)
	bump_stat(&"best_airtime", float(results["best_airtime"]), true)
	bump_stat(&"best_stunt_score", float(results["stunt_score"]), true)

	var new_achievements: Array[AchievementDef] = Catalog.achievements.filter(func(a: AchievementDef) -> bool: return has_achievement(a.id) and String(a.id) not in had)
	var done := _advance_daily(results)
	var earned_xp := int((60.0 + results["distance"] * 0.12 + results["stunt_score"] * 0.05 + results["checkpoints"] * 10.0 + new_medal * 40.0) * lerpf(1.0, map.reward_multiplier, 0.5))
	for def in done:
		earned_xp += def.reward_xp
	var old_level := level
	var unlocks := add_xp(earned_xp)
	SaveManager.save_game()

	var summary := results.duplicate()
	summary.merge({
		"lines": lines, "coins_earned": total, "parts_earned": new_parts, "xp_earned": earned_xp,
		"medal": new_medal, "new_record": is_record, "record": record(map.id, mode.id),
		"challenges_done": done, "achievements": new_achievements, "leveled_up": level > old_level, "unlocks": unlocks,
		"map": map, "mode": mode,
	}, true)
	return summary
