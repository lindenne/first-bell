export const WALL_VERTEX_SHADER = `
attribute vec2 position;

void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

export const WALL_FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D wall;
uniform sampler2D leaves;
uniform vec2 resolution;
uniform float focusX;
uniform float time;

const float IMAGE_ASPECT = 1.5;
const vec2 BLOCK_ORIGIN = vec2(5.0, 11.0) / vec2(1536.0, 1024.0);
const vec2 BLOCK_SIZE = vec2(147.0, 144.0) / vec2(1536.0, 1024.0);

vec3 sampleLeaves(vec2 point) {
  return texture2D(leaves, fract(point)).rgb;
}

vec2 rotate(vec2 point, float angle) {
  float sine = sin(angle);
  float cosine = cos(angle);
  return vec2(cosine * point.x - sine * point.y, sine * point.x + cosine * point.y);
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution;
  float aspect = resolution.x / resolution.y;
  vec2 visible = vec2(min(aspect / IMAGE_ASPECT, 1.0), min(IMAGE_ASPECT / aspect, 1.0));
  vec2 uv = vec2(
    (1.0 - visible.x) * focusX + screen.x * visible.x,
    (1.0 - visible.y) * 0.5 + screen.y * visible.y
  );

  vec3 shade = texture2D(wall, uv).rgb;
  float tone = dot(shade, vec3(0.299, 0.587, 0.114));

  // Two slow gusts that never line up keep the sway from looking like a loop.
  float gust = 0.6 * sin(time * 0.55) + 0.4 * sin(time * 0.93 + 1.7);
  vec2 point = vec2(uv.x * IMAGE_ASPECT, uv.y);
  vec2 flutter = 0.009 * vec2(
    sin(time * 1.3 + point.y * 7.0),
    cos(time * 1.1 + point.x * 6.0)
  );
  vec2 drift = vec2(gust * 0.07, gust * 0.03);

  float nearLeaves = sampleLeaves(rotate(point, 0.05 * gust) * 1.15 + drift + flutter).g;
  float farLeaves = sampleLeaves(rotate(point, 0.6) * 0.72 - drift * 0.6 + 0.31).b;
  float fineLeaves = sampleLeaves(rotate(point, -0.35) * 1.7 + drift * 1.5 + flutter * 1.6).r;

  float beam = uv.x * 0.95 - uv.y * 0.72 - 0.2 + 0.018 * sin(time * 0.23);
  float light = smoothstep(-0.02, 0.36, beam);
  light *= 1.0 - 0.88 * nearLeaves;
  light *= 1.0 - 0.4 * farLeaves;
  light *= 1.0 - 0.22 * fineLeaves;

  vec2 cell = fract((uv - BLOCK_ORIGIN) / BLOCK_SIZE);
  float recess = smoothstep(0.23, 0.26, cell.x) * smoothstep(0.52, 0.48, cell.x)
    * smoothstep(0.42, 0.46, cell.y) * smoothstep(0.78, 0.74, cell.y)
    * smoothstep(0.1, 0.05, tone);

  vec3 sun = vec3(1.0, 0.82, 0.59) * pow(clamp(tone / 0.17, 0.0, 2.2), 0.85);
  sun += vec3(0.34, 0.29, 0.22) * recess;

  vec3 color = mix(shade * 0.96, sun, light * 0.94);
  gl_FragColor = vec4(color, 1.0);
}
`;
