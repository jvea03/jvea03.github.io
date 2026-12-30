shader_type spatial;
// Spins and bobs every coin on the GPU, so hundreds cost one draw call and no script time.

uniform vec4 gold : source_color = vec4(1.0, 0.76, 0.12, 1.0);

void vertex() {
	vec3 world = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float a = TIME * 3.2 + (world.x + world.z) * 0.12;
	mat2 r = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a)));
	VERTEX.xz = r * VERTEX.xz;
	NORMAL.xz = r * NORMAL.xz;
	VERTEX.y += sin(TIME * 2.2 + world.z * 0.2) * 0.14;
}

void fragment() {
	ALBEDO = gold.rgb * mix(0.72, 1.0, UV.y);
	METALLIC = 0.35;
	ROUGHNESS = 0.28;
	EMISSION = gold.rgb * 0.28;
}
