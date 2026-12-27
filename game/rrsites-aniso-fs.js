/* rrsites-aniso-fs.js
   Full fragment shader with simplified Ward anisotropic specular.
   Drop this FS string into rrsites.js (replace the existing const FS = `...`;)

   New uniform: float tech;   // 0.0 (Player) → 1.0 (City)
   Temporary metal flag: q1.z > 0.7 (high self-glow)
*/

const FS = `precision highp float;
varying vec4 q1;
varying vec3 w,nn,ey;
varying float lv,dp,wet;

uniform vec4 wave,mir;
uniform vec3 pal[6],bg,hazy;
uniform vec4 L1,L2;
uniform vec4 set;
uniform float air,one,nigh,t;
uniform float tech;                    // 0.0 (Player) → 1.0 (City)

vec3 N;

float li(vec4 L){
  vec3 d = L.xyz - w;
  float r = length(d);
  return max(0., dot(N, d / max(r, .01)) * .8 + .24) * abs(L.w) * 1.7 / (1. + pow(r / set.z, 1.7));
}

float gr(){
  return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) - .5;
}

// --- simplified Ward anisotropic specular ---
float anisoSpec(vec3 N, vec3 V, vec3 L, vec3 T, float ax, float ay){
  vec3 H = normalize(V + L);
  float NoH = max(dot(N, H), 0.001);
  float ToH = dot(T, H);
  float BoH = dot(cross(N, T), H);

  float expTerm = (ToH * ToH) / (ax * ax) + (BoH * BoH) / (ay * ay);
  float spec = exp(-2.0 * expTerm / (1.0 + NoH)) / (ax * ay + 0.001);
  return spec * max(dot(N, L), 0.0);
}

void main(){
  if(mir.y > .5 && w.z < mir.z) discard;

  float far = length(ey);
  float nd = w.y > .35 ? smoothstep(.3, 1.5, far) : smoothstep(.3, 1.1, far);

  if(air < .5){
    if(nigh > .5 && nigh < 1.5 && nd < .995) discard;
    if(nigh > 1.5 && (nd >= .995 || nd < .004)) discard;
  }

  int i = int(q1.x + .5);
  vec3 c = i == 0 ? pal[0] :
           i == 1 ? pal[1] :
           i == 2 ? pal[2] :
           i == 3 ? pal[3] :
           i == 4 ? pal[4] : pal[5];

  float g = lv < 0. ? 1. : .42 + lv * .8;
  float fog = exp(-dp * set.y);

  // air / transparent path (unchanged)
  if(air > .5){
    float al = q1.y * g * nd;
    if(air > 1.5){
      al *= (wet > .5 ? .35 : 1.) * exp(-max(0., dp - 5.) * .05);
      gl_FragColor = vec4(c * al * fog, al * fog);
      return;
    }
    gl_FragColor = vec4(c * al, set.w > .5 ? al : al * .15);
    return;
  }

  // solid surfaces
  N = normalize(nn);
  vec3 V = normalize(ey);

  float wt = step(.5, wet);
  if(wt > .5){
    float k = 1. / (1. + dp * .16);
    vec2 p = w.xz;
    N = normalize(vec3(
      (sin(p.x * 1.7 + t * .9 + p.y * .6) + .6 * sin(p.x * 3.9 - t * 1.1 + p.y * 2.3)) * .09 * k,
      1.,
      (cos(p.y * 2.1 - t * .8 + p.x * .4) + .6 * sin(p.y * 4.7 + t * 1.3 - p.x * 1.9)) * .09 * k
    ));
  }

  float up = N.y * .5 + .5;
  float lamb = set.x * mix(.78, 1.18, up) + li(L1) + li(L2);
  float l = mix(q1.y * lamb, q1.y * g, q1.z);

  // existing fresnel
  float fr = pow(1. - clamp(dot(N, V), 0., 1.), 4.);
  float flat_ = step(.92, N.y) * step(w.y, .2);
  l += (1. - q1.z) * (flat_ * fr * .16 + wt * fr * .34);

  // existing water specular
  if(wt > .5){
    vec3 R = reflect(-V, N);
    l += pow(max(0., dot(R, normalize(L1.xyz - w))), 90.) * .8 * L1.w
       + pow(max(0., dot(R, normalize(L2.xyz - w))), 90.) * .5 * abs(L2.w);
  }

  // ========== anisotropic metal / tech layer ==========
  // Temporary metal flag: high self-glow (q1.z > 0.7)
  // Later replace with proper material type
  if(q1.z > 0.7 && tech > 0.05){
    // object-space tangent
    vec3 T = normalize(cross(N, vec3(0.0, 1.0, 0.0)));
    if(dot(T, T) < 0.01) T = normalize(cross(N, vec3(1.0, 0.0, 0.0)));

    float ax = 0.11;   // along brush direction (long highlight)
    float ay = 0.42;   // across

    vec3 Ldir1 = normalize(L1.xyz - w);
    vec3 Ldir2 = normalize(L2.xyz - w);

    float a1 = anisoSpec(N, V, Ldir1, T, ax, ay);
    float a2 = anisoSpec(N, V, Ldir2, T, ax, ay);

    float strength = tech * (0.55 + 0.45 * q1.z);
    l += (a1 * abs(L1.w) * 0.85 + a2 * abs(L2.w) * 0.45) * strength;
  }
  // ====================================================

  l *= mix(1., mix(.8, 1., smoothstep(0., .9, w.y)), (1. - q1.z) * (1. - flat_));
  l *= 1. + .12 * wave.z;
  l = clamp(l, 0., 1.3);

  vec3 o;
  if(set.w < .5){
    vec3 z = mix(bg, mix(c, pal[4], clamp(l - .8, 0., .35) + (q1.z * .25)), min(1., l * 1.12));
    o = mix(hazy, z, mix(fog, 1., q1.z * .4));
  } else {
    float k = q1.z > .5
      ? .12 + .75 * (1. - g * .5) * step(.0, lv) + (i == 3 || i == 5 ? .8 : .0)
      : (1. - clamp(l * .9, 0., 1.)) * .72 + .2;
    vec3 z = mix(bg, mix(c, pal[4], q1.z > .5 ? 0. : .5 * k * k + .06), clamp(k, 0., 1.));
    o = mix(hazy, z, fog);
  }

  o += gr() / 170.;
  if(nigh > 1.5) gl_FragColor = vec4(o * nd, nd);
  else gl_FragColor = vec4(o, 1.);
}`;
