class_name ResultsScreen
extends Control
## End-of-run summary: stats, rewards, records and what to do next.


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	visible = false


func open(s: Dictionary) -> void:
	visible = true
	UIKit.clear(self)
	var shade := ColorRect.new()
	shade.color = Color(UIKit.INK, 0.62)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(shade)
	var safe := SafeArea.new()
	add_child(safe)
	var column := UIKit.column(12)
	column.alignment = BoxContainer.ALIGNMENT_CENTER
	safe.add_child(column)

	var mode: ModeDef = s["mode"]
	var medal: int = s["medal"]
	var head := UIKit.row(16)
	head.alignment = BoxContainer.ALIGNMENT_CENTER
	if medal > 0:
		var badge := UIKit.icon_rect("medal", 64)
		badge.modulate = UIKit.medal_color(medal)
		head.add_child(badge)
	head.add_child(UIKit.title(["Run complete", "Bronze medal!", "Silver medal!", "Gold medal!"][medal], 50, UIKit.SUN))
	column.add_child(head)
	var sub := UIKit.label("%s, %s" % [(s["map"] as MapDef).display_name, mode.display_name], 20, UIKit.CREAM)
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	column.add_child(sub)

	var cards := UIKit.row(16)
	cards.alignment = BoxContainer.ALIGNMENT_CENTER
	column.add_child(cards)

	var stats := _card(cards, "Your run")
	var mph: bool = SaveManager.setting("use_mph")
	var pairs: Array = [
		["Distance", "%s m" % UIKit.comma(s["distance"])],
		["Top speed", "%d %s" % [int(s["max_speed_mph"] * (1.0 if mph else 1.60934)), "mph" if mph else "km/h"]],
		["Total airtime", "%.1f s" % s["airtime"]],
		["Stunt score", UIKit.comma(s["stunt_score"])],
		["Coins collected", str(s["coins"])],
		["Time", UIKit.clock(s["time"])],
	]
	for pair: Array in pairs:
		_line(stats, pair[0], pair[1])
	if mode.metric != ModeDef.Metric.NONE and float(s["record"]) >= 0.0:
		_line(stats, "New personal best!" if s["new_record"] else "Personal best", UIKit.metric_text(mode, s["record"]), UIKit.SUN if s["new_record"] else UIKit.MUTED)

	var earned := _card(cards, "Earned")
	for line: Array in s["lines"]:
		_line(earned, line[0], "+%s" % UIKit.comma(line[1]))
	var total := UIKit.row(8)
	total.add_child(UIKit.icon_rect("coin", 34))
	total.add_child(UIKit.title("%s" % UIKit.comma(s["coins_earned"]), 34, UIKit.SUN))
	if s["parts_earned"] > 0:
		total.add_child(UIKit.spacer(8))
		total.add_child(UIKit.icon_rect("part", 34))
		total.add_child(UIKit.title("%d" % s["parts_earned"], 34, UIKit.SKY))
	earned.add_child(total)

	var level := _card(cards, "Level %d" % Progression.level)
	level.add_child(UIKit.label("+%s XP" % UIKit.comma(s["xp_earned"]), 24, UIKit.CREAM))
	level.add_child(UIKit.bar(float(Progression.xp) / Progression.xp_to_next(Progression.level), UIKit.SUN, 18))
	level.add_child(UIKit.label("%d XP to level %d" % [Progression.xp_to_next(Progression.level) - Progression.xp, Progression.level + 1], 18, UIKit.MUTED))
	for text: String in (s["unlocks"] as Array).slice(0, 3):
		level.add_child(UIKit.label(text, 18, UIKit.LIME, true))
	for def: ChallengeDef in s["challenges_done"]:
		level.add_child(UIKit.label("Challenge: %s" % def.title, 18, UIKit.LIME, true))

	for def: AchievementDef in s["achievements"]:
		level.add_child(UIKit.label("Achievement: %s" % def.title, 18, UIKit.VIOLET.lightened(0.25), true))

	var buttons := UIKit.row(14)
	buttons.alignment = BoxContainer.ALIGNMENT_CENTER
	column.add_child(buttons)
	var retry := UIKit.button("Retry", func() -> void: Game.play(s["map"], mode), UIKit.LIME, 28, "reset")
	retry.custom_minimum_size = Vector2(210, 70)
	buttons.add_child(retry)
	for item: Array in [["Upgrades", func() -> void: Game.open_garage("upgrades"), UIKit.SUN], ["Garage", func() -> void: Game.open_garage(), UIKit.SKY],
			["Maps", func() -> void: Game.goto(Game.LEVEL_SELECT), UIKit.VIOLET], ["Menu", func() -> void: Game.goto(Game.MAIN_MENU), UIKit.PANEL_LIGHT]]:
		var b := UIKit.button(item[0], item[1], item[2], 26)
		b.custom_minimum_size = Vector2(150, 70)
		buttons.add_child(b)
	UIKit.focus(retry)
	column.modulate.a = 0.0
	create_tween().tween_property(column, "modulate:a", 1.0, 0.25)


func _card(parent: Node, heading: String) -> VBoxContainer:
	var panel := UIKit.panel(Color(UIKit.NAVY, 0.96), 18, 22)
	panel.custom_minimum_size.x = 330
	var inner := UIKit.column(6)
	panel.add_child(inner)
	inner.add_child(UIKit.title(heading, 26, UIKit.SKY))
	parent.add_child(panel)
	return inner


func _line(parent: Node, text: String, value: String, color := UIKit.CREAM) -> void:
	var line := UIKit.row(10)
	line.add_child(UIKit.label(text, 20, UIKit.MUTED if color == UIKit.CREAM else color))
	line.add_child(UIKit.spacer())
	line.add_child(UIKit.label(value, 20, color))
	parent.add_child(line)
