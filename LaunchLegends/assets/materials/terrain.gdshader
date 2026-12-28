shader_type spatial;
// Terrain: flat ground texture blended into a cliff texture by slope, with large-scale color variation.

uniform sampler2D ground_tex : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D cliff_tex : source_color, repeat_enable, filter_linear_mipmap;
uniform vec4 ground_a : source_color = vec4(0.4, 0.7, 0.3, 1.0);
uniform vec4 ground_b : source_color = vec4(0.5, 0.8, 0.3, 1.0);
uniform vec4 cliff : source_color = vec4(0.5, 0.4, 0.3, 1.0);
uniform vec4 low_color : source_color = vec4(0.9, 0.8, 0.5, 1.0);
uniform float low_height = -1000.0;
uniform float band_strength = 0.0;
uniform float rough = 0.95;

varying vec3 wp;
varying vec3 wn;

void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec3 g = texture(ground_tex, wp.xz * 0.11).rgb;
	float broad = texture(ground_tex, wp.xz * 0.009).r * 0.6 + texture(ground_tex, wp.zx * 0.027).r * 0.4;
	float mixer = smoothstep(0.80, 0.92, broad);
	vec3 ground = mix(ground_a.rgb, ground_b.rgb, mixer) * g;
	ground = mix(low_color.rgb * g, ground, smoothstep(low_height, low_height + 2.5, wp.y));
	vec2 side_uv = abs(wn.x) > abs(wn.z) ? wp.zy : wp.xy;
	vec3 rock = cliff.rgb * texture(cliff_tex, side_uv * 0.06).rgb;
	rock *= 1.0 + band_strength * (0.5 * sin(wp.y * 0.9 + g.r * 2.0) + 0.5 * sin(wp.y * 0.37));
	float slope = smoothstep(0.80, 0.66, wn.y);
	ALBEDO = mix(ground, rock, slope);
	ROUGHNESS = rough;
	SPECULAR = 0.2;
}
