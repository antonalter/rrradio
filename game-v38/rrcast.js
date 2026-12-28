/* rrcast of the game: a copy of ../app/rrcast.js; people have colours of their own, 64 prints (v29), blinking eyes, lying down, hands that hold things upright.
   rrcast — the people of the city, in three dimensions. DRAFT, not loaded by any build yet.
   Bodies: MakeHuman (CC0). Motion: people who really walked, danced and waited, from the CMU motion capture library
   (mocap.cs.cmu.edu, funded by NSF EIA-0196217). Drawn in our inks: one light from the lamps above, a rim in the colour
   of the station, never the colours of the photographs.

     const cast = new RRCast('people/'); await cast.ready;
     cast.begin(px);                                       one sheet of square cells of px pixels
     const cell = cast.pose({ who, clip, t, from, u, yaw, tilt, ink })     draws one person, gives the cell
     cast.put(ctx, cell, X, Y, h)                          lays it down: feet at X, Y, h the height of a grown person
   The sheet is one picture for all, so twenty people cost one upload. */
(function (G) {
  'use strict';
  const VS = `attribute vec3 p;attribute vec3 n;attribute vec2 uv;attribute vec4 j;attribute vec4 w;uniform vec4 B[69];uniform mat3 V;uniform vec4 C;uniform vec4 HC;varying vec3 N;varying vec2 U;varying float H;varying vec4 G;varying vec3 E;
  void main(){vec3 rp=p*1.63835;G=vec4(rp,n.z);vec3 nn=n;float hd=HC.w*smoothstep(HC.y-.075,HC.y-.035,rp.y);if(hd>.0)nn=normalize(mix(n,normalize(rp-HC.xyz),hd*.88));vec4 q=vec4(p*1.63835,1.);vec3 r=vec3(0.),m=vec3(0.);for(int i=0;i<4;i++){float k=i==0?w.x:i==1?w.y:i==2?w.z:w.w;int a=int((i==0?j.x:i==1?j.y:i==2?j.z:j.w)+.5)*3;vec4 x=B[a],y=B[a+1],z=B[a+2];r+=k*vec3(dot(x,q),dot(y,q),dot(z,q));m+=k*vec3(dot(x.xyz,nn),dot(y.xyz,nn),dot(z.xyz,nn));}
  H=r.y;vec3 e=V*(r-vec3(0.,.55,0.));N=V*m;E=e;U=uv;gl_Position=vec4(C.x+e.x*C.z,C.y+e.y*C.z,-e.z*.4,1.);}`;
  const FS = `#ifdef GL_OES_standard_derivatives
  #extension GL_OES_standard_derivatives : enable
  #endif
  precision highp float;uniform sampler2D T;uniform sampler2D M;uniform vec3 hi,lo,ac;uniform vec4 K;uniform vec2 Z;varying vec3 N;varying vec2 U;varying float H;varying vec4 G;varying vec3 E;uniform vec4 Y,Q,DC;uniform vec3 SK;uniform vec4 HC;uniform sampler2D W;uniform vec2 TX;
  float hs(float v){return fract(sin(v*91.7)*4371.3);}
  void main(){
    /* not all of somebody is here: 1 the clothes went out alone, 2 seen through slits, 3 only the legs are in a hurry */
    if(Z.y>.5){if(Z.y<1.5){if(Y.z<.5||Y.z>2.5)discard;}else if(Z.y<2.5){if(abs(fract(E.y*2.6+Q.z)-.5)>.37)discard;}else if(Y.z<.5?H>.6:H>.62+.012*sin(G.x*40.))discard;if(!gl_FrontFacing){gl_FragColor=vec4(lo*.7+hi*.04,1.);return;}}
    vec4 t=texture2D(T,U);if(t.a<K.x)discard;t.r=mix(t.r,.62+.3*t.r,Z.x);t.g*=1.-Z.x;vec3 n=normalize(N);
  #ifdef GL_OES_standard_derivatives
  if(K.y>.5){vec3 m=texture2D(M,U).xyz*2.-1.;vec3 a=dFdx(E),b=dFdy(E);vec2 c=dFdx(U),d=dFdy(U);vec3 s=normalize(a*d.y-b*c.y+vec3(1e-5)),q=normalize(b*c.x-a*d.x+vec3(1e-5));n=normalize(s*m.x*1.1+q*m.y*1.1+n*m.z);}
  #endif
  if(!gl_FrontFacing)n=-n;
  if(Y.x>.5){
    /* our own hand. A body is two flat tones, cut where the light ends. The face is a sculpture's: planes, no eyes, no pores.
       Clothes are drawn with one line that runs around the body like the groove of a record: thick in the shadow, thin in the
       light, and the sound passes through it. Too small to see the line, it becomes its own grey */
    float k=dot(n,normalize(vec3(-.5,.75,.5))),e=.02,w=.5;vec2 pc=vec2(G.y,G.x);
    if(Q.x>.5&&Q.x<1.5)pc=vec2(U.x*2.2,G.y);else if(Q.x>1.5&&Q.x<2.5)pc=vec2(G.y*.75+G.x*.9,G.x);
    #ifdef GL_OES_standard_derivatives
    e=max(.012,fwidth(k)*.9);w=fwidth(pc.x)*Y.y;
    #endif
    float s=smoothstep(.1-e,.1+e,k),z=smoothstep(.62-e,.62+e,k),m=t.g*K.w;
    vec3 c;
    if(Y.z<.5){c=mix(lo,SK,mix(.58,1.,s))+SK*.13*z;
      /* a face you did not really look at: rubbed out, in one of four ways */
      float h=(G.y-HC.y)/.1;if(HC.w>.5&&h>-.62&&G.w>-.2){float fr=smoothstep(-.1,.35,G.w),sl=floor(h*7.+Q.z*5.);
        if(Q.y>.5&&Q.y<1.5){float g=abs(fract(h*5.5+Q.z)-.5)*2.;c=mix(c,lo,smoothstep(.62,.7,g)*fr*.85);}
        else if(Q.y>1.5&&Q.y<2.5){float g=hs(sl+floor(Q.w*.7));c=mix(c,mix(lo,SK,.35+g*.9),fr*step(.45,g));}
        else if(Q.y>2.5&&Q.y<3.5){c=mix(c,ac,fr*step(abs(h+.02),.2));}
        else c=mix(c,SK*.72,fr*.6*smoothstep(.055,.02,length(vec2(G.x-HC.x,G.y-HC.y+.012))));}
    }
    else if(Y.z<1.5){float b=mix(.6,1.,s)*Y.w;vec3 gc=mix(lo,hi,b);c=mix(gc,ac*mix(.55,1.,s),m);float dk=dot(gc,vec3(.33));vec3 d=mix(mix(gc,Y.w>.45?lo:hi,.55),mix(ac,lo,.72),m);
      if(Q.x<2.5||(Q.x>3.5&&Q.x<4.5&&m<.5)){float g=pc.x*Y.y+(Q.x<.5?.16*sin(U.x*6.28+G.y*9.)+Z.y*sin(G.y*24.):0.);float q=abs(fract(g)-.5)*2.,v=mix(.5,.2,s)-.1*z,l=smoothstep(v+w*1.6,v-w*1.6,q);l=mix(l,v,smoothstep(.35,.8,w));c=mix(c,d,l*.8);}
      else if(Q.x<3.5){vec2 g=fract(vec2(G.x,G.y)*Y.y*.36)-.5;c=mix(c,d,step(length(g),.27)*step(w,.9)*.9);}
      else if(Q.x<4.5){float g=step(.5,fract(G.y*Y.y*.11));c=mix(c,d,g*.85);}
      /* the word on the chest, or on the back */
      if(DC.w>.05&&TX.x>.01&&(TX.y<.5||G.z<DC.x)&&abs(G.w)>.2&&(G.z>DC.x?1.:-1.)*G.w*N.z>0.){vec2 u=vec2((G.z>DC.x?1.:-1.)*G.x/(.205*DC.w)+.5,(G.y-DC.y)/(.205*DC.w)+.5);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float a=texture2D(W,vec2((mod(DC.z,8.)+u.x)/8.,(floor(DC.z/8.)+1.-u.y)/8.)).a;vec3 wc=dot(mix(gc,ac,m),vec3(.3,.55,.15))>.4?vec3(.05,.05,.07):vec3(.97,.94,.87);vec3 bg=mix(gc,ac*mix(.55,1.,s),m);float halo=smoothstep(0.,.1,texture2D(W,vec2((mod(DC.z,8.)+u.x)/8.,(floor(DC.z/8.)+1.-u.y)/8.),3.).a);c=mix(mix(c,bg,halo*TX.x),wc,a*TX.x);}}
    }
    else {float b=smoothstep(.5,.56,k)*(1.-smoothstep(.74,.8,k));vec3 h0=Y.z>2.5?mix(lo,hi,Y.w):mix(lo,hi,.1);c=h0*(.75+.25*s)+hi*.12*b;}
    float f=max(0.,n.z);c=mix(c,hi,(1.-smoothstep(.12,.26,f))*step(0.,n.x+n.y)*.55);gl_FragColor=vec4(c,1.);return;}
  float key=max(0.,dot(n,normalize(vec3(-.45,.85,.55)))),fill=max(0.,dot(n,normalize(vec3(.8,.1,.6)))),up=.5+.5*n.y,f=1.-max(0.,n.z);
  float l=t.r*(.12+1.35*key+.2*fill+.12*up);l=l/(.5+l*.72);l*=mix(.62,1.,smoothstep(-.05,.75,H));
  vec3 c=mix(lo,hi,clamp(l*K.z,0.,1.));vec3 a=ac*(.12+1.05*clamp(l*1.05,0.,1.));c=mix(c,a,t.g*K.w);
  float rim=pow(f,2.6)*smoothstep(-.25,.7,n.x+n.y*.55);c+=ac*rim*.95;float r2=pow(f,3.5)*smoothstep(.1,.9,-n.x);c+=hi*r2*.22;
  gl_FragColor=vec4(c,1.);}`;
  const qmul = (o, a, ai, b, bi, u) => { let s = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3] < 0 ? -1 : 1, l = 0; for (let i = 0; i < 4; i++) { o[i] = a[ai + i] * (1 - u) + b[bi + i] * u * s; l += o[i] * o[i] } l = 1 / Math.sqrt(l || 1); for (let i = 0; i < 4; i++) o[i] *= l };

  function RRCast(url, pack) {
    this.url = url; this.pack = pack || (C.mime ? 'mime' : 'near'); const cv = this.cv = document.createElement('canvas'), gl = this.gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); this.ok = !!gl; this.who = {}; this.P = {};
    this.ready = gl ? this.load() : Promise.resolve(false);
  }
  const C = RRCast.prototype;
  C.load = async function () {
    const gl = this.gl, [D, bin] = await Promise.all([fetch(this.url + this.pack + '.json').then(r => r.json()), fetch(this.url + this.pack + '.bin').then(r => r.arrayBuffer())]); this.D = D; this.bin = bin; gl.getExtension('OES_standard_derivatives');
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o }, pr = this.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); ['p', 'n', 'uv', 'j', 'w'].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr); this.u = {}; ['B', 'V', 'C', 'T', 'M', 'hi', 'lo', 'ac', 'K', 'Z', 'Y', 'Q', 'DC', 'SK', 'HC', 'W', 'TX'].forEach(k => this.u[k] = gl.getUniformLocation(pr, k)); gl.uniform1i(this.u.T, 0); gl.uniform1i(this.u.M, 1); gl.uniform1i(this.u.W, 2); gl.enable(gl.DEPTH_TEST);
    this.pc = D.joints.map(j => j[1]); D.people.forEach(p => this.who[p.id] = p); for (const k in D.clips) { const c = D.clips[k]; c.R = new Int16Array(bin, c.ro, c.n * 3); c.Q = new Int16Array(bin, c.qo, c.n * 3 * D.joints.length) }
    await Promise.all((this.only || D.people.map(p => p.id)).map(id => this.dress(id))); return true;
  };
  /* one person: made when first needed */
  C.dress = async function (id) {
    const gl = this.gl, p = this.who[id]; if (p.on) return p.on; return p.on = Promise.all(p.parts.map(async q => { q.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(this.bin, q.vo, q.vn * 24), gl.STATIC_DRAW); q.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.bin, q.io, q.n_i), gl.STATIC_DRAW); [q.tt, q.nt] = await Promise.all([this.tex(q.t), q.n ? this.tex(q.n) : null]) })).then(() => { p.up = true; return p });
  };
  C.tex = function (n) { const gl = this.gl; return this.P[n] || (this.P[n] = fetch(this.url + n + '.webp').then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', imageOrientation: 'flipY' })).then(im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t })) };

  /* the sheet: cells of any size, laid in rows. room(px) finds a place or gives null when the sheet is full */
  C.sheet = function (w, h) { const gl = this.gl; if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h } this.row = { x: 0, y: 0, h: 0 }; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT) };
  C.room = function (px) { const r = this.row; if (r.x + px > this.cv.width) { r.y += r.h; r.x = 0; r.h = 0 } if (r.y + px > this.cv.height) return null; const c = { x: r.x, y: r.y, px }; r.x += px; r.h = Math.max(r.h, px); return c };
  C.begin = function (px, n) { const c = Math.max(1, Math.min(8, Math.ceil(Math.sqrt(n || 8)))); this.px = px; this.sheet(px * c, px * Math.ceil((n || 8) / c)) };
  /* where a body is in a clip at time t: turns of all joints and the hips */
  /* v25: a movement is made round before it is danced. The end runs into the beginning over a few frames, a camera's tremble is taken out, and nobody
     travels: what the dancer covered in the studio is taken off, only the swing of the hips over the feet stays. So nothing ever jumps back */
  C.round = function (c) {
    c.ok = 1; const J = this.pc.length, n = c.n, S = 1 / 32767, get = (i, d) => { const p = i * 3, q = c.Q; d[0] = q[p] * S; d[1] = q[p + 1] * S; d[2] = q[p + 2] * S; d[3] = Math.sqrt(Math.max(0, 1 - d[0] * d[0] - d[1] * d[1] - d[2] * d[2])) }, A = [0, 0, 0, 0], B = [0, 0, 0, 0], gap = (a, b) => { let m = 0; for (let j = 0; j < J; j++) { get(a * J + j, A); get(b * J + j, B); m = Math.max(m, 1 - Math.abs(A[0] * B[0] + A[1] * B[1] + A[2] * B[2] + A[3] * B[3])) } return Math.sqrt(m) };
    let s = 0; for (let i = 1; i < n; i++) s += gap(i, i - 1); s /= n - 1; const wrap = gap(n - 1, 0); c.m = n; if (!c.speed && wrap > 1.7 * s && n > 24) { c.f = Math.min(10, Math.floor(n / 4)); if (c.beat) for (let f = 6; f < Math.min(20, n / 3); f++) { const r = (n - f) / c.fps / c.beat; if (Math.abs(r - Math.round(r)) < .04) { c.f = f; break } } c.m = n - c.f }
    if (c.beat) c.b2 = c.m / c.fps / Math.max(1, Math.round(c.m / c.fps / c.beat));   /* a round is whole beats, or the record runs away from it */
    if (c.speed) return; const L = new Float32Array(n * 2), w = Math.max(3, Math.round(c.fps * .7)); for (const a of [0, 2]) { const R = i => c.R[((i % n + n) % n) * 3 + a], turn = c.R[(n - 1) * 3 + a] - c.R[a], V = i => R(i) - turn * (((i % n + n) % n) / (n - 1)); for (let i = 0; i < n; i++) { let q = 0, k = 0; for (let j = -w; j <= w; j++) { const g = 1 + Math.cos(j / (w + 1) * Math.PI); q += V(i + j) * g; k += g } L[i * 2 + a / 2] = 640 * Math.tanh((V(i) - q / k) / 640) } }
    for (let i = 0; i < n; i++) { c.R[i * 3] = L[i * 2]; c.R[i * 3 + 2] = L[i * 2 + 1] }
  };
  C.frame = function (k, t) {
    const c = this.D.clips[k]; if (!c.ok) this.round(c); if (c.m === c.n) return this.still(k, t); const n = c.m / c.fps, x = (t % n + n) % n, f = c.f / c.fps, F = this.still(k, x); if (x >= f) return F;
    const A = this.still(k, x + n), u = x / f, e = u * u * (3 - 2 * u), q = [0, 0, 0, 0]; for (let j = 0; j < this.pc.length; j++) { qmul(q, A.Q, j * 4, F.Q, j * 4, e); F.Q.set(q, j * 4) } F.r = F.r.map((v, i) => A.r[i] * (1 - e) + v * e); return F;
  };
  C.still = function (k, t) { const c = this.D.clips[k], J = this.pc.length, n = c.n, x = ((t * c.fps) % n + n) % n, a = Math.floor(x), b = (a + 1) % n, u = x - a, Q = new Float32Array(J * 4), A = [0, 0, 0, 0], B = [0, 0, 0, 0], o = [0, 0, 0, 0], S = 1 / 32767; const get = (i, d) => { const p = i * 3, q = c.Q; d[0] = q[p] * S; d[1] = q[p + 1] * S; d[2] = q[p + 2] * S; d[3] = Math.sqrt(Math.max(0, 1 - d[0] * d[0] - d[1] * d[1] - d[2] * d[2])) }; for (let j = 0; j < J; j++) { get(a * J + j, A); get(b * J + j, B); qmul(o, A, 0, B, 0, u); Q.set(o, j * 4) } const r = [0, 1, 2].map(i => (c.R[a * 3 + i] * (1 - u) + c.R[b * 3 + i] * u) / 8000); return { Q, r } };
  /* the wardrobe: bodies are cut when somebody first comes in, a few milliseconds of it in a frame, and the ones not seen for longest are put away */
  C.body = function (L, p, k) {
    const W = this.wear || (this.wear = new Map()), key = 'mime/' + L.id; let q = W.get(key); if (q) { W.delete(key); W.set(key, q); return q }
    const T = this.cut == null || L !== G.RRFolk.look(L.id) ? null : this.tailor(); if (T) { if (!T.on.has(key) && T.on.size < 3) { T.on.add(key); T.postMessage({ key, id: L.id, rest: p.rest, k }) } return null }
    if (this.cut >= 9) return null; const t0 = performance.now(); q = this.mime(L.id, L, p, k); delete this.bands[key]; if (this.cut != null) this.cut += Math.max(1.5, performance.now() - t0); return this.hang(key, q);
  };
  C.hang = function (key, q) { const W = this.wear; W.set(key, q); if (W.size > 110) { const [a, b] = W.entries().next().value; W.delete(a); const gl = this.gl; for (const v of b) { gl.deleteBuffer(v.vb); gl.deleteBuffer(v.ib) } } return q };
  /* tailor.js, a worker; null when this browser or page does not let us have one */
  const HERE = typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '';
  C.tailor = function () {
    if (this.tl !== undefined) return this.tl; this.tl = null; if (!HERE || typeof Worker === 'undefined') return null;
    try {
      const T = new Worker(HERE.replace(/rrcast\.js/, 'tailor.js')), gl = this.gl; T.on = new Set(); T.onerror = () => { this.tl = null; T.terminate() };
      T.onmessage = e => { const { key, out } = e.data; if (!out) { this.tl = null; T.terminate(); return } T.on.delete(key); this.hang(key, out.map(o => { const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, o.v, gl.STATIC_DRAW); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, o.i, gl.STATIC_DRAW); return { k: 'mime', m: o.m, vb, ib, n_i: o.n, tt: this.flat1('mime') } })) }; return this.tl = T;
    } catch (e) { return null }
  };
  C.pose = function (o) {
    if (!o.look && !o.plain && this.mime && G.RRFolk) o = Object.assign({}, o, { look: G.RRFolk.any(o.who, o.with) }); const gl = this.gl, p = this.who[o.who]; if (!p || !p.up) return null; const at = this.room(o.px || this.px); if (!at) return null; let F = this.frame(o.clip, o.t || 0); const J = this.pc.length;
    if (o.from && o.u < 1) { const A = this.frame(o.from, o.t0 == null ? o.t || 0 : o.t0), u = o.u * o.u * (3 - 2 * o.u), q = [0, 0, 0, 0], N = new Float32Array(J * 4); for (let j = 0; j < J; j++) { qmul(q, A.Q, j * 4, F.Q, j * 4, u); N.set(q, j * 4) } F = { Q: N, r: F.r.map((v, i) => A.r[i] * (1 - u) + v * u) } }
    if (o.pin === 'seat') { F.r[0] = 0; F.r[2] = -.02 }
    if (o.nod) { const q = Math.sin(o.nod[0] / 2), w = Math.cos(o.nod[0] / 2); for (const j of [4, 5]) { const a = F.Q, i = j * 4, x = a[i], y = a[i + 1], z = a[i + 2], v = a[i + 3]; const ax = [Math.cos(o.nod[1] || 0), 0, 0]; a[i] = w * x + q * ax[0] * v; a[i + 1] = w * y - q * ax[0] * z; a[i + 2] = w * z + q * ax[0] * y; a[i + 3] = w * v - q * ax[0] * x } }
    /* the head and the neck turn to somebody: you */
    if (o.gaze) for (const [j, w] of [[4, .4], [5, 1]]) { const h = o.gaze * w / 2, sn = Math.sin(h), cs = Math.cos(h), a = F.Q, i = j * 4, x = a[i], y = a[i + 1], z = a[i + 2], v = a[i + 3]; a[i] = cs * x + sn * z; a[i + 1] = cs * y + sn * v; a[i + 2] = cs * z - sn * x; a[i + 3] = cs * v - sn * y }
    /* v29: lying down. The whole body turns on its back round the hips, which go down to the floor; o.lie0 is what the one before did, so one gets down and up in the same second as any change */
    { const e = o.from && o.u < 1 ? o.u * o.u * (3 - 2 * o.u) : 1, lie = (o.lie || 0) * e + (o.from && o.u < 1 ? (o.lie0 || 0) * (1 - e) : 0); if (lie > .001) { const h = -lie * Math.PI / 4, sn = Math.sin(h), cs = Math.cos(h), a = F.Q; for (let j = 0; j < J; j++) { const i = j * 4, x = a[i], y = a[i + 1], z = a[i + 2], v = a[i + 3]; a[i] = cs * x + sn * v; a[i + 1] = cs * y - sn * z; a[i + 2] = cs * z + sn * y; a[i + 3] = cs * v - sn * x } F.r = F.r.slice(); F.r[1] += (.07 - F.r[1]) * lie; F.r[0] *= 1 - lie; F.r[2] *= 1 - lie } }
    /* the bones, from the hips outwards; turns are already those of the room */
    const B = new Float32Array(J * 12 + 12), P = [], R = [], k = p.rest[0][1] / this.D.people[0].rest[0][1]; for (let j = 0; j < J; j++) { const x = F.Q[j * 4], y = F.Q[j * 4 + 1], z = F.Q[j * 4 + 2], w = F.Q[j * 4 + 3], m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], a = this.pc[j], r = p.rest[j]; R.push(m); if (a < 0) P.push(F.r.map((v, i) => v * k * (o.plain ? 1 : i === 1 ? 1.15 * (o.look && o.look.form ? o.look.form[0] : 1) : 1.12))); else { const d = this.bone(j, p, o.plain, o.look), M = R[a], q = P[a]; P.push([0, 1, 2].map(i => q[i] + M[i * 3] * d[0] + M[i * 3 + 1] * d[1] + M[i * 3 + 2] * d[2])) } }
    const PR = o.plain ? null : FORM, R0 = [];
    const go = o.from && o.u < 1 ? o.u * o.u * (3 - 2 * o.u) : 1; if (o.h0 && go < 1) this.reach(o.h0, p, R, P, k, o.look, 1 - go); if (o.hands && go > 0) this.reach(o.hands, p, R, P, k, o.look, go);
    for (let j = 0; j < J; j++) { let m = R[j]; const r = p.rest[j]; if (PR) m = this.shape(m, j, p, o.look); R0.push(m); for (let i = 0; i < 3; i++) { B[j * 12 + i * 4] = m[i * 3]; B[j * 12 + i * 4 + 1] = m[i * 3 + 1]; B[j * 12 + i * 4 + 2] = m[i * 3 + 2]; B[j * 12 + i * 4 + 3] = P[j][i] - m[i * 3] * r[0] - m[i * 3 + 1] * r[1] - m[i * 3 + 2] * r[2] } }
    B[J * 12] = B[J * 12 + 5] = B[J * 12 + 10] = 1;                          /* the ground */
    gl.viewport(at.x, this.cv.height - at.y - at.px, at.px, at.px); gl.useProgram(this.pr);
    const c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), tl = o.tilt == null ? .08 : o.tilt, ct = Math.cos(tl), st = Math.sin(tl); gl.uniformMatrix3fv(this.u.V, false, [c, st * s, -ct * s * 1, 0, ct, st, s, -st * c, ct * c]); gl.uniform4fv(this.u.B, B); const z = o.look && o.look.fig ? 1.03 : 1.24; gl.uniform4f(this.u.C, 0, 0, z, 0);
    const I = o.ink; gl.uniform3fv(this.u.hi, I.hi); gl.uniform3fv(this.u.lo, I.lo); gl.uniform3fv(this.u.ac, I.ac);
    const part = o.look && !o.plain && o.look.part || 0; gl.uniform2f(this.u.Z, o.stone || 0, part); let parts = p.parts; if (o.look && o.look.hair != null) { const d = this.who[o.look.hair]; parts = parts.filter(q => q.k !== 'hair' && q.k !== 'hat'); if (d && d.up) parts = parts.concat(d.parts.filter(q => q.k === 'hair' || q.k === 'hat').map(q => q.d2 || (q.d2 = Object.assign({}, q, { don: d })))) } if (o.look && o.look.fig && this.mime) { parts = this.body(o.look, p, k); if (!parts) return null } if (o.with) parts = parts.concat(this.band(o.with, p, k)); if (o.bones) o.bones(P);
    const L = o.plain ? null : o.look || PLAIN; let don; if (L) { gl.uniform3fv(this.u.SK, L.skin || PLAIN.skin); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.words()) }
    for (const q of parts) { if (o.just && !o.just.includes(q.k)) continue; if (o.with) gl.uniform2f(this.u.Z, q.k === 'band' ? (o.stone || 0) * (o.stone || 0) : o.stone || 0, q.k === 'band' ? 0 : part); gl.bindBuffer(gl.ARRAY_BUFFER, q.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ib); [[3, gl.SHORT, true, 0], [3, gl.BYTE, true, 8], [2, gl.UNSIGNED_SHORT, true, 12], [4, gl.UNSIGNED_BYTE, false, 16], [4, gl.UNSIGNED_BYTE, true, 20]].forEach(([m, t, no, of], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, m, t, no, 24, of) }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tt); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q.nt || q.tt); gl.uniform4f(this.u.K, q.k === 'hair' || q.k === 'brow' ? .42 : 0, q.nt ? 1 : 0, q.k === 'skin' ? 1.0 : q.k === 'suit' ? 1.15 : q.k === 'band' ? 1.1 : 1, q.k === 'band' ? 1 : o.accent == null ? 1 : o.accent); 
      if (q.k === 'mime') { if (q.m === 'eye' && ((o.t || 0) + (o.look.seed || 0)) % 3.7 < .13) continue;   /* they blink */   /* rrmime.js: heads and hands are a stone, the rest is ink, one thing is the colour of the station */
        const F = L.fig, T = G.RRMime.TONE, own = !o.stone && (q.m === 'red' ? [.86, .13, .1] : L.c && L.c[q.m]), warm = own || (I.lit ? I.hi : [I.hi[0] * 1.1, I.hi[1] * 1.04, I.hi[2] * .96]); gl.uniform3fv(this.u.hi, warm); const loud = !own && !L.plain && (q.m === 'loud' || q.m === F.loud), word = q.m === (L.on || 'top') && L.word != null; gl.uniform4f(this.u.K, 0, 0, 1, o.stone ? 0 : loud ? 1 : 0); gl.uniform4f(this.u.Y, 1, F.freq || 92, q.m === 'skin' && !o.stone ? 0 : 1, o.stone ? (q.m === 'skin' ? .74 : .56) : own ? 1 : q.m === 'loud' && L.plain ? .6 : F[q.m + 'T'] == null ? T[q.m] : F[q.m + 'T']); gl.uniform4f(this.u.Q, F.pat != null && q.m === (F.patOn || 'top') ? F.pat : q.m === 'top' && F.bands ? 4 : 9, 0, 0, 0); gl.uniform4f(this.u.HC, 0, 9, 0, 0); const big = 1 + ((L.big || 1) - 1) * .5, ln = at.px * .036 * big; gl.uniform4f(this.u.DC, p.rest[3][2], p.rest[3][1] - .012, L.word || 0, word ? big : 0); gl.uniform2f(this.u.TX, Math.max(0, Math.min(1, (ln - 3.2) / 2.6)), F.wear === 'coat' && q.m === 'coat' ? 1 : 0);   /* a print too small to read is left out: from far away a shirt is a shirt */
      } else if (L) { const sk = q.k === 'skin' || q.k === 'eyes', suit = q.k === 'suit', band = q.k === 'band'; if (q.k === 'eyes' || q.k === 'brow') continue; gl.uniform4f(this.u.Y, 1, 92, sk ? 0 : suit || band ? 1 : q.k === 'shoes' ? 2 : 3, suit ? (L.tone == null ? .5 : L.tone) * (q.drop ? .6 : 1) : band ? 1 : q.k === 'hair' ? L.grey || .1 : q.k === 'hat' ? .25 : .16);
        gl.uniform4f(this.u.Q, band ? 9 : L.pat || 0, L.mask == null ? 1 : L.mask, L.seed || 0, o.t || 0); gl.uniform4f(this.u.DC, p.rest[3][2], p.rest[3][1] + .012, L.word || 0, suit && L.word != null ? 1 : 0); const hc = sk ? p.rest[5] : null; gl.uniform4f(this.u.HC, 0, hc ? hc[1] + .042 * k : 9, hc ? hc[2] + .02 : 0, hc ? 1 : 0); if (suit && L.plain) gl.uniform4f(this.u.K, 0, 0, 1, 0) } else gl.uniform4f(this.u.Y, 0, 0, 0, 0);
      if (q.don !== don) { don = q.don; gl.uniform4fv(this.u.B, don ? this.other(B, R0, P, don) : B) } { const cut = o.wink && q.k === 'mime' && q.m === 'eye' ? Math.min(EGG, q.n_i / 2) : 0; gl.drawElements(gl.TRIANGLES, q.n_i - cut, gl.UNSIGNED_SHORT, cut * 2) } }
    at.z = z; return at;
  };
  /* what they wear on the chest: our own words, sixteen of them on one sheet */
  const EGG = 1680;   /* v38: one eye of the two, in corners (rrmime.js egg: 14 rows of 20, 6 each): a wink leaves it out */
  const PLAIN = { skin: [.62, .47, .38] };
  C.words = function () { if (this.wt) return this.wt; const c = document.createElement('canvas'), g = c.getContext('2d'), gl = this.gl; c.width = c.height = 2048; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#fff';
    (G.RRFolk ? G.RRFolk.WORDS : []).slice(0, 64).forEach((w, i) => { const X = i % 8 * 256 + 128, Y = (i >> 3) * 256 + 128; if (w === '(o)') { g.lineWidth = 8; [54, 35, 15].forEach((r, k) => { g.beginPath(); g.arc(X - 8 + k * 14, Y, r, 0, 6.3); g.stroke() }); return } if (w === '|||') { for (let k = 0; k < 5; k++) { const h = [20, 40, 56, 32, 16][k]; g.fillRect(X - 62 + k * 27, Y - h, 16, 2 * h) } return }
      const font = z => g.font = `800 ${z}px "Roboto Flex", Geologica, Arial, sans-serif`, parts = w.split(' '); let L = [w], best = 0; for (let n = 1; n <= Math.min(4, parts.length); n++) for (let m = 0; m < 1 << (parts.length - 1); m++) { const T = [parts[0]]; for (let q = 1; q < parts.length; q++) if (m >> (q - 1) & 1) T.push(parts[q]); else T[T.length - 1] += ' ' + parts[q]; if (T.length !== n) continue; font(100); const z = Math.min(210 / T.length, 100 * 232 / Math.max(...T.map(l => g.measureText(l).width))); if (z > best) { best = z; L = T } } font(best); L.forEach((l, q) => g.fillText(l, X, Y + (q - (L.length - 1) / 2) * best * .98 + best * .05)) });
    this.wt = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.wt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return this.wt };
  /* the figure: longer legs, long lower arms, a small head on a longer neck, narrow; the same rule for every body, so the
     ready-made bodies become one family. along: longer in the direction of the bone; thin: across it */
  const FORM = { thigh: [1.15, .9], shin: [1.18, .88], fore: [1.08, .9], arm: [1.05, .9], neck: [1.3, .92], head: [.9, .9], hand: [1.04, .96], foot: [1.1, .98], toe: [1.12, 1], spine: [1.02, .94], spine1: [1.03, .93], chest: [1.02, .95], clav: [.97, .97], hips: [1, .94] };
  const NEXT = { thigh: 'shin', shin: 'foot', fore: 'hand', arm: 'fore', neck: 'head', spine: 'spine1', spine1: 'chest', chest: 'neck' };
  C.axis = function (j, p, L) { const X = p.ax || (p.ax = {}), key = L && L.form ? L.form.join() : 0, A = X[key] || (X[key] = []), fm = L && L.form || [1, 1, 1]; if (A[j]) return A[j]; const nm = this.D.joints[j][0], sd = /[LR]$/.test(nm) ? nm.slice(-1) : '', b = sd ? nm.slice(0, -1) : nm, n = NEXT[b], F = FORM[b] || [1, 1]; let a = [0, 1, 0]; if (n) { const k = this.D.joints.findIndex(q => q[0] === n + sd), d = p.rest[k].map((v, i) => v - p.rest[j][i]), l = Math.hypot(...d); a = d.map(v => v / l) } else if (b === 'foot' || b === 'toe') a = [0, 0, 1]; const leg = b === 'thigh' || b === 'shin', hd = b === 'head', g = F[0] * (leg ? fm[0] : hd ? fm[2] : 1), t = F[1] * (hd ? fm[2] : b === 'hand' || b === 'foot' || b === 'toe' || b === 'neck' ? 1 : fm[1]), S = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S.push((r === c ? t : 0) + (g - t) * a[r] * a[c]); return A[j] = S };
  C.shape = function (m, j, p, L) { const S = this.axis(j, p, L), o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(m[r * 3] * S[c] + m[r * 3 + 1] * S[3 + c] + m[r * 3 + 2] * S[6 + c]); return o };
  C.other = function (B, R0, P, d) { const O = this.B2 || (this.B2 = new Float32Array(B.length)); O.set(B); for (let j = 3; j < 6; j++) { const u = j === 5 ? 1.07 : 1, m = R0[j].map(v => v * u), r = d.rest[j]; for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) O[j * 12 + i * 4 + c] = m[i * 3 + c]; for (let i = 0; i < 3; i++) O[j * 12 + i * 4 + 3] = P[j][i] - m[i * 3] * r[0] - m[i * 3 + 1] * r[1] - m[i * 3 + 2] * r[2] } return O };
  C.bone = function (j, p, plain, L) { const a = this.pc[j], d = p.rest[j].map((v, i) => v - p.rest[a][i]); if (plain) return d; const S = this.axis(a, p, L); return [0, 1, 2].map(i => S[i * 3] * d[0] + S[i * 3 + 1] * d[1] + S[i * 3 + 2] * d[2]) };
  /* hands on an instrument: L and R are places before the chest (or in the room, if a fourth number is given); the elbows find their own way */
  C.reach = function (H, p, R, P, k, L, hw) {
    const N = this.D.joints.map(j => j[0]), ix = n => N.indexOf(n), sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), mul = (m, v) => [0, 1, 2].map(i => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = len(a) || 1; return a.map(v => v / l) }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const swing = (a, b) => { a = nrm(a); b = nrm(b); const c = dot(a, b), v = crs(a, b), q = 1 / (1 + Math.max(-.999, c)); return [c + v[0] * v[0] * q, v[0] * v[1] * q - v[2], v[0] * v[2] * q + v[1], v[1] * v[0] * q + v[2], c + v[1] * v[1] * q, v[1] * v[2] * q - v[0], v[2] * v[0] * q - v[1], v[2] * v[1] * q + v[0], c + v[2] * v[2] * q] }, mm = (a, b) => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]));
    const ch = ix('chest'); for (const s of ['L', 'R']) { const h = H[s]; if (!h) continue; const a = ix('arm' + s), f = ix('fore' + s), w = ix('hand' + s), keep = [R[a].slice(), R[f].slice(), R[w].slice()], S = P[a], r1 = this.bone(f, p, 0, L), r2 = this.bone(w, p, 0, L), l1 = len(r1), l2 = len(r2); let T = h.length > 3 ? h.slice(0, 3).map(v => v * k) : mul(R[ch], h).map((v, i) => v * k + P[ch][i]), d = sub(T, S), D = Math.min(len(d), (l1 + l2) * .985); d = nrm(d); T = S.map((v, i) => v + d[i] * D);
      const sg = s === 'L' ? 1 : -1, pole = mul(R[ch], H['e' + s] || [sg * .7, -1, -.45]), pr = nrm(sub(pole, d.map(v => v * dot(pole, d)))), c = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))), sn = Math.sqrt(1 - c * c), E = S.map((v, i) => v + d[i] * l1 * c + pr[i] * l1 * sn);
      R[a] = mm(swing(mul(R[a], r1), sub(E, S)), R[a]); R[f] = R[a].slice(); R[f] = mm(swing(mul(R[f], r2), sub(T, E)), R[f]); R[w] = R[f].slice(); if (H['v' + s]) R[w] = mm(swing(mul(R[w], r2), H['v' + s]), R[w]); P[f] = E; P[w] = T;
      /* half on the way there: between how the arm hangs and where the hand goes */
      if (hw != null && hw < 1) { [a, f, w].forEach((j, i) => { const M = R[j].map((v, q) => keep[i][q] * (1 - hw) + v * hw), x = nrm(M.slice(0, 3)), y0 = M.slice(3, 6), d = dot(x, y0), y = nrm(y0.map((v, q) => v - x[q] * d)); R[j] = [...x, ...y, ...crs(x, y)] }); P[f] = S.map((v, i) => v + mul(R[a], r1)[i]); P[w] = P[f].map((v, i) => v + mul(R[f], r2)[i]) } }
  };
  /* one metre of these people is 1/1.75 of a grown person; the middle of the cell is .55 of their metre above the feet */
  C.put = function (g, c, X, Y, h) { if (!c) return; const px = c.px, u = h / 1.1, S = 2 / c.z * u; g.drawImage(this.cv, c.x, c.y, px, px, X - S / 2, Y - .55 * u - S / 2, S, S) };
  G.RRCast = RRCast;
})(typeof window !== 'undefined' ? window : this);
