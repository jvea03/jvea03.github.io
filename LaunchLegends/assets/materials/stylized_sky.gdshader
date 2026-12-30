shader_type sky;
// Gradient sky with a soft sun and drifting stylized clouds.

uniform vec4 top_color : source_color = vec4(0.16, 0.48, 0.92, 1.0);
uniform vec4 horizon_color : source_color = vec4(0.72, 0.90, 1.0, 1.0);
uniform vec4 ground_color : source_color = vec4(0.55, 0.65, 0.60, 1.0);
uniform vec4 cloud_color : source_color = vec4(1.0);
uniform float cloud_amount = 0.5;
uniform float stars = 0.0;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
	return noise(p) * 0.5 + noise(p * 2.1 + 3.7) * 0.27 + noise(p * 4.3 + 9.1) * 0.15 + noise(p * 8.7) * 0.08;
}

void sky() {
	float h = EYEDIR.y;
	vec3 color = mix(horizon_color.rgb, top_color.rgb, pow(clamp(h, 0.0, 1.0), 0.55));
	color = mix(color, ground_color.rgb, smoothstep(0.0, -0.12, h));
	if (LIGHT0_ENABLED) {
		float d = dot(EYEDIR, LIGHT0_DIRECTION);
		color += LIGHT0_COLOR * (smoothstep(0.9988, 0.9994, d) * 3.0 + pow(max(d, 0.0), 260.0) * 0.5 + pow(max(d, 0.0), 12.0) * 0.10);
	}
	if (h > 0.01) {
		vec2 uv = EYEDIR.xz / (h + 0.16);
		if (stars > 0.0) {
			vec2 cell = floor(EYEDIR.xz / (h + 0.6) * 90.0);
			color += step(0.988, hash(cell)) * stars * hash(cell + 3.0) * smoothstep(0.02, 0.25, h);
		}
		float n = fbm(uv * 0.75 + TIME * 0.006);
		float edge = mix(0.72, 0.36, cloud_amount);
		float c = smoothstep(edge, edge + 0.13, n) * smoothstep(0.02, 0.18, h);
		float lit = smoothstep(edge, edge + 0.35, fbm(uv * 0.75 + TIME * 0.006 + vec2(0.05, 0.09)));
		color = mix(color, mix(cloud_color.rgb, mix(cloud_color.rgb, top_color.rgb, 0.28), lit), c * 0.92);
	}
	COLOR = color;
}
