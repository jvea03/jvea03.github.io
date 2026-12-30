shader_type spatial;
render_mode unshaded;

uniform vec4 color : source_color = vec4(0.1, 0.9, 1.0, 1.0);

void fragment() {
	float v = fract(UV.y * 3.0 + abs(UV.x - 0.5) * 1.6 + TIME * 1.8);
	float chevron = smoothstep(0.42, 0.5, v) * smoothstep(1.0, 0.92, v);
	float rim = step(0.94, max(abs(UV.x - 0.5), abs(UV.y - 0.5)) * 2.0);
	ALBEDO = mix(color.rgb * 0.18, color.rgb * 1.5, max(chevron, rim));
}
