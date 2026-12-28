extends Node
## Applies saved settings to the engine.

const QUALITY_NAMES: PackedStringArray = ["Low", "Medium", "High", "Ultra"]


func _init() -> void:
	# Set here rather than inside theme.tres, which Godot reads before it has imported any fonts on first open.
	var font := FontVariation.new()
	font.base_font = load("res://assets/fonts/Baloo2-Variable.ttf")
	font.variation_opentype = {"wght": 600}
	font.spacing_top = -4
	font.spacing_bottom = -4
	var theme := ThemeDB.get_project_theme()
	if theme:
		theme.default_font = font
	ThemeDB.fallback_font = font


func _ready() -> void:
	# Phones start on Medium. The player can still pick any quality level.
	if InputRouter.is_mobile() and SaveManager.last_load_status == "new":
		SaveManager.set_setting("quality", 1)
		SaveManager.set_setting("render_scale", 0.85)
	apply_all()


func change(key: String, value: Variant) -> void:
	SaveManager.set_setting(key, value)
	apply_all()


var quality: int:
	get: return clampi(int(SaveManager.setting("quality")), 0, 3)

## 0..1 multiplier for grass, particles and other scatter.
var density: float:
	get: return [0.25, 0.55, 1.0, 1.4][quality]


func apply_all() -> void:
	for pair: Array in [["Master", "master_volume"], ["Music", "music_volume"], ["SFX", "sfx_volume"]]:
		var bus := AudioServer.get_bus_index(pair[0])
		if bus >= 0:
			var volume := clampf(float(SaveManager.setting(pair[1])), 0.0, 1.0)
			AudioServer.set_bus_volume_db(bus, linear_to_db(maxf(volume, 0.0001)))
			AudioServer.set_bus_mute(bus, volume <= 0.001)
	if DisplayServer.get_name() != "headless":
		if not OS.has_feature("mobile"):
			var want := DisplayServer.WINDOW_MODE_FULLSCREEN if SaveManager.setting("fullscreen") else DisplayServer.WINDOW_MODE_WINDOWED
			var now := DisplayServer.window_get_mode()
			if (now == DisplayServer.WINDOW_MODE_FULLSCREEN) != (want == DisplayServer.WINDOW_MODE_FULLSCREEN):
				DisplayServer.window_set_mode(want)
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_ENABLED if SaveManager.setting("vsync") else DisplayServer.VSYNC_DISABLED)
	# Physics always steps at 60 Hz and is interpolated, so a 30 FPS cap changes smoothness, not handling.
	Engine.max_fps = [0, 60, 30][clampi(int(SaveManager.setting("frame_mode")), 0, 2)]
	var viewport := get_viewport()
	viewport.scaling_3d_scale = clampf(float(SaveManager.setting("render_scale")), 0.5, 1.0)
	viewport.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X, Viewport.MSAA_4X][quality]
	RenderingServer.directional_shadow_atlas_set_size([1024, 2048, 4096, 8192][quality], true)
	RenderingServer.directional_soft_shadow_filter_set_quality([
		RenderingServer.SHADOW_QUALITY_HARD, RenderingServer.SHADOW_QUALITY_SOFT_LOW,
		RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM, RenderingServer.SHADOW_QUALITY_SOFT_HIGH][quality])
	Events.settings_changed.emit()


## Tunes a map's lighting for the current quality level.
func apply_to_world(env: Environment, sun: DirectionalLight3D) -> void:
	var forward_plus := RenderingServer.get_current_rendering_method() == "forward_plus"
	env.ssao_enabled = forward_plus and quality >= 2
	env.ssao_radius = 1.6
	env.ssao_intensity = 1.6
	env.glow_enabled = quality >= 1
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL if quality == 0 else (DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if quality == 1 else DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS)
	sun.directional_shadow_max_distance = [60.0, 110.0, 170.0, 260.0][quality]

