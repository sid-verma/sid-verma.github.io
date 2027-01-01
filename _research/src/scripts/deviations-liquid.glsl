// Original liquid wallpaper, with a metallic spectrum and a decaying dust wake.
precision highp float;

varying vec2 vUv;
uniform vec2 resolution;
uniform float time;
uniform float dark;
uniform float depth;
uniform float spectrum;
uniform vec3 wake[4];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
  float n = 0., a = .5;
  mat2 m = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < 4; i++) {
    n += a * noise(p);
    p = m * p * 2.04 + 3.1;
    a *= .5;
  }
  return n;
}

vec3 metal(float phase) {
  vec3 gold = vec3(.86, .69, .35);
  vec3 verdigris = vec3(.39, .70, .54);
  vec3 steelBlue = vec3(.37, .65, .84);
  vec3 indigo = vec3(.46, .49, .82);
  vec3 violet = vec3(.67, .48, .80);
  vec3 copperRed = vec3(.85, .44, .45);
  vec3 bronze = vec3(.88, .56, .31);
  float stepIndex = fract(phase) * 7.;
  float blend = smoothstep(0., 1., fract(stepIndex));
  if (stepIndex < 1.) return mix(gold, verdigris, blend);
  if (stepIndex < 2.) return mix(verdigris, steelBlue, blend);
  if (stepIndex < 3.) return mix(steelBlue, indigo, blend);
  if (stepIndex < 4.) return mix(indigo, violet, blend);
  if (stepIndex < 5.) return mix(violet, copperRed, blend);
  if (stepIndex < 6.) return mix(copperRed, bronze, blend);
  return mix(bronze, gold, blend);
}

vec3 metallicTint(vec3 color, vec3 hue) {
  const vec3 luma = vec3(.2126, .7152, .0722);
  // Reserve more color for midtones, leaving the brightest glints pale.
  float level = dot(color, luma);
  return mix(color, hue * (level / dot(hue, luma)), .68 * (1. - smoothstep(.56, 1., level)));
}

vec2 dustDisplacement(vec2 aspect) {
  vec2 displacement = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec3 stamp = wake[i];
    if (stamp.z > 0.) {
      vec2 delta = (vUv - stamp.xy) * aspect;
      float distanceToStamp = length(delta);
      float falloff = 1. - smoothstep(.015, .145, distanceToStamp);
      vec2 outward = delta / max(distanceToStamp, .025);
      vec2 curl = vec2(-outward.y, outward.x);
      displacement += .043 * stamp.z * falloff * (outward + .32 * curl);
    }
  }
  return displacement / max(1., length(displacement) / .072);
}

void main() {
  vec2 aspect = vec2(resolution.x / resolution.y, 1.);
  vec2 p = (vUv - .5) * aspect * 3.7;
  float t = time;
  vec2 q = vec2(fbm(p * .52 + vec2(.035 * t, -.045 * t)), fbm(p * .52 + vec2(5.2 + .02 * t, 1.3 + .04 * t)));
  vec2 r = vec2(noise(p * .70 + 1.5 * q + vec2(1.7, -.025 * t)), noise(p * .70 + 1.5 * q + vec2(8.3 + .03 * t, 2.8)));
  vec2 flow = p + 1.15 * q + 1.2 * r;
  float billow = fbm(flow * .8);
  float folds = sin(2.15 * p.x + 1.4 * p.y + 4.8 * q.x + 5.2 * r.y + .025 * t);
  float ridge = pow(.5 + .5 * folds, 2.8);
  float shade = smoothstep(.18, .84, .48 * billow + .52 * (.5 + .5 * folds));
  vec3 lo = mix(vec3(.59, .43, .25), vec3(.105, .073, .047), dark);
  vec3 hi = mix(vec3(.965, .899, .754), vec3(.59, .43, .24), dark);
  vec3 color = mix(lo, hi, .30 + .70 * shade);
  color += vec3(.11, .085, .046) * ridge * (.45 + .55 * dark);

  vec2 shift = spectrum >= 0. ? dustDisplacement(aspect) * 3.7 : vec2(0.);
  vec2 grainUV = (p - shift + .36 * q + .24 * r + vec2(.006 * t, -.009 * t)) * 125.;
  vec2 cell = floor(grainUV), f = fract(grainUV) - .5;
  vec2 offset = vec2(hash(cell + 5.), hash(cell + 12.)) - .5;
  float radius = .14 + .18 * hash(cell + 33.);
  float dotParticle = (1. - smoothstep(radius * .2, radius, length(f - offset * .65))) * step(.34, hash(cell));
  float dust = noise((flow - shift) * 62. + vec2(.02 * t, 0.));
  color += (dust - .5) * .055 * vec3(1., .82, .53);
  vec3 sparkle = mix(vec3(.995, .94, .81), vec3(.94, .74, .43), dark);
  color = mix(color, sparkle, dotParticle * (.35 + .44 * ridge));

  vec2 centerUV = (vUv - .5) * vec2(1.1, 1.4);
  float center = exp(-dot(centerUV, centerUV) * 3.5);
  vec3 paper = mix(vec3(.923, .857, .734), vec3(.184, .132, .09), dark);
  color = mix(paper, color, (.38 + .62 * depth) * (1. - .20 * center));
  if (spectrum >= 0.) color = metallicTint(color, metal(spectrum));
  float edge = smoothstep(.10, .9, length(vUv - .5));
  gl_FragColor = vec4(color * (1. - edge * .075), 1.);
}
