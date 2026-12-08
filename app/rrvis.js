/* rrvis.js — the station visuals of the 6.20 player (approved again 08.12), as a layer for the new app.
   One WebGL2 field made from the record itself: the cover smeared into slow fields, each station its own way
   (light lines, ink, moiré, waves...), answering the bass and the mids. The scene dissolves it into the tunnel and the
   car windows. Slow fields only: no strobe. The shader is the player's own (site/radio/rr.js), copied as is. */
(function (G) {
  const VS='#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}';
  const FS1=`#version 300 es
precision highp float;uniform sampler2D uA,uP,uF,uS;uniform vec2 uR;uniform float uT,uTr,uK,uD,uMv,uMs,uDir;uniform vec3 uHc;uniform float uSd,uEc;uniform int uVar;uniform vec4 uAu;out vec4 o;
vec2 mir(vec2 u){return 1.-abs(1.-mod(u,2.));}
float hsh(float n){return fract(sin(n*91.73)*43758.55);}
float spec(float x){return texture(uS,vec2(clamp(x,0.,1.),.5)).r;}
float lumT(sampler2D s,vec2 u){return dot(texture(s,mir(u)).rgb,vec3(.3,.59,.11));}
void main(){float asp=uR.x/uR.y;vec2 uv0=gl_FragCoord.xy/uR,p=(gl_FragCoord.xy-.5*uR)/uR.y;float bass=uAu.x,mid=uAu.y,t=uT,r=length(p);
 vec2 w=p+.055*vec2(sin(p.y*2.6+t*.13)+.5*sin(p.y*6.1-t*.09),cos(p.x*2.4-t*.11)+.5*cos(p.x*5.3+t*.07))*(1.+mid*.5);
 w*=1.-.05*uD-.015*bass;w.x+=uDir*uMs*1.6;vec2 uv=w/max(asp,1.)+.5;
 float R=uTr*1.7,trm=uTr>=.999?1.:1.-smoothstep(R-.2,R+.2,r);
 vec3 soft=mix(textureLod(uP,mir(uv),6.).rgb,textureLod(uA,mir(uv),6.).rgb,trm);soft=mix(soft,uHc*(.25+dot(soft,vec3(.33))*1.5),.6);vec3 col=soft*(.42+.2*bass);float ln=0.,sp=spec(uv0.x);
 if(uVar==1){float N=46.,Ls=uR.y/N,y=gl_FragCoord.y,k0=floor(y/Ls),best=0.;
  for(int j=-4;j<=4;j++){float k=k0+float(j),yk=(k+.5)*Ls,py=(yk-.5*uR.y)/uR.y;vec2 u2=vec2(uv.x,py/max(asp,1.)+.5);float lum=mix(lumT(uP,u2),lumT(uA,u2),trm),d=(lum-.32)*Ls*(2.+7.*sp*(.5+bass+mid));best=max(best,smoothstep(1.5,.2,abs(y-(yk+d)))*(.3+.7*lum));}
  ln=best*.8;col*=.34;}
 if(uVar==2){float L2=mix(lumT(uP,uv),lumT(uA,uv),trm),q=L2*6.+t*.035+sp*.5,c=1.-abs(fract(q)-.5)*2.;ln=smoothstep(.9,1.,c)*(.4+.6*L2)*.8;col*=.4;}
 if(uVar==4){float rw=floor(p.y*(12.+floor(uSd*10.))),band=exp(-pow((fract(p.y*16.)-.5)*7.,2.)),run=smoothstep(.55,1.,fract(p.x*.45+hsh(rw)-t*.035*(.4+hsh(rw+3.))*(1.+uAu.z*3.)));ln=band*run*(.35+.65*spec(hsh(rw)))*(.7+uAu.w*1.6+uAu.z*.8);col*=.36;}
 if(uVar==5){float L5=mix(lumT(uP,uv),lumT(uA,uv),trm);vec2 c5=vec2(.3+uSd*.25,.05+sin(t*.05)*.1),f5=vec2(30.+uSd*20.)*(1.+bass*.18);float q5=sin(length(p-c5)*f5.x-t*.35*(1.+mid))*sin(length(p+c5)*f5.y+t*.27);ln=smoothstep(.8-uAu.w*.25,1.,q5)*(.3+.7*L5)*(.6+bass*.9);col*=.42;}
 if(uVar==6){float L6=mix(lumT(uP,uv),lumT(uA,uv),trm),q6=sin(p.y*(40.+uSd*16.)+sin(p.x*2.6+t*.25)*2.4*(1.+mid*1.4)-t*.45*(1.+bass));ln=smoothstep(.75,1.,q6)*(.25+.5*L6)*smoothstep(.45,-.1,p.y)*(.7+bass*.8);col*=.52;}
 if(uVar==7){vec2 q7=uv;for(int i=0;i<3;i++)q7+=.035*vec2(sin(q7.y*5.+t*.05*(1.+mid*2.)+uSd*9.),cos(q7.x*4.-t*.04+uSd*5.))*(1.+mid*1.2);vec3 ik=mix(textureLod(uP,mir(q7),2.4).rgb,textureLod(uA,mir(q7),2.4).rgb,trm);float L7=dot(ik,vec3(.33));col=mix(col,mix(ik,uHc*(.25+L7*1.5),.4)*(.5+bass*.45),.72);ln=smoothstep(.96,1.,1.-abs(fract(L7*3.+t*.012)-.5)*2.)*.35;}
 col+=soft*ln*.6+vec3(ln)*.5;
 {float kn=floor(2.+uSd*5.),ca=cos(t*.01+uSd*6.),sa=sin(t*.01+uSd*6.);vec2 kp=mat2(ca,-sa,sa,ca)*p;float ka=atan(kp.y,kp.x),kr=length(kp)*(.7+uSd*.7)*(1.-bass*.06);ka=mod(ka,6.2832/kn);ka=abs(ka-3.1416/kn);vec2 ku=vec2(cos(ka),sin(ka))*kr+.5+vec2(sin(t*.02),cos(t*.017))*.08;
  vec3 ec=mix(textureLod(uP,mir(ku),3.).rgb,textureLod(uA,mir(ku),3.).rgb,trm);col+=mix(ec,uHc*dot(ec,vec3(.4)),.45)*uEc*(.24+.32*bass+.18*uAu.w);}
 col*=1.+bass*.22;
 float spd=pow(hsh(floor(gl_FragCoord.y/uR.y*70.)),9.)*(.6+.4*sin(p.x*4.-uT*30.*uDir));col+=(soft*1.6+.06)*spd*uMv*.9;
 float ring=exp(-pow((r-uK*1.1)*9.,2.))*(1.-uK)*step(.001,uK);col+=(soft*1.6+.15)*ring*.55;
 float tr=exp(-pow((r-R)*7.,2.))*sin(3.14159*uTr);col+=(soft*1.4+.08)*tr*.5;
 vec2 f=(uv0-.5)*(1.-.0018*(.5+bass))+.5;col=mix(col,max(col,texture(uF,f).rgb*.93),.82);
 o=vec4(clamp(col,0.,1.),1.);}`;
  const FS2=`#version 300 es
precision highp float;uniform sampler2D uF;uniform vec2 uR;uniform float uDay;out vec4 o;
void main(){vec2 uv=gl_FragCoord.xy/uR;vec3 c=texture(uF,uv).rgb;c=pow(c,vec3(1.1));if(uDay>.5){float l=dot(c,vec3(.33));c=mix(vec3(.91,.9,.87),vec3(.07,.07,.1)+(c-l)*.7,clamp(l*1.7,0.,1.));}o=vec4(c,1.);}`;
  const SV = { fresh: 4, clock: 7, global: 5, club: 0, cellar: 1, tube: 6, taste: 3 }, SE = { fresh: .45, clock: .6, global: .7, club: .35, cellar: .4, tube: .8, taste: .9 }, STH = { fresh: 200, clock: 160, global: 36, club: 330, cellar: 88, tube: 14, taste: 44 };
  const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }; return [f(0), f(8), f(4)] };
  function RRVis() {
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 2; this.ok = false; this.A = null; this.P = null; this.trT = 0; this.sd = Math.random(); this.cur = 0; this.fb = []; this.tx = []; this.U1 = {}; this.U2 = {}; this.tex = new WeakMap(); this.spD = new Uint8Array(64); this.url = '';
    try {
      const gl = this.gl = this.c.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) return;
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x };
      const pg = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p };
      this.P1 = pg(FS1); this.P2 = pg(FS2);
      this.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 40, 48, 255])); this.par(0);
      this.sTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 1, 0, gl.RED, gl.UNSIGNED_BYTE, this.spD); this.par(0);
      this.ok = true;
    } catch (e) { this.ok = false; this.err = String(e.message || e) }
  }
  RRVis.prototype.par = function (m) { const gl = this.gl; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE) };
  RRVis.prototype.mk = function (w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.par(0); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [f, t] };
  RRVis.prototype.T = function (ob) { const gl = this.gl; if (!ob || !ob.o) return this.blank; let t = this.tex.get(ob); if (!t) { t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ob.o) } catch (e) { return this.blank } gl.generateMipmap(gl.TEXTURE_2D); this.par(1); this.tex.set(ob, t) } return t };
  /* the record: a square crop, 512 px; a new one fades in over 3.6 s */
  RRVis.prototype.cover = function (url) {
    if (!url || url === this.url) return; this.url = url; const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { if (this.url !== url) return; try { const o = document.createElement('canvas'); o.width = o.height = 512; const w0 = im.naturalWidth, h0 = im.naturalHeight, z = Math.min(w0, h0); o.getContext('2d').drawImage(im, (w0 - z) / 2, (h0 - z) / 2, z, z, 0, 0, 512, 512); o.getContext('2d').getImageData(0, 0, 1, 1); this.P = this.A || { o }; this.A = { o }; this.trT = performance.now(); this.sd = Math.random() } catch (e) { } };
    im.src = url;
  };
  /* one frame at half size: a = {bass, mid, high, flux} 0..1, spec = 32 bands 0..1, k = station, day = light palette */
  RRVis.prototype.draw = function (now, W, H, k, a, spec, day) {
    if (!this.ok) return null; const gl = this.gl, w = Math.max(2, W * .5 | 0), h = Math.max(2, H * .5 | 0), P1 = this.P1, P2 = this.P2, U1 = this.U1, U2 = this.U2, u = (p, U, n) => U[n] || (U[n] = gl.getUniformLocation(p, n));
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; for (let i = 0; i < 2; i++) { if (this.fb[i]) { gl.deleteFramebuffer(this.fb[i]); gl.deleteTexture(this.tx[i]) }[this.fb[i], this.tx[i]] = this.mk(w, h) } }
    for (let i = 0; i < 64; i++) this.spD[i] = Math.min(255, (spec ? spec[i >> 1] || 0 : 0) * 255);
    const hasP = this.P && this.P !== this.A, p = hasP ? Math.min(1, Math.max(0, (now - this.trT) / 3600)) : 1;
    gl.viewport(0, 0, w, h); const nx = 1 - this.cur; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb[nx]); gl.useProgram(P1);
    [[this.T(this.A), 'uA'], [this.T(hasP ? this.P : this.A), 'uP'], [this.tx[this.cur], 'uF']].forEach(([x, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u(P1, U1, n), i) });
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.sTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 1, gl.RED, gl.UNSIGNED_BYTE, this.spD); gl.uniform1i(u(P1, U1, 'uS'), 3);
    gl.uniform2f(u(P1, U1, 'uR'), w, h); gl.uniform1f(u(P1, U1, 'uT'), now / 1000); gl.uniform1f(u(P1, U1, 'uTr'), p); gl.uniform1f(u(P1, U1, 'uK'), 0); gl.uniform1f(u(P1, U1, 'uD'), 0);
    gl.uniform1f(u(P1, U1, 'uSd'), this.sd); gl.uniform1f(u(P1, U1, 'uEc'), SE[k] ?? .5); gl.uniform1i(u(P1, U1, 'uVar'), SV[k] ?? 3);
    { const hc = hsl((STH[k] ?? 200) / 360, .62, .55); gl.uniform3f(u(P1, U1, 'uHc'), hc[0], hc[1], hc[2]) }
    gl.uniform1f(u(P1, U1, 'uMv'), 0); gl.uniform1f(u(P1, U1, 'uMs'), 0); gl.uniform1f(u(P1, U1, 'uDir'), 1); gl.uniform4f(u(P1, U1, 'uAu'), a.bass || 0, a.mid || 0, a.high || 0, a.flux || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(P2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tx[nx]); gl.uniform1i(u(P2, U2, 'uF'), 0); gl.uniform2f(u(P2, U2, 'uR'), w, h); gl.uniform1f(u(P2, U2, 'uDay'), day ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); this.cur = nx;
    return this.c;
  };
  G.RRVis = RRVis;
})(typeof window !== 'undefined' ? window : this);
