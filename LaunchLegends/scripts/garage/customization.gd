class_name Customization
extends RefCounted
## Every cosmetic choice. Values are indexes into OPTIONS (paint and accent are HTML colors).

const TITLES := {
	"stripe": "Stripes", "decal": "Decals", "finish": "Paint finish", "wheel": "Wheels", "tire": "Tires",
	"spoiler": "Spoiler", "kit": "Body kit", "exhaust": "Exhaust", "underglow": "Underglow", "boost": "Boost effect",
}

const OPTIONS := {
	"stripe": [{"name": "None"}, {"name": "Center"}, {"name": "Twin"}, {"name": "Offset"}, {"name": "Side sweep", "level": 3}, {"name": "Chevron", "level": 6}],
	"decal": [{"name": "None"}, {"name": "Checkers"}, {"name": "Flames", "level": 2}, {"name": "Bolts", "level": 4}, {"name": "Stars", "level": 5}, {"name": "Digital camo", "level": 8}],
	"finish": [{"name": "Gloss"}, {"name": "Matte"}, {"name": "Metallic", "level": 3}, {"name": "Chrome", "level": 10}],
	"wheel": [{"name": "Classic five"}, {"name": "Turbine"}, {"name": "Deep dish"}, {"name": "Star", "level": 3}, {"name": "Solid disc", "level": 5}],
	"tire": [{"name": "Street"}, {"name": "Knobby"}, {"name": "Whitewall"}, {"name": "Color band", "level": 4}],
	"spoiler": [{"name": "None"}, {"name": "Lip"}, {"name": "GT wing"}, {"name": "Twin deck", "level": 5}],
	"kit": [{"name": "Stock"}, {"name": "Sport"}, {"name": "Rugged"}, {"name": "Widebody", "level": 6}],
	"exhaust": [{"name": "Clean"}, {"name": "Smoky"}, {"name": "Sparks", "level": 3}, {"name": "Bubbles", "level": 5}],
	"underglow": [{"name": "Off"}, {"name": "Cyan", "color": "28e0ff"}, {"name": "Magenta", "color": "ff3fc4"}, {"name": "Lime", "color": "8dff3a"}, {"name": "Amber", "color": "ffae2b", "level": 4}, {"name": "Rainbow", "color": "ffffff", "level": 9}],
	"boost": [{"name": "Classic flame", "color": "ff8a1f"}, {"name": "Blue jet", "color": "35a7ff"}, {"name": "Plasma", "color": "d14bff", "level": 4}, {"name": "Toxic", "color": "7dff3c", "level": 7}, {"name": "Golden", "color": "ffd83b", "level": 12}],
}

const PAINTS: PackedStringArray = [
	"e5322d", "ff7a1a", "ffc21f", "7ccf2b", "159a5b", "16b8b0", "2a8cf0", "2b46c9",
	"7a3fd6", "e6459b", "f4f5f7", "a9b2bd", "4d5661", "191c22", "7b4a2d", "f2dcb4",
]


static func defaults(def: VehicleDef) -> Dictionary:
	return {
		"paint": def.default_paint.to_html(false), "accent": def.default_accent.to_html(false),
		"stripe": 0, "decal": 0, "finish": 0, "wheel": def.default_wheel, "tire": def.default_tire,
		"spoiler": def.default_spoiler, "kit": 0, "exhaust": 0, "underglow": 0, "boost": 0, "plate": "LEGEND",
	}


## The saved look for a vehicle, with anything missing or out of range set to its default.
static func for_vehicle(def: VehicleDef) -> Dictionary:
	return clean(def, SaveManager.data["customization"].get(String(def.id), {}))


static func clean(def: VehicleDef, saved: Dictionary) -> Dictionary:
	var out := defaults(def)
	for key: String in out:
		if not saved.has(key):
			continue
		if OPTIONS.has(key):
			if saved[key] is float or saved[key] is int:
				out[key] = clampi(int(saved[key]), 0, OPTIONS[key].size() - 1)
		elif key == "plate":
			out[key] = str(saved[key]).left(8)
		elif Color.html_is_valid(str(saved[key])):
			out[key] = str(saved[key])
	return out


static func save_for(def: VehicleDef, look: Dictionary) -> void:
	SaveManager.data["customization"][String(def.id)] = look.duplicate()
	SaveManager.mark_dirty()
	Events.customization_changed.emit(def.id)


static func save_preset(def: VehicleDef, slot: int, look: Dictionary) -> void:
	var presets: Dictionary = SaveManager.data["presets"]
	if not presets.has(String(def.id)):
		presets[String(def.id)] = {}
	presets[String(def.id)][str(slot)] = look.duplicate()
	SaveManager.mark_dirty()


## Empty when the slot has never been saved.
static func load_preset(def: VehicleDef, slot: int) -> Dictionary:
	var saved: Variant = SaveManager.data["presets"].get(String(def.id), {}).get(str(slot), {})
	return clean(def, saved) if saved is Dictionary and not saved.is_empty() else {}
