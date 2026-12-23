/* Fun Cup en 3D : rendu WebGL2 par raymarching d'une forme mathématique (aucune librairie externe).
   La voiture se tourne à la souris ou au doigt ; les emplacements sponsors suivent les boutons .z de #cv. */
(() => {
  const cv = document.getElementById("cv");
  if (!cv) return;
  const cnv = document.createElement("canvas");
  const gl = cnv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return;

  const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

  const FS = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;uniform vec3 uRo,uR,uU,uF;uniform float uTan,uHi,uHiT,uPick;uniform float uOn[6];

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float sdE(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sdB(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdB2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

/* silhouette de profil relevée sur la photo de côté (x vers l'avant, y vers le haut, en mètres) */
const int N=26;
const vec2 P[N]=vec2[N](
 vec2(1.86,.20),vec2(1.88,.46),vec2(1.80,.64),vec2(1.64,.76),vec2(1.36,.84),vec2(1.00,.92),vec2(.62,.97),
 vec2(.56,1.10),vec2(.49,1.30),vec2(.40,1.43),vec2(.26,1.50),vec2(.05,1.53),vec2(-.25,1.52),vec2(-.52,1.45),
 vec2(-.72,1.36),vec2(-1.00,1.20),vec2(-1.28,1.05),vec2(-1.50,.92),vec2(-1.68,.77),vec2(-1.80,.60),
 vec2(-1.86,.44),vec2(-1.87,.28),vec2(-1.82,.18),vec2(-1.2,.15),vec2(0.,.15),vec2(1.2,.15));
float sdPoly(vec2 p){
 float d=dot(p-P[0],p-P[0]),s=1.;
 for(int i=0,j=N-1;i<N;j=i,i++){
  vec2 e=P[j]-P[i],w=p-P[i],b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);
  d=min(d,dot(b,b));
  bvec3 c=bvec3(p.y>=P[i].y,p.y<P[j].y,e.x*w.y>e.y*w.x);
  if(all(c)||all(not(c)))s*=-1.;
 }
 return s*sqrt(d);
}
const float AF=1.30,AR=-1.09,WR=.30;
float hwLow(float x){float h=.68;h=mix(h,.46,smoothstep(.55,1.2,x));h=mix(h,.50,smoothstep(-.85,-1.4,x));return h;}
float body(vec3 q){
 float cr=q.y>.5?(.50+.25*smoothstep(.9,1.4,q.y))*q.z*q.z:0.;
 float pr=sdPoly(vec2(q.x,q.y+cr))*.85;
 float hw=hwLow(q.x);
 if(q.y>.86){float t=clamp((q.y-.86)/.70,0.,1.);hw=min(hw,.70*sqrt(max(1.-pow(t,2.4),0.)));}
 float d=smax(pr,q.z-hw,.16);
 vec3 f=q-vec3(AF,0.,.70);
 float fr=smin(sdE(f-vec3(-.02,.42,0.),vec3(.62,.30,.25)),sdB(f-vec3(.22,.38,0.),vec3(.32,.15,.13),.10),.10);
 vec3 r=q-vec3(AR,0.,.70);
 float rr=smin(sdE(r-vec3(0.,.44,0.),vec3(.78,.34,.25)),sdB(r-vec3(-.28,.38,0.),vec3(.38,.14,.13),.10),.10);
 d=smin(d,min(fr,rr),.06);
 d=smin(d,sdB(q-vec3(.12,1.55,0.),vec3(.20,.035,.16),.035),.05);
 float ax=q.x>.1?AF:AR;
 float arch=max(length(vec2(q.x-ax,q.y-WR))-.355,.43-q.z);
 d=smax(d,-arch,.025);
 return max(d,.15-q.y);
}
vec2 map(vec3 p){
 vec3 q=vec3(p.x,p.y,abs(p.z));
 vec2 r=vec2(body(q),1.);
 float sk=sdB(q-vec3(.18,.23,.69),vec3(.46,.045,.04),.012);if(sk<r.x)r=vec2(sk,8.);
 float tr=min(sdB(q-vec3(1.80,.29,0.),vec3(.10,.12,.46),.04),sdB(q-vec3(1.90,.155,0.),vec3(.08,.01,.88),.01));
 tr=min(tr,sdB(q-vec3(-1.82,.27,0.),vec3(.08,.10,.50),.04));
 vec3 m=q-vec3(.62,0.,0.);
 tr=min(tr,sdB(m-vec3(0.,.98,.76),vec3(.015,.012,.08),.006));
 float mi=sdE(m-vec3(0.,1.0,.86),vec3(.07,.05,.06));if(mi<r.x)r=vec2(mi,9.);
 tr=min(tr,length(vec3(q.x+.25,q.y-clamp(q.y,1.5,2.05),q.z))-.006);
 if(tr<r.x)r=vec2(tr,7.);
 vec3 w=q-vec3(-1.66,1.49,0.);w.xy=rot(-.12)*w.xy;
 float wg=sdB(w,vec3(.17,.012,.90),.008);
 wg=min(wg,sdB(q-vec3(-1.66,1.46,.92),vec3(.21,.10,.006),.004));
 vec3 s=q-vec3(-1.55,1.20,.28);s.xy=rot(.32)*s.xy;
 wg=min(wg,sdB(s,vec3(.025,.30,.008),.004));
 if(wg<r.x)r=vec2(wg,9.);
 float tl=length(q-vec3(-1.84,.52,.72))-.065;if(tl<r.x)r=vec2(tl,6.);
 vec3 h=q;h.x-=h.x>.1?AF:AR;h-=vec3(0.,WR,.74);
 vec2 wq=vec2(length(h.xy),h.z);
 float ti=sdB2(wq-vec2(.205,0.),vec2(.045,.08),.05);if(ti<r.x)r=vec2(ti,2.);
 float rim=max(sdB2(wq-vec2(0.,-.02),vec2(.17,.065),.01),-(wq.y-.03));if(rim<r.x)r=vec2(rim,3.);
 return r;
}
vec3 nor(vec3 p){vec2 e=vec2(.0008,-.0008);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec2 march(vec3 ro,vec3 rd){
 vec3 inv=1./rd,t0=(vec3(-2.0,0.,-1.0)-ro)*inv,t1=(vec3(2.0,2.08,1.0)-ro)*inv;
 vec3 tn=min(t0,t1),tf=max(t0,t1);
 float tN=max(max(tn.x,tn.y),tn.z),tF=min(min(tf.x,tf.y),tf.z);
 if(tF<0.||tN>tF)return vec2(-1.);
 float t=max(tN,0.);
 for(int i=0;i<150;i++){vec2 h=map(ro+rd*t);if(h.x<.0006*t)return vec2(t,h.y);t+=h.x*.8;if(t>tF)break;}
 return vec2(-1.);
}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<=5;i++){float h=.02+.07*float(i);o+=(h-map(p+n*h).x)*s;s*=.7;}return clamp(1.-1.7*o,0.,1.);}
vec3 env(vec3 d){
 vec3 c=mix(vec3(.035,.036,.042),vec3(.16,.165,.18),smoothstep(-.15,.7,d.y));
 c+=vec3(2.2)*smoothstep(.62,.78,d.y)*smoothstep(.30,.20,abs(d.z));
 c+=vec3(1.4)*smoothstep(.86,.95,dot(d,normalize(vec3(.35,.38,.85))));
 c+=vec3(1.4)*smoothstep(.88,.96,dot(d,normalize(vec3(.6,.3,-.75))));
 c+=vec3(1.2,.12,.08)*smoothstep(.86,.97,dot(d,normalize(vec3(-.8,.25,.2))));
 c+=vec3(.5)*exp(-abs(d.y)*28.);
 return c;
}
bool glass(vec3 a,vec3 n){
 if(a.y<.92||a.y>1.47)return false;
 if(n.x>.3&&a.z<.58&&a.x>.3&&a.y>.99&&a.y<1.44)return true;
 if(n.z>.4&&a.x>-.22&&a.x<.56&&a.y<1.40-max(0.,a.x-.36)*2.2)return true;
 if(n.z>.4&&a.x<-.32&&a.x>-.84&&a.y>.95&&a.y<1.33-max(0.,-.6-a.x)*1.4)return true;
 if(n.x<-.35&&a.z<.40&&a.y>1.0&&a.y<1.30)return true;
 return false;
}
float zone(vec3 a,vec3 n,float m){
 if(m==8.)return n.z>.3?5.:0.;
 if(m!=1.)return 0.;
 if(a.y>1.44&&n.y>.75&&a.x>-.66&&a.x<-.12)return 1.;
 if(a.x>.66&&a.x<1.76&&n.y>.45&&a.z<.40)return 2.;
 if(a.x<-1.0&&a.x>-1.84&&a.z<.44&&a.y>.62&&n.x<.2&&(n.y>.15||n.x<-.3))return 3.;
 if(n.z>.5&&a.x>-.22&&a.x<.55&&a.y>.34&&a.y<.88)return 4.;
 return 0.;
}
float onz(float z){int i=int(z+.5);return i==1?uOn[1]:i==2?uOn[2]:i==3?uOn[3]:i==4?uOn[4]:i==5?uOn[5]:0.;}
vec3 bg(vec3 rd,vec2 uv){
 vec3 c=mix(vec3(.075,.078,.09),vec3(.16,.165,.185),smoothstep(-.1,.5,rd.y));
 return c*(1.-.25*dot(uv,uv));
}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-uRes)/uRes.y;
 vec3 rd=normalize(uF+uv.x*uTan*uR+uv.y*uTan*uU);
 vec2 h=march(uRo,rd);
 if(uPick>.5){
  float z=0.;
  if(h.x>0.){vec3 p=uRo+rd*h.x,n=nor(p),a=vec3(p.x,p.y,abs(p.z)),an=vec3(n.x,n.y,abs(n.z));if(!glass(a,an)||h.y!=1.)z=zone(a,an,h.y);}
  o=vec4(z/8.,h.x>0.?1.:0.,0.,1.);return;
 }
 vec3 L=normalize(vec3(.45,.85,.35));
 vec3 col=bg(rd,uv*.6);
 float tg=rd.y<0.?-uRo.y/rd.y:1e9;
 if(tg<1e8&&(h.x<0.||tg<h.x)){
  vec3 g=uRo+rd*tg;
  float s1=clamp(map(vec3(g.x,.27,g.z)).x/.5,0.,1.);
  float s2=clamp(map(vec3(g.x,.05,g.z)+L*.5).x/.6,0.,1.);
  float sh=mix(.12,1.,s1*.55+s2*.45);
  float r=length(g.xz*vec2(.42,.7));
  vec3 fl=mix(vec3(.16,.165,.18),vec3(.075,.078,.09),smoothstep(.6,2.2,r));
  fl+=vec3(.05)*smoothstep(1.2,0.,r);
  col=mix(fl*sh,col,smoothstep(3.,7.,tg));
 }
 if(h.x>0.){
  vec3 p=uRo+rd*h.x,n=nor(p),r=reflect(rd,n);
  vec3 a=vec3(p.x,p.y,abs(p.z)),an=vec3(n.x,n.y,abs(n.z));
  float oc=ao(p,n);
  float fr=pow(1.-max(dot(n,-rd),0.),5.);
  float dif=max(dot(n,L),0.),amb=.55+.45*n.y;
  float sp=pow(max(dot(n,normalize(L-rd)),0.),90.);
  vec3 base=vec3(.9,.91,.92);float kr=.05,em=0.;
  float m=h.y;
  if(m==1.||m==8.||m==9.){
   float ax=a.x>.1?AF:AR;
   bool liner=m==1.&&length(vec2(a.x-ax,a.y-WR))<.385&&a.z<.92;
   if(liner){base=vec3(.02);kr=.02;}
   else if(m==1.&&glass(a,an)){base=vec3(.01,.012,.016);kr=.16;}
   else{
    float z=zone(a,an,m);
    if(m==8.)base=vec3(.05);
    if(z>0.){
     if(onz(z)>.5){
      base=vec3(.86,.05,.045);
      float sb=step(.5,fract((p.x+p.y+p.z)*7.));base=mix(base,vec3(.98,.2,.18),sb*.12);
      if(abs(z-uHi)<.1)em=.55*uHiT;
     }else if(m==1.)base=vec3(.76,.77,.79);
    }else if(m==1.){
     if(an.z>.4&&a.y>.2&&a.y<1.42&&(abs(a.x-.57)<.006||abs(a.x+.23)<.006))base=vec3(.08);
     else if(an.x>.6&&a.y>1.52&&a.x>.25&&a.x<.4)base=vec3(.02);
     else if(n.x<-.5&&a.x<-1.6&&a.y>.56&&a.y<.80&&a.z<.30&&a.z>.04&&fract(a.y*45.)<.55)base=vec3(.03);
     else if(an.x>.6&&a.x>1.7&&a.y>.32&&a.y<.62&&a.z>.56&&a.z<.86&&length(vec2(a.y-.47,a.z-.71))<.05)base=vec3(.95,.95,.9);
     else if(an.z>.3&&a.y>.855&&a.y<.875&&a.x>-.8&&a.x<.6)base=vec3(.86,.05,.045);
    }
   }
   col=base*(dif*.85+amb*.3)*oc+env(r)*(kr+.85*fr)*oc+vec3(sp*1.2)*oc;
   col+=vec3(1.,.15,.12)*em;
  }else if(m==2.){
   col=vec3(.025)*(dif+amb*.5)*oc+env(r)*.06*oc+vec3(sp*.15);
  }else if(m==3.){
   vec3 w=p;w.x-=w.x>.1?AF:AR;w.y-=WR;
   float ang=atan(w.y,w.x),rr=length(w.xy);
   float spk=smoothstep(.3,.42,abs(fract(ang*10./6.2832)-.5)*2.);
   vec3 mb=vec3(.07,.07,.075);
   if(rr<.155&&rr>.05)mb=mix(mb,vec3(.005),1.-spk);
   col=mb*(dif*.8+amb*.3)*oc+env(r)*.35*oc+vec3(sp*.6);
  }else if(m==6.){
   col=vec3(.55,.02,.02)+env(r)*.4+vec3(sp);
  }else{
   col=vec3(.03)*(dif+amb*.4)*oc+env(r)*.1*oc+vec3(sp*.3);
  }
 }
 col=col/(1.+col*.35);
 col=pow(col,vec3(.4545));
 o=vec4(col,1.);
}`;

  const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return null; } return x; };
  const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const pg = gl.createProgram();
  gl.attachShader(pg, vs); gl.attachShader(pg, fs); gl.bindAttribLocation(pg, 0, "p"); gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pg)); return; }
  gl.useProgram(pg);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ["uRes", "uRo", "uR", "uU", "uF", "uTan", "uHi", "uHiT", "uPick", "uOn"].forEach(n => U[n] = gl.getUniformLocation(pg, n));

  /* mise en page : la vue 3D au-dessus, les zones en pastilles cliquables en dessous */
  const ZS = ["toit", "capot", "arriere", "porte", "bas"];
  const NM = { toit: "Toit", capot: "Capot", arriere: "Arrière", porte: "Portière", bas: "Bas de caisse" };
  const wrap = document.createElement("div"); wrap.className = "c3w";
  const lbs = document.createElement("div"); lbs.className = "l3s"; lbs.setAttribute("aria-hidden", "true");
  const hint = document.createElement("div"); hint.className = "h3d"; hint.setAttribute("aria-hidden", "true");
  hint.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Glissez pour faire tourner la voiture</span>';
  cnv.setAttribute("role", "img");
  cnv.setAttribute("aria-label", "Fun Cup en 3D avec les emplacements de logo");
  wrap.append(cnv, lbs, hint);
  cv.prepend(wrap);
  cv.classList.add("d3");
  const L = {};
  ZS.forEach(z => {
    const b = cv.querySelector(`.z[data-z="${z}"]`);
    if (b && !b.querySelector("span")) { const s = document.createElement("span"); s.textContent = NM[z]; b.append(s); }
    const l = document.createElement("span"); l.className = "l3"; l.textContent = NM[z]; lbs.append(l); L[z] = l;
  });
  const AN = {
    toit: [[-0.4, 1.53, 0], [0, 1, 0]], capot: [[1.2, 0.92, 0], [0.3, 0.95, 0]], arriere: [[-1.42, 1.0, 0], [-0.6, 0.8, 0]],
    porte: [[0.16, 0.62, 0.7], [0, 0, 1]], bas: [[0.18, 0.23, 0.74], [0, 0, 1]]
  };

  let on = [0, 0, 0, 0, 0, 0];
  const sync = () => { on = [0].concat(ZS.map(z => cv.querySelector(`.z[data-z="${z}"]`)?.classList.contains("on") ? 1 : 0)); kick(); };
  new MutationObserver(sync).observe(cv, { attributes: true, subtree: true, attributeFilter: ["class"] });

  const RM = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let yaw = 0.62, pitch = 0.26, vy = 0, drag = null, moved = 0, last = 0, lastUser = -1e9, inView = false, raf = 0, hiZ = 0, hiT0 = -1e9, still = 0;
  const TAN = Math.tan(15 * Math.PI / 180);

  const cam = (w, h) => {
    const asp = w / h, d = Math.max(2.25 / (TAN * asp), 1.3 / TAN);
    const tg = [0, 0.72, 0];
    const ro = [tg[0] + d * Math.cos(pitch) * Math.cos(yaw), tg[1] + d * Math.sin(pitch), tg[2] + d * Math.cos(pitch) * Math.sin(yaw)];
    const f = norm(sub(tg, ro)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    return { ro, f, r, u };
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

  const setU = (c, w, h, pick) => {
    gl.uniform2f(U.uRes, w, h); gl.uniform3fv(U.uRo, c.ro); gl.uniform3fv(U.uR, c.r); gl.uniform3fv(U.uU, c.u); gl.uniform3fv(U.uF, c.f);
    gl.uniform1f(U.uTan, TAN); gl.uniform1fv(U.uOn, on); gl.uniform1f(U.uPick, pick ? 1 : 0);
    const k = Math.max(0, 1 - (performance.now() - hiT0) / 1400);
    gl.uniform1f(U.uHi, hiZ); gl.uniform1f(U.uHiT, k * (0.5 + 0.5 * Math.cos((1 - k) * 18)));
  };

  const DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  const draw = (scale) => {
    const cw = cnv.clientWidth, ch = cnv.clientHeight;
    if (!cw || !ch) return;
    const w = Math.max(1, Math.round(cw * DPR * scale)), h = Math.max(1, Math.round(ch * DPR * scale));
    if (cnv.width !== w || cnv.height !== h) { cnv.width = w; cnv.height = h; }
    const c = cam(cw, ch);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    setU(c, w, h, false);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    labels(c, cw, ch);
  };

  const labels = (c, cw, ch) => {
    const asp = cw / ch;
    ZS.forEach((z, i) => {
      const l = L[z];
      if (!on[i + 1]) { l.style.visibility = "hidden"; return; }
      let [p, n] = AN[z];
      if (n[2]) { const s = c.ro[2] >= 0 ? 1 : -1; p = [p[0], p[1], p[2] * s]; n = [0, 0, s]; }
      const v = sub(p, c.ro), zz = dot(v, c.f);
      const vis = dot(n, norm(sub(c.ro, p)));
      const x = dot(v, c.r) / (zz * TAN * asp), y = dot(v, c.u) / (zz * TAN);
      l.style.left = ((x + 1) / 2 * cw).toFixed(1) + "px"; l.style.top = ((1 - y) / 2 * ch).toFixed(1) + "px";
      l.style.visibility = vis > (z === "toit" ? -0.05 : 0.12) ? "visible" : "hidden";
    });
  };

  /* sélection d'une zone : on redessine en mode identifiant dans une petite image hors écran */
  let fb = null, tex = null, fw = 0, fh = 0;
  const pick = (px, py) => {
    const cw = cnv.clientWidth, ch = cnv.clientHeight;
    const w = Math.max(1, Math.round(cw / 3)), h = Math.max(1, Math.round(ch / 3));
    if (!fb || fw !== w || fh !== h) {
      fb = fb || gl.createFramebuffer(); tex = tex || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      fw = w; fh = h;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, w, h);
    setU(cam(cw, ch), w, h, true);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const px8 = new Uint8Array(4);
    gl.readPixels(Math.min(w - 1, Math.floor(px / cw * w)), Math.min(h - 1, Math.floor((1 - py / ch) * h)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return Math.round(px8[0] / 255 * 8);
  };

  const loop = (t) => {
    raf = 0;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    let moving = false;
    if (!drag && Math.abs(vy) > 0.0005) { yaw += vy; vy *= Math.pow(0.9, dt * 60); moving = true; }
    else if (!drag && inView && !RM && t - lastUser > 3500) { yaw += dt * 0.28; moving = true; }
    if (drag) moving = true;
    const pulsing = performance.now() - hiT0 < 1400;
    if (moving || pulsing) { draw(0.72); still = 0; raf = requestAnimationFrame(loop); }
    else if (!still) { draw(1); still = 1; }
  };
  function kick() { still = 0; if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }

  cnv.addEventListener("pointerdown", e => {
    drag = { x: e.clientX, y: e.clientY, t: e.pointerType }; moved = 0; vy = 0; lastUser = performance.now();
    try { cnv.setPointerCapture(e.pointerId); } catch (_) {}
    kick();
  });
  cnv.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    const k = 6.2 / Math.max(320, cnv.clientWidth);
    yaw += dx * k; vy = dx * k;
    if (drag.t === "mouse") pitch = Math.min(1.15, Math.max(0.03, pitch + dy * 0.006));
    if (moved > 8) hint.classList.add("off");
    lastUser = performance.now();
  });
  const end = e => {
    if (!drag) return;
    const wasMoved = moved;
    drag = null; lastUser = performance.now();
    if (wasMoved < 7 && e.type === "pointerup") {
      const r = cnv.getBoundingClientRect();
      const z = pick(e.clientX - r.left, e.clientY - r.top);
      if (z > 0) {
        const b = cv.querySelector(`.z[data-z="${ZS[z - 1]}"]`);
        hiZ = z; hiT0 = performance.now();
        if (b) b.click();
      }
      vy = 0;
    }
    kick();
  };
  cnv.addEventListener("pointerup", end);
  cnv.addEventListener("pointercancel", end);
  cnv.addEventListener("lostpointercapture", end);
  cv.addEventListener("click", e => {
    const b = e.target.closest(".z");
    if (b && e.isTrusted) { hiZ = ZS.indexOf(b.dataset.z) + 1; hiT0 = performance.now(); kick(); }
  });

  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) kick(); }).observe(wrap);
  new ResizeObserver(() => { still = 0; kick(); }).observe(wrap);
  cnv.addEventListener("webglcontextlost", e => { e.preventDefault(); cv.classList.remove("d3"); wrap.remove(); });
  sync();
})();
