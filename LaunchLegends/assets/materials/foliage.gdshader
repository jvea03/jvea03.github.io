shader_type spatial;
render_mode cull_disabled;
// Grass and leaves that sway. COLOR tints each instance, UV.y is 0 at the root and 1 at the tip.

uniform vec4 root_color : source_color = vec4(0.16, 0.42, 0.13, 1.0);
uniform vec4 tip_color : source_color = vec4(0.62, 0.85, 0.28, 1.0);
uniform float sway = 0.35;

void vertex() {
	vec3 world = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float phase = world.x * 0.13 + world.z * 0.17;
	float bend = (sin(TIME * 1.7 + phase) + 0.5 * sin(TIME * 3.1 + phase * 2.3)) * sway * UV.y * UV.y;
	VERTEX.x += bend;
	VERTEX.z += bend * 0.4;
	NORMAL = normalize(mix(NORMAL, vec3(0.0, 1.0, 0.0), 0.7));
}

void fragment() {
	ALBEDO = mix(root_color.rgb, tip_color.rgb, UV.y) * COLOR.rgb;
	ROUGHNESS = 0.8;
	SPECULAR = 0.2;
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
	BACKLIGHT = tip_color.rgb * 0.25;
}
