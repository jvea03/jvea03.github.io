shader_type spatial;
// Course surface: tiled detail, border stripes or neon edges, optional centre dashes.
// UV = (metres from centre, metres along). UV2 = (half width, 1 on top faces / 0 on sides).

uniform sampler2D detail : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 side_tint : source_color = vec4(0.5, 0.4, 0.3, 1.0);
uniform vec4 edge_a : source_color = vec4(1.0);
uniform vec4 edge_b : source_color = vec4(0.9, 0.2, 0.2, 1.0);
uniform float edge_width = 0.6;
uniform float edge_glow = 0.0;
uniform float center_line = 0.0;
uniform float tex_scale = 0.16;
uniform float rough = 0.9;
uniform float windows = 0.0;

void fragment() {
	vec3 tex = texture(detail, UV * tex_scale).rgb;
	float top = step(0.5, UV2.y);
	float broad = texture(detail, UV * tex_scale * 0.13).r;
	vec3 color = tint.rgb * tex * mix(0.86, 1.10, broad);
	vec3 glow = vec3(0.0);
	float from_edge = UV2.x - abs(UV.x);
	float edge = top * step(from_edge, edge_width) * step(0.01, edge_width);
	vec3 edge_color = mix(edge_a.rgb, edge_b.rgb, step(0.5, fract(UV.y / 5.0)));
	color = mix(color, edge_color * mix(0.85, 1.0, tex.r), edge);
	glow += edge * edge_color * edge_glow;
	float dash_mask = top * step(abs(UV.x), 0.16) * step(fract(UV.y / 9.0), 0.5) * center_line;
	color = mix(color, edge_a.rgb, dash_mask * 0.9);
	glow += dash_mask * edge_a.rgb * edge_glow * 0.6;
	vec3 side = side_tint.rgb * tex;
	if (windows > 0.0) {
		vec2 cell = vec2(UV.y / 3.0, UV.x / 3.4);
		vec2 f = fract(cell);
		float lit = step(0.52, fract(sin(dot(floor(cell), vec2(12.98, 78.23))) * 43758.5));
		float w = step(0.18, f.x) * step(f.x, 0.82) * step(0.25, f.y) * step(f.y, 0.80) * (1.0 - top);
		side = mix(side, vec3(0.05, 0.08, 0.16), w);
		glow += w * lit * mix(vec3(1.0, 0.78, 0.42), vec3(0.35, 0.8, 1.0), fract(floor(cell.x) * 0.37)) * windows;
	}
	ALBEDO = mix(side, color, top);
	EMISSION = glow;
	ROUGHNESS = rough;
	SPECULAR = 0.3;
}
