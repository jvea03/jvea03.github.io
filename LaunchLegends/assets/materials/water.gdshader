shader_type spatial;
render_mode cull_disabled;
// Opaque stylized water. No screen or depth reads, so it stays cheap on mobile GPUs.

uniform vec4 shallow : source_color = vec4(0.20, 0.80, 0.82, 1.0);
uniform vec4 deep : source_color = vec4(0.04, 0.42, 0.66, 1.0);
uniform sampler2D ripple : repeat_enable, filter_linear_mipmap;

varying vec3 wp;

void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float a = texture(ripple, wp.xz * 0.018 + TIME * vec2(0.008, 0.005)).r;
	float b = texture(ripple, wp.zx * 0.027 - TIME * vec2(0.006, 0.009)).r;
	float foam = smoothstep(1.90, 1.97, a + b);
	vec3 c = mix(deep.rgb, shallow.rgb, smoothstep(1.55, 1.92, a + b));
	ALBEDO = mix(c, vec3(1.0), foam * 0.75);
	ROUGHNESS = 0.12;
	SPECULAR = 0.7;
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(a - 0.9, 1.4, b - 0.9)), 0.0)).xyz);
}
