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
  const PAL = { T: 0, K: 1, X: 2, C: 3, F: 4 }, PLACE = {}, N = 14;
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
    water(x0, x1, z0, z1, y, amp, M, n = 40) { const q = Object.assign({}, M, { a: go.water(amp) }); this.surf((u, v) => [mix(x0, x1, u), y, mix(z0, z1, v)], Math.round(n * .7), n, q); for (let i = 1; i < n; i++) { const P = [], z = mix(z0, z1, i / n); for (let j = 0; j <= 40; j++) P.push([mix(x0, x1, j / 40), y + .01, z]); const s = this.l.length; this.line(P, .16, i % 16, 'F'); for (let j = s; j < this.l.length; j += N) { this.l[j + 10] = 1; this.l[j + 11] = amp } } },
    /* light you can see: a cone of it in the air */
    beam(a, r0, b, r1, al = .12, M, n = 20) { const q = Object.assign({}, M || m('X', 1, 1), { l: al }); this.surf((u, v) => { const s = u * TAU, r = mix(r0, r1, v), d = Math.abs(a[1] - b[1]) > Math.abs(a[2] - b[2]); return d ? [mix(a[0], b[0], v) + S(s) * r, mix(a[1], b[1], v), mix(a[2], b[2], v) + K(s) * r] : [mix(a[0], b[0], v) + S(s) * r, mix(a[1], b[1], v) + K(s) * r, mix(a[2], b[2], v)] }, n, 4, (u, v) => Object.assign({}, q, { l: al * (1 - v) }), this.air) },
    pane(a, b, c, d, al = .15, M) { this.quad(a, b, c, d, Object.assign({}, M || m('F', 1, 1), { l: al }), this.air) },
    glow(x, y, z, r, a = .5, c = 'C', b = -1) { this.glows.push([this.w([x, y, z]), r, a, c, b]) },
    word(s, x, y, z, h, c = 'F', a = 1) { this.words.push([s, this.w([x, y, z]), h, c, a]) },
    lamp(x, y, z, r = .12, c = 'X', b = -1, g = 6) { this.ball(x, y, z, r, m(c, 1, 1, b), 10); this.glow(x, y, z, r * g, .5, c, b) },
    seat(x, z, n = 4, M, r = 0) { this.at(x, 0, z, r, () => { for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * .62; this.box(X, .4, 0, .52, .07, .5, M); this.quad([X - .26, .47, .24], [X + .26, .47, .24], [X + .26, .95, .36], [X - .26, .95, .36], M) } this.box(0, .3, 0, n * .62, .06, .08, m('F', .5)); for (const s of [-1, 1]) this.box(s * n * .26, 0, 0, .06, .32, .4, m('F', .4)) }) }
  };

  /* ---------- the picture ---------- */
  const VS = `precision highp float;attribute vec3 p,n;attribute vec4 q,a;uniform vec3 cam;uniform vec4 rot,prj;uniform float s[16],t;uniform vec4 air4,mir;varying float far1;varying vec4 q1;varying vec3 w,nn;varying float lv,dp;
void main(){vec3 o=p;float b=q.w<0.?0.:s[int(clamp(q.w,0.,15.)+.5)];lv=q.w<0.?-1.:b;
if(a.x>.5){if(a.x<1.5){float k=.5*sin(t*.35+o.z*.9);float g=exp(-pow((o.x*.18-k*2.)/1.4,2.));o.y+=a.y*(sin(o.x*.7+t*1.1+o.z*.5)*.35+sin(o.z*1.3-t*.8)*.3+g*(s[0]+s[2]+s[4])*sin(o.z*2.1-t*2.));}
else if(a.x<2.5){float d=(a.y-o.y);o.x+=sin(t*1.1+a.w)*a.z*d*(.4+2.*s[1]);o.z+=cos(t*.8+a.w)*a.z*.5*d;}
else if(a.x<3.5)o.y=a.y+(o.y-a.y)*(.12+b*a.z);
else if(a.x<4.5){float c=cos(t*a.w),e=sin(t*a.w);vec2 d=o.xz-a.yz;o.xz=a.yz+vec2(d.x*c+d.y*e,-d.x*e+d.y*c);}
else if(a.x<5.5)o.y=mod(o.y+t*a.z,a.y);
else if(a.x<6.5){float c=cos(t*a.w),e=sin(t*a.w);vec2 d=o.xy-a.yz;o.xy=a.yz+vec2(d.x*c+d.y*e,-d.x*e+d.y*c);}
else if(a.x<7.5)o.z+=mod(a.z+t*a.w,a.y);
else o.x+=mod(a.z+t*a.w,a.y);}
float hi=smoothstep(.6,6.,abs(o.y)),fl=air4.w;vec3 bw=vec3(sin(o.y*.55+o.z*.28-fl*1.1)+.5*sin(o.z*.9+fl*1.9),.6*sin(o.x*.4+o.z*.33+fl*.8),.7*cos(o.y*.5+o.x*.3+fl*.7));
o+=bw*hi*(air4.x*.16+.018)+normalize(vec3(o.x,.0001,.0001))*hi*air4.x*.14*sin(o.z*.45-fl*2.);
o.x+=smoothstep(.2,3.,o.y)*air4.y*.05*sin(o.z*1.3+o.y*.9+fl*3.1);
vec3 cm=cam,e3=o;if(mir.x>.5){e3.x=-o.x;e3.z=mir.w-o.z;cm.x=-cam.x;cm.z=mir.w-cam.z;}vec3 d=e3-cam;far1=length(d);vec3 v=vec3(d.x*rot.x-d.z*rot.y,0.,d.x*rot.y+d.z*rot.x);v=vec3(v.x,d.y*rot.z-v.z*rot.w,d.y*rot.w+v.z*rot.z);
nn=dot(n,cm-o)<0.?-n:n;w=o;q1=q;dp=v.z;gl_Position=vec4(v.x*prj.x+prj.z*v.z,v.y*prj.y+prj.w*v.z,(v.z*1.0008-.1),v.z);}`;
  const FS = `precision highp float;varying vec4 q1;varying vec3 w,nn;varying float lv,dp,far1;uniform vec4 wave,mir;uniform vec3 pal[5],bg;uniform vec4 L1,L2;uniform vec4 set;uniform float air,one,nigh;
float li(vec4 L){vec3 d=L.xyz-w;float r=length(d);return max(0.,dot(nn,d/max(r,.01))*.8+.24)*abs(L.w)*1.7/(1.+pow(r/set.z,1.7));}
void main(){if(mir.y>.5&&w.z<mir.z)discard;float nd=nigh>.5?(w.y>.35?smoothstep(.6,2.3,far1):smoothstep(.45,1.35,far1)):1.;if(air<.5&&nd<fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;int i=int(q1.x+.5);vec3 c=i==0?pal[0]:i==1?pal[1]:i==2?pal[2]:i==3?pal[3]:pal[4];float g=lv<0.?1.:.3+lv*1.1;float fog=exp(-dp*set.y*(1.+.35*wave.z*sin(wave.w*.7+w.x*.2)));
if(air>.5){float al=q1.y*g;if(air>1.5){al*=nd;gl_FragColor=vec4(c*al*fog,al*fog);return;}al*=nd;gl_FragColor=vec4(c*al,set.w>.5?al:al*.15);return;}
float l=mix(q1.y*(set.x+li(L1)+li(L2)),q1.y*g,q1.z);l*=1.+wave.y*exp(-pow((far1-wave.x)/2.6,2.))+wave.z*(.5+.5*sin(w.z*.35+w.y*.2-wave.w));l=clamp(l,0.,1.3);
if(set.w<.5){vec3 z=mix(bg,mix(c,pal[4],clamp(l-.8,0.,.35)+(q1.z*.25)),min(1.,l*1.12));gl_FragColor=vec4(mix(bg,z,mix(fog,1.,q1.z*.4)),1.);}
else{float k=q1.z>.5?.12+.75*(1.-g*.5)*step(.0,lv)+(i==3?.8:.0):(1.-clamp(l*.9,0.,1.))*.72+.2;vec3 z=mix(bg,mix(c,pal[4],q1.z>.5?0.:.5*k*k+.06),clamp(k,0.,1.));gl_FragColor=vec4(mix(bg,z,fog),1.);}}`;
  function GLs() {
    const c = this.c = document.createElement('canvas'), g = this.g = c.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!g) throw new Error('no webgl');
    const P = this.P = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(P, h) } ['p', 'n', 'q', 'a'].forEach((n, i) => g.bindAttribLocation(P, i, n)); g.linkProgram(P); g.useProgram(P); this.U = {}; const u = this.U; ['cam', 'rot', 'prj', 's', 't', 'pal', 'bg', 'L1', 'L2', 'set', 'air', 'air4', 'wave', 'mir', 'nigh'].forEach(n => u[n] = g.getUniformLocation(P, n)); g.enable(g.DEPTH_TEST); c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true });
  }
  const rgb = c => { const q = String(c).match(/\d+(\.\d+)?/g); if (c[0] === '#') { const h = c.length === 4 ? '#' + [...c.slice(1)].map(v => v + v).join('') : c; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) } if (/^hsl/.test(c)) { const [h, s, l] = [q[0] / 360, q[1] / 100, q[2] / 100], a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }; return [f(0), f(8), f(4)] } return q.slice(0, 3).map(v => v / 255) };

  /* what somebody in a room does: a word of RRBand.DO, a movement, or an instrument; all of it in time with the track */
  function doing(st, who, clip, n, t, i) {
    const c = st.o.crowd, B = G.RRBand, known = c.cast.D.clips, act = n.kind ? 'play:' + (B.PLAY[n.kind] ? n.kind : 'violao') : (B.DO[clip] && B.DO[clip].clip) || known[clip] ? clip : B.DO[clip] ? 'stroll' : 'wait', o = c.act(who, act, t * (n.v || 1) + i * 3, t, act === 'stroll' && clip !== act ? clip : null), q = Object.assign({}, n); delete q.kind; delete q.v; delete q.path; if (o.pin) delete q.pin;
    return Object.assign(o, q);
  }
  /* fine: how much of the full resolution is drawn. It steps down where frames take too long (no graphics card), never up again */
  function RRSites() { this.kept = new Map(); this.fine = 1; this.ms = 0; this.n = 0 }
  RRSites.add = (id, o) => { PLACE[id] = o }; RRSites.has = id => !!PLACE[id]; RRSites.PLACE = PLACE; RRSites.Kit = Kit; RRSites.HOW = {}; RRSites.LAND = {};
  RRSites.prototype.mesh = function (key, make) {
    const Q = this.kept, g = this.gl.g; let M = Q.get(key); if (M) return M; let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 1e6; const k = new Kit(h + 11), o = make(k) || {}; M = { o, k, n: [] };
    { const zs = []; let x = 0, a = 1e9, b = -1e9; for (let i = 0; i < k.f.length; i += N) if (k.f[i + 1] > .4 && k.f[i + 1] < 2.6) { x = Math.max(x, Math.abs(k.f[i])); a = Math.min(a, k.f[i + 2]); b = Math.max(b, k.f[i + 2]); zs.push(k.f[i + 2]) } zs.sort((p, q) => p - q); M.box = b > a ? { x, a, b, mid: zs[zs.length >> 1] } : { x: 12, a: -4, b: 24, mid: 9 }; if (o.wide) M.box.x = o.wide }
    if (key.slice(-1) !== '>' && G.RRFolk && G.RRFolk.cast) { const A = o.cam || {}, z = o.seam != null ? o.seam : Math.min(A.z || 0, o.to && o.to.z != null ? o.to.z : A.z || 0) - .9; o.men = G.RRFolk.cast(key, o.men || [], M.box, z); if (G.RRTicket) G.RRTicket.poster(k, key, M.box, z, G.RRFolk.FLOOR[key]) }   /* how far its walls and things stand, at the height of the eyes */
    [k.f, k.air, k.l].forEach((a, i) => { M.n[i] = a.length / N; M['b' + i] = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, M['b' + i]); g.bufferData(g.ARRAY_BUFFER, new Float32Array(a), g.STATIC_DRAW) }); k.f = k.air = k.l = null; Q.set(key, M); if (Q.size > 6) { const [a, b] = Q.entries().next().value; [0, 1, 2].forEach(i => g.deleteBuffer(b['b' + i])); Q.delete(a) } return M;
  };
  /* can this machine draw them at all? asked once */
  let can = null; RRSites.able = () => { if (can == null) try { const g = document.createElement('canvas').getContext('webgl'); can = !!g; const l = g && g.getExtension('WEBGL_lose_context'); if (l) l.loseContext() } catch (e) { can = false } return can };
  /* e.out: null when you are inside; 0 … 1 while you walk up to the door */
  RRSites.prototype.draw = function (x, id, e, st) {
    const D = PLACE[id]; if (!D) return false; if (!this.gl || this.gl.dead) { if (this.no) return false; try { this.gl = new GLs(); this.kept.clear() } catch (er) { this.no = true; return false } }
    const at = id.split('/')[0], ext = e.out != null && !!D.out, key = id + (ext ? '>' : ''), g = this.gl.g, U = this.gl.U, c = this.gl.c, M = this.mesh(key, ext ? k => RRSites.outside(k, id, D) : D.in), o = M.o, port = e.H > e.W, W = e.W, H = e.H;
    const bg = rgb(st.o.bg), fg = rgb(st.o.fg), lit = bg[0] + bg[1] + bg[2] > 1.5, ac = rgb(st.o.col(at)), one = st.o.col('club') === st.o.col('fresh') && !st.o.many, ink = (D.ink || ['#808080', '#808080', '#d0c8b8']).map(rgb), gr = v => { const l = v[0] * .3 + v[1] * .59 + v[2] * .11; return fg.map((f, i) => mix(bg[i], f, .25 + .75 * l)) }, pal = [...(one ? ink.map(gr) : ink), ac, fg];
    /* the camera walks a little: from a to b while move goes 0 … 1 */
    const A = o.cam || {}, B = o.to || {}, LK = G.RRLook || { yaw: 0, pitch: 0, x: 0, z: 0 }, u = ext ? soft(e.out) : e.move || 0, cam = {}; for (const q of ['x', 'y', 'z', 'yaw', 'pitch']) { const a = A[q] == null ? (q === 'y' ? 1.6 : 0) : A[q]; cam[q] = mix(a, B[q] == null ? a : B[q], u) } if (!ext) { cam.x += LK.x || 0; cam.z += LK.z || 0 } cam.yaw += LK.yaw + .015 * S(e.t * .17); cam.pitch = cam.pitch * Math.max(0, K(LK.yaw)) + LK.pitch; if (!ext && LK.abs) Object.assign(cam, LK.abs);
    LK.room = q => { if (!PLACE[q] || !PLACE[q].in) return null; const M = this.mesh(q, PLACE[q].in), o = M.o, A = o.cam || {}, B = o.to || {}, z = Math.min(A.z || 0, B.z == null ? A.z || 0 : B.z); return { seam: o.seam != null ? o.seam : z - .9, box: M.box, y: A.y == null ? 1.6 : A.y, y1: B.y == null ? A.y == null ? 1.6 : A.y : B.y, pitch: A.pitch || 0 } }; const seam = o.seam != null ? o.seam : Math.min(A.z || 0, B.z == null ? A.z || 0 : B.z) - .9, oid = !ext && LK.other && LK.other !== id && PLACE[LK.other] && PLACE[LK.other].in && LK.other, M2 = oid && (K(LK.yaw) < .8 || Math.abs(LK.pitch) > .4 || cam.z < seam + .6) ? this.mesh(oid, PLACE[oid].in) : null, o2 = M2 && M2.o, A2 = o2 && o2.cam || {}, s2 = o2 && (o2.seam != null ? o2.seam : Math.min(A2.z || 0, o2.to && o2.to.z != null ? o2.to.z : A2.z || 0) - .9), sum = seam + (s2 || 0), turned = M2 ? .5 - .5 * Math.max(-1, Math.min(1, K(LK.yaw) * 1.8)) : 0; cam.y += .012 * S(e.t * .6);
    if (o2 && !LK.abs) cam.pitch += (o2.to && o2.to.pitch != null ? o2.to.pitch : A2.pitch || 0) * Math.max(0, -K(LK.yaw)); const wide = A.wide || .62; cam.f = port ? Math.max(W * wide * 1.45, H * .36) : Math.min(W * wide, H * (A.tall || 1.15)); cam.hy = A.hy || .5; LK.f = cam.f; if (!ext) { LK.cam = cam; LK.camOf = id } const V = new G.RRStops.View(x, W, H, cam);
    const m2 = x.getTransform(), d = Math.min(2, Math.hypot(m2.a, m2.b) || 1) * Math.min(this.fine, LK.fine || 1), w = Math.round(W * d), t0 = performance.now(), h = Math.round(H * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    const sp = new Float32Array(16); if (e.spec) for (let i = 0; i < 16; i++) sp[i] = Math.min(1, e.spec[i * 2] * .5 + e.spec[i * 2 + 1] * .5);
    g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniform3f(U.cam, cam.x, cam.y, cam.z); g.uniform4f(U.rot, K(cam.yaw), S(cam.yaw), K(cam.pitch), S(cam.pitch)); g.uniform4f(U.prj, 2 * cam.f / W, 2 * cam.f / H, 0, 1 - 2 * cam.hy); g.uniform1fv(U.s, sp); g.uniform1f(U.t, (e.flow == null ? e.t : e.flow) % 3600); const P5 = G.RRPulse || {}; g.uniform4f(U.air4, P5.breath || 0, P5.wind || 0, 0, (P5.flow || e.t) % 3600); g.uniform4f(U.wave, P5.front || 0, P5.ring || 0, P5.swell || 0, (P5.flow || e.t) % 3600);
    const inks = q => { const i = (PLACE[q].ink || ['#808080', '#808080', '#d0c8b8']).map(rgb); return [...(one ? i.map(gr) : i), rgb(st.o.col(q.split('/')[0])), fg] }, pal2 = M2 && inks(oid), look = (o, pal) => { const L1 = o.light || [0, 6, 6, 1], L2 = o.light2 || [0, 0, 0, 0], br = 1 + (o.beat || 0) * ((e.b || 0) - .3); g.uniform4f(U.L1, L1[0], L1[1], L1[2], L1[3] * br); g.uniform4f(U.L2, ...L2); g.uniform4f(U.set, o.amb == null ? .12 : o.amb, o.fog == null ? .02 : o.fog, o.range || 12, lit ? 1 : 0); g.uniform3fv(U.pal, new Float32Array(pal.flat())); g.uniform3f(U.bg, ...bg) };
    const run = (M, i, mode) => { if (!M.n[i]) return; g.bindBuffer(g.ARRAY_BUFFER, M['b' + i]); [3, 3, 4, 4].reduce((a, n, j) => { g.enableVertexAttribArray(j); g.vertexAttribPointer(j, n, g.FLOAT, false, N * 4, a * 4); return a + n }, 0); g.drawArrays(mode, 0, M.n[i]) };
    const both = M2 ? [[M, o, pal, 0, seam], [M2, o2, pal2, 1, s2]] : [[M, o, pal, 0, seam]], set = ([, o, pal, turn, cut]) => { look(o, pal); g.uniform4f(U.mir, turn, M2 ? 1 : 0, cut, sum) };
    g.disable(g.BLEND); g.depthMask(true); g.uniform1f(U.air, 0); g.uniform1f(U.nigh, ext ? 0 : 1); for (const h of both) { set(h); run(h[0], 0, g.TRIANGLES) } g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); for (const h of both) { set(h); g.uniform1f(U.air, 2); run(h[0], 2, g.LINES); g.uniform1f(U.air, 1); run(h[0], 1, g.TRIANGLES) } g.depthMask(true);
    x.fillStyle = st.o.bg; x.fillRect(0, 0, W, H); const css = (p, a) => `rgba(${p.map(v => Math.round(v * 255)).join()},${clamp(a).toFixed(3)})`, INK = (q, p = pal) => p[PAL[q]];
    /* the sky turns with you from one place's into the other's */
    if (o.sky || o2 && o2.sky) { const hz = V.hy + V.f * Math.tan(cam.pitch), y = x.createLinearGradient(0, hz - H * .9, 0, hz), at_ = (S_, pl, p) => { if (!S_) return bg; const L = S_.map(([q, k, a]) => [q, bg.map((b, i) => mix(b, INK(k, pl)[i], a * (lit ? .6 : 1)))]); let j = 0; while (j < L.length - 1 && L[j + 1][0] < p) j++; const [a, b] = [L[j], L[Math.min(j + 1, L.length - 1)]], u = b[0] > a[0] ? clamp((p - a[0]) / (b[0] - a[0])) : 0; return a[1].map((v, i) => mix(v, b[1][i], u)) }; for (let j = 0; j <= 8; j++) { const c1 = at_(o.sky, pal, j / 8), c2 = turned ? at_(o2.sky, pal2, j / 8) : c1; y.addColorStop(j / 8, css(c1.map((v, i) => mix(v, c2[i], turned)), 1)) } x.fillStyle = y; x.fillRect(0, 0, W, H) }
    for (const [O, pl, w, tn] of [[o, pal, 1 - turned, 0], [o2, pal2, turned, 1]]) if (O && O.moon && w > .02) { const [X0, Y, Z0, r, q] = O.moon, X = tn ? -X0 : X0, Z = tn ? sum - Z0 : Z0, P = V.p(X, Y, Z); if (P) { x.save(); x.globalAlpha = w; V.glow(X, Y, Z, r * 3.2, a => css(INK(q || 'X', pl), a), .35); V.dot(X, Y, Z, r, css(INK(q || 'X', pl), 1)); x.restore() } }
    x.drawImage(c, 0, 0, W, H); if (++this.n > 4) { this.ms += (performance.now() - t0 - this.ms) * .2; if (this.n > 12 && this.ms > 24 && this.fine > .55) { this.fine *= .72; this.n = 0; this.ms = 0 } }
    const men = [], up = st.o.crowd && st.o.crowd.up;
    for (const [Q, O, pl, tn] of both.map(h => [h[0], h[1], h[2], h[3]])) {
      const X_ = v => tn ? -v : v, Z_ = v => tn ? sum - v : v;
      for (const [p, r, a, q, b] of Q.k.glows) V.glow(X_(p[0]), p[1], Z_(p[2]), r, k => css(INK(q, pl), k * (lit ? .5 : 1)), a * (ext ? 1 : clamp((Math.hypot(X_(p[0]) - cam.x, p[1] - cam.y, Z_(p[2]) - cam.z) - .6) / 2.4)) * (b < 0 ? 1 : .35 + sp[b]));
      for (const [s, p, hh, q, a, back, wide] of Q.k.words) { if (back != null && (tn ? Z_(cam.z) : cam.z) > back - .4) continue; const P = V.p(X_(p[0]), p[1], Z_(p[2])); if (!P || hh * P[2] < 5) continue; x.save(); x.font = `600 40px Geologica, sans-serif`; x.textAlign = 'center'; const z = hh * P[2] / 40; x.translate(P[0], P[1]); x.scale(z, z); if (wide) { const w = x.measureText(s).width * hh / 40; if (w > wide) x.scale(wide / w, wide / w) } x.fillStyle = css(INK(q, pl), a); x.fillText(s === '@' ? tn ? (G.RRGrow.place(oid) || {}).name || '' : e.name || '' : s, 0, 0); x.restore() }
      if (up) (O.men || []).forEach(([who, clip, X, Z, face, y, tall, n], i) => { if (n && n.path) { const w = G.RRFolk.where(who, clip, n.path, e.t, st.o.crowd.cast.D.clips); X = w[0]; Z = w[1]; face = w[2] } X = X_(X); Z = Z_(Z); const dx = X - cam.x, dz = Z - cam.z, far = Math.hypot(dx, dz); if (!ext && (far < .4 || dx * S(cam.yaw) + dz * K(cam.yaw) < -1)) return; men.push([who, clip, X, Z, (face || 0) + (tn ? Math.PI : 0), y || 0, (tall || 1.75) * ((G.RRFolk.look(who) || {}).tall || 1), n, (tn ? oid : id) + i, i]) });
    }
    if (!ext && LK.guest && up) { const w = LK.guest; men.push([w.who, w.clip, w.x, w.z, w.face, 0, 1.75, {}, 'guest', 0]) }
    /* people: [who, clip, x, z, face, y, tall, what] far to near */
    st.ac = st.o.col(at); men.sort((a, b) => Math.hypot(b[2] - cam.x, b[3] - cam.z) - Math.hypot(a[2] - cam.x, a[3] - cam.z)).forEach(([who, clip, X, Z, face, y, tall, n, key, i]) => { const far = Math.hypot(X - cam.x, Z - cam.z), al = ext ? 1 : clamp((far - .45) / 1.5); if (al < .03) return; x.save(); x.globalAlpha *= al; G.RRStops.shade(V, { light: lit }, X, Z, .6, .7, y); st.man(V, { light: lit }, e, key, doing(st, who, clip, n || {}, e.t, i), X, y, Z, tall, face); x.restore() });
    return true;
  };
  RRSites.tools = { add: RRSites.add, S, K, PI: Math.PI, TAU, m, go, mix, A: (M, a) => Object.assign(M, { a }) };
  G.RRSites = RRSites;
})(typeof window !== 'undefined' ? window : globalThis);
