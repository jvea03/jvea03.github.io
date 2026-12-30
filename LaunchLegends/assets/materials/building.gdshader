shader_type spatial;
// City tower facade: a grid of lit and dark windows in object space.

uniform vec4 wall : source_color = vec4(0.10, 0.12, 0.24, 1.0);
uniform vec4 light_a : source_color = vec4(0.30, 0.85, 1.0, 1.0);
uniform vec4 light_b : source_color = vec4(1.0, 0.45, 0.80, 1.0);
uniform float energy = 1.1;

varying vec3 op;
varying vec3 on;
varying float seed;

void vertex() {
	op = VERTEX;
	on = NORMAL;
	seed = 0.0;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void fragment() {
	vec2 uv = abs(on.x) > 0.5 ? op.zy : op.xy;
	vec2 cell = floor(uv / vec2(3.2, 4.0));
	vec2 f = fract(uv / vec2(3.2, 4.0));
	float w = step(0.16, f.x) * step(f.x, 0.84) * step(0.22, f.y) * step(f.y, 0.78) * step(abs(on.y), 0.5);
	float lit = step(0.60, hash(cell));
	vec3 c = mix(light_a.rgb, light_b.rgb, step(0.72, hash(cell.yy)));
	ALBEDO = mix(wall.rgb, vec3(0.03, 0.05, 0.10), w);
	EMISSION = w * lit * c * energy * mix(0.4, 1.0, hash(cell + 5.0));
	ROUGHNESS = mix(0.7, 0.15, w);
	METALLIC = 0.2;
}
