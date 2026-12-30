extends Node
## Plays UI and gameplay one-shots from a small voice pool, and crossfades music.

const SFX := "res://assets/audio/sfx/%s.wav"
const MUSIC := "res://assets/audio/music/%s.ogg"
const VOICES := 14

var _streams := {}
var _pool: Array[AudioStreamPlayer] = []
var _next := 0
var _music: AudioStreamPlayer
var _music_name := ""


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in VOICES:
		var p := AudioStreamPlayer.new()
		p.bus = "SFX"
		add_child(p)
		_pool.append(p)
	Events.vehicle_purchased.connect(func(_id: StringName) -> void: play("purchase"))
	Events.vehicle_upgraded.connect(func(_id: StringName, _u: StringName, _l: int) -> void: play("upgrade"))
	Events.level_up.connect(func(_l: int, _u: Array[String]) -> void: play("level_up"))
	Events.secret_found.connect(func(_m: StringName, _i: int) -> void: play("secret"))


## Loads a sound once. Loops are set in code, so the files need no import tweaks.
func stream(sound: String, loop := false) -> AudioStreamWAV:
	var key := sound + ("*" if loop else "")
	if not _streams.has(key):
		var s: AudioStreamWAV = load(SFX % sound)
		if loop:
			s = s.duplicate()
			s.loop_mode = AudioStreamWAV.LOOP_FORWARD
			s.loop_begin = 0
			s.loop_end = int(s.get_length() * s.mix_rate)
		_streams[key] = s
	return _streams[key]


func play(sound: String, volume := 1.0, pitch := 1.0) -> void:
	var p := _pool[_next]
	_next = (_next + 1) % VOICES
	p.stream = stream(sound)
	p.volume_db = linear_to_db(maxf(volume, 0.001))
	p.pitch_scale = pitch
	p.play()


func play_music(track: String) -> void:
	if track == _music_name:
		return
	_music_name = track
	var old := _music
	if old:
		var out := create_tween()
		out.tween_property(old, "volume_db", -50.0, 0.8)
		out.tween_callback(old.queue_free)
	var s: AudioStreamOggVorbis = load(MUSIC % track)
	s.loop = true
	_music = AudioStreamPlayer.new()
	_music.bus = "Music"
	_music.stream = s
	_music.volume_db = -30.0
	add_child(_music)
	_music.play()
	create_tween().tween_property(_music, "volume_db", 0.0, 0.9)
