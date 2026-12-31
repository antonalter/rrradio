/* the yard: a round Moscow block seen from inside, one window per track, a fir with garlands in the middle. Plain WebGL 2. */
const cv=$('#cv'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'}),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=s=>{let x=Math.sin(s*127.1+11.7)*43758.5453;return x-Math.floor(x)},TAU=Math.PI*2,lerp=(a,b,k)=>a+(b-a)*k,ease=x=>x*x*(3-2*x);
const mean=t=>{const o=[...t.p].map(Number);return o.reduce((a,b)=>a+b)/o.length};
/* the evening walks round the ring: gathering, table, dancing, morning */
const HS=[...TR].sort((a,b)=>mean(a)-mean(b)||a.e-b.e),FL=9,CO=Math.ceil(HS.length/FL),FH=3,H0=3.4,R=Math.max(26,CO*3.5/TAU),HT=H0+FL*FH+.9,SEG=TAU/CO,RI=R*Math.cos(SEG/2);
HS.forEach((t,i)=>{t.k=rnd(i+1);t.l=.1;t.c=i/FL|0;t.fl=t.c%2?FL-1-i%FL:i%FL;t.an=(t.c+.5)*SEG;t.wy=H0+t.fl*FH+1.72});
const hsl=(h,s,l)=>{const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))};return[f(0),f(8),f(4)]};

/* ---- sound for the tree. YouTube keeps its sound closed to the page, so by default the tree follows the track's tempo; one button lets it hear the real thing */
const BPM={house:122,techno:128,disco:116,leftfield:116,synth:118,rock:124,heavy:126,afro:112,latin:104,brazil:104,soul:106,dub:80,psych:112,kraut:120,ethio:100,film:92,jazz:96,spirit:90,folk:90,dream:88,modern:70,ambient:60};
const A={low:.1,mid:.1,high:.1,src:null,h:new Float32Array(48),pk:[.2,.2,.2],acc:0,ct:0,cl:0,burst:0};let an=null,fq=null;
async function listen(){if(an){A.src.getTracks().forEach(t=>t.stop());an=null;$('#ear').setAttribute('aria-pressed',false);return toast('Ёлка снова идёт по темпу песни')}
 const tab=/Chrome\//.test(navigator.userAgent)&&!/Mobile|Android/.test(navigator.userAgent)&&navigator.mediaDevices?.getDisplayMedia;
 try{let s;if(tab){toast('Выбери эту вкладку и оставь включённым звук вкладки');s=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:1,width:160},audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},preferCurrentTab:true,selfBrowserSurface:'include',systemAudio:'include'});if(!s.getAudioTracks().length){s.getTracks().forEach(t=>t.stop());return toast('Звук вкладки не передан. Включи переключатель звука в этом окне')}}
  else s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  const ac=new(window.AudioContext||webkitAudioContext)();await ac.resume();an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.45;fq=new Uint8Array(an.frequencyBinCount);ac.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(an);A.src=s;an.hz=ac.sampleRate/1024;
  s.getAudioTracks()[0].onended=()=>{an=null;$('#ear').setAttribute('aria-pressed',false)};$('#ear').setAttribute('aria-pressed',true);toast(tab?'Ёлка слышит музыку':'Ёлка слушает комнату через микрофон. Звук никуда не уходит')
 }catch(e){toast('Без разрешения ёлка идёт по темпу песни')}}
function band(i,a,b){const x=a/an.hz|0,y=Math.min(fq.length,Math.ceil(b/an.hz));let s=0;for(let k=x;k<y;k++)s+=fq[k];s/=255*(y-x);A.pk[i]=Math.max(.12,A.pk[i]*.9985,s);return Math.pow(clamp(s/A.pk[i],0,1),i?1.6:2.4)}
function hear(dt,tm){let l,m,h;if(an){an.getByteFrequencyData(fq);l=band(0,35,150);m=band(1,300,2200);h=band(2,4000,12000)}
 else if(on&&cur&&ready&&P.getPlayerState()===1){const t=P.getCurrentTime()||0;if(t!==A.ct){if(Math.abs(t-A.cl)>.4)A.cl=t;else A.cl+=(t-A.cl)*.15;A.ct=t}A.cl+=dt;
  const b=A.cl*(cur.b||BPM[cur.g]||110)/60,f=b-Math.floor(b),e=clamp(cur.e/8,.2,1),bar=Math.floor(b)%4;l=Math.exp(-f*4.2)*(.35+.65*e)*(bar?.82:1);const f2=(b*2)%1,f4=(b+.5)%1;m=.25+.4*Math.exp(-f2*3)*e+.15*Math.sin(b/8*TAU);h=Math.exp(-f4*6)*(.25+.7*e)}
 else{l=.16+.1*Math.sin(tm*.9);m=.2+.1*Math.sin(tm*.6+1);h=.12}
 A.burst=Math.max(0,A.burst-dt*.9);l=Math.max(l,A.burst);h=Math.max(h,A.burst);
 const s=(o,n)=>o+(n-o)*(1-Math.exp(-dt*(n>o?(calm?3:26):(calm?2:7))));A.low=s(A.low,l);A.mid=s(A.mid,m);A.high=s(A.high,h);
 A.acc+=dt;let n=0;while(A.acc>1/60&&n++<48){A.acc-=1/60;A.h.copyWithin(1,0,47);A.h[0]=A.low}}

/* ---- small GL kit */
const M={mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 per(f,a,n,z){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])},
 look(e,c){const nz=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],z=nz([e[0]-c[0],e[1]-c[1],e[2]-c[2]]),x=nz(cr([0,1,0],z)),y=cr(z,x),d=v=>-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);return{m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1]),x,y,z}}};
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform mat4 V;uniform vec3 E;uniform float T,PX,H[48];uniform vec3 A,GC,WC;
const float R=${R.toFixed(3)},HT=${HT.toFixed(2)},H0=${H0.toFixed(2)},FH=${FH.toFixed(1)},CO=${CO.toFixed(1)};
float h1(float x){return fract(sin(x*127.1+11.7)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float wave(float s){float x=clamp(s,0.,1.)*46.;int i=int(x);return mix(H[i],H[i+1],fract(x));}
vec3 fog(vec3 c,vec3 p){float d=distance(p,E);return mix(c,vec3(.055,.125,.155),1.-exp(-d*d*.000018));}
`;
let U=[];
function prog(v,f){const s=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,HEAD+x);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o)+x);return o};const p=gl.createProgram();gl.attachShader(p,s(gl.VERTEX_SHADER,v));gl.attachShader(p,s(gl.FRAGMENT_SHADER,f));for(let i=0;i<5;i++)gl.bindAttribLocation(p,i,'a'+i);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={p};for(const n of['V','E','T','PX','H','A','GC','WC','K'])u[n]=gl.getUniformLocation(p,n);U.push(u);return u}
/* attributes: [size,data,per instance] */
function mesh(n,at,ix){const o={vao:gl.createVertexArray(),n,b:[]};gl.bindVertexArray(o.vao);at.forEach(([s,d,i],k)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),i===2?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,s,gl.FLOAT,false,0,0);if(i)gl.vertexAttribDivisor(k,1);o.b.push(b)});o.ins=ix||0;return o}
const show=(u,m,mode=gl.TRIANGLES)=>{gl.useProgram(u.p);gl.bindVertexArray(m.vao);m.ins?gl.drawArraysInstanced(mode,0,m.n,m.ins):gl.drawArrays(mode,0,m.n)};
const QUAD=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];

let pr,ms,wl;
const TH=18.4,TY=1.1,tr=y=>{const k=clamp((y-TY)/TH,0,1);return 6.7*Math.pow(1-k,.92)*(1+.07*Math.sin(k*46))+.08};
function build(){
 /* sky */
 const sky=prog(`layout(location=0) in vec2 a0;out vec2 q;void main(){q=a0;gl_Position=vec4(a0,.9999,1);}`,`in vec2 q;out vec4 o;uniform mat4 K;void main(){vec4 a=K*vec4(q,1,1);vec3 d=normalize(a.xyz/a.w-E);float y=clamp(d.y,0.,1.);vec3 c=mix(vec3(.075,.165,.2),vec3(.018,.05,.075),pow(y,.6));vec2 g=vec2(atan(d.z,d.x)*40.,d.y*60.);float s=h2(floor(g));vec2 f=fract(g)-.5;c+=step(.975,s)*smoothstep(.12,.0,length(f))*(.5+.5*sin(T*.7+s*900.))*y*1.3;o=vec4(c,1);}`);
 /* ring: walls, roof, ground. a1 = part: 0 yard side, 1 roof, 2 street side, 3 ground */
 const P0=[],K0=[],q4=(a,b,c,d,k)=>{P0.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)K0.push(k)},RO=R+10,p3=(r,a,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
 for(let i=0;i<CO;i++){const a=i*SEG,b=a+SEG;q4(p3(R,a,0),p3(R,b,0),p3(R,b,HT),p3(R,a,HT),0);q4(p3(R,a,HT),p3(R,b,HT),p3(RO,b,HT),p3(RO,a,HT),1);q4(p3(RO,b,0),p3(RO,a,0),p3(RO,a,HT),p3(RO,b,HT),2);q4([0,0,0],[0,0,0],p3(R,b,0),p3(R,a,0),3);q4(p3(RO,a,0),p3(RO,b,0),p3(340,b,0),p3(340,a,0),3)}
 const ring=prog(`in vec3 a0;in float a1;out vec3 w;flat out float k;void main(){w=a0;k=a1;gl_Position=V*vec4(a0,1);}`,`in vec3 w;flat in float k;out vec4 o;
 float line(float x,float t){float f=fwidth(x)+1e-4;return 1.-smoothstep(t,t+f*1.5,abs(x));}
 void main(){float r=length(w.xz),a=atan(w.z,w.x);a=a<0.?a+6.28318:a;float c=a/6.28318*CO;vec3 col;
 if(k<.5||k>1.5&&k<2.5){float f=(w.y-H0)/FH;vec2 id=vec2(floor(c),floor(f));float seam=max(line(fract(f+.5)-.5,.012),line((fract(c+.5)-.5)*2.,.012));
  vec3 base=mix(vec3(.235,.33,.35),vec3(.30,.37,.37),h2(id)*.7);float band=step(mod(id.x,8.),1.5);base=mix(base,vec3(.36,.30,.255),band*.55);if(w.y<H0)base*=.6;if(w.y>HT-.9)base*=.75;
  base*=.86+.2*ns(w.xy*.9+w.z);base*=1.-.55*seam;
  if(k<.5){float t=exp(-pow((w.y-7.)/15.,2.));vec3 l=vec3(.17,.23,.27)+GC*(.18+.62*wave(.85))*t*.62;float dr=mod(id.x+.0,8.);float dl=length(vec2((fract(c/8.)*8.-4.5)*3.5,w.y-3.2));l+=vec3(1.,.66,.32)*.62*exp(-dl*dl*.075);col=base*l*1.25;
   float ao=smoothstep(0.,2.2,w.y);col*=.6+.4*ao;}
  else{vec2 g=vec2(fract(c)-.5,fract(f)-.55);float in_=step(abs(g.x),.27)*step(abs(g.y),.27)*step(H0,w.y)*step(w.y,HT-.9);float q=h2(id+7.);col=base*vec3(.16,.22,.26);col=mix(col,q>.66?mix(vec3(.62,.42,.2),vec3(.4,.5,.5),step(.9,q))*.8:vec3(.03,.06,.08),in_);}
 }else if(k<1.5){col=vec3(.40,.50,.54)*(.62+.3*ns(w.xz*.7));float e=min(r-R,R+10.-r);col=mix(vec3(.62,.70,.72)*.8,col,smoothstep(.25,.5,e));float v=mod(a/6.28318*CO,4.);vec2 g=vec2((v-2.)*3.9,r-R-5.);float bx=max(abs(g.x)-.9,abs(g.y)-.7);col=mix(col,vec3(.12,.2,.24),1.-smoothstep(0.,.12,bx));col*=.6;}
 else{float n=ns(w.xz*.55)+.5*ns(w.xz*2.3)+.25*ns(w.xz*7.);col=vec3(.30,.40,.45)*(.55+.32*n);
  if(r<R){float path=exp(-pow((r-R*.72)/2.1,2.)),ste=0.;float ra=fract(a/6.28318*8.-.06)-.5;path=max(path,exp(-pow(ra*r*.785/1.15,2.)*2.)*step(9.,r));col=mix(col,vec3(.165,.215,.235)*(.8+.35*ns(w.xz*5.)),path*.62);
   float d=clamp(r/R,0.,1.);float g=exp(-r*r*.0095);col+=col*GC*(.35+2.6*wave(.12+d*.75))*g*1.9;col+=col*WC*exp(-r*r*.02)*.9;col*=1.-.62*smoothstep(5.2,1.,r);col*=1.-.4*smoothstep(R-2.5,R,r);
   float la=fract(a/6.28318*8.+.5)-.5;vec2 lp=vec2(la*r*.785,r-R*.56);col+=vec3(1.,.68,.36)*.30*exp(-dot(lp,lp)*.06);float en=fract(c/8.)*8.-4.5;lp=vec2(en*3.5*r/R,r-R+1.);col+=vec3(1.,.66,.33)*.26*exp(-dot(lp,lp)*.05);}
  else{float st=line(fract(w.x/46.)-.5,.09)+line(fract(w.z/52.)-.5,.08);col=mix(col*.55,vec3(.36,.26,.16)*.5,clamp(st,0.,1.)*.7);}
  col+=.05*step(.996,h2(floor(w.xz*14.)))*(.4+A.z);}
 o=vec4(fog(col,w),1);}`);
 const ringM=mesh(K0.length,[[3,P0],[1,K0]]);
 /* windows */
 const wp=[],wc=[];HS.forEach(t=>{wp.push(t.an,t.wy,t.k,L[t.g]);wc.push(...hsl(L[t.g],L[t.g]>100?.55:.9,.64))});wl=new Float32Array(HS.length*2);
 const win=prog(`in vec2 a0;in vec4 a1;in vec3 a2;in vec2 a3;out vec2 q;out vec3 c,w;flat out vec4 i;flat out vec2 l;void main(){q=a0;c=a2;i=a1;l=a3;float r=${(RI-.06).toFixed(3)};vec3 n=vec3(cos(a1.x),0,sin(a1.x)),t=vec3(-n.z,0,n.x);w=n*r+t*a0.x*.98+vec3(0,a1.y+a0.y*.98,0);gl_Position=V*vec4(w,1);}`,`in vec2 q;in vec3 c,w;flat in vec4 i;flat in vec2 l;out vec4 o;
 float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return max(d.x,d.y);}
 void main(){float aa=fwidth(q.x)*1.2;vec2 p=q;float k=floor(i.z*7.);vec3 night=vec3(.028,.062,.08)+GC*.035*(.4+wave(.9))*(1.+p.y*.4);
 vec3 room=c*(.72+.38*p.y)*1.05+vec3(.16,.09,.02);room*=1.-.25*length(p*vec2(.8,.6));float s=0.;
 if(k==0.)s=step(.52,abs(p.x));else if(k==1.)s=max(step(length(p-vec2(.34,-.18)),.2),step(bx(p-vec2(.34,-.75),vec2(.32,.4)),0.));
 else if(k==2.){s=step(bx(p-vec2(-.35,-.85),vec2(.2,.2)),0.);for(int j=-2;j<3;j++){float a=float(j)*.4;vec2 d=p-vec2(-.35+float(j)*.13,-.42);d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;s=max(s,step(length(d/vec2(.07,.34)),1.));}}
 else if(k==3.){s=max(step(abs(p.x),.012)*step(.5,p.y),step(abs(p.x),.4*(.72-p.y)*1.4)*step(.3,p.y)*step(p.y,.6));}
 else if(k==4.){s=max(step(length((p-vec2(-.4,-.72))/vec2(.3,.3)),1.),step(length(p-vec2(-.14,-.44)),.17));s=max(s,step(abs(p.x+.24),.05*(1.-(p.y+.3)*4.))*step(-.34,p.y)*step(p.y,-.16));s=max(s,step(abs(p.x+.05),.05*(1.-(p.y+.3)*4.))*step(-.34,p.y)*step(p.y,-.16));}
 room=mix(room,room*.24,s*.9);if(k==5.){for(int j=0;j<7;j++){float fj=float(j);vec2 d=p-vec2(-.82+fj*.27,.62-.16*sin(fj/6.*3.14));room+=(.5+.5*cos(vec3(0,2.1,4.2)+fj*1.7))*exp(-dot(d,d)*90.)*(.6+.8*sin(T*1.1+fj*1.9+i.x*9.));}}
 vec3 col=mix(night,room,l.x);if(l.y<0.){col=vec3(.03,.055,.068)*(1.+.8*step(.5,fract(p.y*4.)));}
 float fr=bx(p,vec2(.9));float f=max(smoothstep(-aa,aa,fr),1.-smoothstep(.035,.035+aa,abs(p.x)));if(i.z>.4)f=max(f,(1.-smoothstep(.03,.03+aa,abs(p.y-.38)))*step(p.x,0.));
 vec3 fc=vec3(.36,.44,.46)*.62+GC*.13*wave(.85)+c*l.x*.16;if(l.y>.5)fc=mix(fc,vec3(1.,.95,.84),l.y>1.5?1.:.55);col=mix(col,fc,f);
 float sill=step(p.y,-.9);col=mix(col,vec3(.6,.7,.73)*(.55+l.x*.5),sill);o=vec4(fog(col,w),1);}`);
 const winM=mesh(6,[[2,QUAD],[4,wp,1],[3,wc,1],[2,wl,2]],HS.length);
 /* boxes: balconies, doors, canopies, benches, lamp posts, sheds, the city outside. a1 pos, a2 half size, a3 angle+colour kind */
 const bp=[],bs=[],bk=[],box=(r,a,y,x,h,z,k)=>{bp.push(r*Math.cos(a),y,r*Math.sin(a));bs.push(z,h,x);bk.push(a,k)};
 for(let c=0;c<CO;c++){if(c%8===4||c%8===5)continue;if(c%4<2)for(let f=0;f<FL;f++)box(RI-.55,(c+.5)*SEG,H0+f*FH+.32,1.55,.46,.55,h2_(c,f)>.5?1:2)}
 for(let c=4;c<CO;c+=8){const a=(c+.5)*SEG;box(RI-.06,a,1.35,1.15,1.35,.08,3);box(RI-1.1,a,2.95,1.9,.12,1.1,4);box(RI-.9,a,.1,1.7,.1,.9,4)}
 for(let i=0;i<8;i++){const a=(i+.0)/8*TAU;box(R*.56,a,2.3,.045,2.3,.045,5);box(R*.56-.3,a,4.6,.07,.035,.36,5);const b=a+.24;box(R*.6,b,.42,1.2,.07,.28,6);box(R*.6+.26,b,.75,1.2,.22,.05,6)}
 for(let i=0;i<9;i++){const a=i/9*TAU+.35+rnd(i+60)*.2;box(R-4.6,a,.62,2.1,.42,.88,7);box(R-4.6,a,1.2,1.15,.3,.76,8)}
 for(let i=0;i<120;i++){const a=rnd(i+5)*TAU,r=95+rnd(i+50)*190;box(r,Math.round(a*4)/4,0,7+rnd(i)*22,12+rnd(i+9)*26,6+rnd(i+3)*8,9)}
 function h2_(a,b){return rnd(a*13.7+b*71.3)}
 const CU=[];for(const[ax,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const v=(u,w)=>{const p=[0,0,0];p[ax]=s;p[(ax+1)%3]=u*s;p[(ax+2)%3]=w;return p};for(const[u,w]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])CU.push(...v(u,w))}
 const bxs=prog(`in vec3 a0,a1,a2;in vec2 a3;out vec3 w,n,l,s;flat out float k;void main(){float c=cos(a3.x),d=sin(a3.x);mat3 m=mat3(c,0,d,0,1,0,-d,0,c);w=a1+m*(a0*a2);l=a0;s=a2;k=a3.y;vec3 g=abs(a0);n=a0;gl_Position=V*vec4(w,1);}`,`in vec3 w,n,l,s;flat in float k;out vec4 o;void main(){if(k>4.5&&k<6.5&&smoothstep(16.,17.,distance(w,E))<h2(floor(gl_FragCoord.xy)))discard;vec3 g=normalize(cross(dFdx(w),dFdy(w)));float up=smoothstep(.6,.9,g.y);vec3 b=k<1.5?vec3(.27,.36,.37):k<2.5?vec3(.40,.32,.26):k<3.5?vec3(.50,.33,.17):k<4.5?vec3(.30,.38,.4):k<5.5?vec3(.10,.15,.17):k<6.5?vec3(.33,.24,.17):k<7.5?mix(vec3(.38,.14,.12),vec3(.14,.27,.34),h1(floor(w.x*.1+w.z*.13))):k<8.5?vec3(.08,.12,.14):vec3(.1,.16,.19);
 vec3 toT=normalize(vec3(0,7,0)-w);float r=length(w.xz);vec3 li=vec3(.2,.27,.32)*(.7+.5*g.y)+GC*max(0.,dot(g,toT)*.6+.4)*(.25+.8*wave(.8))*exp(-r*r*.0009)*.9;vec3 c=b*li*1.4;
 if(k<2.5){c*=.75+.25*step(.12,abs(fract(l.z*s.z*3.)-.5));}
 if(k>2.5&&k<3.5){vec2 q=vec2(l.z,l.y);c=mix(vec3(.95,.62,.28)*.75,vec3(.2,.13,.09),max(step(abs(q.x),.06),max(step(.82,abs(q.x)),step(.88,abs(q.y)))));c*=q.y>-.1?1.:.35;}
 if(up>0.&&k<8.7)c=mix(c,vec3(.52,.62,.66)*(li*1.7+.1),up*.95);
 if(k>8.5){if(g.y<.5){vec2 q=vec2(abs(g.x)>abs(g.z)?w.z:w.x,w.y)/vec2(2.7,3.);float z=h2(floor(q)+floor(w.xz*.02));vec2 f=abs(fract(q)-.5);if(z>.72&&f.x<.3&&f.y<.3)c=mix(vec3(.75,.5,.24),vec3(.4,.55,.58),step(.93,z))*.62;}else c=vec3(.2,.27,.3);}
 o=vec4(fog(c,w),1);}`);
 const boxM=mesh(36,[[3,CU],[3,bp,1],[3,bs,1],[2,bk,1]],bk.length/2);
 /* the fir: fronds on whorls */
 const fr=[],sg=[];for(let j=0;j<4;j++)for(const pl of[0,1])for(const[u,v]of[[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]])sg.push((j+u)/4,v,pl);
 for(let i=0;i<46;i++){const k=Math.pow(i/46,.93),y=TY+.35+k*(TH-.7),rr=tr(y),n=Math.max(5,Math.round(8+rr*3.1));for(let j=0;j<n;j++){const s=i*37+j;fr.push(y+(rnd(s)-.5)*.35,(j+rnd(s+9)*.7)/n*TAU+i*2.4,rr*(.9+.22*rnd(s+3)),rnd(s+5))}}
 const fir=prog(`in vec3 a0;in vec4 a1;out vec3 w;out vec3 q;flat out float s;void main(){float u=a0.x,L=a1.z,hn=(a1.x-${TY})/${TH};float wd=(.34+L*.17);vec3 d=vec3(cos(a1.y),0,sin(a1.y)),t=vec3(-d.z,0,d.x);float sw=sin(T*.8+a1.y*3.+a1.x)*.03*u*L*.4;vec3 p=vec3(0,a1.x,0)+d*u*L;p.y+=-u*L*(.36-.2*hn)+u*u*L*.20+sw;vec3 side=a0.z<.5?normalize(t+vec3(0,.28,0)*sign(a0.y)*-1.):normalize(vec3(0,1,0)+t*.35);p+=side*a0.y*wd*(a0.z<.5?1.:.5);w=p;q=a0;s=a1.w;gl_Position=V*vec4(p,1);}`,`in vec3 w,q;flat in float s;out vec4 o;void main(){float u=q.x,v=abs(q.y);float env=.96*pow(1.-u,.55)*smoothstep(-.05,.16,u);float x=u*9.-v*1.7+s;float tw=abs(fract(x)-.5)*2.;float nd=h2(vec2(floor(v*13.+u*3.),floor(x*7.)));float a=smoothstep(.0,.10,env*(.82+.3*h1(floor(x)+s*9.))-v)*step(.36+.5*v,tw+.42*nd);if(v<.045)a=1.;if(a<.45)discard;
 float hn=(w.y-${TY})/${TH};float r=length(w.xz);float dp=clamp(r/(6.9*(1.-hn)+.3),0.,1.);vec3 g=mix(vec3(.012,.045,.036),vec3(.052,.15,.09),dp*(.45+.7*nd));vec3 li=vec3(.5,.62,.66)*(.35+.75*dp);float wv=wave(hn*.62);vec3 c=g*li*1.5+g*(mix(GC,WC,.45)*(.5+3.4*wv)+WC*(.8+1.*A.y))*(.2+dp*dp);float sn=step(q.z,.5)*smoothstep(.40,.7,ns(w.xz*1.7+s*9.)+.28*u-.12)*smoothstep(.25,.9,nd+dp*.4);c=mix(c,(vec3(.42,.53,.58)*.8+mix(GC,WC,.3)*(.08+.42*wv)+WC*.10)*(.3+.6*dp),sn*.78);o=vec4(fog(c,w),1);}`);
 const firM=mesh(sg.length/3,[[3,sg],[4,fr,1]],fr.length/4);
 const cn=[];for(let i=0;i<20;i++){const a=i/20*TAU,b=(i+1)/20*TAU,f=(y,a,m)=>[tr(y)*m*Math.cos(a),y,tr(y)*m*Math.sin(a)];cn.push(...f(TY+.4,b,.62),...f(TY+.4,a,.62),0,TY+TH-1,0);const g=(a,y)=>[.32*Math.cos(a),y,.32*Math.sin(a)];cn.push(...g(b,0),...g(a,0),...g(a,2.4),...g(b,0),...g(a,2.4),...g(b,2.4))}
 const cone=prog(`in vec3 a0;out vec3 w;void main(){w=a0;gl_Position=V*vec4(a0,1);}`,`in vec3 w;out vec4 o;void main(){vec3 c=w.y<1.5?vec3(.07,.05,.04):vec3(.008,.03,.026);o=vec4(c+GC*.012,1);}`),coneM=mesh(cn.length/3,[[3,cn]]);
 /* lights. a1: place in the wave, seed, kind (0 lamp on the fir, 1 lamp on a string, 2 warm still lamp, 3 star, 4 glow of the playing window) */
 const lp=[],lk=[],lt_=(x,y,z,s,k,sz)=>{lp.push(x,y,z,sz);lk.push(s,rnd(lp.length+3),k)};
 for(const[turn,ph,sg]of[[8.5,0,1],[8.5,.5,1]]){let a=ph*TAU,y=TY+.75;while(y<TY+TH-.5){const r=tr(y)*1.0+.12,st=.46;const da=Math.min(.62,st/r);a+=da*sg;y+=da/TAU*(TH/turn);const sag=.16*Math.sin(a*7);lt_(r*Math.cos(a),y+sag-.1,r*Math.sin(a),(y-TY)/TH*.62,0,.17)}}
 const ST=14,wr=[];for(let i=0;i<ST;i++){const a=(i+.5)/ST*TAU,y0=TY+TH-.2,y1=HT-.5,pt=k=>{const r=k*(R-.4);return[r*Math.cos(a),lerp(y0,y1,k)-4*k*(1-k)*4.2,r*Math.sin(a)]};for(let j=1;j<27;j++){const p=pt(j/27);lt_(...p,.62+j/27*.36,1,.15)}for(let j=0;j<27;j++){const u=pt(j/27),v=pt((j+1)/27);u[1]+=.13;v[1]+=.13;wr.push(...u,...v)}}
 for(let i=0;i<8;i++){const a=i/8*TAU;lt_((R*.56-.55)*Math.cos(a),4.45,(R*.56-.55)*Math.sin(a),0,2,.5)}
 for(let c=4;c<CO;c+=8){const a=(c+.5)*SEG;lt_((RI-1.2)*Math.cos(a),2.66,(RI-1.2)*Math.sin(a),0,2,.36)}
 lt_(0,TY+TH+.75,0,.62,3,1.5);ms={cw:lp.length/4};lt_(0,-50,0,0,4,3.4);
 const lamp=prog(`in vec4 a0;in vec3 a1;out vec3 c;out float k,g;void main(){k=a1.z;vec4 p=V*vec4(a0.xyz,1);gl_Position=p;float w=wave(a1.x),s=a1.y,i=1.;vec3 hu=s<.42?vec3(1.,.72,.36):s<.74?GC*1.25:s<.88?vec3(1.,.27,.2):vec3(.35,.86,.8);
 if(k<.5){float ch=.5+.5*sin(a1.x*40.-T*2.2+s*2.);i=.34+1.5*w+.5*A.y*ch+1.3*A.z*step(.82,fract(s*17.+floor(T*5.)*.37));}
 else if(k<1.5){hu=s<.6?vec3(1.,.74,.42):GC*1.2;i=.3+1.15*w+.6*A.z*step(.86,fract(s*13.+floor(T*5.)*.41));}else if(k<2.5){hu=vec3(1.,.68,.36);i=.95*smoothstep(15.,17.,p.w);}else if(k<3.5){hu=mix(vec3(1.,.8,.5),GC,.25);i=.9+.9*w;}else{hu=GC;i=.75+.3*A.x;}
 c=hu*i;g=i;float big=k>2.5?1.+.12*w:1.+.34*w;gl_PointSize=clamp(a0.w*(k>2.5?2.:7.5)*big*PX/p.w,k<1.5?3.:2.,k>3.5?700.:260.);}`,`in vec3 c;in float k,g;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p),a;vec3 z=c;if(k>2.5&&k<3.5){float an=atan(p.x,-p.y),s=1.2566;float m=mod(an+s*.5,s)-s*.5;vec2 q=d*vec2(cos(m),abs(sin(m)));float e=dot(q-vec2(.5,0.),vec2(.81,.587)*vec2(.62,1.));float st=smoothstep(.02,-.02,q.y*1.05+(q.x-.52)*.42);a=st*1.1+.34*exp(-d*d*5.)*(1.-smoothstep(.7,1.,d));z=mix(c,vec3(1.,.90,.70),st*.55);}
 else if(k>3.5){a=.42*pow(max(0.,1.-d),2.);}else{float core=smoothstep(.2,.09,d);a=core+.36*pow(max(0.,1.-d),2.6);z=mix(c,vec3(1.,.97,.9)*max(1.,g*.8),core*.55);}o=vec4(z*a,1.);}`);
 const lampM=mesh(lp.length/4,[[4,lp],[3,lk]]);gl.bindBuffer(gl.ARRAY_BUFFER,lampM.b[0]);
 const wire=prog(`in vec3 a0;void main(){gl_Position=V*vec4(a0,1);}`,`out vec4 o;void main(){o=vec4(.05,.09,.1,1);}`),wireM=mesh(wr.length/3,[[3,wr]]);
 /* glass balls */
 const bl=[];for(let i=0;i<150;i++){const y=TY+.6+Math.pow(rnd(i+400),1.35)*(TH-2.4),a=i*2.39996+rnd(i)*.5,r=tr(y)*(.96+.08*rnd(i+8));bl.push(r*Math.cos(a),y-.3,r*Math.sin(a),i%7+rnd(i+70)*.9)}
 const ball=prog(`in vec4 a0;flat out float s;out vec3 w;void main(){w=a0.xyz;s=a0.w;vec4 p=V*vec4(w,1);gl_Position=p;gl_PointSize=clamp((.42+.22*fract(a0.w))*PX/p.w,2.,200.);}`,`flat in float s;in vec3 w;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float d=dot(p,p);if(d>1.)discard;vec3 n=vec3(p,sqrt(1.-d));float k=floor(s);vec3 b=k<2.?vec3(.62,.09,.07):k<4.?vec3(.78,.5,.16):k<5.?vec3(.08,.38,.36):k<6.?vec3(.7,.68,.62):GC*.6;float hn=(w.y-${TY})/${TH},wv=wave(hn*.62);float l=max(0.,dot(n,normalize(vec3(-.4,.7,.6))));float rim=pow(1.-n.z,2.);vec3 c=b*(.28+.7*l+.9*wv)+(WC*.5+GC*wv)*rim*.8+vec3(1.,.93,.8)*(pow(max(0.,dot(n,normalize(vec3(-.45,.6,.65)))),40.)*1.1+smoothstep(.10,.04,length(p-vec2(.4,-.35)))*.5*A.y);if(k>=5.&&k<6.)c*=.8+.2*step(0.,sin(n.y*14.));o=vec4(c,1);}`),ballM=mesh(bl.length/4,[[4,bl]]);
 /* snow */
 const sn=[];for(let i=0;i<1700;i++)sn.push(rnd(i),rnd(i+3e3),rnd(i+6e3),rnd(i+9e3));
 const snow=prog(`in vec4 a0;out float a;void main(){vec3 b=vec3(56.,40.,56.);vec3 p=a0.xyz*b;p.y-=T*(1.1+a0.w*1.3);p.x+=sin(T*.5+a0.w*40.)*.9;p.z+=cos(T*.4+a0.x*50.)*.8;vec3 o=E-b*.5;p=mod(p-o,b)+o;vec4 q=V*vec4(p,1);gl_Position=q;a=smoothstep(.4,3.,q.w)*(1.-smoothstep(18.,28.,q.w))*step(0.,p.y);gl_PointSize=clamp((.05+.06*a0.w)*PX/q.w,1.,22.);}`,`in float a;out vec4 o;void main(){float d=length(gl_PointCoord*2.-1.);o=vec4(vec3(.82,.9,.93)+GC*.25*A.x,smoothstep(1.,.35,d)*a*.8);}`),snowM=mesh(1700,[[4,sn]]);
 pr={sky,ring,win,bxs,fir,cone,lamp,wire,ball,snow};Object.assign(ms,{skyM:mesh(6,[[2,QUAD]]),ringM,winM,boxM,firM,coneM,lampM,wireM,ballM,snowM});
}

/* ---- camera: glides round the fir without ever stopping, and moves through a few long passes. A hand on the picture takes over; ten seconds later the glide goes on from there */
const SH=[/* distance and height, height it looks at, seconds */
 [.93,4.6,10.6,30],[.44,1.9,10.5,30],[.47,18.5,14,30],[.80,38,9.5,28],[1.35,62,5,34],[.82,38,8,24],[.88,15,11.5,34],[.52,8.5,9.5,30]];
const cam={a:2.2,d:R*1.3,h:58,c:6,va:0,vd:0,vh:0,vc:0,ga:2.2,shot:4,st:0,hand:-1e9,u:0,pitch:0,hold:0,drag:0,soft:3,sp:0};let cw=1,ch=1,dpr=1,hov=null,VP=null,eye=[0,0,0],bas=null,fov=.9,curW=null,sh=0,tapT=0;
function size(){const r=cv.getBoundingClientRect();if(r.width<2)return;cw=r.width;ch=r.height;cv.width=cw*dpr;cv.height=ch*dpr;sh=(cw>760?120:300)/ch}
/* turn so that a window stands beside the fir */
function aim(t){cam.side=-(cam.side||1);const g=t.an-Math.PI+cam.side*.6;cam.ga=cam.a+(((g-cam.a)%TAU)+TAU*1.5)%TAU-Math.PI;cam.hand=lt/1000;cam.u=0;cam.pitch=clamp((t.wy-14)/40,-.12,.25);cam.soft=1.4;cam.hold=0;top_()}
const damp=(k,g,s,dt)=>{const v='v'+k,w=2/s,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=cam[k]-g,t=(cam[v]+w*c)*dt;cam[v]=(cam[v]-w*t)*e;cam[k]=g+(c+t)*e};
function move(dt,tm){const manual=cam.drag||cam.hold||tm-cam.hand<10;let d,h,c;
 if(manual){const u=cam.u,p=cam.pitch;d=u<.5?lerp(R*.93,R*.86,u*2):lerp(R*.86,R*1.9,ease(u*2-1));h=(u<.5?lerp(4.6,46,ease(u*2)):lerp(46,78,ease(u*2-1)))-p*8*(1-Math.min(1,u*2));c=lerp(10.6,7,Math.min(1,u*2))+p*22*(1-Math.min(1,u*2));cam.sp+=((cam.hold&&!cam.drag&&tm-cam.hand>3?.03:0)-cam.sp)*Math.min(1,dt)}
 else{if(cur)cam.st+=dt;if(cam.st>SH[cam.shot][3]){cam.st=0;cam.shot=(cam.shot+1)%SH.length}const s=SH[cam.shot];d=s[0]*R;h=s[1];c=s[2];cam.soft+=(11-cam.soft)*Math.min(1,dt*.25);cam.sp+=(.045-cam.sp)*Math.min(1,dt*.4)}
 /* over the roof, never through it: in first and then down, up first and then out */
 if(d>R-3&&cam.h<HT+5)d=R*.84;if(cam.d>R-2.4&&d<cam.d)h=Math.max(h,HT+9);
 if(!calm)cam.ga+=cam.sp*dt;const s=cam.drag?.16:manual?cam.soft:cam.soft;damp('a',cam.ga,cam.drag?.16:Math.min(s,2.5),dt);damp('d',d,s,dt);damp('h',h,s,dt);damp('c',c,s,dt)}
function view(){const wide=cw/ch;fov=wide>1?.93:clamp(1.02+.3*(1-wide),1.02,1.22);const d=cam.d,over=ease(clamp((d-R+2.2)/3,0,1)),h=Math.max(1.5,cam.h,(HT+5)*over);
 eye=[Math.cos(cam.a)*d,h,Math.sin(cam.a)*d];bas=M.look(eye,[0,cam.c,0]);const p=M.per(fov,wide,.3,700);p[9]=-sh;VP=M.mul(p,bas.m)}
/* where a point of the yard is on the screen */
function spot(t){const p=[Math.cos(t.an)*RI,t.wy,Math.sin(t.an)*RI],o=[0,1,3].map(r=>p[0]*VP[r]+p[1]*VP[4+r]+p[2]*VP[8+r]+VP[12+r]);if(o[2]<=0)return null;const x=(o[0]/o[2]+1)/2*cw,y=(1-o[1]/o[2])/2*ch;return x>0&&x<cw&&y>0&&y<ch?[x,y,o[2]]:null}
const ray=(x,y)=>{const t=Math.tan(fov/2),a=(x/cw*2-1)*t*cw/ch,b=(1-y/ch*2-sh)*t;return[0,1,2].map(i=>bas.x[i]*a+bas.y[i]*b-bas.z[i])};
function hit(x,y){if(!bas)return null;const d=ray(x,y),e=eye;/* the fir first */for(let s=2;s<60;s+=.5){const q=[e[0]+d[0]*s,e[1]+d[1]*s,e[2]+d[2]*s];if(q[1]>TY+.3&&q[1]<TY+TH&&Math.hypot(q[0],q[2])<tr(q[1])*.92)return'fir';}
 const a=d[0]*d[0]+d[2]*d[2],b=e[0]*d[0]+e[2]*d[2],c=e[0]*e[0]+e[2]*e[2]-R*R,q=b*b-a*c;if(q<0)return null;const s=(-b+Math.sqrt(q))/a;if(s<0)return null;const Y=e[1]+d[1]*s;let an=Math.atan2(e[2]+d[2]*s,e[0]+d[0]*s);if(an<0)an+=TAU;const co=an/SEG|0,f=Math.floor((Y-H0)/FH);if(f<0||f>=FL)return null;const i=co*FL+(co%2?FL-1-f:f);return HS[i]||null}

const GCs=[1,.7,.4];let lt=0,slow=0,fastN=0;
function frame(ms_){requestAnimationFrame(frame);if(document.hidden||calm&&ms_-lt<90)return;const dt=Math.min(.1,(ms_-lt)/1000||.016);lt=ms_;const tm=ms_/1000;
 if(cam.vis===false)return;hear(dt,tm);
 /* a slow machine gets fewer pixels, not fewer frames */
 slow=slow*.95+dt*.05;if(++fastN>50&&slow>.03&&dpr>.8){dpr=Math.max(.8,dpr*.8);fastN=0;size()}
 if(cur!==curW){if(!curW){cam.shot=5;cam.st=14;cam.soft=5}curW=cur}move(dt,tm);view();label();
 const g=hsl(cur?L[cur.g]:34,cur&&L[cur.g]>100?.62:.92,.6);for(let i=0;i<3;i++)GCs[i]+=(g[i]-GCs[i])*Math.min(1,dt*1.2);
 HS.forEach((t,i)=>{const r=S.r[t.v],c=t===cur,qi=Q.indexOf(t);let l=c?1:r===2?.95:r===1?.74:r===0?0:S.pl.includes(t.v)?.55:(S.mode==='t'?t.f:qi>-1&&qi<5)?.5:t.k>.5?.2+t.k*.3:.05;t.l+=(l-t.l)*(1-Math.exp(-dt*3));wl[i*2]=t.l*(r===2||c?.92+.2*A.low:1);wl[i*2+1]=r===0?-1:c?2:t===hov?1:0});
 gl.bindBuffer(gl.ARRAY_BUFFER,ms.winM.b[3]);gl.bufferSubData(gl.ARRAY_BUFFER,0,wl);
 gl.bindBuffer(gl.ARRAY_BUFFER,ms.lampM.b[0]);const rr=RI-.7;gl.bufferSubData(gl.ARRAY_BUFFER,ms.cw*16,new Float32Array(cur?[rr*Math.cos(cur.an),cur.wy,rr*Math.sin(cur.an),3.4]:[0,-50,0,0]));
 const px=cv.height/(2*Math.tan(fov/2));for(const u of U){gl.useProgram(u.p);gl.uniformMatrix4fv(u.V,false,VP);gl.uniform3fv(u.E,eye);gl.uniform1f(u.T,calm?0:tm%5e3);gl.uniform1f(u.PX,px);gl.uniform1fv(u.H,A.h);gl.uniform3f(u.A,A.low,A.mid,A.high);gl.uniform3fv(u.GC,GCs);gl.uniform3f(u.WC,1,.7,.38)}
 if(pr.sky.K){const w=cw/ch,t=Math.tan(fov/2),x=bas.x,y=bas.y,z=bas.z;gl.useProgram(pr.sky.p);gl.uniformMatrix4fv(pr.sky.K,false,new Float32Array([x[0]*t*w,x[1]*t*w,x[2]*t*w,0,y[0]*t,y[1]*t,y[2]*t,0,eye[0]-z[0]-y[0]*t*sh,eye[1]-z[1]-y[1]*t*sh,eye[2]-z[2]-y[2]*t*sh,1,0,0,0,0]))}
 gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.03,.08,.1,1);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LEQUAL);
 show(pr.ring,ms.ringM);show(pr.win,ms.winM);show(pr.bxs,ms.boxM);show(pr.cone,ms.coneM);show(pr.fir,ms.firM);show(pr.ball,ms.ballM,gl.POINTS);show(pr.wire,ms.wireM,gl.LINES);show(pr.sky,ms.skyM);
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);show(pr.lamp,ms.lampM,gl.POINTS);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);show(pr.snow,ms.snowM,gl.POINTS);gl.depthMask(true)}

/* ---- hands */
let pd=null;const pts=new Map(),tip=$('#tip'),now=$('#now'),loc=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const put=(el,x,y,w,h)=>{el.style.transform=`translate(${Math.round(clamp(x,8,Math.max(8,cw-w-8)))}px,${Math.round(clamp(y,8,ch-h))}px)`};
/* names stay on their windows while the camera moves */
function label(){if(hov&&tapT&&lt-tapT>7000){hov=null;tapT=0}const h=hov&&spot(hov);tip.style.opacity=h?1:0;if(h)put(tip,h[0]+16,h[1]+14,260,90);
 const c=cur&&cur!==hov&&spot(cur);const seen=c&&hit(c[0],c[1])===cur;now.style.opacity=seen?1:0;if(seen){const k=clamp(ch/(2*Math.tan(fov/2))/c[2],4,60);put(now,c[0]+k*1.05,c[1]-18,240,60)}}
function name(t,touch){if(t===hov&&!touch)return;hov=t;if(t)tip.innerHTML=`<b style="font-weight:500">${esc(t.t)}</b><br>${esc(t.a)}${touch?'<small>Нажми ещё раз, чтобы включить</small>':''}`}
const hand=()=>{if(lt/1000-cam.hand>10&&!cam.hold){/* take over from where the pass is now */cam.u=cam.h>HT?clamp(.5+(cam.d/R-.86)/2.1,.4,1):clamp((cam.h-4.6)/110,0,.3);cam.pitch=0}cam.hand=lt/1000};
cv.onpointerdown=e=>{const[x,y]=loc(e);pts.set(e.pointerId,[x,y]);cv.setPointerCapture(e.pointerId);if(pts.size===2){const[a,b]=[...pts.values()];hand();pd={pinch:Math.hypot(a[0]-b[0],a[1]-b[1]),u:cam.u,m:99};return}if(pts.size===1)pd={x,y,m:0}};
cv.onpointermove=e=>{const[x,y]=loc(e);if(pts.has(e.pointerId))pts.set(e.pointerId,[x,y]);
 if(pd&&pd.pinch){if(pts.size<2)return;const[a,b]=[...pts.values()],k=Math.hypot(a[0]-b[0],a[1]-b[1])/pd.pinch;cam.hand=lt/1000;cam.soft=.5;cam.u=clamp(pd.u-Math.log2(k)*.45,0,1);top_();return}
 if(pd){const dx=x-pd.x,dy=y-pd.y;pd.m=Math.max(pd.m,Math.hypot(dx,dy));if(pd.m>8){if(!cam.drag){hand();cam.drag=1;pd.a=cam.a-dx/cw*(cw<760?1.6:2.4);pd.p=cam.pitch;cam.ga=cam.a}cam.hand=lt/1000;cam.ga=pd.a+dx/cw*(cw<760?1.6:2.4);cam.pitch=clamp(pd.p+dy/ch*.9,-.2,.6);if(e.pointerType==='mouse')hov=null;cv.style.cursor='grabbing'}return}
 if(e.pointerType!=='mouse')return;const t=hit(x,y);tapT=0;name(t&&t!=='fir'?t:null);cv.style.cursor=t?'pointer':'grab'};
const go=t=>{hov=null;tapT=0;if(S.mode==='t'&&!t.f)mode('e');play(t)};
const up=e=>{pts.delete(e.pointerId);if(!pd)return;const m=pd.m,[x,y]=loc(e);if(pts.size)return;pd=null;if(cam.drag){cam.drag=0;cam.soft=1.2;cam.hand=lt/1000}cv.style.cursor='grab';if(m>8||e.type==='pointercancel')return;
 const t=hit(x,y);if(t==='fir'){A.burst=1;return}if(!t){hov=null;return}
 /* a mouse has already shown the name by hovering; a finger shows it with the first touch and plays with the second */
 if(e.pointerType==='mouse'||t===hov)return go(t);name(t,true);tapT=lt};
cv.onpointerup=up;cv.onpointercancel=up;cv.onpointerleave=e=>{if(e.pointerType==='mouse')hov=null};
function top_(){$('#top').textContent=cam.hold||cam.u>.45?'Во двор':'Вид сверху'}
cv.addEventListener('wheel',e=>{e.preventDefault();hand();cam.soft=.7;cam.u=clamp(cam.u+e.deltaY*.0009,0,1);if(cam.hold&&cam.u<.45)cam.hold=0;top_()},{passive:false});
$('#top').onclick=()=>{if(cam.hold||cam.u>.45){cam.hold=0;cam.u=0;cam.hand=-1e9;cam.shot=5;cam.st=16;cam.soft=4}else{cam.hold=1;cam.u=.8;cam.pitch=0;cam.soft=2.6;cam.hand=lt/1000}top_()};$('#ear').onclick=listen;$('#what').onclick=()=>cur&&aim(cur);
if(gl){try{build();dpr=Math.min(devicePixelRatio||1,innerWidth*innerHeight>9e5?1.5:1.75);new ResizeObserver(size).observe(cv);size();new IntersectionObserver(e=>cam.vis=e[0].isIntersecting).observe(cv);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});requestAnimationFrame(frame)}catch(e){console.error(e);$('#city').hidden=true}}else $('#city').hidden=true;
