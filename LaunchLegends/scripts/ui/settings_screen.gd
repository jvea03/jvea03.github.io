extends ScreenBase
## Settings page reached from the main menu.


func _ready() -> void:
	AudioManager.play_music("menu")
	build_frame("Settings")
	var panel := UIKit.panel(Color(UIKit.NAVY, 0.92), 18, 22)
	panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content.add_child(panel)
	panel.add_child(SettingsPanel.new())
