extends Node
## Global signal bus. Systems talk through these signals instead of holding references to each other.

@warning_ignore_start("unused_signal")
# Economy / progression
signal wallet_changed(coins: int, parts: int)
signal xp_changed(xp: int, level: int)
signal level_up(level: int, unlocks: Array[String])
signal achievement_unlocked(def: AchievementDef)
signal challenge_completed(def: ChallengeDef)

# Garage
signal vehicle_selected(id: StringName)
signal vehicle_purchased(id: StringName)
signal vehicle_upgraded(id: StringName, upgrade_id: StringName, level: int)
signal customization_changed(id: StringName)

# Gameplay
signal toast(text: String, color: Color)
signal coin_collected(position: Vector3, total: int)
signal checkpoint_reached(index: int, total: int)
signal secret_found(map_id: StringName, index: int)
signal launch_released(power: float, rating: String)
signal camera_shake(strength: float)
signal run_finished(summary: Dictionary)

# Scene flow
signal scene_closing()

# Settings
signal settings_changed()
@warning_ignore_restore("unused_signal")
