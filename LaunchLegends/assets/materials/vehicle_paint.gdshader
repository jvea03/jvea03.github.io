shader_type spatial;
// Vehicle paint, stripes, decals and cabin glass in one pass. Works in Forward+, Mobile and Compatibility.

uniform vec4 paint : source_color = vec4(0.9, 0.2, 0.2, 1.0);
uniform vec4 accent : source_color = vec4(1.0);
uniform int stripe = 0;
uniform int decal = 0;
uniform float rough = 0.25;
uniform float metal = 0.0;
uniform float damage : hint_range(0.0, 1.0) = 0.0;
uniform vec3 half_size = vec3(0.8, 0.5, 1.9);
uniform float mid_y = 0.6;
uniform bool cabin = false;
uniform float roof_y = 10.0;
uniform float belt_y = -10.0;
uniform float pillar_z = 0.0;

varying vec3 op;
varying vec3 on;

void vertex() {
	op = VERTEX;
	on = NORMAL;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float tri(float x) {
	return abs(fract(x) * 2.0 - 1.0);
}

float star(vec2 p) {
	float a = atan(p.x, p.y) / 6.28318 * 5.0;
	return length(p) * mix(1.0, 2.1, 1.0 - tri(a));
}

void fragment() {
	vec3 p = op / half_size;
	float along = p.z * 0.5 + 0.5; // 0 at the nose, 1 at the tail
	float side = abs(on.x);
	float height = (op.y - mid_y) / half_size.y;
	float m = 0.0;

	if (stripe == 1) m = step(abs(p.x), 0.22);
	else if (stripe == 2) m = step(abs(abs(p.x) - 0.24), 0.12);
	else if (stripe == 3) m = max(step(abs(p.x - 0.42), 0.16), step(abs(p.x - 0.70), 0.04));
	else if (stripe == 4) m = step(0.55, side) * step(abs(height - 0.05 - (along - 0.5) * 0.5), 0.05 + along * 0.16);
	else if (stripe == 5) m = step(fract(along * 5.0 + abs(p.x) * 0.9), 0.42) * step(along, 0.62) * step(side, 0.75);

	vec3 color = mix(paint.rgb, accent.rgb, m);

	if (decal == 1) {
		vec2 c = floor(vec2(op.z, side > 0.6 ? op.y : op.x) * 7.0);
		float band = side > 0.6 ? step(0.62, along) : step(0.80, along);
		color = mix(color, accent.rgb, band * mod(c.x + c.y, 2.0));
	} else if (decal == 2) {
		float across = side > 0.6 ? op.y * 3.4 : op.x * 2.4;
		float edge = 0.16 + 0.30 * pow(1.0 - tri(across), 1.4) + 0.08 * sin(across * 9.0);
		float f = step(along, edge);
		float core = step(along, edge - 0.10);
		color = mix(color, mix(accent.rgb, mix(accent.rgb, vec3(1.0, 0.85, 0.2), 0.7), core), f);
	} else if (decal == 3) {
		float z = tri(along * 3.5) - 0.5;
		color = mix(color, accent.rgb, step(0.5, side) * step(abs(height - z * 0.75), 0.13) * step(0.12, along) * step(along, 0.92));
	} else if (decal == 4) {
		vec2 uv = (side > 0.6 ? op.zy : op.zx) * 2.6;
		vec2 cell = floor(uv);
		float s = star(fract(uv) - 0.5);
		color = mix(color, accent.rgb, step(s, 0.42) * step(0.35, hash(cell)));
	} else if (decal == 5) {
		vec2 uv = floor((side > 0.6 ? op.zy : op.zx) * 11.0) / 11.0;
		float n = noise(uv * 3.1 + 7.0);
		color = mix(color, accent.rgb, step(0.60, n));
		color = mix(color, paint.rgb * 0.45, step(n, 0.36));
	}

	float r = rough;
	float me = metal;
	float coat = 1.0 - smoothstep(0.2, 0.7, rough);
	if (cabin) {
		bool frame = op.y > roof_y || op.y < belt_y || (side > 0.5 && abs(op.z - pillar_z) < 0.045);
		if (!frame) {
			float sheen = clamp(on.y * 0.5 + 0.5, 0.0, 1.0);
			color = mix(vec3(0.03, 0.05, 0.09), vec3(0.16, 0.26, 0.38), sheen);
			r = 0.06;
			me = 0.35;
			coat = 1.0;
		}
	}

	// Damage shows as scuffs down to primer and general grime.
	float scuff = smoothstep(1.0 - damage * 0.75, 1.06 - damage * 0.75, noise(op.zy * 9.0 + op.x * 7.0));
	color = mix(color, vec3(0.32, 0.31, 0.30), scuff * step(0.05, damage));
	color *= 1.0 - damage * 0.35;
	r = mix(r, 0.85, max(scuff, damage * 0.5));

	ALBEDO = color;
	ROUGHNESS = r;
	METALLIC = me;
	SPECULAR = 0.55;
	CLEARCOAT = coat * (1.0 - damage);
	CLEARCOAT_ROUGHNESS = 0.08;
}
