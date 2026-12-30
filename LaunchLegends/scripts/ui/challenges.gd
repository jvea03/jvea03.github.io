extends ScreenBase
## Daily challenges and lifetime achievements.


func _ready() -> void:
	AudioManager.play_music("menu")
	build_frame("Challenges")
	var body := UIKit.row(16)
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content.add_child(body)

	var daily := _panel(body, "Today")
	for item: Dictionary in Progression.daily_items():
		var def := Catalog.challenge(StringName(str(item["id"])))
		if def:
			var done: bool = item["done"]
			_entry(daily, def.title, "", float(item["progress"]), def.target, done, def.reward_coins, def.reward_parts)
	var now := Time.get_time_dict_from_system()
	var left: int = 86400 - (int(now["hour"]) * 3600 + int(now["minute"]) * 60)
	daily.add_child(UIKit.label("New challenges in %d h %d min. Rewards are paid automatically." % [left / 3600, (left % 3600) / 60], 17, UIKit.MUTED, true))

	var achievements := _panel(body, "Achievements %d of %d" % [SaveManager.data["achievements"].size(), Catalog.achievements.size()])
	for def in Catalog.achievements:
		_entry(achievements, def.title, def.description, Progression.stat(def.stat), def.target, Progression.has_achievement(def.id), def.reward_coins, def.reward_parts)
	UIKit.focus(back_button)


func _panel(parent: Node, heading: String) -> VBoxContainer:
	var panel := UIKit.panel(Color(UIKit.NAVY, 0.92), 16, 22)
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.size_flags_stretch_ratio = 1.0
	parent.add_child(panel)
	var outer := UIKit.column(8)
	panel.add_child(outer)
	outer.add_child(UIKit.title(heading, 28, UIKit.SKY))
	var list := UIKit.column(8)
	outer.add_child(UIKit.scroll(list))
	return list


func _entry(parent: Node, heading: String, note: String, value: float, target: float, done: bool, coins: int, parts: int) -> void:
	var panel := UIKit.panel(UIKit.PANEL, 12, 16)
	panel.focus_mode = Control.FOCUS_ALL
	parent.add_child(panel)
	var line := UIKit.row(12)
	panel.add_child(line)
	var texts := UIKit.column(4)
	texts.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	line.add_child(texts)
	texts.add_child(UIKit.label(heading, 21, UIKit.LIME if done else UIKit.CREAM, true))
	if note != "":
		texts.add_child(UIKit.label(note, 17, UIKit.MUTED, true))
	if not done:
		var progress := UIKit.row(10)
		progress.add_child(UIKit.bar(value / target, UIKit.SUN, 12))
		progress.add_child(UIKit.label("%s / %s" % [UIKit.comma(minf(value, target)), UIKit.comma(target)], 17, UIKit.MUTED))
		texts.add_child(progress)
	if done:
		line.add_child(UIKit.icon_rect("check", 34))
	else:
		var reward := UIKit.column(2)
		reward.alignment = BoxContainer.ALIGNMENT_CENTER
		for pair: Array in [["coin", coins], ["part", parts]]:
			if pair[1] > 0:
				var bit := UIKit.row(6)
				bit.add_child(UIKit.icon_rect(pair[0], 22))
				bit.add_child(UIKit.title(str(pair[1]), 18))
				reward.add_child(bit)
		line.add_child(reward)
