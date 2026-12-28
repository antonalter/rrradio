/* A copy of ../app/rrsites.js for the cruise, with two things added: the places breathe (air4, wave; values from pulse.js), and there is
   something at your back. A room of the app is built only in front of whoever walks in, so you stand on the threshold of two rooms: this one
   before you, and behind you another one of the same station (RRLook.other), turned round, with its own light, colours, sky and people.
   The camera goes through whoever and whatever stands in its way: close to the eye things dissolve (nigh). The rooms themselves stay the ones of the app. */
/* rrsites — the engine for the small stations: every one of them a room of its own, a building of its own and a way in.
   The model is the inside of the cooling tower: one total space, one light, one person, much emptiness, exact edges.
   A place is a few lines of geometry (rrsites_*.js) made with the kit below. The mesh is built once and drawn by WebGL, so a phone
   draws thousands of planes at the price of a picture; the sound moves it in the shader. People (rrcast) and words come on top.

     RRSites.add('fresh/walkway', { ink: ['#5b6a86', '#7d8798', '#e6f0ff'], out: ['tube', …], in: k => { …; return { cam, light } } })
     const s = new RRSites(); s.draw(ctx, id, { W, H, t, spec, b, move, out }, stops)      out: null inside, 0 … 1 on the way to the door

   ink: the main stuff, the second, the third (T, K, X). C is the colour of the ring, F the ink of the page. */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, S = Math.sin, K = Math.cos, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = v => { v = clamp(v); return v * v * (3 - 2 * v) };
  const PAL = { T: 0, K: 1, X: 2, C: 3, F: 4, O: 5 }, PLACE = {}, N = 14;
  /* a material: which ink, how light the stuff is, how much it shines by itself, which band of the sound it follows (-1: none), a: how it moves */
  const m = (p, l = .6, e = 0, b = -1, a) => ({ p: PAL[p], l, e, b, a });
  /* how things move, all in the shader: water, sway (a pendulum), level (as tall as its band), turn (round a post), rise, wheel, run (along z), pass (along x) */
  const go = { water: a => [1, a, 0, 0], sway: (y, a = .05, ph = 0) => [2, y, a, ph], level: (y, a = 1) => [3, y, a, 0], turn: (x, z, v) => [4, x, z, v], rise: (h, v) => [5, h, v, 0], wheel: (x, y, v) => [6, x, y, v], run: (len, z0, v) => [7, len, z0, v], pass: (len, x0, v) => [8, len, x0, v] };

  function Kit(seed) { this.f = []; this.air = []; this.l = []; this.o = [0, 0, 0, 1, 0]; this.s = seed || 7; this.glows = []; this.words = [] }
  Kit.prototype = {
    m, go, rnd() { this.s = (this.s * 16807) % 2147483647; return (this.s - 1) / 2147483646 },
    at(x, y, z, r, f) { const o = this.o, c = K(r || 0), s = S(r || 0), p = this.w([x, y, z]); this.o = [p[0], p[1], p[2], o[3] * c - o[4] * s, o[4] * c + o[3] * s]; f(this); this.o = o },
    w(p) { const o = this.o; return [o[0] + p[0] * o[3] + p[2] * o[4], o[1] + p[1], o[2] - p[0] * o[4] + p[2] * o[3]] },
    tri(a, b, c, M, to) { a = this.w(a); b = this.w(b); c = this.w(c); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const d = Math.hypot(...n) || 1; n = n.map(q => q / d); const A = M.a || [0, 0, 0, 0], B = to || this.f; for (const p of [a, b, c]) B.push(p[0], p[1], p[2], n[0], n[1], n[2], M.p, M.l, M.e, M.b, A[0], A[1], A[2], A[3]) },
    quad(a, b, c, d, M, to) { this.tri(a, b, c, M, to); this.tri(a, c, d, M, to) },
    line(P, a = .3, b = -1, c) { for (let i = 0; i + 1 < P.length; i++) for (const p of [P[i], P[i + 1]]) { const q = this.w(p); this.l.push(q[0], q[1], q[2], 0, 0, 0, c ? PAL[c] : 4, a, 1, b, 0, 0, 0, 0) } },
    /* any surface: f(u, v) is a point, u, v 0 … 1; M may be a function of (u, v) too */
    surf(f, nu, nv, M, to) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = typeof M === 'function' ? M(i / nu, j / nv, i, j) : M; if (q) this.quad(f(i / nu, j / nv), f((i + 1) / nu, j / nv), f((i + 1) / nu, (j + 1) / nv), f(i / nu, (j + 1) / nv), q, to) } },
    /* x, z the middle, y the foot */
    box(x, y, z, w, h, d, M) { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, q = (...p) => this.quad(...p, M); q([a, y, c], [b, y, c], [b, t, c], [a, t, c]); q([a, y, e], [b, y, e], [b, t, e], [a, t, e]); q([a, y, c], [a, y, e], [a, t, e], [a, t, c]); q([b, y, c], [b, y, e], [b, t, e], [b, t, c]); q([a, t, c], [b, t, c], [b, t, e], [a, t, e]); q([a, y, c], [b, y, c], [b, y, e], [a, y, e]) },
    edge(x, y, z, w, h, d, a = .35) { const p = (i, j, k) => [x + (i - .5) * w, y + j * h, z + (k - .5) * d]; for (const j of [0, 1]) this.line([p(0, j, 0), p(1, j, 0), p(1, j, 1), p(0, j, 1), p(0, j, 0)], a); for (const [i, k] of [[0, 0], [1, 0], [1, 1], [0, 1]]) this.line([p(i, 0, k), p(i, 1, k)], a) },
    /* turned on a wheel round the post x, z: prof [[radius, height] …] */
    lathe(x, z, prof, M, n = 40, a0 = 0, a1 = TAU, ln = 0) { this.surf((u, v) => { const q = v * (prof.length - 1), i = Math.round(q), a = mix(a0, a1, u); return [x + S(a) * prof[i][0], prof[i][1], z + K(a) * prof[i][0]] }, n, prof.length - 1, M); if (ln) prof.forEach(([r, y]) => this.hoop(x, y, z, r, ln)) },
    hoop(x, y, z, r, a = .3, b = -1, c, ax = 'y', n = 56) { const P = []; for (let i = 0; i <= n; i++) { const q = i / n * TAU, p = S(q) * r, s = K(q) * r; P.push(ax === 'y' ? [x + p, y, z + s] : ax === 'z' ? [x + p, y + s, z] : [x, y + p, z + s]) } this.line(P, a, b, c) },
    ring(x, y, z, R, r, M, ax = 'y', n = 40, e = 6) { this.surf((u, v) => { const a = u * TAU, b = v * TAU, q = R + K(b) * r, h = S(b) * r; return ax === 'y' ? [x + S(a) * q, y + h, z + K(a) * q] : ax === 'z' ? [x + S(a) * q, y + K(a) * q, z + h] : [x + h, y + S(a) * q, z + K(a) * q] }, n, e, M) },
    disc(x, y, z, r, M, ax = 'y', r0 = 0, n = 40) { this.surf((u, v) => { const a = u * TAU, q = mix(r0, r, v), p = S(a) * q, s = K(a) * q; return ax === 'y' ? [x + p, y, z + s] : ax === 'z' ? [x + p, y + s, z] : [x, y + p, z + s] }, n, 1, M) },
    ball(x, y, z, r, M, n = 20, cut = 1) { this.surf((u, v) => { const a = u * TAU, b = v * Math.PI * cut; return [x + S(a) * S(b) * r, y + K(b) * r, z + K(a) * S(b) * r] }, n, Math.ceil(n * .5 * cut), M) },
    rod(a, b, r, M, n = 6) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map(v => v / L), u = Math.abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let p = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]]; const l = Math.hypot(...p); p = p.map(v => v / l); const q = [e[1] * p[2] - e[2] * p[1], e[2] * p[0] - e[0] * p[2], e[0] * p[1] - e[1] * p[0]]; this.surf((i, j) => { const c = K(i * TAU) * r, s = S(i * TAU) * r; return [0, 1, 2].map(k => a[k] + d[k] * j + p[k] * c + q[k] * s) }, n, 1, M) },
    pipe(P, r, M, n = 6) { for (let i = 0; i + 1 < P.length; i++) this.rod(P[i], P[i + 1], r, M, n) },
    /* a cross-section [[x, y] …] pulled along z: any corridor, vault, trench */
    pull(P, z0, z1, M, nz = 12, ln = 0) { this.surf((u, v) => { const p = P[Math.round(u * (P.length - 1))]; return [p[0], p[1], mix(z0, z1, v)] }, P.length - 1, nz, M); if (ln) for (let j = 0; j <= nz; j++) this.line(P.map(p => [p[0], p[1], mix(z0, z1, j / nz)]), ln) },
    arch(w, h, r = w, n = 20) { const P = [[-w, 0], [-w, h * .5], [-w, h]]; for (let i = 1; i < n; i++) { const a = Math.PI * i / n; P.push([-K(a) * w, h + S(a) * r]) } P.push([w, h], [w, h * .5], [w, 0]); return P },
    /* a plain room, its walls cut into panels so that the light can fall off along them */
    room(w, h, z0, z1, W, Fl, Ce, n = 14) { const x = w / 2; if (W) for (const s of [-x, x]) this.surf((u, v) => [s, v * h, mix(z0, z1, u)], n, 6, W); if (Fl) this.surf((u, v) => [mix(-x, x, u), 0, mix(z0, z1, v)], 8, n, Fl); if (Ce) this.surf((u, v) => [mix(-x, x, u), h, mix(z0, z1, v)], 8, n, Ce); if (W) this.surf((u, v) => [mix(-x, x, u), v * h, z1], 10, 6, W) },
    floor(M, r = 40, n = 20, y = 0, z = 0) { this.surf((u, v) => [mix(-r, r, u), y, z + mix(-r, r, v)], n, n, M) },
    stairs(x, y, z, w, n, h, d, M) { for (let i = 0; i < n; i++) { this.quad([x - w / 2, y + i * h, z + i * d], [x + w / 2, y + i * h, z + i * d], [x + w / 2, y + (i + 1) * h, z + i * d], [x - w / 2, y + (i + 1) * h, z + i * d], M); const L = Object.assign({}, M, { l: M.l * 1.25 }); this.quad([x - w / 2, y + (i + 1) * h, z + i * d], [x + w / 2, y + (i + 1) * h, z + i * d], [x + w / 2, y + (i + 1) * h, z + (i + 1) * d], [x - w / 2, y + (i + 1) * h, z + (i + 1) * d], L) } },
    water(x0, x1, z0, z1, y, amp, M, n = 40) { const q = Object.assign({}, M, { a: [1, amp, 1, 0] }); this.surf((u, v) => [mix(x0, x1, u), y, mix(z0, z1, v)], Math.round(n * .7), n, q); for (let i = 1; i < n; i++) { const P = [], z = mix(z0, z1, i / n); for (let j = 0; j <= 40; j++) P.push([mix(x0, x1, j / 40), y + .01, z]); const s = this.l.length; this.line(P, .16, i % 16, 'F'); for (let j = s; j < this.l.length; j += N) { this.l[j + 10] = 1; this.l[j + 11] = amp; this.l[j + 12] = 1 } } },
    /* light you can see: a cone of it in the air */
    beam(a, r0, b, r1, al = .12, M, n = 20) { const q = Object.assign({}, M || m('X', 1, 1), { l: al }); this.surf((u, v) => { const s = u * TAU, r = mix(r0, r1, v), d = Math.abs(a[1] - b[1]) > Math.abs(a[2] - b[2]); return d ? [mix(a[0], b[0], v) + S(s) * r, mix(a[1], b[1], v), mix(a[2], b[2], v) + K(s) * r] : [mix(a[0], b[0], v) + S(s) * r, mix(a[1], b[1], v) + K(s) * r, mix(a[2], b[2], v)] }, n, 4, (u, v) => Object.assign({}, q, { l: al * (1 - v) }), this.air) },
    pane(a, b, c, d, al = .15, M) { this.quad(a, b, c, d, Object.assign({}, M || m('F', 1, 1), { l: al }), this.air) },
    glow(x, y, z, r, a = .5, c = 'C', b = -1) { this.glows.push([this.w([x, y, z]), r, a, c, b]) },
    word(s, x, y, z, h, c = 'F', a = 1) { this.words.push([s, this.w([x, y, z]), h, c, a]) },
    lamp(x, y, z, r = .12, c = 'X', b = -1, g = 6) { this.ball(x, y, z, r, m(c, 1, 1, b), 10); this.glow(x, y, z, r * g, .5, c, b) },
    seat(x, z, n = 4, M, r = 0) { this.at(x, 0, z, r, () => { for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * .62; this.box(X, .4, 0, .52, .07, .5, M); this.quad([X - .26, .47, .24], [X + .26, .47, .24], [X + .26, .95, .36], [X - .26, .95, .36], M) } this.box(0, .3, 0, n * .62, .06, .08, m('F', .5)); for (const s of [-1, 1]) this.box(s * n * .26, 0, 0, .06, .32, .4, m('F', .4)) }) }
  };

  /* ---------- the picture. v24: the walls stand still. Nothing is torn, grained or shaken any more: the sound works in the light and in the few things
     that are made to move. What comes close to the eye melts in one soft step. People, lamps, words and sky are in the same picture as the room, so a
     pillar hides whoever stands behind it. And at your back stands a ring: through it you see, and walk into, a place of another station ---------- */
  const VS = `precision highp float;attribute vec3 p,n;attribute vec4 q,a;uniform vec3 cam;uniform vec4 rot,prj;uniform float s[16],t;uniform vec4 mir;varying float wet;varying vec4 q1;varying vec3 w,nn,ey;varying float lv,dp;
void main(){vec3 o=p;float b=q.w<0.?0.:s[int(clamp(q.w,0.,15.)+.5)];lv=q.w<0.?-1.:b;wet=0.;
if(a.x>.5){if(a.x<1.5){wet=a.z;float r=length(o.xz-cam.xz);o.y+=a.y*(sin(o.x*.7+t*.8+o.z*.5)*.45+sin(o.z*1.1-t*.6)*.4)/(1.+r*.06);}
else if(a.x<2.5){float d=(a.y-o.y);o.x+=sin(t*.9+a.w)*a.z*d*(.6+.7*s[1]);o.z+=cos(t*.7+a.w)*a.z*.5*d;}
else if(a.x<3.5)o.y=a.y+(o.y-a.y)*(.3+.7*b*a.z);
else if(a.x<4.5){float c=cos(t*a.w),e=sin(t*a.w);vec2 d=o.xz-a.yz;o.xz=a.yz+vec2(d.x*c+d.y*e,-d.x*e+d.y*c);}
else if(a.x<5.5)o.y=mod(o.y+t*a.z,a.y);
else if(a.x<6.5){float c=cos(t*a.w),e=sin(t*a.w);vec2 d=o.xy-a.yz;o.xy=a.yz+vec2(d.x*c+d.y*e,-d.x*e+d.y*c);}
else if(a.x<7.5)o.z+=mod(a.z+t*a.w,a.y);
else o.x+=mod(a.z+t*a.w,a.y);}
vec3 cm=cam,e3=o;if(mir.x>.5){e3.x=-o.x;e3.z=mir.w-o.z;cm.x=-cam.x;cm.z=mir.w-cam.z;}vec3 d=e3-cam;ey=cm-o;vec3 v=vec3(d.x*rot.x-d.z*rot.y,0.,d.x*rot.y+d.z*rot.x);v=vec3(v.x,d.y*rot.z-v.z*rot.w,d.y*rot.w+v.z*rot.z);
nn=dot(n,cm-o)<0.?-n:n;w=o;q1=q;dp=v.z;gl_Position=vec4(v.x*prj.x+prj.z*v.z,v.y*prj.y+prj.w*v.z,(v.z*1.0008-.1),v.z);}`;
  const FS = `precision highp float;varying vec4 q1;varying vec3 w,nn,ey;varying float lv,dp,wet;uniform vec4 wave,mir;uniform vec3 pal[6],bg,hazy;uniform vec4 L1,L2;uniform vec4 set;uniform float air,one,nigh,t;
vec3 N;float li(vec4 L){vec3 d=L.xyz-w;float r=length(d);return max(0.,dot(N,d/max(r,.01))*.8+.24)*abs(L.w)*1.7/(1.+pow(r/set.z,1.7));}
float gr(){return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;}
void main(){if(mir.y>.5&&w.z<mir.z)discard;float far=length(ey);float nd=w.y>.35?smoothstep(.3,1.5,far):smoothstep(.3,1.1,far);
if(air<.5){if(nigh>.5&&nigh<1.5&&nd<.995)discard;if(nigh>1.5&&(nd>=.995||nd<.004))discard;}
int i=int(q1.x+.5);vec3 c=i==0?pal[0]:i==1?pal[1]:i==2?pal[2]:i==3?pal[3]:i==4?pal[4]:pal[5];float g=lv<0.?1.:.42+lv*.8;float fog=exp(-dp*set.y);
if(air>.5){float al=q1.y*g*nd;if(air>1.5){al*=(wet>.5?.35:1.)*exp(-max(0.,dp-5.)*.05);gl_FragColor=vec4(c*al*fog,al*fog);return;}gl_FragColor=vec4(c*al,set.w>.5?al:al*.15);return;}
N=normalize(nn);vec3 V=normalize(ey);float wt=step(.5,wet);if(wt>.5){float k=1./(1.+dp*.16);vec2 p=w.xz;N=normalize(vec3((sin(p.x*1.7+t*.9+p.y*.6)+.6*sin(p.x*3.9-t*1.1+p.y*2.3))*.09*k,1.,(cos(p.y*2.1-t*.8+p.x*.4)+.6*sin(p.y*4.7+t*1.3-p.x*1.9))*.09*k));}
float up=N.y*.5+.5,lamb=set.x*mix(.78,1.18,up)+li(L1)+li(L2),l=mix(q1.y*lamb,q1.y*g,q1.z);
float fr=pow(1.-clamp(dot(N,V),0.,1.),4.),flat_=step(.92,N.y)*step(w.y,.2);l+=(1.-q1.z)*(flat_*fr*.16+wt*fr*.34);
if(wt>.5){vec3 R=reflect(-V,N);l+=pow(max(0.,dot(R,normalize(L1.xyz-w))),90.)*.8*L1.w+pow(max(0.,dot(R,normalize(L2.xyz-w))),90.)*.5*abs(L2.w);}
l*=mix(1.,mix(.8,1.,smoothstep(0.,.9,w.y)),(1.-q1.z)*(1.-flat_));l*=1.+.12*wave.z;l=clamp(l,0.,1.3);vec3 o;
if(set.w<.5){vec3 z=mix(bg,mix(c,pal[4],clamp(l-.8,0.,.35)+(q1.z*.25)),min(1.,l*1.12));o=mix(hazy,z,mix(fog,1.,q1.z*.4));}
else{float k=q1.z>.5?.12+.75*(1.-g*.5)*step(.0,lv)+(i==3||i==5?.8:.0):(1.-clamp(l*.9,0.,1.))*.72+.2;vec3 z=mix(bg,mix(c,pal[4],q1.z>.5?0.:.5*k*k+.06),clamp(k,0.,1.));o=mix(hazy,z,fog);}
o+=gr()/170.;if(nigh>1.5)gl_FragColor=vec4(o*nd,nd);else gl_FragColor=vec4(o,1.);}`;
  /* everything that is a picture on a card: people (0), shadows (1), light (2), words (3), a moon (4), the sky (5), the opening of the ring (6) */
  const VQ = `precision highp float;attribute vec4 p;attribute vec4 u;attribute vec4 c;uniform vec4 prj;varying vec4 v;varying vec4 k;void main(){v=u;k=c;if(u.w>4.5&&u.w<5.5){gl_Position=vec4(p.xy,.99999,1.);return;}float d=max(.02,p.z-p.w);gl_Position=vec4(p.x*prj.x+prj.z*p.z,p.y*prj.y+prj.w*p.z,(d*1.0008-.1)/d*p.z,p.z);}`;
  const FQ = `precision highp float;varying vec4 v;varying vec4 k;uniform sampler2D T;uniform vec4 sk[6];uniform vec4 hz;uniform vec3 bg;float gr(){return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;}
void main(){float m=v.w;if(m<.5){vec4 c=texture2D(T,v.xy);float a=c.a;c.rgb*=k.a>1.?1.:1.;c.rgb=mix(c.rgb,k.rgb*a,v.z);c*=k.a;gl_FragColor=c;return;}
if(m<1.5){float r=length(v.xy);gl_FragColor=vec4(0.,0.,0.,k.a*pow(max(0.,1.-r),1.6));return;}
if(m<2.5){float r=length(v.xy),a=max(0.,1.-r);a=a*a*(.45+.55*a);a=k.a*a+gr()/200.*step(r,.98);a=max(0.,a);gl_FragColor=vec4(k.rgb*a,a*v.z);return;}
if(m<3.5){float a=texture2D(T,v.xy).a*k.a;gl_FragColor=vec4(k.rgb*a,a);return;}
if(m<4.5){float r=length(v.xy),a=(1.-smoothstep(1.-v.z,1.,r))*k.a;gl_FragColor=vec4(k.rgb*a,a);return;}
if(m<5.5){float y=clamp(1.-(gl_FragCoord.y-hz.x)/hz.y,0.,1.);vec3 c=sk[0].rgb;for(int i=1;i<6;i++)c=mix(c,sk[i].rgb,smoothstep(0.,1.,clamp((y-sk[i-1].a)/max(.001,sk[i].a-sk[i-1].a),0.,1.)));gl_FragColor=vec4(c+gr()/170.,1.);return;}
gl_FragColor=vec4(0.);}`;
  function GLs() {
    const c = this.c = document.createElement('canvas'), g = this.g = c.getContext('webgl', { antialias: true, alpha: false, stencil: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl');
    const make = (vs, fs, at, un) => { const P = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(P, h) } at.forEach((n, i) => g.bindAttribLocation(P, i, n)); g.linkProgram(P); const U = {}; un.forEach(n => U[n] = g.getUniformLocation(P, n)); return [P, U] };
    [this.P, this.U] = make(VS, FS, ['p', 'n', 'q', 'a'], ['cam', 'rot', 'prj', 's', 't', 'pal', 'bg', 'hazy', 'L1', 'L2', 'set', 'air', 'wave', 'mir', 'nigh']); [this.Q, this.V] = make(VQ, FQ, ['p', 'u', 'c'], ['prj', 'T', 'sk', 'hz', 'bg']);
    this.qb = g.createBuffer(); this.men = this.pic(); g.enable(g.DEPTH_TEST); c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true });
  }
  GLs.prototype.pic = function () { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) g.texParameteri(g.TEXTURE_2D, g['TEXTURE_' + k], g[v]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, null); return t };
  const rgb = c => { const q = String(c).match(/\d+(\.\d+)?/g); if (c[0] === '#') { const h = c.length === 4 ? '#' + [...c.slice(1)].map(v => v + v).join('') : c; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) } if (/^hsl/.test(c)) { const [h, s, l] = [q[0] / 360, q[1] / 100, q[2] / 100], a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }; return [f(0), f(8), f(4)] } return q.slice(0, 3).map(v => v / 255) };

  /* v25: a person has more than one thing to do here. They stand, do what one does in this place, dance, and go over from one to the next in a second;
     every movement is asked for at its own clock, so the one that ends goes on while the next begins */
  const deed = (c, B, D, who, a, n, t, i, k) => { const d = B.DO[a]; if (!(d && d.clip) && !D[a]) a = d ? 'stroll' : 'wait'; const w = d && d.clip || (D[a] ? a : 'wait'), kind = d && d.sync ? 'd' : n.path ? 'w' : 'i', T = c.clock(k, D[w] ? w : 'wait', kind), one = D[w] && (D[w].b2 || D[w].beat) || .5, ct = kind === 'd' ? T + i % 7 * one : T + i * 3.1, o = c.act(who, a, ct, t, null, null, { t: ct, b: c.bb * (c.pace(k) < .62 || c.bp > 1.9 ? .5 : 1) + (kind === 'd' ? 0 : i % 4) }); return o };
  function life(c, B, D, who, clip, n, t, i, k) {
    const L = n.acts; let o; if (L && L.length > 1) { const S0 = 11 + i % 5 * 1.9, x = t / S0 + i * .37, j = Math.floor(x), u = (x - j) * S0 / 1.8; o = deed(c, B, D, who, L[j % L.length], n, t, i, k); if (u < 1) { const f = deed(c, B, D, who, L[(j + L.length - 1) % L.length], n, t, i, k), e = u * u * (3 - 2 * u), a = f.nod || [0], b = o.nod || [0]; o.from = f.clip; o.t0 = f.t; o.u = u; o.h0 = f.hands; o.lie0 = f.lie || 0; o.nod = [a[0] * (1 - e) + b[0] * e]; if (f.with !== o.with) { const q = u < .5 ? f : o; o.with = q.with; o.just = q.just } } } else o = deed(c, B, D, who, clip, n, t, i, k);
    if (n.pin && !o.pin) o.pin = n.pin; if (n.pin === 'seat') o.pin = 'seat'; return o;
  }
  /* what somebody in a room does: a word of RRBand.DO, a movement, or an instrument; all of it in time with the track */
  function doing(st, who, clip, n, t, i, k) {
    const c = st.o.crowd, B = G.RRBand, known = c.cast.D.clips; if (!n.kind && c.clock) return life(c, B, known, who, clip, n, t, i, k); const act = n.kind ? 'play:' + (B.PLAY[n.kind] ? n.kind : 'violao') : (B.DO[clip] && B.DO[clip].clip) || known[clip] ? clip : B.DO[clip] ? 'stroll' : 'wait', o = c.act(who, act, t * (n.v || 1) + i * 3, t, act === 'stroll' && clip !== act ? clip : null), q = Object.assign({}, n); delete q.kind; delete q.v; delete q.path; if (o.pin) delete q.pin;
    return Object.assign(o, q);
  }
  /* fine: how much of the full resolution is drawn. It steps down where frames take too long (no graphics card), never up again */
  function RRSites() { this.kept = new Map(); this.fine = 1; this.ms = 0; this.n = 0; this.sp = new Float32Array(16); this.aside = new Map() }
  RRSites.add = (id, o) => { PLACE[id] = o }; RRSites.has = id => !!PLACE[id]; RRSites.PLACE = PLACE; RRSites.Kit = Kit; RRSites.HOW = {}; RRSites.LAND = {};
  const seamOf = o => { const A = o.cam || {}, z = A.z || 0; return o.seam != null ? o.seam : Math.min(z, o.to && o.to.z != null ? o.to.z : z) - .9 };
  /* ---------- the ring at your back: the sign of the city, as large as a door. A closed place gets a wall there in its own stuff, from side to side and up
     to the roof, with a round opening; a place under the sky gets the ring alone. All rings are of one size, so any place can stand behind any other ---------- */
  const RING = { r: 1.45, y: 1.22 };
  /* z: how far before the seam it stands; open: no wall, although there is a roof; ink: the name over a light wall */
  const HOOP = { 'tube/croft': { z: 1.3, open: 1 }, 'clock/reading': { z: .75, open: 1 }, 'cellar/cooling': { z: 1.9, open: 1 }, 'global/cairo': { ink: 'K' }, 'global/tropic': { ink: 'K' }, 'global/calypso': { ink: 'K' }, 'club/laundry': { ink: 'K' }, 'clock/cell': { ink: 'K' }, 'tube/boathouse': { open: 1 } };
  RRSites.gate = (k, id, z, B, o) => {
    const { r, y } = RING, f = k.f, E = .014, near = { x: 0, a: 0, b: 2.6 }, mats = {}; for (let i = 0; i < f.length; i += N) { const X = Math.abs(f[i]), Y = f[i + 1], Z = f[i + 2]; if (Z < z - 1.5 || Z > z + 4) continue; if (Y > .4 && Y < 3) near.x = Math.max(near.x, X); near.b = Math.max(near.b, Y); near.a = Math.min(near.a, Y); if (Math.abs(f[i + 3]) > .8 && Y > .4 && f[i + 8] < .1 && X > 1.5) { const q = [f[i + 6], f[i + 7]].join(); mats[q] = (mats[q] || 0) + 1 } }
    k.o = [0, 0, 0, 1, 0]; const best = Object.entries(mats).sort((p, q) => q[1] - p[1])[0], q = best ? best[0].split(',').map(Number) : [0, .55], W = { p: q[0], l: clamp(q[1], .3, .75), e: 0, b: -1 }, H = HOOP[id] || {}, open = o.sky || H.open, hole = a => [S(a) * (r + .02), Math.max(near.a - .3, y + K(a) * (r + .02))];
    if (!open) { const x = Math.max(near.x, near.x ? 0 : B.x, 3) + .05, top = Math.max(near.b, y + r + .5) + .05, low = near.a - .3, A = []; for (let i = 0; i < 96; i++) A.push(i / 96 * TAU); for (const [X, Y] of [[x, top], [x, low], [-x, low], [-x, top]]) A.push((Math.atan2(X, Y - y) + TAU) % TAU); A.sort((p, q) => p - q); A.push(TAU);
      const far = a => { const s = S(a), c = K(a), t = Math.min(s ? x / Math.abs(s) : 1e9, c > 0 ? (top - y) / c : c < 0 ? (y - low) / -c : 1e9); return [s * t, y + c * t] };
      for (let i = 0; i + 1 < A.length; i++) { if (A[i + 1] - A[i] < 1e-6) continue; const a = hole(A[i]), b = hole(A[i + 1]), c = far(A[i + 1]), d = far(A[i]); k.quad([...a, z + E], [...b, z + E], [...c, z + E], [...d, z + E], W) }
      k.ring(0, y, z + .02, r + .16, .035, k.m('F', .5), 'z', 72, 6) }
    k.ring(0, y, z + .02, r + .03, open ? .1 : .075, k.m('O', 1, 1), 'z', 72, 8); if (open) { k.ring(0, y, z, r + .2, .09, k.m('K', .45), 'z', 72, 8) }
    k.glow(0, y, z + .3, r * 1.9, .16, 'O', -1); k.glow(0, .05, z + .9, 1.6, .14, 'O', -1); k.word('@@', 0, y + r + (open ? .42 : .2), z + .14, .16, H.ink || 'F', .9); const w = k.words[k.words.length - 1]; w[5] = z + .1; w[6] = 3; w[7] = 1; return { r, y };
  };
  RRSites.prototype.mesh = function (key, make) {
    const Q = this.kept, g = this.gl.g; let M = Q.get(key); if (M) { if (Q.size > 5) { Q.delete(key); Q.set(key, M) } return M } let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 1e6; const k = new Kit(h + 11), o = make(k) || {}; M = { o, k, n: [] };
    { const zs = []; let x = 0, a = 1e9, b = -1e9; for (let i = 0; i < k.f.length; i += N) if (k.f[i + 1] > .4 && k.f[i + 1] < 2.6) { x = Math.max(x, Math.abs(k.f[i])); a = Math.min(a, k.f[i + 2]); b = Math.max(b, k.f[i + 2]); zs.push(k.f[i + 2]) } zs.sort((p, q) => p - q); M.box = b > a ? { x, a, b, mid: zs[zs.length >> 1] } : { x: 12, a: -4, b: 24, mid: 9 }; if (o.wide) M.box.x = o.wide }
    if (key.slice(-1) !== '>') { let z = seamOf(o), lo = 1e9; for (let i = 2; i < k.f.length; i += N) lo = Math.min(lo, k.f[i]); if (lo > z) z = lo + .04; z += (HOOP[key] || {}).z || 0; o.seam = z; M.ring = RRSites.gate(k, key, z, M.box, o); if (RRSites.around) RRSites.around(k, key, z, M.box, o);
      if (G.RRTicket && G.RRFolk) G.RRTicket.poster(k, key, M.box, z, G.RRFolk.FLOOR[key]); const E = G.RRSettle && G.RRSettle.ground(k.f, N, 0, z + 2.2); M.ground = E; if (G.RRThings) G.RRThings(k, key, M.box, z, E, o); if (G.RRFolk && G.RRFolk.cast) o.men = G.RRFolk.cast(key, o.men || [], M.box, z, E) } if (G.RRSettle) G.RRSettle.lay(k.f, N);   /* how far its walls and things stand, at the height of the eyes */
    [k.f, k.air, k.l].forEach((a, i) => { M.n[i] = a.length / N; M['b' + i] = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, M['b' + i]); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.STATIC_DRAW) }); k.f = k.air = k.l = null; Q.set(key, M); if (Q.size > 6) { const [a, b] = Q.entries().next().value; [0, 1, 2].forEach(i => g.deleteBuffer(b['b' + i])); if (b.wt) g.deleteTexture(b.wt); Q.delete(a) } return M;
  };
  /* can this machine draw them at all? asked once */
  let can = null; RRSites.able = () => { if (can == null) try { const g = document.createElement('canvas').getContext('webgl'); can = !!g; const l = g && g.getExtension('WEBGL_lose_context'); if (l) l.loseContext() } catch (e) { can = false } return can };
  /* the words of a room, once, on one sheet: string → [u0, v0, u1, v1, width in heights] */
  RRSites.prototype.sheet = function (M, name, there) {
    if (M.wt && M.wn === name + there) return M.at; const g = this.gl.g, L = [...new Set(M.k.words.map(w => w[0] === '@' ? name : w[0] === '@@' ? there : w[0]))].filter(Boolean), c = document.createElement('canvas'), x = c.getContext('2d'), W = 1024, HH = 72, at = {}; const put = go => { let X = 0, Y = 0; x.font = '600 52px Geologica, "Roboto Flex", Arial, sans-serif'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; for (const s of L) { const z = Math.min(1, (W - 20) / (x.measureText(s).width + 12)), w = Math.ceil((x.measureText(s).width + 12) * z); if (X + w > W) { X = 0; Y += HH } if (go) { x.save(); x.translate(X + 6, Y + HH / 2); x.scale(z, z); x.fillText(s, 0, 0); x.restore() } at[s] = [X, Y, X + w, Y + HH, (w - 12 * z) / 52, w / 52 / z]; X += w } return Y + HH }; c.width = W; c.height = Math.max(HH, put(false)); put(true);
    for (const s in at) { const a = at[s]; at[s] = [a[0] / W, a[1] / c.height, a[2] / W, a[3] / c.height, a[5]] } if (!M.wt) M.wt = this.gl.pic(); g.bindTexture(g.TEXTURE_2D, M.wt); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); M.wn = name + there; return M.at = at;
  };
  const Z4 = [0, 0, 0, 0];
  /* v26: every visit is a little different. A visit gets its own number; from it come the way the camera goes and where people stand */
  const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  RRSites.prototype.seed = function (id, here) { const V = this.vis || (this.vis = { cur: null, s: new Map() }); if (here && id !== V.cur) { V.cur = id; V.s.set(id, Math.random() * 1e9 | 0) } let n = V.s.get(id); if (n == null) V.s.set(id, n = Math.random() * 1e9 | 0); return n };
  /* the pass: the same start as always, so that the way in stays whole, then one of five: straight, a curve to the left or to the right that keeps
     the middle in view, at knee height looking up, or from above looking down. All of it comes on slowly with the walk itself */
  const PASSES = [0, 0, 1, 0, 2], pass = (cam, n, u, A) => { const v = PASSES[n % PASSES.length], w = soft(u), b = Math.sin(u * Math.PI); if (v === 1 || v === 2) { const sd = v === 1 ? -1 : 1, r = .3; cam.x += sd * b * r * K(cam.yaw); cam.z -= sd * b * r * S(cam.yaw); cam.yaw += sd * b * .05 } else if (v === 3) { cam.y = Math.max(.72, cam.y - .62 * w); cam.pitch += .07 * w } else if (v === 4) { cam.y += .55 * w; cam.pitch -= .08 * w } };
  /* where people stand this time: those who can stand anywhere change places among themselves, turn a little, and some are not here at all */
  const FIXED = /sleep|read|sit|lie|bench|desk|play|drum|piano|dj|bar|seat|swim|fish|row/i;
  RRSites.prototype.plan = function (r, men) { if (!RRSites.SHUFFLE) return []; const P = this.plans || (this.plans = new Map()), n = this.seed(r.id), k = r.id + ':' + n; let p = P.get(k); if (p) return p; if (P.size > 60) P.clear(); p = []; P.set(k, p); const R = rng(n), free = [];
    men.forEach(([who, clip, X, Z, face, y, tall, q], i) => { if (q && (q.path || q.pin || q.kind)) return; if ((y || 0) > .05 || FIXED.test(clip || '')) return; free.push({ i, X, Z, face: face || 0 }) });
    if (free.length < 2) return p; const to = free.map(f => f); for (let i = to.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [to[i], to[j]] = [to[j], to[i]] }
    const gone = free.length >= 4 ? Math.floor(R() * free.length * .3) : 0; free.forEach((f, j) => { const t = to[j]; p[f.i] = { X: t.X + (R() - .5) * .7, Z: t.Z + (R() - .5) * .7, face: t.face + (R() - .5) * .9, skip: j < gone && R() < .8 } }); return p };
  /* e.out: null when you are inside; 0 … 1 while you walk up to the door */
  RRSites.prototype.draw = function (x, id, e, st) {
    const D = PLACE[id]; if (!D) return false; if (!this.gl || this.gl.dead) { if (this.no) return false; try { this.gl = new GLs(); this.kept.clear() } catch (er) { this.no = true; return false } }
    const at = id.split('/')[0], ext = e.out != null && !!D.out, key = id + (ext ? '>' : ''), g = this.gl.g, U = this.gl.U, c = this.gl.c, M = this.mesh(key, ext ? k => RRSites.outside(k, id, D) : D.in), o = M.o, port = e.H > e.W, W = e.W, H = e.H;
    const bg = rgb(st.o.bg), fg = rgb(st.o.fg), lit = bg[0] + bg[1] + bg[2] > 1.5, one = st.o.col('club') === st.o.col('fresh') && !st.o.many, gr = v => { const l = v[0] * .3 + v[1] * .59 + v[2] * .11; return fg.map((f, i) => mix(bg[i], f, .25 + .75 * l)) }, inks = q => { const i = (PLACE[q].ink || ['#808080', '#808080', '#d0c8b8']).map(rgb); return [...(one ? i.map(gr) : i), rgb(st.o.col(q.split('/')[0])), fg, fg] };
    /* the camera walks a little: from a to b while move goes 0 … 1 */
    const A = o.cam || {}, B = o.to || {}, LK = G.RRLook || { yaw: 0, pitch: 0, x: 0, z: 0 }, u = ext ? soft(e.out) : e.move || 0, cam = {}; for (const q of ['x', 'y', 'z', 'yaw', 'pitch']) { const a = A[q] == null ? (q === 'y' ? 1.6 : 0) : A[q]; cam[q] = mix(a, B[q] == null ? a : B[q], u) } if (!ext) { cam.x += LK.x || 0; cam.z += LK.z || 0 } if (!ext && !LK.abs) pass(cam, this.seed(id, true), u, A); cam.yaw += LK.yaw + .015 * S(e.t * .17); cam.pitch = cam.pitch * Math.max(0, K(LK.yaw)) + LK.pitch; if (!ext && LK.abs) Object.assign(cam, LK.abs); cam.y += .012 * S(e.t * .6);
    LK.room = q => { if (!PLACE[q] || !PLACE[q].in) return null; const M = this.mesh(q, PLACE[q].in), o = M.o, A = o.cam || {}, B = o.to || {}; return { seam: seamOf(o), ring: M.ring, ground: M.ground, box: M.box, y: A.y == null ? 1.6 : A.y, y1: B.y == null ? A.y == null ? 1.6 : A.y : B.y, pitch: A.pitch || 0 } };
    const seam = seamOf(o), oid = !ext && LK.other && LK.other !== id && PLACE[LK.other] && PLACE[LK.other].in && LK.other, M2 = oid ? this.mesh(oid, PLACE[oid].in) : null, s2 = M2 ? seamOf(M2.o) : 0, sum = seam + s2;
    const wide = A.wide || .62; cam.f = port ? Math.max(W * wide * 1.45, H * .36) : Math.min(W * wide, H * (A.tall || 1.15)); cam.hy = A.hy || .5; LK.f = cam.f; if (!ext) { LK.cam = cam; LK.camOf = id }
    const m2 = x.getTransform(), d = Math.min(2, Math.hypot(m2.a, m2.b) || 1) * Math.min(this.fine, LK.fine || 1), w = Math.round(W * d), t0 = performance.now(), h = Math.round(H * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    /* the sound, without its nerves: up in a tenth of a second, down in half a one */
    const sp = this.sp, dt = clamp(e.t - (this.t1 == null ? e.t : this.t1), 0, .2), up_ = 1 - Math.exp(-dt / .09), dn_ = 1 - Math.exp(-dt / .42); this.t1 = e.t; if (e.spec) for (let i = 0; i < 16; i++) { const v = Math.min(1, e.spec[i * 2] * .5 + e.spec[i * 2 + 1] * .5); sp[i] += (v - sp[i]) * (v > sp[i] ? up_ : dn_) } this.b = (this.b || 0) + ((e.b || 0) - (this.b || 0)) * ((e.b || 0) > (this.b || 0) ? up_ : dn_);
    const cy = K(cam.yaw), sy = S(cam.yaw), cp = K(cam.pitch), sp_ = S(cam.pitch), eye = (X, Y, Z) => { const dx = X - cam.x, dy = Y - cam.y, dz = Z - cam.z, a = dx * cy - dz * sy, b = dx * sy + dz * cy; return [a, dy * cp - b * sp_, dy * sp_ + b * cp] };
    g.viewport(0, 0, w, h); g.clearColor(...bg, 1); g.clearStencil(0); g.depthMask(true); g.colorMask(true, true, true, true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT);
    const prj = [2 * cam.f / W, 2 * cam.f / H, 0, 1 - 2 * cam.hy], P5 = G.RRPulse || {}, flow = (e.flow == null ? e.t : e.flow) % 3600;
    g.useProgram(this.gl.P); g.uniform3f(U.cam, cam.x, cam.y, cam.z); g.uniform4f(U.rot, cy, sy, cp, sp_); g.uniform4f(U.prj, ...prj); g.uniform1fv(U.s, sp); g.uniform1f(U.t, flow); g.uniform4f(U.wave, 0, 0, this.swell = (this.swell || 0) + ((P5.swell || 0) - (this.swell || 0)) * dn_, 0);
    g.useProgram(this.gl.Q); g.uniform4f(this.gl.V.prj, ...prj); g.uniform1i(this.gl.V.T, 0); g.activeTexture(g.TEXTURE0);
    const F = { M, o, id, pal: inks(id), tn: 0, cut: seam }, R = M2 && { M: M2, o: M2.o, id: oid, pal: inks(oid), tn: 1, cut: s2 }; F.pal[5] = (R || F).pal[3]; if (R) R.pal[5] = F.pal[3]; const past = R && cam.z < seam, here = past ? R : F, there = R ? past ? F : R : null, hz = cam.hy * H + cam.f * Math.tan(cam.pitch);
    const pull = (rows, on) => { [4, 4, 4].forEach((n, j) => { g.enableVertexAttribArray(j); g.vertexAttribPointer(j, n, g.FLOAT, false, 48, j * 16) }); g.disableVertexAttribArray(3) };
    const cards = (Q, tex) => { if (!Q.length) return; g.useProgram(this.gl.Q); g.bindBuffer(g.ARRAY_BUFFER, this.gl.qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(Q), g.DYNAMIC_DRAW); pull(); g.bindTexture(g.TEXTURE_2D, tex || this.gl.men); g.drawArrays(g.TRIANGLES, 0, Q.length / 12) };
    /* a card in the plane of the picture round the point v (in the eye's measures); pull: how much nearer it counts */
    const card = (Q, v, w1, h1, near, uv, z, kind, col, a) => { const [u0, v0, u1, v1] = uv; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) Q.push(v[0] + (i - .5) * w1, v[1] + (.5 - j) * h1, v[2], near, i ? u1 : u0, j ? v1 : v0, z, kind, col[0], col[1], col[2], a) };
    const flat = (Q, P, near, uv, z, kind, col, a) => { if (P.some(p => p[2] < .08)) { const V = [], U = []; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], s = uv[i], t = uv[(i + 1) % 4]; if (a[2] >= .08) { V.push(a); U.push(s) } if (a[2] >= .08 !== b[2] >= .08) { const w = (.08 - a[2]) / (b[2] - a[2]); V.push(a.map((v, j) => v + (b[j] - v) * w)); U.push([s[0] + (t[0] - s[0]) * w, s[1] + (t[1] - s[1]) * w]) } } for (let i = 1; i + 1 < V.length; i++) for (const j of [0, i, i + 1]) { const p = V[j]; Q.push(p[0], p[1], p[2], near, U[j][0], U[j][1], z, kind, col[0], col[1], col[2], a) } return Q } for (const i of [0, 1, 2, 0, 2, 3]) { const p = P[i]; Q.push(p[0], p[1], p[2], near, uv[i][0], uv[i][1], z, kind, col[0], col[1], col[2], a) } return Q };
    const run = (M, i, mode) => { if (!M.n[i]) return; g.bindBuffer(g.ARRAY_BUFFER, M['b' + i]); [3, 3, 4, 4].reduce((a, n, j) => { g.enableVertexAttribArray(j); g.vertexAttribPointer(j, n, g.FLOAT, false, N * 4, a * 4); return a + n }, 0); const c = RRSites.gone && M.k.cut; if (c && c[1][i] > c[0][i]) { if (c[0][i]) g.drawArrays(mode, 0, c[0][i]); if (M.n[i] > c[1][i]) g.drawArrays(mode, c[1][i], M.n[i] - c[1][i]) } else g.drawArrays(mode, 0, M.n[i]) };
    const look = (r, cut) => { const o = r.o, L1 = o.light || [0, 6, 6, 1], L2 = o.light2 || Z4, br = 1 + (o.beat || 0) * (this.b - .3) * .6; g.useProgram(this.gl.P); g.uniform4f(U.mir, r.tn, cut ? 1 : 0, r.cut, sum); g.uniform4f(U.L1, L1[0], L1[1], L1[2], L1[3] * br); g.uniform4f(U.L2, ...L2); g.uniform4f(U.set, o.amb == null ? .12 : o.amb, o.fog == null ? .02 : o.fog, o.range || 12, lit ? 1 : 0); g.uniform3fv(U.pal, new Float32Array(r.pal.flat())); g.uniform3f(U.bg, ...bg); g.uniform3f(U.hazy, ...haze(r)) };
    const INK = (r, q) => r.pal[PAL[q]], X_ = (r, v) => r.tn ? -v : v, Z_ = (r, v) => r.tn ? sum - v : v;
    /* far things take the colour of the air at the horizon, not of the paper */
    const haze = r => { if (!r.hz) { const s = r.o.sky, q = s && s[s.length - 1]; r.hz = q ? bg.map((b, j) => mix(b, r.pal[PAL[q[1]]][j], q[2] * (lit ? .6 : 1))) : bg } return r.hz };
    const sky = r => { const s = r.o.sky, a = []; for (let i = 0; i < 6; i++) { const q = s && s[Math.min(i, s.length - 1)]; a.push(...(q ? bg.map((b, j) => mix(b, INK(r, q[1])[j], q[2] * (lit ? .6 : 1))) : bg), q ? i < s.length ? q[0] : 2 + i : i) } g.useProgram(this.gl.Q); g.uniform4fv(this.gl.V.sk, new Float32Array(a)); g.uniform4f(this.gl.V.hz, (H - hz) * d, H * .9 * d, 0, 0); g.disable(g.BLEND); g.depthMask(true); g.depthFunc(g.ALWAYS); const Q = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) Q.push(a, b, 0, 0, 0, 0, 0, 5, 0, 0, 0, 1); cards(Q); g.depthMask(false); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      const O = r.o; if (O.moon) { const [X0, Y, Z0, q, k] = O.moon, v = eye(X_(r, X0), Y, Z_(r, Z0)), C = INK(r, k || 'X'), L = []; if (v[2] > 1) { card(L, v, q * 6.4, q * 6.4, 0, [-1, -1, 1, 1], lit ? 1 : .2, 2, C, .3); card(L, v, q * 2, q * 2, 0, [-1, -1, 1, 1], Math.min(.5, 1.6 * v[2] / (q * cam.f * d)), 4, C, 1); cards(L) } } g.depthFunc(g.LESS); g.depthMask(true) };
    const hard = (r, cut) => { look(r, cut); g.disable(g.BLEND); g.depthMask(true); g.uniform1f(U.air, 0); g.uniform1f(U.nigh, ext ? 0 : 1); run(r.M, 0, g.TRIANGLES) };
    const people = this.people(st, e, ext, [here, there], { cam, eye, X_, Z_, up: st.o.crowd && st.o.crowd.up, guest: LK.guest, at, lit, dt, dpr: d, H, W });
    const soft_ = (r, cut) => {
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); look(r, cut); g.uniform1f(U.air, 2); run(r.M, 2, g.LINES);
      const Sh = [], Pe = []; for (const m of people) if (m.r === r) { const q = .62 * m.wide, y = m.Y + .015, P = [[-q, -q], [q, -q], [q, q], [-q, q]].map(([a, b]) => eye(m.X + a, y, m.Z + b)); flat(Sh, P, .06, [[-1, -1], [1, -1], [1, 1], [-1, 1]], 0, 1, Z4, (lit ? .3 : .62) * m.al * (m.c ? 1 : 0)); if (m.c) card(Pe, [m.v[0], m.v[1] + .55 * m.u, m.v[2]], m.S, m.S, .3, m.c, m.fog, 0, haze(r), m.al) } cards(Sh); cards(Pe);
      look(r, cut); g.uniform1f(U.air, 1); run(r.M, 1, g.TRIANGLES);
      const Gl = []; const hb = RRSites.gone && r.M.k.hb; for (const E of r.M.k.glows) { if (hb && hb.has(E)) continue; const [p, q, a, k, b] = E; const X = X_(r, p[0]), Z = Z_(r, p[2]), v = eye(X, p[1], Z); if (v[2] < .3 || cut && Z_(r, Z) < r.cut) continue; const al = a * (ext ? 1 : clamp((v[2] - .6) / 2.4)) * (b < 0 ? 1 : .5 + .7 * sp[b]) * (lit ? .5 : 1) * .82; card(Gl, v, 2 * q, 2 * q, Math.min(q * .85, 1.8), [-1, -1, 1, 1], lit ? 1 : .2, 2, INK(r, k), al) } cards(Gl);
      if (r.M.k.words.length) { const name = r.tn ? (G.RRGrow.place(oid) || {}).name || '' : e.name || (G.RRGrow.place(id) || {}).name || '', there_ = r === F ? oid : id, tn_ = there_ && (G.RRGrow.place(there_) || {}).name || '', T = this.sheet(r.M, name, tn_), Wd = [], cz = Z_(r, cam.z); for (const E of r.M.k.words) { if (RRSites.gone && r.M.k.hb && r.M.k.hb.has(E)) continue; const [s, p, hh, q, a, back, wd, rear] = E; if (back != null && (rear ? cz < back + .3 : cz > back - .3)) continue; const s1 = s === '@' ? name : s === '@@' ? tn_ : s, t = T[s1]; if (!t) continue; let h1 = hh * 72 / 40, w1 = h1 * 0 + t[4] * hh * 1.3; const z = wd ? Math.min(1, wd / w1) : 1; w1 *= z; h1 *= z; const X = X_(r, p[0]), Z = Z_(r, p[2]), v = eye(X, p[1] + .3 * hh, Z); if (v[2] < .3 || hh * cam.f / v[2] < 4) continue; if (back != null) { const f = (r.tn ? -1 : 1) * (rear ? -1 : 1), P = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => eye(X + f * i * w1 / 2, p[1] + .3 * hh + j * h1 / 2, Z)); flat(Wd, P, .03, [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]], 0, 3, INK(r, q), a) } else card(Wd, v, w1, h1, .05, t, 0, 3, INK(r, q), a) } cards(Wd, r.M.wt) } g.depthMask(true);
    };
    sky(here); hard(here, false);
    /* the ring: where it is open, the other place. Its opening is cut out of this one, all of the other is drawn there, and then it is shut again for the rest */
    if (there) { const rr = M.ring.r, y0 = M.ring.y, close = Math.abs(cam.z - seam) < .16 && Math.abs(cam.x) < rr, Q = []; LK.ring = { r: rr, z: seam };
      if (close && (past ? K(cam.yaw) > 0 : K(cam.yaw) < 0)) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) Q.push(a, b, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0) }
      else { const P = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; P.push(eye(S(a) * rr, Math.max(-.6, y0 + K(a) * rr), seam)) } const near = .06, clip = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[2] >= near) clip.push(a); if (a[2] >= near !== b[2] >= near) { const t = (near - a[2]) / (b[2] - a[2]); clip.push(a.map((v, j) => v + (b[j] - v) * t)) } } for (let i = 1; i + 1 < clip.length; i++) for (const p of [clip[0], clip[i], clip[i + 1]]) Q.push(p[0], p[1], p[2], 0, 0, 0, 0, 6, 0, 0, 0, 0) }
      if (Q.length) { g.enable(g.STENCIL_TEST); g.colorMask(false, false, false, false); g.depthMask(false); g.stencilFunc(g.ALWAYS, 1, 255); g.stencilOp(g.KEEP, g.KEEP, g.REPLACE); g.disable(g.BLEND); if (Q[7] === 5) g.depthFunc(g.ALWAYS); cards(Q); g.depthFunc(g.LESS); g.colorMask(true, true, true, true); g.stencilOp(g.KEEP, g.KEEP, g.KEEP); g.stencilFunc(g.EQUAL, 1, 255);
        sky(there); hard(there, true); soft_(there, true); if (Q[7] !== 5) { g.colorMask(false, false, false, false); g.depthMask(true); g.depthFunc(g.ALWAYS); g.disable(g.BLEND); cards(Q); g.depthFunc(g.LESS); g.colorMask(true, true, true, true) } g.disable(g.STENCIL_TEST) }
    }
    soft_(here, false);
    /* what is close to the eye: first its nearest face alone, then that face, half there */
    if (!ext) { look(here, false); g.uniform1f(U.air, 0); g.uniform1f(U.nigh, 2); g.disable(g.BLEND); g.colorMask(false, false, false, false); g.depthMask(true); run(here.M, 0, g.TRIANGLES); g.colorMask(true, true, true, true); g.depthMask(false); g.depthFunc(g.LEQUAL); g.enable(g.BLEND); run(here.M, 0, g.TRIANGLES); g.depthFunc(g.LESS); g.depthMask(true) }
    g.disable(g.BLEND); x.drawImage(c, 0, 0, W, H); if (++this.n > 4) { this.ms += (performance.now() - t0 - this.ms) * .2; if (this.n > 40 && this.ms > 24 && this.fine > .55 && !document.hidden) { this.fine *= .72; this.n = 0; this.ms = 0 } else if (this.n > 600 && this.ms < 10 && this.fine < 1) { this.fine = Math.min(1, this.fine / .72); this.n = 0 } }
    return true;
  };
  const walk = (clip, D) => { const d = G.RRBand.DO[clip]; return D[clip] ? clip : d && D[d.clip] ? d.clip : 'walk' };
  /* you come near, and some of them look up: the head turns to you, never further than a head turns, and goes back when you are past */
  const look = (me, m, o, cam, dt, ext) => { const Q = me.eyes || (me.eyes = new Map()); let a = Q.get(m.key) || 0, to = 0; if (!ext && m.far < 5 && (m.i * 7 + 3) % 5 < 3 && !/sleep|read|genie|whirl/.test(m.clip)) { let r = (Math.atan2(cam.x - m.X, cam.z - m.Z) - m.face) % TAU; if (r > Math.PI) r -= TAU; if (r < -Math.PI) r += TAU; if (Math.abs(r) < 1.9) to = -clamp(r, -1, 1) * Math.min(1, (5 - m.far) / 1.6) } { const z = !ext && G.RRNear && G.RRNear.gaze(m.near); if (z) { let r = (Math.atan2(cam.x - m.X, cam.z - m.Z) - m.face) % TAU; if (r > Math.PI) r -= TAU; if (r < -Math.PI) r += TAU; to = z[0] > 0 ? -clamp(r, -1.15, 1.15) * z[1] : (r >= 0 ? 1 : -1) * .7 * z[1] } } a += (to - a) * (1 - Math.exp(-dt / .45)); Q.set(m.key, a); if (Math.abs(a) > .01) o.gaze = a };
  /* how many people a place keeps (Anton, 26.12: far too many everywhere, and none where you are meant to be alone). The share kept per
     station, places where nobody is but you, and a few that keep one figure; the same ones stay each time, picked by name */
  const KEEP = { club: .55, global: .55, fresh: .45, taste: .35, clock: .2, tube: .25, cellar: .2 }, ALONE = new Set(['clock/cell', 'clock/archive', 'clock/reading', 'tube/fog', 'tube/weir', 'cellar/cooling', 'cellar/cable', 'taste/midnight']), ONE = new Set(['clock/dome', 'clock/chamber', 'tube/croft', 'tube/pier', 'cellar/tape', 'cellar/relay', 'taste/smoke']);
  const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296 };
  const lone = (id, i, n) => { if (ALONE.has(id)) return false; const k = KEEP[id.split('/')[0]]; if (k == null) return true; const mine = [...Array(n).keys()].sort((a, b) => hash(id + a) - hash(id + b)), keep = ONE.has(id) ? 1 : Math.max(1, Math.round(n * k)); return mine.indexOf(i) < keep };
  /* who is in the picture, far to near, each with a cell on the sheet of rrcrowd.js */
  RRSites.prototype.people = function (st, e, ext, rooms, q) {
    const { cam, eye, X_, Z_, up, guest, lit, dt } = q, men = [], crowd = st.o.crowd; if (!up) return men; if (crowd.turn) crowd.turn(performance.now());
    for (const r of rooms) if (r) (r.o.men || []).forEach(([who, clip, X, Z, face, y, tall, n], i) => {
      if (!lone(r.id, i, (r.o.men || []).length)) return;
      if (n && n.path) { const w = G.RRFolk.where(who, clip, n.path, crowd.clock ? crowd.clock(r.id.split('/')[0], walk(clip, crowd.cast.D.clips), 'w') : e.t, crowd.cast.D.clips); X = w[0]; Z = w[1]; face = w[2] } else if (!ext) { const pv = this.plan(r, r.o.men)[i]; if (pv) { if (pv.skip) return; X = pv.X; Z = pv.Z; face = pv.face } } if (r !== rooms[0] && Z < r.cut + .4) return; X = X_(r, X); Z = Z_(r, Z); const key = r.id + i, f = G.RRFolk.look(who) || {};
      /* they make way for you: a step aside, and back when you are past */
      let a = this.aside.get(key); if (r === rooms[0] && !ext) { if (!a) this.aside.set(key, a = [0, 0]); const dx = X + a[0] - cam.x, dz = Z + a[1] - cam.z, D = Math.hypot(dx, dz) || .01, R = 1.15; if (D < R && !(n && n.pin === 'seat')) { const side = dx * K(cam.yaw) - dz * S(cam.yaw) >= 0 ? 1 : -1, k = (R - D) * 1.6 * dt; a[0] += (dx / D * .5 + side * K(cam.yaw)) * k; a[1] += (dz / D * .5 - side * S(cam.yaw)) * k } else { const k = Math.exp(-dt / 2.6); a[0] *= k; a[1] *= k } } if (a) { X += a[0]; Z += a[1] }
      const M_ = { r, who, clip, X, Z, face: (face || 0) + (r.tn ? Math.PI : 0), Y: y || 0, tall: (tall || 1.75) * (f.tall || 1), wide: Math.max(.7, Math.min(1.3, (f.fig && f.fig.fat || 1) * (f.tall || 1))), n: n || {}, key, i }; if (r === rooms[0] && !ext && G.RRNear) M_.near = G.RRNear.of(M_, cam, e.t, r.id.split('/')[0], dt); men.push(M_);
    });
    if (!ext && G.RRLook) G.RRLook.men = men.filter(m => m.r === rooms[0]).map(m => [m.X, m.Z]);
    if (!ext && guest) men.push({ r: rooms[0], who: guest.who, clip: guest.clip, X: guest.x, Z: guest.z, face: guest.face, Y: 0, tall: 1.75 * 1.06, wide: 1, n: {}, key: 'guest', i: 0 });
    const out = []; for (const m of men) { m.v = eye(m.X, m.Y, m.Z); const far = Math.hypot(m.X - cam.x, m.Z - cam.z), h = m.tall * cam.f / m.v[2]; if (m.v[2] < .3 || h < 8 || Math.abs(m.v[0]) * cam.f / m.v[2] > q.W / 2 + h) continue; m.al = ext ? 1 : soft((far - .3) / .4); if (m.al < .02) continue; m.far = far; m.h = h; out.push(m) }
    /* there is room for so many on the sheet: the nearest. Who is in stays in until somebody is clearly nearer, and nobody comes or goes in one frame */
    const on = this.on || (this.on = new Map()), most = crowd.o.most || 40; out.sort((a, b) => a.far * (on.get(a.key + a.who) > .5 ? .8 : 1) - b.far * (on.get(b.key + b.who) > .5 ? .8 : 1)); out.forEach((m, i) => { m.in = i < most; m.id = m.key + m.who }); for (let i = out.length - 1; i >= most; i--) if (!(on.get(out[i].id) > 0)) out.splice(i, 1); if (on.size > 1500) on.clear();
    out.sort((a, b) => b.far - a.far); st.ac = null;
    for (const m of out) { const s = st.o.col(m.r.id.split('/')[0]), a = m.face - (cam.yaw || 0), yaw = Math.atan2(S(a), -K(a)) + Math.atan2(m.v[0], m.v[2]), NR = m.near; let o = doing(st, m.who, m.clip, m.n, e.t - (NR ? NR.lag : 0), m.i, m.r.id.split('/')[0]); if (NR && NR.kind) { o = G.RRNear.pose(NR, o, (w, t) => crowd.act(m.who, w, t, e.t)); const hv = eye(m.X, m.Y + m.tall * 1.2, m.Z); if (hv[2] > .3) G.RRNear.show(NR, q.W / 2 + hv[0] / hv[2] * cam.f, q.H * (cam.hy || .5) - hv[1] / hv[2] * cam.f, q.W, q.H) } look(this, m, o, cam, dt, ext); const c = crowd.cell(m.key, Object.assign({ yaw, tilt: clamp(Math.atan2(cam.y - m.Y - m.tall * .5, m.v[2]) + (cam.pitch || 0), -.32, .32), ink: crowd.inks(st.o.bg, st.o.fg, s) }, o), m.h, e.t * 1000, q.dpr); m.u = m.tall / 1.1; if (c) { const z = clamp((on.get(m.id) || 0) + (m.in ? 1 : -1) * dt * 4.5); on.set(m.id, z); m.al *= z; m.S = 2 / c.z * m.u; const w = crowd.cast.cv.width, h = crowd.cast.cv.height, i = .5; m.c = [(c.x + i) / w, (c.y + i) / h, (c.x + c.px - i) / w, (c.y + c.px - i) / h]; m.S *= (c.px - 1) / c.px } const fg_ = m.r.o.fog == null ? .02 : m.r.o.fog; m.fog = (1 - Math.exp(-m.v[2] * fg_)) * .8 }
    if (crowd.drawn !== this.seen) { this.seen = crowd.drawn; const g = this.gl.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.gl.men); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, crowd.cast.cv) }
    return out;
  };
  RRSites.tools = { add: RRSites.add, S, K, PI: Math.PI, TAU, m, go, mix, A: (M, a) => Object.assign(M, { a }) };
  G.RRSites = RRSites;
})(typeof window !== 'undefined' ? window : globalThis);
