class_name Course
extends RefCounted
## The driving line of a map, written as a list of pieces (road, ramp, gap) and sampled every few metres.
## Everything along the track (coins, checkpoints, props, progress) is placed by distance on this line.

const STEP := 3.0

## One route. The main line and every branch are Routes.
class Route:
	var points := PackedVector3Array()
	var rights := PackedVector3Array() # horizontal unit vector to the right of travel
	var bank := PackedFloat32Array() # extra height of the outer edge, signed: positive raises the right side
	var widths := PackedFloat32Array()
	var solid := PackedByteArray()
	var elevated := PackedByteArray()
	var styles: PackedStringArray = []
	var distances := PackedFloat32Array()
	var rails := PackedByteArray()
	var gap_depth := PackedFloat32Array()
	var no_rail_left := PackedByteArray()
	var no_rail_right := PackedByteArray()

	func size() -> int:
		return points.size()

	func add(p: Vector3, r: Vector3, w: float, is_solid: bool, is_elevated: bool, style: String, d: float, has_rails: bool, depth: float) -> void:
		points.append(p)
		rights.append(r)
		bank.append(0.0)
		widths.append(w)
		solid.append(1 if is_solid else 0)
		elevated.append(1 if is_elevated else 0)
		styles.append(style)
		distances.append(d)
		rails.append(1 if has_rails else 0)
		gap_depth.append(depth)
		no_rail_left.append(0)
		no_rail_right.append(0)


var main := Route.new()
var branches: Array[Route] = []
var length := 0.0
## Distances where a ramp begins. Obstacles and checkpoints keep clear of them.
var ramp_starts: PackedFloat32Array = []

var _pos := Vector3.ZERO
var _yaw := 0.0
var _style := "road"
var _width := 14.0
var _elevated := false
var _rails := false
var _grid := {}


func _init(start := Vector3.ZERO) -> void:
	_pos = start


# --- Pieces ------------------------------------------------------------------

func style(name: String, width := -1.0) -> Course:
	_style = name
	if width > 0.0:
		_width = width
	return self


func ground() -> Course:
	_elevated = false
	_rails = false
	return self


func elevated(rails := false) -> Course:
	_elevated = true
	_rails = rails
	return self


## A stretch of road. `turn` in degrees (positive = right), `rise` in metres.
func road(meters: float, turn := 0.0, rise := 0.0) -> Course:
	_run(meters, turn, func(t: float) -> float: return rise * (t * t * (3.0 - 2.0 * t)), true, 0.0)
	return self


## A take-off ramp that gets steeper toward its lip.
func ramp(meters: float, height: float) -> Course:
	ramp_starts.append(length)
	_run(meters, 0.0, func(t: float) -> float: return height * t * t, true, 0.0)
	return self


## Open air. The far side sits `drop` metres below the lip; `depth` is how far the ground falls away.
func gap(meters: float, drop: float, depth := 5.0) -> Course:
	_run(meters, 0.0, func(t: float) -> float: return -drop * t + 4.0 * t * (1.0 - t) * meters * 0.07, false, depth)
	return self


func _run(meters: float, turn: float, height: Callable, is_solid: bool, depth: float) -> void:
	var n := maxi(1, int(ceilf(meters / STEP)))
	var ds := meters / n
	var y0 := _pos.y
	var total := 0.0
	for i in n:
		total += sin(PI * (i + 0.5) / n)
	if main.size() == 0:
		main.add(_pos, _right(), _width, is_solid, _elevated, _style, 0.0, _rails, depth)
	for i in n:
		_yaw -= deg_to_rad(turn) * sin(PI * (i + 0.5) / n) / total
		_pos += Vector3(-sin(_yaw), 0, -cos(_yaw)) * ds
		_pos.y = y0 + height.call(float(i + 1) / n)
		length += ds
		main.add(_pos, _right(), _width, is_solid, _elevated, _style, length, _rails, depth)


func _right() -> Vector3:
	return Vector3(cos(_yaw), 0, -sin(_yaw))


## Call once after the last piece. Banks the corners and indexes the line for lookups.
func finish() -> void:
	var n := main.size()
	var raw := PackedFloat32Array()
	raw.resize(n)
	for i in range(1, n - 1):
		if main.solid[i]:
			var turn := main.rights[i - 1].signed_angle_to(main.rights[i + 1], Vector3.UP) / (STEP * 2.0)
			raw[i] = clampf(turn * main.widths[i] * 14.0, -2.6, 2.6)
	for i in n:
		var sum := 0.0
		for k in range(-6, 7):
			sum += raw[clampi(i + k, 0, n - 1)]
		main.bank[i] = sum / 13.0
	for i in n:
		var key := _key(main.points[i])
		if not _grid.has(key):
			_grid[key] = PackedInt32Array()
		_grid[key].append(i)


## A second route that leaves the main line, runs beside it at `side` metres and `rise` metres up, and rejoins.
## `gaps` lists [from, to] pairs as fractions of the branch, `lip` adds a small ramp before each gap.
func branch(from: float, to: float, side: float, rise: float, width: float, style_name: String, is_elevated := false, gaps: Array = [], lip := 2.0) -> void:
	from = _plain_road(from, 1.0)
	to = _plain_road(maxf(to, from + 250.0), 1.0)
	var route := Route.new()
	var n := maxi(8, int((to - from) / STEP))
	for i in n + 1:
		var t := float(i) / n
		var d := lerpf(from, to, t)
		var s := sample(d)
		var out := smoothstep(0.0, 0.32, t) * (1.0 - smoothstep(0.68, 1.0, t))
		var up := smoothstep(0.16, 0.42, t) * (1.0 - smoothstep(0.60, 0.86, t))
		var edge: float = signf(side) * maxf(0.0, s.width * 0.5 - width * 0.5 - 0.8)
		var lateral := lerpf(edge, side, out)
		var p: Vector3 = s.position + s.right * lateral
		p.y = smooth_height(d) + rise * up + 0.05
		var is_solid := true
		var depth := 0.0
		for g: Array in gaps:
			if t > g[0] and t < g[1]:
				is_solid = false
				depth = 4.0
			var before: float = (g[0] - t) * (to - from)
			if before >= 0.0 and before < 12.0:
				p.y += lip * pow(1.0 - before / 12.0, 2.0)
		route.add(p, s.right, width, is_solid, is_elevated, style_name, d, false, depth)
		# Leave the main road's rails open where the two roads touch.
		if absf(lateral) < (s.width + width) * 0.5 + 2.0:
			var flags := main.no_rail_right if side > 0.0 else main.no_rail_left
			flags[s.index] = 1
			flags[mini(s.index + 1, main.size() - 1)] = 1
			flags[maxi(s.index - 1, 0)] = 1
			if side > 0.0:
				main.no_rail_right = flags
			else:
				main.no_rail_left = flags
	# Directions follow the branch itself, not the main line.
	for i in route.size():
		var a := route.points[maxi(i - 1, 0)]
		var b := route.points[mini(i + 1, route.size() - 1)]
		var f := b - a
		f.y = 0.0
		route.rights[i] = f.normalized().cross(Vector3.UP)
	branches.append(route)


## Moves along the road until there is no ramp or gap nearby, so a branch never starts or ends on one.
func _plain_road(d: float, direction: float) -> float:
	for k in 60:
		if is_calm(d, 34.0, 46.0):
			return d
		d += direction * 4.0
	return d


# --- Lookups -----------------------------------------------------------------

func index_at(d: float) -> int:
	return clampi(main.distances.bsearch(d) - 1, 0, main.size() - 2)


## Position, right, width, solid flag and sample index at a distance along the main line.
func sample(d: float) -> Dictionary:
	var i := index_at(d)
	var span := main.distances[i + 1] - main.distances[i]
	var t := clampf((d - main.distances[i]) / maxf(span, 0.001), 0.0, 1.0)
	return {
		"position": main.points[i].lerp(main.points[i + 1], t),
		"right": main.rights[i].lerp(main.rights[i + 1], t).normalized(),
		"width": lerpf(main.widths[i], main.widths[i + 1], t),
		"bank": lerpf(main.bank[i], main.bank[i + 1], t),
		"solid": main.solid[i] == 1 and main.solid[i + 1] == 1,
		"index": i,
	}


## Height with ramps and gaps averaged out, used by branches so they don't inherit every bump.
func smooth_height(d: float) -> float:
	var sum := 0.0
	for k in range(-5, 6):
		sum += sample(clampf(d + k * 5.0, 0.0, length)).position.y
	var near_end := minf(d, length - d)
	return lerpf(sample(d).position.y, sum / 11.0, clampf(near_end / 30.0, 0.0, 1.0))


## Frame on the road at distance `d`, `lateral` metres right of centre and `up` metres above it. -Z points along the course.
func at(d: float, lateral := 0.0, up := 0.0) -> Transform3D:
	var s := sample(d)
	var ahead: Vector3 = sample(minf(d + 1.5, length)).position - sample(maxf(d - 1.5, 0.0)).position
	if ahead.length() < 0.01:
		ahead = Vector3.UP.cross(s.right)
	var basis := Basis.looking_at(ahead.normalized())
	var half: float = s.width * 0.5
	var lift := maxf(0.0, s.bank) * clampf((lateral + half) / s.width, 0.0, 1.0) + maxf(0.0, -s.bank) * clampf((half - lateral) / s.width, 0.0, 1.0)
	return Transform3D(basis, s.position + s.right * lateral + Vector3.UP * (up + lift))


func _key(p: Vector3) -> Vector2i:
	return Vector2i(floori(p.x / 24.0), floori(p.z / 24.0))


## Nearest main-line sample to a point. `hint` limits the search to nearby samples; -1 searches everywhere.
func nearest(p: Vector3, hint := -1) -> int:
	var best := -1
	var best_d := INF
	if hint >= 0:
		for i in range(maxi(0, hint - 14), mini(main.size(), hint + 30)):
			var d := _flat(p, main.points[i])
			if d < best_d:
				best_d = d
				best = i
		return best
	var c := _key(p)
	for r in 4:
		for x in range(c.x - r, c.x + r + 1):
			for z in range(c.y - r, c.y + r + 1):
				for i: int in _grid.get(Vector2i(x, z), PackedInt32Array()):
					var d := _flat(p, main.points[i])
					if d < best_d:
						best_d = d
						best = i
		if best >= 0 and r >= 1:
			break
	return best


## Horizontal distance from a point to the closest road centre, counting branches. Large when nothing is near.
func clearance(p: Vector3) -> float:
	var i := nearest(p)
	var best := sqrt(_flat(p, main.points[i])) - main.widths[i] * 0.5 if i >= 0 else 999.0
	for route in branches:
		for k in range(0, route.size(), 2):
			best = minf(best, sqrt(_flat(p, route.points[k])) - route.widths[k] * 0.5)
	return best


static func _flat(a: Vector3, b: Vector3) -> float:
	var dx := a.x - b.x
	var dz := a.z - b.z
	return dx * dx + dz * dz


## True when there is plain road here: no ramp, gap or landing close by.
func is_calm(d: float, before := 14.0, after := 40.0) -> bool:
	if d < 150.0 or d > length - 50.0:
		return false
	for i in range(index_at(d - after), index_at(d + before) + 1):
		if not main.solid[i]:
			return false
	for r in ramp_starts:
		if d > r - before - 10.0 and d < r + after:
			return false
	return true


## Closest solid, calm place at or before `d` to put a car back on the road.
func respawn_distance(d: float) -> float:
	var x := clampf(d, 8.0, length - 5.0)
	while x > 12.0:
		var ok := true
		for i in range(index_at(x - 6.0), index_at(x + 6.0) + 1):
			ok = ok and main.solid[i] == 1
		for r in ramp_starts:
			# Leave a run-up, so a respawned car can still clear the jump.
			if x > r - 55.0 and x < r + 45.0 and x < d + 1.0:
				ok = ok and x <= r - 50.0
		if ok:
			return x
		x -= 4.0
	return 12.0
