/* Wacky derby in 3D: clay racers, their runs, blunders and attacks, the track and the cameras.
   Needs three.js r128. Every pose is worked out from the race time alone, so all viewers see the same thing
   and a tab that was asleep comes back in the right place.
   Racers face +x, feet at y=0. The camera sits on the +z side. */
{
const LEN=280,FPS=15,LANE=1.55,PI=Math.PI,TAU=PI*2;
const {sin,cos,abs,max,min,floor}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),E=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const laneZ=i=>(2.5-i)*LANE;

window.Derby3D=(stage,opt)=>{
const T=window.THREE;if(!T)return null;
let gl;try{gl=new T.WebGLRenderer({antialias:true,alpha:true})}catch{return null}
gl.outputEncoding=T.sRGBEncoding;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,2,.1,260);
const V=(x,y,z)=>new T.Vector3(x,y,z),col=c=>new T.Color(c).convertSRGBToLinear();
scene.fog=new T.Fog(col('#ffa3a6'),55,150);

/* ---------- clay ---------- */
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new T.CanvasTexture(c)};
const thumb=canvas(128,128,x=>{x.fillStyle='#808080';x.fillRect(0,0,128,128);let r=9;const n=()=>(r=r*16807%2147483647)/2147483647;
  for(let i=0;i<260;i++){const v=90+floor(n()*80);x.fillStyle=`rgba(${v},${v},${v},.35)`;x.beginPath();x.ellipse(n()*128,n()*128,3+n()*12,2+n()*6,n()*3,0,7);x.fill()}});
thumb.wrapS=thumb.wrapT=T.RepeatWrapping;
const mats={};
/* a soft warm edge on everything, like clay under studio lamps */
const rim=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);gl_FragColor.rgb+=edge*(diffuseColor.rgb*.55+vec3(.10,.045,.06));\n#include <tonemapping_fragment>')};return m};
const paint=c=>rim(new T.MeshStandardMaterial({color:col(c),roughness:.62,bumpMap:thumb,bumpScale:.02}));
const M=c=>typeof c!=='string'?c:mats[c]||(mats[c]=paint(c));
const glass=(c,o)=>new T.MeshStandardMaterial({color:col(c),roughness:.15,transparent:true,opacity:o,depthWrite:false});
const glow=(c,o=1)=>new T.MeshBasicMaterial({color:col(c),transparent:o<1,opacity:o,depthWrite:o===1});
const put=(p,geo,c,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,M(c));m.position.set(x,y,z);m.castShadow=!m.material.transparent&&!m.material.isMeshBasicMaterial;m.receiveShadow=m.castShadow;p.add(m);return m};
const G=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const ball=new T.SphereGeometry(1,22,16);
const O=(p,r,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=put(p,ball,c,x,y,z);m.scale.set(r*sx,r*sy,r*sz);return m};
const C=(p,a,b,h,c,x,y,z,n=20)=>put(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
const D=(p,R,r,c,x,y,z)=>put(p,new T.TorusGeometry(R,r,10,28),c,x,y,z);
const U=(p,pts,r,c)=>put(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),24,r,10),c);
const B=(p,w,h,d,c,x,y,z,r=.1)=>{r=min(r,w/4.2,h/4.2,d/2.2);const a=w/2-r,b=h/2-r,s=new T.Shape();
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:3});g.center();return put(p,g,c,x,y,z)};
const INK='#2a1024';

/* googly eyes: a pair either side of the face, pupils looking forward and out */
let EY=[];
const white=paint('#ffffff'); /* eyes have their own white, so they can glow in the dark */
const eyes=(p,x,y,z,r,n=2)=>{for(let k=0;k<n;k++){const s=k?-1:1,e=G(p,x,y,z*s);O(e,r,white,0,0,0);O(e,r*.5,INK,r*.52,0,r*.5*s);EY.push(e)}};
/* a leg with a knee; swing() is the gait */
const leg=(p,x,z,h,c,shoe,r=.085)=>{const hip=G(p,x,h,z),t=(h-.1)/2;C(hip,r,r,t,c,0,-t/2,0,10);const kn=G(hip,0,-t,0);O(kn,r*1.1,c,0,0,0);C(kn,r,r*.9,t,c,0,-t/2,0,10);O(kn,r*1.7,shoe,r*.8,-t-.01,0,1.45,.72,1);hip.kn=kn;return hip};
const swing=(l,p,a=.8)=>{l.rotation.z=sin(p)*a;l.kn.rotation.z=-max(0,cos(p))*1.5*a};
const beam=(m,a,b,w=1)=>{const d=b.clone().sub(a),n=d.length()||1;m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.multiplyScalar(1/n));m.scale.set(w,n,w)};
/* throw a prop from a to the victim. k 0..1 is the flight, 1..2 bounces off */
const toss=(m,s,k,a,h=1.2,y=.9)=>{m.visible=k>0&&k<2;if(!m.visible)return;
  if(k<=1)m.position.set(mix(a.x,s.to.x,k),mix(a.y,y,k)+sin(PI*k)*h,mix(a.z,s.to.z,k));
  else{const b=k-1;m.position.set(s.to.x-b*1.6,max(.15,y+b*2-b*b*3.4),s.to.z+b*.9)}};
const many=(p,n,f)=>Array.from({length:n},(_,i)=>f(p,i));
/* shared moves */
const legs4=(g,c,shoe,x,z,h,r)=>[[-x,z],[-x,-z],[x,z],[x,-z]].map(([a,b])=>leg(g,a,b,h,c,shoe,r));
const legs2=(g,c,shoe,z,h,r)=>[z,-z].map(q=>leg(g,0,q,h,c,shoe,r));
const gait=(L,s,a=.9,f=1)=>L.forEach((l,i)=>swing(l,s.p*f+(L.length>2?[0,PI,PI,0][i%4]:i*PI),a*s.r));
const volley=(ms,s,from,gap=.1,h=1.2)=>ms.forEach((m,i)=>{toss(m,s,s.a<0?-1:(s.a-.45-i*gap)/.55,from,h,.8+i%3*.25);m.rotation.set(s.t*9+i,i*2,s.t*11)});
const lunge=(g,s,hop=.8,dx=-.9)=>{const k=E(.3,.95,s.a)-E(1.5,2.3,s.a);g.position.x+=(s.to.x+dx)*k;g.position.z+=s.to.z*k;g.position.y+=sin(PI*clamp((s.a-.25)/.75))*hop};
const rings=(ms,s,a)=>ms.forEach((m,i)=>{const w=(s.a-.35)/.65-i/ms.length,k=w-floor(w);m.visible=s.a>=0&&w>0&&s.a<2.2;if(!m.visible)return;m.position.set(mix(a.x,s.to.x,k),mix(a.y,1,k),mix(a.z,s.to.z,k));m.rotation.y=PI/2+s.yaw;m.scale.setScalar(.35+k*1.3)});
const trail=(ms,s,k,x,y,spread,len,z=1)=>ms.forEach((m,i)=>{m.visible=k>.05;if(!m.visible)return;const b=m.userData.b||(m.userData.b=m.scale.clone()),w=(s.t*1.9+i/ms.length)%1;m.position.set(x-w*len,max(.08,y+sin(i*7.3)*spread+w*(1-w)*.6),cos(i*5.1)*spread);m.scale.copy(b).multiplyScalar(max(.02,(1-w)*min(1,w*6+.3)*z*min(1,k)))});
const flame=(p,x,y,z,k=1)=>{const f=G(p,x,y,z),a=put(f,new T.ConeGeometry(.2,.9,14),glow('#ff5a2b'),-.45,0,0),b=put(f,new T.ConeGeometry(.12,.6,12),glow('#ffe14d'),-.3,0,0);a.rotation.z=b.rotation.z=PI/2;b.renderOrder=1;b.scale.set(1.15,1,1.15);f.visible=false;return(q,t)=>{f.visible=q>.03;f.scale.set(k*q*(1.1+sin(t*60)*.35),k*q*(1+sin(t*47)*.2),k*q)}};
const smile=(p,x,y,w)=>U(p,[[x-.03,y+.05,w],[x+.05,y-.05,0],[x-.03,y+.05,-w]],.032,INK);
const rollAt=(g,a,y)=>{g.rotation.z=a;g.position.x+=sin(a)*y;g.position.y+=y-cos(a)*y};
/* ways of getting about without legs. hop: bounce with a squash on landing. waddle: corner to corner, like walking a wardrobe.
   roll: the angle of something round, easing back upright when it stops */
const hop=(b,s,y,h,f=.5,q=.24)=>{const j=abs(sin(s.p*f)),c=(1-j)*(1-j)*s.r;b.position.y=y+j*h*s.r;b.scale.set(1+c*q*.8,1-c*q,1+c*q*.8);return j};
const waddle=(b,s,y,w,a=.24,f=.62)=>{const k=sin(s.p*f)*a*s.r;b.rotation.x=k;b.rotation.y=cos(s.p*f)*.42*s.r;b.position.y=y+abs(sin(k))*w};
const settle=(s,a,rock=.1)=>{const n=Math.round(a/TAU)*TAU;return mix(n+sin(s.p*.5)*rock,a,E(.45,.95,s.r))};
const roll=(s,r)=>settle(s,-s.p*.6/r);
const kit={hop,waddle,settle,roll,T,V,G,O,C,D,U,B,M,put,many,leg,swing,beam,toss,eyes,glow,glass,paint,E,clamp,mix,INK,legs4,legs2,gait,volley,lunge,rings,trail,flame,smile,rollAt,col};

/* ---------- the stable. g is the body, h stays put for props.
   s: p gait phase, t seconds, r effort, a attack seconds (impact at 1) or -1, o blunder 0..1 or -1, to victim offset ---------- */
const STABLE=[
/* Chaise Lightning */
{nose:1.35,top:1.6,hit:'squash',make(g,h){
  const b=G(g,0,.36,0);[[-.8,.42],[-.8,-.42],[.8,.42],[.8,-.42]].forEach(([x,z])=>C(b,.1,.07,.28,'#8a4b2a',x,-.21,z,12));
  B(b,2.1,.42,1.15,'#b52a5e',0,.12,0);const back=G(b,0,.3,-.42);B(back,2,1,.32,'#e0457b',0,.42,0,.15);many(back,3,(p,i)=>O(p,.06,'#ffd23f',-.6+i*.6,.5,.17));
  B(b,.4,.85,1.25,'#f0608f',-1,.3,0,.18);const face=B(b,.45,1,1.25,'#f0608f',1.02,.38,0,.2);eyes(b,1.12,.72,.42,.2);U(b,[[1.05,.3,.64],[1.18,.24,.66],[1.27,.32,.6]],.035,INK);
  const cu=[B(b,.8,.24,.85,'#ff86ad',-.42,.42,.08,.11),B(b,.8,.24,.85,'#ff86ad',.42,.42,.08,.11)],pil=B(b,.5,.5,.2,'#ffd23f',-.45,.75,-.05,.09);
  const foot=G(b,0,-.02,.56);B(foot,1.5,.1,.5,'#b52a5e',0,0,.25,.05);
  const shot=['#ffd23f','#ff86ad','#5fb0ea'].map(c=>B(h,.55,.55,.22,c,0,0,0,.1)),coin=C(h,.28,.28,.06,'#ffc21a',0,2,0);coin.rotation.x=PI/2;
  return s=>{const rk=sin(s.p*.7)*.3*s.r;b.rotation.z=rk;b.position.y=.36+abs(sin(rk))*.85+max(0,sin(s.p*1.4))*.16*s.r;
    cu.forEach((c,i)=>{c.position.y=.42+max(0,sin(s.p+i*2))*.45*s.r;c.rotation.z=sin(s.p+i)*.25*s.r});pil.position.y=.75+max(0,sin(s.p+4))*.6*s.r;pil.rotation.z=s.p*.3*s.r;
    back.rotation.x=-.1-max(0,sin(s.p))*.4*s.r;foot.rotation.x=1.3-max(0,sin(s.p+1))*1.6*s.r;
    if(s.a>=0)back.rotation.x=-E(0,.4,s.a)*1+E(.42,.52,s.a)*1.9-E(.9,1.4,s.a)*.9;
    shot.forEach((m,i)=>{toss(m,s,s.a<0?-1:(s.a-.45-i*.12)/.55,V(0,1.4,0),1.7);m.rotation.set(s.t*9,i,s.t*13)});
    coin.visible=s.o>=0;if(s.o>=0){coin.position.y=1.9+sin(PI*s.o)*.8;coin.rotation.z=s.t*9;g.rotation.x=sin(s.t*30)*.1;pil.position.y+=sin(PI*s.o)*.8}}}},
/* Baguette About It */
{nose:1.45,top:1.5,hit:'launch',make(g,h){
  const b=G(g,0,.4,0),R=[.2,.3,.35,.36,.36,.34,.29],seg=R.map((r,i)=>{const q=G(b,-1.15+i*.4,0,0);O(q,r,i%2?'#e0983f':'#e6a44c',0,0,0,1.15,1,1);if(i>0&&i<6){const k=B(q,.12,.08,.5,'#ffe3ad',0,r*.9,0,.04);k.rotation.y=.6}return q});
  const hd=seg[6];eyes(hd,.12,.12,.2,.13);U(hd,[[.2,-.08,.02],[.3,-.12,.18],[.2,-.02,.34]],.04,INK);U(hd,[[.2,-.08,-.02],[.3,-.12,-.18],[.2,-.02,-.34]],.04,INK);
  const hat=G(hd,-.02,.26,0);O(hat,.32,'#c92a3a',-.03,.05,0,1.15,.36,1.1);C(hat,.02,.03,.14,'#c92a3a',0,.2,0,8);
  const pig=many(h,4,p=>{const q=G(p);O(q,.15,'#8f98b3',0,0,0,1.3,1,1);O(q,.09,'#6d7696',.17,.13,0);const n=put(q,new T.ConeGeometry(.03,.1,8),'#ffb02e',.28,.13,0);n.rotation.z=-PI/2;q.w=B(q,.16,.03,.5,'#aab3cc',0,.06,0,.01);return q});
  return s=>{const u=(.5+.5*sin(s.p*.75))*s.r,fl=s.r>.6&&s.a<0&&s.o<0?E(2.2,3.1,s.t%4):0;seg.forEach((q,i)=>{q.position.x=(-1.15+i*.4)*(1-.24*u);q.position.y=sin(PI*i/6)*.72*u+(i>4?(i-4)*.07:0);q.rotation.z=cos(PI*i/6)*.75*u+(i>4?.15:0)});
    b.rotation.z=-fl*TAU;b.position.y=.4+sin(PI*fl)*1.35;
    hat.position.y=.26+max(0,sin(s.p-5))*.35*s.r;hat.rotation.z=sin(s.p)*.3*s.r;
    if(s.a>=0){const k=E(.15,.8,s.a)-E(1.5,2.3,s.a);g.position.set((s.to.x-1.1)*k,sin(PI*clamp(s.a/1.1))*1.3+.4*k,(s.to.z)*k);g.rotation.z=E(.2,.75,s.a)*1.9-E(.85,1.03,s.a)*2.7+E(1.4,2,s.a)*.8}
    pig.forEach((q,i)=>{q.visible=s.o>=0;const w=s.t*5+i*PI/2;q.position.set(cos(w)*1.3-.2,1.75+sin(s.t*9+i)*.25,sin(w)*.9);q.rotation.y=-w-PI/2;q.w.rotation.x=sin(s.t*30+i)*.7});
    if(s.o>=0)g.rotation.y=sin(s.t*18)*.35}}},
/* Dust Bunny */
{nose:1.05,top:1.9,hit:'suck',make(g,h){
  const b=G(g,0,.38,0);C(b,.98,1.02,.34,'#5b6b8c',0,0,0,32);C(b,.86,.96,.14,'#8ea2c6',0,.22,0,32);const ring=D(b,.5,.05,glow('#4df0b0'),0,.3,0);ring.rotation.x=PI/2;
  O(b,.32,'#ffffff',-1.05,.1,0);O(b,.2,'#ffffff',-1.2,.28,.14);eyes(b,.62,.34,.34,.19);O(b,.07,'#ff7fa6',.98,.12,0);
  [.12,.22].forEach(y=>[1,-1].forEach(z=>{const w=C(b,.012,.012,.6,'#ffffff',.95,y,.42*z,6);w.rotation.set(PI/2-.2*z,0,.6*z)}));
  many(b,4,(p,i)=>{const w=C(p,.17,.17,.14,INK,i<2?.5:-.5,-.2,i%2?.62:-.62);w.rotation.x=PI/2});
  const ears=G(b,0,.28,0),ear=[1,-1].map(z=>{const e=G(ears,0,0,.17*z);O(e,.17,'#eef2fa',0,.6,0,.55,3.6,1);O(e,.1,'#ff9db8',.06,.6,0,.55,4.6,1);return e});
  const fluff=many(h,16,(p,i)=>O(p,.1+i%3*.05,['#cfc4d6','#b8adc4','#e8e0ee'][i%3]));
  return s=>{const spin=E(0,.7,s.t%3.6)*TAU;g.rotation.y=(sin(s.t*3)*.45+spin)*(s.r>.6);b.position.y=.38+abs(sin(s.p*2))*.05*s.r;b.rotation.x=sin(s.t*3)*.12*s.r;
    ears.rotation.y=s.r>.6?s.p*1.4:sin(s.t*2)*.3;ear.forEach((e,i)=>{e.rotation.x=(i?-1:1)*(s.r>.6?1.05+sin(s.p)*.15:.12+sin(s.t*4+i)*.12)});
    if(s.a>=0){const y=Math.atan2(-s.to.z,s.to.x),k=E(0,.35,s.a)-E(2.1,2.5,s.a);g.rotation.y=y*k;b.scale.setScalar(1+.18*k+sin(s.t*50)*.03*k);ears.rotation.y=0;ear.forEach((e,i)=>{e.rotation.x=(i?-1:1)*.2;e.rotation.z=1.1*k})}else b.scale.setScalar(1);
    fluff.forEach((m,i)=>{const on=s.a>.35&&s.a<2.1;m.visible=on;if(!on)return;const k=(s.a*1.7+i/16)%1,w=i*2.4+s.a*12,q=(1-k)*.65;m.position.set(s.to.x*(1-k)+k*.4,.5+(1-k)*.5+sin(w)*q,s.to.z*(1-k)+cos(w)*q)});
    if(s.o>=0){g.rotation.y=E(.3,.8,s.o)*TAU;g.position.z=sin(PI*clamp(s.o*3))*.5;b.rotation.z=sin(s.t*40)*.12*(s.o<.35)}}}},
/* Two Guys Named Kevin */
{nose:1.6,top:2.3,hit:'flip',make(g,h){
  const half=(x,c,jean,shoe)=>{const q=G(g,x,0,0),b=G(q,0,1.15,0);B(b,.95,.8,.85,c,0,0,0,.26);q.b=b;q.L=[.24,-.24].map(z=>leg(q,0,z,.85,jean,shoe,.12));return q};
  const F=half(.6,'#c98650','#3d6fd1','#ffffff'),R=half(-.6,'#b5713f','#d14b3d','#ffffff');
  const mid=many(g,5,()=>O(g,.36,'#ffd23f',0,1.15,0,.25,1,1.05));
  const nk=G(F.b,.3,.3,0);const n=B(nk,.42,.9,.42,'#c98650',.14,.3,0,.16);n.rotation.z=-.35;const hd=G(nk,.38,.75,0);O(hd,.3,'#c98650',0,0,0,1.15,1,.9);O(hd,.24,'#e0a878',.36,-.12,0,1.15,.8,.95);[1,-1].forEach(z=>{O(hd,.035,INK,.6,-.06,.09*z);const e=put(hd,new T.ConeGeometry(.09,.26,10),'#b5713f',-.12,.34,.15*z);e.rotation.z=.2});eyes(hd,.12,.13,.24,.14);
  many(nk,5,(p,i)=>O(p,.15,'#5a2f1b',-.16+i*.1,.02+i*.2,0,.8,1.1,.7));B(hd,.16,.12,.24,'#ffffff',.5,-.3,0,.03);
  const kev=G(F.b,-.08,.06,.42);O(kev,.2,'#ffd2ae',0,0,0,1,1.1,.5);O(kev,.03,INK,-.06,.05,.1);O(kev,.03,INK,.08,.05,.1);U(kev,[[-.07,-.07,.09],[0,-.11,.1],[.07,-.07,.09]],.015,INK);
  const kev2=G(R.b,.05,.12,.42);O(kev2,.2,'#a86a42',0,0,0,1,1.1,.5);O(kev2,.03,INK,-.06,.03,.1);O(kev2,.03,INK,.08,.03,.1);C(kev2,.05,.05,.03,INK,0,-.08,.1).rotation.x=PI/2;
  const tail=G(R.b,-.45,.25,0);U(tail,[[0,0,0],[-.3,.1,0],[-.4,-.45,0]],.09,'#5a2f1b');
  return s=>{let gap=.12+.32*(1+sin(s.t*3.1))/2*s.r;F.rotation.y=R.rotation.y=0;R.rotation.z=0;R.position.set(-.5-gap,0,0);F.position.x=.5;F.b.position.y=1.15+abs(sin(s.p))*.2*s.r;R.b.position.y=1.15+abs(sin(s.p*1.37+1))*.26*s.r;R.b.rotation.z=sin(s.p*1.37)*.15*s.r;
    F.L.forEach((l,i)=>swing(l,s.p+i*PI,.85*s.r));R.L.forEach((l,i)=>swing(l,s.p*1.37+i*PI,1.05*s.r));
    nk.rotation.z=sin(s.p)*.22*s.r;hd.rotation.z=sin(s.p+1)*.35*s.r;hd.rotation.x=sin(s.t*7)*.2*s.r;tail.rotation.z=sin(s.p*1.4)*.7*s.r;tail.rotation.x=sin(s.t*9)*.5;
    if(s.r>.6&&s.t%5<.9)R.rotation.y=PI;
    if(s.a>=0){const k=E(.2,.95,s.a)-E(1.5,2.4,s.a);R.position.x+=(s.to.x+.1)*k;R.position.z=s.to.z*k;R.position.y=sin(PI*clamp((s.a-.35)/.9))*.9;R.rotation.z=1.35*(E(.5,.9,s.a)-E(1.25,1.6,s.a));R.rotation.y=s.a>1.5&&s.a<2.4?PI:0}
    if(s.o>=0){const k=sin(PI*s.o);R.position.x-=k*.7;F.rotation.y=PI*E(0,.2,s.o)*(s.o<.85);F.position.y=max(0,sin(s.t*22))*.3*k;R.position.y=max(0,cos(s.t*22))*.3*k}else F.position.y=0;
    const whole=s.a<0||s.a<.3||s.a>2.35;mid.forEach((m,i)=>{m.visible=whole;const k=(i+.5)/5;m.position.set(mix(R.position.x+.4,F.position.x-.4,k),mix(R.b.position.y,F.b.position.y,k),0)})}}},
/* Disco Inferneigh */
{nose:.85,top:1.65,hit:'dance',make(g,h){
  const b=G(g,0,.78,0),geo=new T.SphereGeometry(.76,18,12).toNonIndexed(),n=geo.attributes.position.count,cs=new Float32Array(n*3),pal=['#cfe2ff','#8fb6e8','#ffffff','#ff9be0','#7fd8ff','#b9a4ff'].map(col);
  for(let i=0;i<n;i+=6){const q=pal[(i*7+i/6*5|0)%6];for(let j=0;j<6;j++)cs.set([q.r,q.g,q.b],(i+j)*3)}geo.setAttribute('color',new T.BufferAttribute(cs,3));geo.computeVertexNormals();
  const orb=put(b,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.25,flatShading:true,emissive:col('#33294d')}));
  const f=G(b);[1,-1].forEach(z=>{const q=B(f,.1,.24,.4,INK,.68,.14,.25*z,.04);q.rotation.y=-.35*z});U(f,[[.7,-.22,.2],[.79,-.3,0],[.7,-.22,-.2]],.035,INK);C(f,.03,.03,.25,INK,0,.85,0,8);
  const arm=[1,-1].map(z=>{const a=G(b,0,.05,.7*z);U(a,[[0,0,0],[.1,.25,.12*z],[.05,.62,.1*z]],.065,'#f7b8ff');O(a,.12,'#ffffff',.05,.68,.1*z);return a});
  const rays=['#ff4fa3','#4df0ff','#ffe14d','#8dff6a','#b98bff'].map(c=>put(h,new T.CylinderGeometry(.16,.03,1,10),glow(c,.6)));
  return s=>{orb.rotation.set(0,0,roll(s,.76));b.position.y=.78+abs(sin(s.t*8.2))*.2*s.r;b.rotation.z=sin(s.p*.45)*.12*s.r;b.rotation.x=sin(s.p*.45)*.2*s.r;
    const moon=s.r>.6?E(2.2,2.5,s.t%4.4)-E(4.1,4.4,s.t%4.4):0;g.rotation.y=moon*PI;
    const beat=floor(s.t*2.6)%2;arm.forEach((a,i)=>{const up=beat===i;a.rotation.x=(i?-1:1)*(up?.3:2.3);a.rotation.z=up?-.5:.3});
    rays.forEach((m,i)=>{m.visible=s.a>.35&&s.a<2.3&&(floor(s.t*FPS)+i)%3>0;if(m.visible)beam(m,V(0,1.1,0),V(s.to.x+sin(s.t*8+i*1.3)*.5,.8+cos(s.t*7+i)*.6,s.to.z),1.3)});
    if(s.a>=0){g.rotation.y=0;arm.forEach((a,i)=>a.rotation.x=(i?-1:1)*.2);b.position.y+=.45*(E(.1,.4,s.a)-E(2.1,2.5,s.a));orb.rotation.set(0,s.t*14,0)}
    if(s.o>=0){g.rotation.y=s.o*TAU*3;g.position.y=.7*abs(sin(PI*2*s.o));arm.forEach((a,i)=>a.rotation.x=(i?-1:1)*.3)}}}},
/* Escargogo */
{nose:1.4,top:2.3,hit:'boom',make(g,h){
  const b=G(g);O(b,.34,'#9bc46a',.1,.22,0,3.5,.72,1.35);O(b,.2,'#7fae50',-1,.14,0,1.8,.6,1.1);const nk=G(b,1,.3,0);const q=C(nk,.2,.27,.8,'#9bc46a',.05,.32,0);q.rotation.z=-.15;const hd=G(nk,.12,.75,0);O(hd,.29,'#9bc46a',0,0,0,1.15,.95,1);U(hd,[[.24,-.12,.18],[.34,-.16,0],[.24,-.12,-.18]],.03,INK);
  const st=[1,-1].map(z=>{const e=G(hd,.05,.2,.13*z);C(e,.045,.06,.5,'#9bc46a',0,.25,0,10);eyes(e,0,.58,.001,.18,1);return e});
  const sh=G(b,-.2,.95,0);O(sh,.72,'#e8743b',0,0,0,1,1,.72);[1,-1].forEach(z=>{const pts=[];for(let i=0;i<26;i++){const w=i*.5,r=.06+i*.021;pts.push([cos(w)*r,sin(w)*r,z*(.52*Math.sqrt(max(0,1-(r/.74)**2))+.02)])}U(sh,pts,.06,'#9c3a16')});
  const rk=G(h),body=G(rk);const t1=C(body,.23,.23,1.1,'#f3f5fb',0,0,0);t1.rotation.z=PI/2;const nose=put(body,new T.ConeGeometry(.23,.45,20),'#d92b2b',.77,0,0);nose.rotation.z=-PI/2;[0,1,2].forEach(i=>{const w=G(body,-.45,0,0);w.rotation.x=i*TAU/3;B(w,.35,.3,.05,'#d92b2b',0,.32,0,.02)});O(body,.12,'#5fb0ea',.2,.05,.17);
  const fl=G(body,-.55,0,0),f1=put(fl,new T.ConeGeometry(.2,.9,14),glow('#ff5a2b'),-.45,0,0),f2=put(fl,new T.ConeGeometry(.11,.55,12),glow('#ffe14d'),-.3,0,0);f1.rotation.z=f2.rotation.z=PI/2;
  const smoke=many(h,6,(p,i)=>O(p,.2,'#6b6072'));
  return s=>{const k=sin(s.p);b.scale.set(1+.24*k*s.r,1-.18*k*s.r,1);sh.rotation.z=sin(s.p+1)*.22*s.r;sh.position.y=.95+max(0,cos(s.p))*.2*s.r;
    st.forEach((e,i)=>{e.rotation.z=s.r*(.75+sin(s.p*1.5+i)*.4);e.rotation.x=(i?-1:1)*.15+sin(s.t*10+i*2)*.2*s.r});nk.rotation.z=sin(s.p+2)*.2*s.r;
    rk.visible=true;rk.scale.setScalar(1);rk.rotation.set(0,0,sin(s.p)*.1*s.r);rk.position.set(-.25,1.85+max(0,cos(s.p))*.2*s.r,0);fl.visible=s.r>.6;fl.scale.set(.8+sin(s.t*60)*.35,1+sin(s.t*45)*.2,1);
    if(s.a>=0){const f=(s.a-.4)/.6;if(f>0&&f<1){rk.position.set(mix(-.25,s.to.x,f),1.85+sin(PI*f)*1.4-f*.9,s.to.z*f);rk.rotation.set(0,Math.atan2(-s.to.z,s.to.x),cos(PI*f)*.9);fl.scale.set(2,1.4,1.4)}else if(f>=1){const z=E(2,2.4,s.a);rk.visible=z>.02;rk.scale.setScalar(max(.01,z))}}
    smoke.forEach((m,i)=>{m.visible=s.o>=0;const w=(s.t*1.4+i/6)%1;m.position.set(-1-w*.8,1.8+w*.9,sin(i*9)*.3);m.scale.setScalar(.12+w*.25)});
    if(s.o>=0){fl.visible=s.o>.85;rk.rotation.z=-.4*sin(PI*s.o)+sin(s.t*40)*.08;b.scale.set(.85,1.1,1)}}}},
/* Quack Stallion */
{nose:1.35,top:2.3,hit:'swarm',make(g,h){
  const b=G(g,0,.35,0);O(b,.78,'#ffd23f',-.1,.5,0,1.25,.8,.88);O(b,.3,'#ffd23f',-1,.85,0,1.2,.8,.9);const nk=G(b,.5,.95,0);O(nk,.52,'#ffd23f',.1,.35,0);O(nk,.2,'#ff7a2b',.68,.26,0,1.6,.42,1.3);O(nk,.16,'#e85f16',.64,.16,0,1.4,.35,1.2);eyes(nk,.42,.5,.3,.16);
  many(nk,7,(p,i)=>{const w=1.2+i*.32;O(p,.17,'#d92b2b',.1+cos(w)*.5,.38+sin(w)*.56,0,1,1,.6)});
  const wg=[1,-1].map(z=>{const w=G(b,.05,.65,.6*z);O(w,.32,'#eda81c',-.2,-.05,.08*z,1.4,.85,.35);return w});
  const wh=many(g,4,(p,i)=>{const w=G(p,i<2?.5:-.6,.28,i%2?.5:-.5),d=C(w,.28,.28,.16,INK);d.rotation.x=PI/2;const e=C(w,.15,.15,.18,'#ff5a5a');e.rotation.x=PI/2;B(w,.44,.05,.19,'#ffffff',0,0,0,.02);return w});
  const kids=many(h,6,p=>{const q=G(p);O(q,.2,'#ffe14d',0,.18,0,1.2,.9,1);O(q,.15,'#ffe14d',.15,.42,0);O(q,.06,'#ff7a2b',.32,.4,0,1.4,.5,1);O(q,.03,INK,.24,.47,.09);O(q,.03,INK,.24,.47,-.09);return q});
  const pud=C(h,1.5,1.5,.03,'#58bfe8',0,.03,0,30),dr=many(h,9,p=>O(p,.09,'#8fdcff'));
  return s=>{wh.forEach(w=>w.rotation.z=-s.p*2.2);const wl=s.r>.6?E(1.6,1.9,s.t%4)-E(2.7,3,s.t%4):0;g.rotation.z=wl*.6;g.position.set(0,wl*.35,0);b.rotation.x=sin(s.p*.6)*.27*s.r;b.position.y=.35+abs(sin(s.p*1.2))*.07;
    nk.position.x=.5+sin(s.p*1.2)*.2*s.r;nk.rotation.z=sin(s.p*1.2+1)*.25*s.r;wg.forEach((w,i)=>w.rotation.x=(i?1:-1)*(.2+max(0,sin(s.p*2))*1.4*s.r));
    if(s.a>=0){nk.rotation.z=.6*(E(0,.3,s.a)-E(.6,.9,s.a));wg.forEach((w,i)=>w.rotation.x=(i?1:-1)*1.5)}
    kids.forEach((q,i)=>{const k=s.a<0?-1:(s.a-.2-i*.08)/.62;q.visible=k>0&&s.a<2.5;if(!q.visible)return;if(k<1)q.position.set(s.to.x*k,abs(sin(k*PI*2))*.8,s.to.z*k);else{const w=i*TAU/6+s.a*6;q.position.set(s.to.x+cos(w)*.95,abs(sin(s.a*13+i))*.9,s.to.z+sin(w)*.75)}q.rotation.y=k<1?Math.atan2(-s.to.z,s.to.x):s.a*9+i;q.scale.setScalar(1-E(2.2,2.5,s.a)*.98)});
    pud.visible=s.o>=0;dr.forEach((d,i)=>{d.visible=s.o>=0;const w=(s.o*3+i/9)%1;d.position.set(cos(i*2.1)*(.5+w),w*2.4-w*w*2.3+.1,sin(i*2.1)*(.5+w))});
    if(s.o>=0){g.position.y=abs(sin(s.o*PI*3))*.8;g.rotation.z=0;g.rotation.y=s.o*TAU;pud.scale.setScalar(max(.01,sin(PI*s.o)));pud.scale.y=1}}}},
/* Tempest T. Pot */
{nose:1.3,top:1.85,hit:'hot',make(g,h){
  const b=G(g,0,.72,0);C(b,.4,.46,.12,'#3f8fd0',0,-.64,0,26);O(b,.74,'#5fb0ea',0,0,0,1.08,.92,1);const rim=D(b,.45,.06,'#3f8fd0',0,.58,0);rim.rotation.x=PI/2;U(b,[[.55,-.2,0],[.95,0,0],[1.02,.4,0],[1.28,.6,0]],.13,'#3f8fd0');const hn=D(b,.36,.085,'#3f8fd0',-.86,.05,0);hn.scale.y=1.2;
  many(b,5,(p,i)=>O(p,.09,'#ffffff',cos(i*1.26)*.5,-.38,sin(i*1.26)*.55));const lid=G(b,0,.6,0);O(lid,.46,'#ffffff',0,0,0,1,.4,1);O(lid,.13,'#d92b2b',0,.25,0);
  eyes(b,.42,.2,.5,.18);[1,-1].forEach(z=>{const w=B(b,.36,.09,.12,INK,.5,.44,.55*z,.04);w.rotation.z=-.45;w.rotation.y=-.6*z});U(b,[[.45,-.22,.55],[.6,-.13,.42],[.7,-.24,.28]],.035,INK);
  const st=many(h,7,p=>O(p,.2,glass('#ffffff',.75))),tea=many(h,14,p=>O(p,.14,'#a4511c'));
  return s=>{const j=abs(sin(s.p*.75)),u=j*.6*s.r;b.position.y=.72-(1-j)*.15*s.r;g.position.set(0,u,0);b.scale.set(1+(1-j)*.16*s.r,1-(1-j)*.22*s.r,1+(1-j)*.16*s.r);b.rotation.set(sin(s.t*5)*.1*s.r,0,cos(s.p*.75)*.25*s.r);
    lid.position.y=.6+max(0,sin(s.t*21))*.22*s.r;lid.rotation.z=sin(s.t*27)*.3*s.r;
    st.forEach((m,i)=>{const w=(s.t*1.5+i/7)%1;m.visible=s.r>.6||s.o>=0;m.position.set(1.2-w*1.7*s.r,1.55+u+w*1.1,sin(i*7+w*4)*.22);m.scale.setScalar((.07+w*.24)*(1-w*.6)*(s.o>=0?2.2:1))});
    tea.forEach((m,i)=>{const k=s.a<0?-1:(s.a-.45-i*.055)/.55;m.visible=k>0&&k<1.05;if(m.visible){m.position.set(mix(1,s.to.x,k),mix(1.9,.7,k)+sin(PI*k)*1,s.to.z*k);m.scale.setScalar(.11+.07*sin(i*3+s.t*20)+.05)}});
    if(s.a>=0){const k=E(.1,.5,s.a)-E(1.5,2,s.a);g.rotation.y=Math.atan2(-s.to.z,s.to.x)*k;b.rotation.z=-k*.75;g.position.y=u*(1-k)+k*.5}
    if(s.o>=0){const k=sin(PI*s.o);b.rotation.x=sin(s.t*50)*.16;lid.position.y=.6+k*2.1;lid.rotation.z=s.o*TAU*2;b.scale.setScalar(1+.16*k)}}}},
/* Long Gerald */
{nose:2.35,top:1.7,hit:'tumble',make(g,h){
  const b=G(g),N=10,seg=many(b,N,(p,i)=>{const q=G(p,-1.8+i*.36,.85,0),sw=i>2&&i<8&&i%2;O(q,sw?.4:.36,i>2&&i<8?(sw?'#4bb7a8':'#ff8f6b'):'#a85a30',0,0,0,.85,1,1);return q});
  const L=[0,1,3,5,7,9].flatMap(k=>[.2,-.2].map(z=>{const l=leg(b,-1.8+k*.36,z,.62,'#7a3f22',INK,.08);l.k=k;return l}));
  const hd=G(b,1.75,1.25,0);const n=O(hd,.27,'#a85a30',-.12,-.18,0,.9,1.4,.9);n.rotation.z=-.5;O(hd,.3,'#a85a30',.08,.12,0,1.1,.95,.95);O(hd,.17,'#c77a4a',.4,.02,0,1.8,.75,.85);O(hd,.08,INK,.7,.08,0);eyes(hd,.18,.27,.17,.12);
  const er=[1,-1].map(z=>{const e=G(hd,0,.28,.25*z);O(e,.17,'#5a2c17',-.03,-.26,.03*z,.9,1.9,.35);return e}),tg=G(hd,.55,-.08,0);O(tg,.09,'#ff6f91',-.12,-.03,.12,2,.4,.8);
  const tail=G(b,-2,1,0);U(tail,[[0,0,0],[-.25,.2,0],[-.35,.55,0]],.06,'#7a3f22');
  return s=>{seg.forEach((q,i)=>{q.position.y=.85+sin(s.p-i*.7)*.2*s.r;q.position.z=sin(s.p*.5-i*.5)*.13*s.r});L.forEach((l,i)=>{l.position.y=.62+sin(s.p-l.k*.7)*.14*s.r;l.position.z=(i%2?-.2:.2)+seg[l.k].position.z;swing(l,s.p*1.2-l.k*.9+i%2*PI,.85*s.r)});
    hd.position.y=1.25+sin(s.p-7)*.22*s.r;hd.rotation.z=sin(s.p-6)*.25*s.r;er.forEach((e,i)=>e.rotation.x=(i?1:-1)*(.1+(1+sin(s.p*1.5))*.85*s.r));tg.rotation.y=sin(s.t*12)*.6*s.r;tail.rotation.x=sin(s.t*20)*.8;tail.position.y=1+sin(s.p)*.2*s.r;
    b.scale.x=1+sin(s.t*2.6)*.16*s.r;
    if(s.a>=0){const k=E(.1,.6,s.a)-E(1.7,2.4,s.a);g.position.set(s.to.x*.55*k,.35*k,s.to.z*.55*k);g.rotation.y=E(.55,1.5,s.a)*TAU*1.5-E(1.7,2.4,s.a)*PI;b.scale.x=1+.35*k}
    if(s.o>=0){const k=sin(PI*s.o);b.scale.x=1-.62*k;g.position.x=.9*k;er.forEach((e,i)=>e.rotation.x=(i?1:-1)*.1);seg.forEach((q,i)=>q.position.y+=(i%2?.22:-.05)*k)}}}},
/* Cactus Jacques */
{nose:.8,top:2.35,hit:'jump',make(g,h){
  const b=G(g,0,.4,0);C(b,.6,.42,.56,'#c8693c',0,-.12,0,26);C(b,.68,.68,.15,'#e0824f',0,.17,0,26);C(b,.58,.58,.04,'#5a3420',0,.24,0,24);C(b,.42,.46,1.2,'#3aa35c',0,.65,0);O(b,.42,'#3aa35c',0,1.25,0);O(b,.46,'#3aa35c',0,.08,0,1,.5,1);many(b,10,(p,i)=>{const w=i*TAU/10;C(p,.05,.05,1.2,'#2b7d48',cos(w)*.42,.65,sin(w)*.42,8)});
  const nd=new T.ConeGeometry(.022,.2,6);many(b,30,(p,i)=>{const w=i*2.4,y=.05+i*.042,m=put(p,nd,'#eaffe6',cos(w)*.52,y,sin(w)*.52);m.quaternion.setFromUnitVectors(V(0,1,0),V(cos(w),.2,sin(w)).normalize())});
  const fw=G(b,0,1.68,0);many(fw,6,(p,i)=>O(p,.13,'#ff5fa0',cos(i*1.047)*.17,0,sin(i*1.047)*.17,1,.5,1));O(fw,.1,'#ffd23f',0,.05,0);
  eyes(b,.34,1.02,.24,.17);const mo=G(b,.47,.72,0);[1,-1].forEach(z=>U(mo,[[.04,0,0],[.06,-.1,.2*z],[-.04,-.04,.4*z],[-.08,.12,.46*z]],.07,INK));
  const arm=[1,-1].map(z=>{const a=G(b,0,z>0?.55:.75,.42*z);U(a,[[0,0,0],[0,0,.28*z],[0,.12,.4*z],[0,.55,.42*z]],.15,'#3aa35c');O(a,.15,'#3aa35c',0,.57,.42*z);return a});
  const sh=many(h,16,p=>put(p,new T.ConeGeometry(.045,.55,8),'#eaffe6'));
  return s=>{waddle(b,s,.4,.55,.34);b.rotation.z=-.08*s.r;b.scale.setScalar(1);
    arm.forEach((a,i)=>{a.rotation.x=(sin(s.p*1.2+i*2)*1.3)*s.r;a.rotation.z=cos(s.p*.9+i*2)*1.2*s.r});fw.rotation.y=s.p*.5;fw.position.y=1.68+max(0,sin(s.p))*.12*s.r;mo.rotation.x=sin(s.p)*.2*s.r;
    if(s.a>=0){const k=E(0,.42,s.a)-E(.46,.6,s.a);b.scale.set(1+.4*k,1-.15*k,1+.4*k);b.rotation.x=sin(s.t*45)*.08*k;arm.forEach((a,i)=>{a.rotation.z=0;a.rotation.x=(i?1:-1)*1.2*k})}
    sh.forEach((m,i)=>{const k=s.a<0?-1:(s.a-.45-i%4*.05)/.5;m.visible=k>0&&s.a<2.3;if(!m.visible)return;const d=V(s.to.x,.1,s.to.z).normalize();if(k<1){m.position.set(s.to.x*k,1.2-k*.2+sin(i*5)*.5*k,s.to.z*k+cos(i*3)*.4*k);m.quaternion.setFromUnitVectors(V(0,1,0),d)}else{const w=i*2.4;m.position.set(s.to.x+cos(w)*.6,s.vy+.6+i*.07,s.to.z+sin(w)*.55);m.quaternion.setFromUnitVectors(V(0,1,0),V(-cos(w),0,-sin(w)))}});
    if(s.o>=0){mo.rotation.x=s.o*TAU*2;b.rotation.set(0,0,0);arm.forEach((a,i)=>{a.rotation.z=-1;a.rotation.x=(i?1:-1)*(1+sin(s.t*20)*.3)})}}}},
/* Boo-cephalus */
{nose:1.35,top:2.5,hit:'haunt',make(g,h){
  const m1=new T.MeshStandardMaterial({color:col('#f1f4ff'),roughness:.6,emissive:col('#5d6cb5'),emissiveIntensity:.35,transparent:true,opacity:.86,side:T.DoubleSide}),b=G(g,0,.95,0);
  const pr=[];for(let i=0;i<=12;i++){const k=i/12;pr.push(new T.Vector2(max(.001,.62*Math.sqrt(1-(1-min(1,k*2))**2)+max(0,k-.5)*.35),.62-k*1.35))}
  const sg=new T.LatheGeometry(pr,30),base=sg.attributes.position.array.slice(),sheet=put(b,sg,m1);sheet.scale.set(1.45,1,1);sheet.castShadow=true;
  const nk=G(b,.65,.35,0);const n=O(nk,.32,m1,.05,.25,0,.95,1.8,.9);n.rotation.z=-.4;const hd=G(nk,.3,.72,0);O(hd,.33,m1,0,0,0,1.1,.95,.9);O(hd,.24,m1,.36,-.12,0,1.2,.85,.95);[1,-1].forEach(z=>{const e=put(hd,new T.ConeGeometry(.1,.3,10),m1,-.1,.38,.16*z);e.rotation.z=.2;O(hd,.11,INK,.16,.08,.25*z,.75,1.35,.6);O(hd,.04,INK,.6,-.08,.1*z)});const jaw=O(hd,.13,INK,.38,-.3,0,1.2,.7,.8);
  const mane=many(nk,5,(p,i)=>O(p,.17,'#8f9fe0',-.28+i*.1,.05+i*.24,0,1,1,.6)),arm=[1,-1].map(z=>{const a=G(b,.35,.1,.5*z);O(a,.16,m1,.3,0,.05*z,2.2,.8,.7);return a});
  return s=>{b.position.y=1.15+sin(s.t*4)*.18;b.rotation.set(0,0,-.12*s.r+sin(s.p*.6)*.1*s.r);if(s.r>.6)b.rotation.x=E(0,1,s.t%3.7)*TAU;
    const p=sg.attributes.position;for(let i=0;i<p.count;i++){const y=base[i*3+1],k=clamp((.15-y)/.85),w=Math.atan2(base[i*3+2],base[i*3]);p.array[i*3]=base[i*3]-k*k*.45*s.r+sin(s.t*7+y*5)*.06*k;p.array[i*3+1]=y+sin(w*5+s.t*9)*.13*k;p.array[i*3+2]=base[i*3+2]*(1+sin(s.t*8+w*3)*.12*k)}p.needsUpdate=true;
    const st=s.p*.55;arm.forEach((a,i)=>{a.rotation.y=(i?1:-1)*(.2+(1+sin(st))*.75)*s.r;a.rotation.z=cos(st)*.5*s.r});b.scale.set(1+max(0,cos(st))*.2*s.r,1,1);
    hd.rotation.z=sin(s.t*3)*.15;jaw.scale.y=.09+max(0,sin(s.t*5))*.08;mane.forEach((q,i)=>q.position.z=sin(s.t*9-i)*.08);m1.opacity=.86;
    if(s.a>=0){b.rotation.x=0;const k=E(.25,.95,s.a)-E(1.9,2.5,s.a);g.position.set(s.to.x*k,sin(PI*clamp(s.a))*.7,s.to.z*k);const z=1+.35*E(0,.4,s.a)-1.3*E(.8,1.05,s.a)+.95*E(1.9,2.3,s.a);g.scale.setScalar(max(.03,z));jaw.scale.y=.3}
    if(s.o>=0){const k=sin(PI*s.o);m1.opacity=.86-.76*k;g.position.y=-.5*k;g.rotation.y=k*2}}}},
/* Fishful Thinking */
{nose:1.05,top:1.8,hit:'chomp',make(g,h){
  const b=G(g,0,.86,0),bw=G(b);const wt=G(b);const wm=new T.Mesh(new T.SphereGeometry(.76,26,14,0,TAU,PI*.42,PI*.58),glass('#3fb4ea',.26));wt.add(wm);const top=C(wt,.735,.735,.02,glass('#8fe0ff',.35),0,.19,0,30);
  const gl0=new T.Mesh(new T.SphereGeometry(.82,28,18,0,TAU,PI*.2,PI*.8),glass('#e6faff',.16));bw.add(gl0);const lip=D(bw,.49,.06,'#ffffff',0,.66,0);lip.rotation.x=PI/2;D(bw,.81,.045,'#7d5bd0').rotation.y=PI/2;[1,-1].forEach(z=>C(bw,.16,.16,.06,'#7d5bd0',0,0,.8*z).rotation.x=PI/2);gl0.renderOrder=3;wm.renderOrder=2;top.renderOrder=2;
  const f=G(b),fi=G(f);O(fi,.34,'#ff7a1f',0,0,0,1.3,.95,.8);const tl=G(fi,-.36,0,0);O(tl,.2,'#ff6a1f',-.12,.09,0,1,.7,.3);O(tl,.2,'#ff6a1f',-.12,-.09,0,1,.7,.3);O(fi,.14,'#ff6a1f',-.02,.26,0,1.3,.8,.3);eyes(fi,.24,.1,.15,.11);O(fi,.05,'#c93f10',.4,-.05,0);
  const sw=G(b,.5,-.14,0);D(sw,.2,.035,INK).rotation.y=PI/2;B(sw,.04,.38,.05,INK,0,0,0,.015);
  const sk=G(h),up=G(sk);O(up,.42,'#6f83a8',0,.08,0,1.9,.75,.85);O(up,.1,'#ffffff',.42,.22,.27);O(up,.05,INK,.47,.24,.34);O(up,.1,'#ffffff',.42,.22,-.27);O(up,.05,INK,.47,.24,-.34);const fin=put(up,new T.ConeGeometry(.2,.5,4),'#6f83a8',-.05,.5,0);fin.scale.z=.35;fin.rotation.z=.35;const tf=put(up,new T.ConeGeometry(.24,.6,4),'#6f83a8',-.85,.15,0);tf.scale.z=.3;
  const jaw=G(sk,-.1,-.08,0);O(jaw,.34,'#dfe7f3',.2,-.08,0,1.8,.5,.85);many(jaw,8,(p,i)=>put(p,new T.ConeGeometry(.05,.13,5),'#ffffff',.35+i%4*.14,.08,(i<4?1:-1)*.2));
  const dr=many(h,8,p=>O(p,.07,'#8fdcff'));
  return s=>{bw.rotation.z=roll(s,.86);b.position.y=.86+abs(sin(s.p*.6))*.1*s.r;b.rotation.x=sin(s.p*.3)*.14*s.r;wt.rotation.z=-sin(s.p)*.42*s.r;wt.rotation.x=sin(s.p*.5+1)*.3*s.r;
    const lp=s.r>.6?E(0,1,s.t%3)*TAU:0;f.rotation.z=lp;fi.position.set(-.05,-.2+sin(s.t*3)*.05,0);fi.rotation.y=sin(s.t*5)*.3;tl.rotation.y=sin(s.t*22)*.8;sw.rotation.x=sin(s.t*4)*1.6*s.r;
    dr.forEach((d,i)=>{const w=(s.t*1.6+i/8)%1;d.visible=s.r>.6&&w<.8;d.position.set(-w*1.4+.1,1.55+w*1.3-w*w*2.6,sin(i*5)*.5)});
    const k=s.a<0?-1:(s.a-.35)/.62;sk.visible=k>0&&s.a<2.5;if(sk.visible){if(k<1){sk.position.set(s.to.x*k,mix(1.5,1.1,k)+sin(PI*k)*1.5,s.to.z*k);sk.rotation.set(0,Math.atan2(-s.to.z,s.to.x),cos(PI*k)*.8);jaw.rotation.z=-.9*k}else{const e=E(1.9,2.45,s.a);sk.position.set(s.to.x-1.1,s.vy+1.05+sin(s.a*24)*.12+sin(PI*e)*.9-e*1.2,s.to.z+.1+e*1.2);sk.rotation.set(0,0,-e*2);jaw.rotation.z=-.25-.45*abs(sin(s.a*12))}sk.scale.setScalar(min(1,.3+max(0,k))*(1.1-E(2.2,2.5,s.a)))}
    if(s.o>=0){g.rotation.y=E(0,.4,s.o)*PI+E(.5,1,s.o)*PI*3;fi.rotation.y=-g.rotation.y*1.5}}}}
];

if(window.DERBY2){const bs=window.DERBY2.boosts(kit);STABLE.forEach((d,i)=>d.boost=bs[i]);STABLE.push(...window.DERBY2.models(kit))}

/* ---------- build ---------- */
const flagTex=opt.silk.map(([bg,fg],i)=>canvas(96,96,x=>{x.fillStyle='#2a1024';x.beginPath();x.arc(48,48,47,0,7);x.fill();x.fillStyle=bg;x.beginPath();x.arc(48,48,41,0,7);x.fill();x.fillStyle=fg;x.font='800 58px Figtree,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(i+1,48,52)}));
flagTex.forEach(t=>t.encoding=T.sRGBEncoding);
const stars=()=>{const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.07:.17,w=i*PI/5+PI/2;s[i?'lineTo':'moveTo'](cos(w)*r,sin(w)*r)}return new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:false})};
const starGeo=stars();
const puffM=paint('#e8b394'),look=V(0,0,0);
const team=[],build=n=>{if(team[n])return team[n];const d=STABLE[n];EY=[];const h=new T.Group(),w=G(h),g=G(w),run=d.make(g,h),up=d.boost?d.boost(g,h):null,pose=up?s=>{run(s);up(s)}:run;
  const puff=many(h,5,()=>O(h,.2,puffM)),pole=C(h,.022,.022,1,'#ffffff',-.35,0,0,6),flag=new T.Sprite(new T.SpriteMaterial({map:flagTex[0],fog:false}));
  pole.scale.y=.6;pole.position.y=d.top+.2;flag.position.set(-.35,d.top+.72,0);flag.scale.setScalar(.72);h.add(flag);puff.forEach(p=>p.castShadow=false);
  h.visible=false;scene.add(h);return team[n]={d,h,w,g,pose,ey:EY,puff,flag,pole}};
const S0={p:0,t:0,r:0,a:-1,o:-1,b:-1,k:0,ok:0,ak:0,yaw:0,to:V(3,1,1),vy:0};
const reset=r=>{r.w.visible=true;r.g.position.set(0,0,0);r.g.rotation.set(0,0,0);r.g.scale.set(1,1,1);r.w.position.set(0,0,0);r.w.rotation.set(0,0,0);r.w.scale.set(1,1,1)};

/* what being hit looks like. k: seconds since the hit; to: direction of the attacker */
const HIT={
  squash:(w,k)=>{const q=k<.7?1-E(0,.08,k)*.78:1-.78*Math.exp(-(k-.7)*7)*cos((k-.7)*22);w.scale.set(1+(1-q)*.55,max(.12,q),1+(1-q)*.55)},
  launch:(w,k)=>{const u=clamp(k/1.25);w.position.y=sin(PI*u)*3.3;w.rotation.z=u*TAU*2;w.position.x=sin(PI*u)*.6},
  suck:(w,k,to)=>{const u=E(0,.3,k)-E(.9,1.35,k);w.position.set(to.x*.45*u,.45*u+sin(k*30)*.05*u,to.z*.45*u);w.scale.set(1+.55*u,1-.35*u,1-.35*u);w.rotation.y=Math.atan2(-to.z,to.x)*u+sin(k*40)*.12*u},
  flip:(w,k)=>{const u=clamp(k/1);w.position.y=sin(PI*u)*1.8;w.rotation.x=-u*TAU},
  dance:(w,k)=>{const u=E(0,.15,k)-E(1.3,1.5,k);w.position.y=abs(sin(k*9))*.5*u;w.rotation.set(0,floor(k*4.5)*PI/2*u,sin(k*9)*.5*u);w.scale.y=1+sin(k*18)*.18*u},
  boom:(w,k)=>{const u=clamp(k/1.4);w.position.y=sin(PI*u)*2.7;w.rotation.set(u*TAU,u*TAU*1.5,u*TAU)},
  swarm:(w,k)=>{const u=E(0,.1,k)-E(1.25,1.5,k);w.rotation.y=E(0,1.5,k)*TAU*3;w.rotation.z=sin(k*24)*.2*u;w.position.y=abs(sin(k*15))*.25*u},
  hot:(w,k)=>{const u=1-E(1.2,1.5,k);w.position.y=abs(sin(k*13))*1.1*u;w.rotation.z=sin(k*26)*.35*u;w.scale.y=1+cos(k*26)*.2*u},
  tumble:(w,k)=>{const u=clamp(k/1.2);w.rotation.x=u*TAU*2;w.position.y=abs(sin(PI*u*2))*1.1+sin(PI*u)*.5},
  jump:(w,k)=>{const u=clamp(k/1.3);w.position.y=sin(PI*u)*2.9;w.rotation.x=sin(k*45)*.18*(1-u);w.scale.set(1-.2*sin(PI*u),1+.4*sin(PI*u),1)},
  haunt:(w,k)=>{const u=E(0,.3,k)-E(1,1.5,k);w.position.y=1.3*u;w.rotation.set(sin(k*7)*.5*u,PI*2*E(0,1.5,k),PI*u);w.scale.setScalar(1+sin(k*20)*.12*u)},
  punch:(w,k,to)=>{const u=clamp(k/1.3),d=sin(PI*u);w.position.set(-Math.sign(to.x||1)*1.5*d,sin(PI*clamp(u*1.5))*1.3,-to.z*.35*d);w.rotation.z=Math.sign(to.x||1)*(E(0,.15,k)*1.5-E(.8,1.4,k)*1.5);w.rotation.y=u*TAU},
  bubble:(w,k)=>{const u=E(0,.4,k)-E(1.15,1.35,k);w.position.y=1.7*u;w.rotation.set(sin(k*5)*.5*u,k*4*u,sin(k*4)*.6*u);w.scale.setScalar(1-.3*u)},
  zap:(w,k)=>{const u=1-E(.9,1.4,k);w.position.set(sin(k*91)*.14*u,abs(sin(k*40))*.4*u,cos(k*77)*.14*u);w.scale.set(1+sin(k*70)*.25*u,1+cos(k*64)*.3*u,1);w.rotation.z=sin(k*83)*.3*u},
  slip:(w,k)=>{const u=E(0,.25,k)-E(1.05,1.45,k);w.rotation.z=1.45*u;w.rotation.y=E(.1,1.3,k)*TAU*2;w.position.y=sin(PI*clamp(k/.4))*1.1+.45*u},
  freeze:(w,k)=>{const u=1-E(1.2,1.45,k);w.position.y=sin(k*60)*.03*(k>.8);w.rotation.z=.22*u;w.rotation.x=sin(k*70)*.06*(k>.8)*u;w.scale.setScalar(1-.08*u)},
  rattle:(w,k)=>{const u=1-E(1,1.5,k);w.position.set(-.5*u*E(0,.2,k),abs(sin(k*31))*.2*u,sin(k*52)*.13*u);w.rotation.y=sin(k*47)*.4*u;w.rotation.z=.3*u;w.scale.z=1+sin(k*55)*.2*u},
  glitch:(w,k)=>{const u=k<1.4?1:0,q=floor(k*9),a=n=>{const v=sin(q*12.9+n*78.2)*43758;return v-floor(v)-.5};w.position.set(a(1)*1.2*u,abs(a(2))*1.4*u,a(3)*.8*u);w.rotation.set(floor(a(4)*4)*PI/2*u,0,floor(a(5)*4)*PI/2*u);w.scale.set(1+a(6)*u,1-a(6)*.8*u,1)},
  chomp:(w,k)=>{const u=1-E(1,1.4,k);w.rotation.y=sin(k*32)*.6*u;w.position.y=abs(sin(k*16))*.7*u;w.rotation.z=.35*u}};
const FX=[0,1,2].map(()=>({s:many(scene,5,()=>put(scene,starGeo,'#ffd23f')),b:many(scene,10,(_,i)=>O(scene,.3,['#fff5f3','#ffd23f','#ff9a6b'][i%3]))}));

/* ---------- world ---------- */
const hemi=new T.HemisphereLight(col('#fff0dc'),col('#d0708a'),.78);scene.add(hemi);
const sun=new T.DirectionalLight(col('#fff0d0'),.95);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-19,right:19,top:14,bottom:-14,near:1,far:50});sun.shadow.normalBias=.04;scene.add(sun,sun.target);
const world=G(scene),park=G(world),red=col('#ff3b2f'),green=col('#5dff6a'),dark=col('#5b2430');{const bk=new T.DirectionalLight(col('#ffb0d8'),.38);bk.position.set(-8,7,-10);scene.add(bk)}
{ const grass=canvas(256,64,x=>{x.fillStyle='#46ad64';x.fillRect(0,0,256,64);x.fillStyle='#3d9f59';x.fillRect(0,0,128,64)});grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set((LEN+248)/10,1);grass.encoding=T.sRGBEncoding;
  const plane=(w,d,m,x,y,z)=>{const p=new T.Mesh(new T.PlaneGeometry(w,d),m);p.rotation.x=-PI/2;p.position.set(x,y,z);p.receiveShadow=true;world.add(p);return p};
  plane(LEN+248,260,new T.MeshStandardMaterial({map:grass,roughness:1}),LEN/2,-.02,0);
  const W6=LANE*6+.5,dirt=canvas(512,256,x=>{x.fillStyle='#c46f4e';x.fillRect(0,0,512,256);let r=5;const n=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<420;i++){x.fillStyle=n()>.5?'#c96f4b55':'#e6966f66';x.beginPath();x.ellipse(n()*512,n()*256,3+n()*16,2+n()*4,0,0,7);x.fill()}x.fillStyle='#ffe9da';const u=256/W6;for(let i=0;i<=6;i++)x.fillRect(0,(.25+i*LANE)*u-1.5,512,3)});
  dirt.wrapS=T.RepeatWrapping;dirt.repeat.set((LEN+108)/18.2,1);dirt.encoding=T.sRGBEncoding;dirt.anisotropy=8;plane(LEN+108,W6,new T.MeshStandardMaterial({map:dirt,roughness:1}),LEN/2,0,0);
  const chk=canvas(32,128,x=>{for(let i=0;i<4;i++)for(let j=0;j<16;j++){x.fillStyle=(i+j)%2?'#2a1024':'#ffffff';x.fillRect(i*8,j*8,8,8)}});chk.magFilter=T.NearestFilter;plane(1.8,W6,new T.MeshStandardMaterial({map:chk,roughness:1}),LEN+.9,.012,0);
  /* rails */
  let imTo=world;const im=(geo,c,n,f)=>{const m=new T.InstancedMesh(geo,M(c).clone(),n),o=new T.Object3D();for(let i=0;i<n;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);const k=f(o,i);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(k)m.setColorAt(i,col(k))}m.frustumCulled=false;imTo.add(m);return m};
  [W6/2+.35,-W6/2-.35].forEach(z=>{B(world,LEN+104,.12,.12,'#ffffff',LEN/2,.75,z,.05);im(new T.CylinderGeometry(.06,.08,.75,8),'#ffffff',Math.ceil((LEN+104)/3),(o,i)=>{o.position.set(-50+i*3,.37,z)})});
  /* stands and crowd */
  let r=77;const n=()=>(r=r*16807%2147483647)/2147483647,pick=a=>a[floor(n()*a.length)],seats=[];
  for(let k=0;k<11;k++){const x=-14+k*30,z=-10.5;for(let j=0;j<5;j++){B(world,21,.7,1.4,'#8c3a63',x,.35+j*.75,z-j*1.35,.08);for(let i=0;i<19;i++)if(n()>.12)seats.push([x-9.6+i*1.06+n()*.3,.72+j*.75,z-j*1.35])}
    for(let j=0;j<8;j++){const p=B(world,2.8,.18,8.4,j%2?'#fff5f3':'#d92b2b',x-9.8+j*2.8,6.9,z-3.2,.07);p.rotation.x=.14}[-10.6,10.6].forEach(q=>{C(world,.13,.13,7.2,'#fff5f3',x+q,3.5,z+.6)});
    [[14,-12,1.5],[16.4,-15,1.9]].forEach(([q,zz,s])=>{C(park,.25,.35,2.2*s/1.5,'#8a4b2a',x+q,1.1,zz);O(park,1.5*s/1.5,'#2f9150',x+q,3*s/1.5,zz);O(park,1.05*s/1.5,'#4db36c',x+q+.5,3.9*s/1.5,zz+.4)})}
  const fan=new T.SphereGeometry(1,12,8),half=[0,1].map(b=>{const a=seats.filter((_,i)=>i%2===b),q=[im(fan,'#ffffff',a.length,(o,i)=>{o.position.set(a[i][0],a[i][1]+.35,a[i][2]);o.scale.set(.36,.48,.3);return pick(['#d92b2b','#fff5f3','#2458c9','#ffd23f','#ff7fa6','#4bb7a8'])}),im(fan,'#fffffe',a.length,(o,i)=>{o.position.set(a[i][0],a[i][1]+1,a[i][2]);o.scale.setScalar(.27);return pick(['#ffd2ae','#c98650','#7a4a2c','#f0b88a'])})];return q});
  world.cheer=(t,k)=>half.forEach((q,b)=>q.forEach(m=>m.position.y=abs(sin(t*(4+k*5)+b*1.6))*(.08+.4*k)));
  /* hills, trees behind the gate, clouds, balloon */
  for(let i=0;i<24;i++)O(park,14+n()*10,i%2?'#ef8a9c':'#e97b91',-60+i*20,-6,-52-n()*14,1.5,1,1);
  for(let i=0;i<9;i++){const z=-34+i*8.5,x=-34-n()*10;C(park,.4,.5,4,'#8a4b2a',x,2,z);O(park,3,'#2f9150',x,5.6,z);O(park,2,'#4db36c',x+1,7.2,z+.5)}
  for(let i=0;i<15;i++){const q=G(park,-30+i*24,17+n()*7,-44);O(q,2.6,'#fff5f3',0,0,0,1.6,.8,.8);O(q,2,'#fff5f3',3,-.4,.5,1.4,.8,.8);O(q,2.2,'#fff5f3',-3,-.5,0,1.4,.7,.8)}
  const bl=G(park,LEN*.55,13,-28);O(bl,3,'#ffd23f',0,0,0,1,1.12,1);many(bl,4,(p,i)=>{const d=D(p,3.02,.16,'#d92b2b');d.rotation.y=i*PI/4;d.scale.y=1.12});B(bl,1.2,.9,1.2,'#8a4b2a',0,-5,0);[-.5,.5].forEach(q=>C(bl,.03,.03,2,'#8a4b2a',q,-3.8,0,5));world.bl=bl;
  /* further along the course: big wheel, windmills, circus tents, more balloons, bunting, hoardings, flowers */
  const fw=G(park,LEN*.42,13,-40),fr=G(fw);[9,8.2].forEach(q=>D(fr,q,.22,'#fff5f3'));for(let i=0;i<10;i++){const a=i*TAU/10,sp=C(fr,.1,.1,17.6,'#ffb3c6',0,0,0,6);sp.rotation.z=a/2}
  const cabs=many(fr,10,(p,i)=>{const q=G(p,cos(i*TAU/10)*8.7,sin(i*TAU/10)*8.7,0);O(q,1.15,['#d92b2b','#ffd23f','#4bb7a8','#7d5bd0','#ff8f6b'][i%5],0,-.7,0,1,.8,1);return q});[-1,1].forEach(k=>{const q=C(fw,.35,.5,16,'#d92b2b',k*4,-6.6,-1,10);q.rotation.z=k*.5});
  const mills=[LEN*.12,LEN*.7].map(x=>{const q=G(park,x,0,-34);C(q,1.6,2.6,9,'#fff5f3',0,4.5,0);O(q,1.9,'#d92b2b',0,9.2,0,1,.8,1);B(q,1.3,2.2,.3,'#8a4b2a',0,1.1,2.45,.2);const v=G(q,0,8.6,2.2);O(v,.45,'#ffd23f');many(v,4,(p,i)=>{const s=G(p);s.rotation.z=i*PI/2;B(s,1.1,4.6,.14,i%2?'#ffd23f':'#ff8f6b',.35,2.8,0,.05)});return v});
  [[.22,'#d92b2b'],[.27,'#4bb7a8'],[.58,'#7d5bd0'],[.87,'#d92b2b'],[.92,'#ffb02e']].forEach(([k,c],n)=>{const q=G(park,LEN*k,0,-28-n%2*4);for(let i=0;i<12;i++){const a=new T.Mesh(new T.CylinderGeometry(3.4,3.4,3,4,1,true,i*TAU/12,TAU/12),M(i%2?'#fff5f3':c)),b=new T.Mesh(new T.ConeGeometry(4.1,3,4,1,true,i*TAU/12,TAU/12),M(i%2?'#fff5f3':c));a.position.y=1.5;b.position.y=4.5;q.add(a,b)}C(q,.07,.07,1.6,'#fff5f3',0,6.7,0,6);const f=B(q,1.1,.6,.06,c,.55,7.2,0,.02);f.rotation.y=.2});
  [[.15,15,'#7d5bd0'],[.8,17,'#4bb7a8'],[1.02,14,'#ff8f6b']].forEach(([k,y,c])=>{const q=G(park,LEN*k,y,-36);O(q,2.6,c,0,0,0,1,1.15,1);[.3,-.3].forEach(e=>{const d=D(q,2.52,.16,'#fff5f3',0,e*4,0);d.rotation.x=PI/2;d.scale.set(.88,.88,1)});B(q,1,.8,1,'#8a4b2a',0,-4.4,0);[-.4,.4].forEach(e=>C(q,.03,.03,1.8,'#8a4b2a',e,-3.3,0,5))});
  const back=-W6/2-.6;im(new T.ConeGeometry(.2,.42,3),'#ffffff',(LEN+40)*2,(o,i)=>{const x=-20+i*.5,k=(x%7+7)%7/7;o.position.set(x,2.75-sin(PI*k)*.55,back-.1);o.rotation.set(PI,0,0);o.scale.set(1,1,.2);return['#d92b2b','#ffd23f','#4bb7a8','#ff7fa6','#2458c9'][i%5]});im(new T.CylinderGeometry(.05,.06,3,8),'#fff5f3',Math.ceil((LEN+40)/7)+1,(o,i)=>o.position.set(-21+i*7,1.5,back-.1));
  const ads=['EAT AT STEVE\'S','HAY! IT\'S FOOD','GLUE-FREE ZONE','LUCKY SOCKS 2 FOR 1','BIG TED\'S HATS','CUSTARD WORLD','NO REFUNDS','ASK ABOUT CHEESE'].map((s,i)=>{const t=canvas(512,96,x=>{x.fillStyle=['#d92b2b','#2458c9','#ffd23f','#4bb7a8'][i%4];x.fillRect(0,0,512,96);x.fillStyle=i%4===2?'#2a1024':'#fff';x.font='52px "Lilita One",Figtree,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(s,256,52,480)});t.encoding=T.sRGBEncoding;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,roughness:.8})});
  for(let x=3,i=0;x<LEN-6;x+=9,i++){const m=new T.Mesh(new T.BoxGeometry(6.4,1.1,.12),ads[i*3%8]);m.position.set(x+3,.62,back);m.receiveShadow=true;world.add(m)}
  imTo=park;const petals=(cnt,z0,z1,s)=>{const at=[];im(new T.SphereGeometry(1,8,6),'#ffffff',cnt,(o,i)=>{const x=-20+n()*(LEN+45),z=z0+n()*(z1-z0),k=s*(.7+n()*.7);at.push([x,z,k]);o.position.set(x,k*1.7,z);o.scale.set(k,k*.6,k);return pick(['#ff7fa6','#ffd23f','#ffffff','#b98bff','#ff8f6b'])});im(new T.CylinderGeometry(.03,.04,1,5),'#2f9150',cnt,(o,i)=>{const[x,z,k]=at[i];o.position.set(x,k*.8,z);o.scale.set(1,k*1.6,1)})};petals(420,W6/2+1,W6/2+9,.17);
  im(new T.SphereGeometry(1,10,8),'#ffffff',170,(o,i)=>{const s=.4+n()*.5;o.position.set(-20+n()*(LEN+45),s*.4,W6/2+3+n()*7);o.scale.set(s*1.3,s*.8,s);return pick(['#2f9150','#4db36c','#3da45f'])});imTo=world;
  ['1/4','HALFWAY','3/4'].forEach((s,i)=>{const t=canvas(256,96,x=>{x.fillStyle='#fff5f3';x.fillRect(0,0,256,96);x.fillStyle='#d92b2b';x.font='60px "Lilita One",Figtree,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(s,128,52,236)});t.encoding=T.sRGBEncoding;const q=G(world,LEN*(i+1)/4,0,back-.5);[-1.2,1.2].forEach(k=>C(q,.09,.09,4.4,'#d92b2b',k,2.2,0,8));const m=new T.Mesh(new T.BoxGeometry(3.2,1.2,.15),new T.MeshStandardMaterial({map:t,roughness:.8}));m.position.y=4.3;q.add(m)});
  /* sun, always behind the pack */
  const sd=new T.Mesh(new T.CircleGeometry(7,40),new T.MeshBasicMaterial({color:col('#fff0b0'),fog:false})),sg=new T.Mesh(new T.CircleGeometry(11,40),new T.MeshBasicMaterial({color:col('#ffe08a'),fog:false,transparent:true,opacity:.35,depthWrite:false}));sg.position.z=-.5;const sunny=G(world,0,30,-95);sunny.add(sd,sg);
  /* what is on the track today */
  const pool=(c,rough,cnt)=>{const m=new T.InstancedMesh(new T.CylinderGeometry(1,1,.02,20),new T.MeshStandardMaterial({color:col(c),roughness:rough,metalness:.05}),cnt),o=new T.Object3D();for(let i=0;i<cnt;i++){const s=.35+n()*.75;o.position.set(3+n()*(LEN-8),.012+i%7*.002,(n()-.5)*(W6-1.6));o.scale.set(s*1.7,1,s*.6);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.receiveShadow=true;m.frustumCulled=false;m.visible=false;world.add(m);return m};
  const wet=pool('#6cc4ea',.08,95),cus=pool('#ffd94a',.25,150);const lamps=many(world,5,(p,i)=>{const m=new T.MeshBasicMaterial();O(p,.24,INK,-2.6,4.35,(i-2)*.75,.8,1.2,1.2);return O(p,.2,m,-2.42,4.35,(i-2)*.75)});
  /* nine tracks: repaint the ground and sky, swap the scenery, change the weather. Scenery is built the first time a track comes up */
  const TR=window.DERBY4,KEYS=TR?TR.data.map(q=>q.k):['park'],LOOK=TR?TR.look:null,SC=TR?TR.scenery(kit):{},scenes=[];
  const paintGround=l=>{const g=grass.image.getContext('2d');g.fillStyle=l.g[0];g.fillRect(0,0,256,64);g.fillStyle=l.g[1];g.fillRect(0,0,128,64);grass.needsUpdate=true;
    const x=dirt.image.getContext('2d');x.fillStyle=l.d[0];x.fillRect(0,0,512,256);let r=5;const n=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<420;i++){x.fillStyle=n()>.5?l.d[1]:l.d[2];x.beginPath();x.ellipse(n()*512,n()*256,3+n()*16,2+n()*4,0,0,7);x.fill()}x.fillStyle=l.d[3];const u=256/W6;for(let i=0;i<=6;i++)x.fillRect(0,(.25+i*LANE)*u-1.5,512,3);dirt.needsUpdate=true};
  const scenery=k=>{if(scenes[k])return scenes[k];const p=G(world),sky=G(p),f=SC[KEYS[k]];if(!f)return scenes[k]={p:park,sky};let r=31+k*97;const S={n:()=>(r=r*16807%2147483647)/2147483647,sky,LEN,gaps:Array.from({length:11},(_,i)=>1+i*30),im:(...a)=>{imTo=p;const m=im(...a);imTo=world;return m},clouds:(c,y)=>{for(let i=0;i<13;i++){const q=G(p,-30+i*27,13+y+S.n()*6,-40);O(q,3,c,0,0,0,1.8,.7,.8);O(q,2.3,c,3.4,-.5,.5,1.5,.7,.8);O(q,2.5,c,-3.5,-.5,0,1.5,.65,.8)}}};
    const far='#'+col(LOOK[KEYS[k]].g[1]).multiplyScalar(.72).convertLinearToSRGB().getHexString();for(let i=0;i<9;i++)O(p,13+S.n()*8,far,-72-S.n()*12,-6,-60+i*17,1,1,1.5);f(p,S);return scenes[k]={p,sky,live:S.live}};
  /* things in the air: one batch of little boxes, moved every frame */
  const air=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),260),ao=new T.Object3D(),AIR={petal:[34,['#ffb3c6','#ffd23f','#ffffff']],sand:[60,['#ffd9a0','#f0b878']],rain:[260,['#cfe6ff','#a9c8ec']],snow:[230,['#ffffff']],wisp:[26,['#c9b0ff','#8fffd0']],ember:[70,['#ffd23f','#ff8a3b']],sprinkle:[70,['#ff4fa3','#ffe14d','#4bb7a8','#b98bff','#ffffff']],spark:[0,['#ffffff']],none:[0,['#ffffff']]};air.frustumCulled=false;for(let i=0;i<260;i++)air.setColorAt(i,col('#ffffff'));air.visible=false;scene.add(air);let kind='none';
  world.air=(t,x)=>{const n=air.count;if(!n)return;for(let i=0;i<n;i++){let a=i*7.313,y=0,sx=.1,sy=.1,sz=.1,rz=0,z=(i*3.77)%17-7.5;const f=(i*.6180339)%1;
      if(kind==='rain'){y=9-((t*15+f*9)%9);sx=sz=.022;sy=.55;rz=-.18;a+=y*.18}else if(kind==='snow'){y=9-((t*(1.5+f)+f*9)%9);sx=sy=sz=.07+i%4*.025;a+=sin(t+i)*.6-t*1.6}else if(kind==='petal'){y=8-((t*.9+f*8)%8);sx=.16;sy=.03;a+=sin(t*1.3+i);rz=t*2+i}else if(kind==='sand'){y=.2+f*5;sx=1.1;sy=.025;sz=.025;a-=t*(9+i%5)}else if(kind==='wisp'){y=.4+f*3+sin(t*1.2+i)*.5;sx=sy=sz=.09+.05*sin(t*3+i);a+=sin(t*.5+i)*2}else if(kind==='ember'){y=(t*(1+f)+f*8)%8;sx=sy=sz=.09*(1-y/9);a+=sin(t*2+i)*.4}else{y=9-((t*3.2+f*9)%9);sx=.22;sy=.07;sz=.07;rz=t*3+i}
      ao.position.set(x-22+(((a-x)%44)+44)%44,y,z);ao.rotation.set(0,0,rz);ao.scale.set(sx,sy,sz);ao.updateMatrix();air.setMatrixAt(i,ao.matrix)}air.instanceMatrix.needsUpdate=true};
  let dressed=-1;world.dress=k=>{const key=KEYS[k]||'park',l=LOOK?LOOK[key]:{sky:'#ffdf8c,#ff9fa8 34%',fog:['#ffa3a6',55,150],sun:.95,hemi:.78,puff:'#e8b394',disc:'#fff0b0'},cond=TR?TR.data[k].cond:0;
    if(k!==dressed){dressed=k;if(LOOK){paintGround(l);const q=scenery(k);park.visible=false;scenes.forEach(s=>{if(s)s.p.visible=false});q.p.visible=true;kind=l.fall;const[n,cs]=AIR[kind];air.count=n;air.visible=n>0;for(let i=0;i<n;i++)air.setColorAt(i,col(cs[i%cs.length]));if(n)air.instanceColor.needsUpdate=true}}
    wet.visible=cond===1;cus.visible=cond===3;stage.style.background=`linear-gradient(${l.sky})`;scene.fog.color.copy(col(l.fog[0]));scene.fog.near=l.fog[1];scene.fog.far=l.fog[2];puffM.color.copy(col(l.puff));sunny.visible=!!l.disc;if(l.disc)sd.material.color.copy(col(l.disc));sun.intensity=l.sun;hemi.intensity=l.hemi};
  /* lights down, for power cuts and parties */
  let dimmed=0;world.dim=(k,c)=>{if(k===dimmed)return;dimmed=k;world.dress(c);if(k){hemi.intensity*=(1-.88*k);sun.intensity*=1-.93*k;scene.fog.color.lerp(col('#1a1030'),k);sunny.visible=false;stage.style.background=k>.4?'linear-gradient(#140b2a,#3b1d4a 40%)':stage.style.background}white.emissive.setScalar(k*.85)};
  world.live=(t,rt)=>{fr.rotation.z=t*.12;cabs.forEach(q=>q.rotation.z=-fr.rotation.z);mills.forEach((v,i)=>v.rotation.z=-t*(.9+i*.3));sunny.position.x=cam.position.x*.98+(look.x-cam.position.x)*3+14;scenes.forEach(q=>{if(q&&q.p.visible){q.sky.position.x=sunny.position.x-14;if(q.live)q.live(t)}});lamps.forEach((m,i)=>m.material.color.copy(rt>=0?green:rt>-5+i*.9+.4?red:dark))};
  /* starting gate and finish arch */
  for(let i=0;i<=6;i++)B(world,.22,2.9,.16,'#ffffff',-2.6,1.45,(i-3)*LANE,.06);for(let i=0;i<6;i++)B(world,.5,.5,LANE*.98,i%2?'#ffffff':'#d92b2b',-2.6,3.05,(i-2.5)*LANE,.1);
  [1,-1].forEach(z=>{B(world,.45,5.2,.45,'#d92b2b',LEN+.9,2.6,z*(W6/2+.75),.12);O(world,.42,'#ffd23f',LEN+.9,5.5,z*(W6/2+.75))});
  const ban=canvas(512,64,x=>{for(let i=0;i<32;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#2a1024':'#ffffff';x.fillRect(i*16,j*16,16,16)}});const bm=new T.Mesh(new T.BoxGeometry(.2,1.1,W6+1.5),new T.MeshStandardMaterial({map:ban,roughness:.8}));bm.position.set(LEN+.9,4.7,0);bm.castShadow=true;world.add(bm);
}
const conf=new T.InstancedMesh(new T.BoxGeometry(.16,.1,.02),new T.MeshBasicMaterial(),110),cob=new T.Object3D();for(let i=0;i<110;i++)conf.setColorAt(i,col(['#ff4fa3','#ffd23f','#4df0ff','#ffffff','#d92b2b'][i%5]));conf.frustumCulled=false;conf.visible=false;scene.add(conf);

/* speed lines behind a boosting racer, and the winner's crown */
const lines=G(scene),lm=glow('#fff6d8',.75);many(lines,22,()=>put(lines,new T.BoxGeometry(1,.035,.035),lm));
const crown=G(scene);{C(crown,.34,.3,.2,'#ffc21a',0,0,0,24);many(crown,6,(p,i)=>{const w=i*TAU/6;put(p,new T.ConeGeometry(.1,.3,8),'#ffc21a',cos(w)*.27,.22,sin(w)*.27);O(p,.055,['#e02f3c','#4df0ff'][i%2],cos(w)*.27,.4,sin(w)*.27)})}

/* ---------- portraits for the bet board, taken by the same camera crew ---------- */
const shots=[];
{ gl.setPixelRatio(1);gl.setSize(300,220,false);world.visible=false;const f=scene.fog;scene.fog=null;
  FX.forEach(f=>[...f.s,...f.b].forEach(m=>m.visible=false));sun.position.set(3,9,7);
  const c=new T.PerspectiveCamera(26,300/220,.1,60);
  STABLE.forEach((_,n)=>{const r=build(n);reset(r);r.pose({...S0,p:.9,t:1.2,r:.45});r.h.visible=true;r.puff.forEach(p=>p.visible=false);r.flag.visible=r.pole.visible=false;const w=max(r.d.nose*2,r.d.top*1.32);c.position.set(3.2,r.d.top*.5+1.5,w*2.35);c.lookAt(0,r.d.top*.48,0);[lines,crown,conf].forEach(m=>m.visible=false);gl.render(scene,c);shots.push(gl.domElement.toDataURL('image/png'));r.h.visible=false;r.flag.visible=r.pole.visible=true});
  world.visible=true;scene.fog=f}

const el=gl.domElement;el.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';el.setAttribute('role','img');el.setAttribute('aria-label','3D view of the race');stage.append(el);
let w=1,h=1;const size=()=>{w=max(1,stage.clientWidth);h=max(1,stage.clientHeight);gl.setPixelRatio(min(devicePixelRatio||1,w<600?1.75:2));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
const ro3=new ResizeObserver(size);ro3.observe(stage);size();

/* ---------- one frame ---------- */
/* random moments: props are built the first time each one happens */
const MO=window.DERBY3,MB=MO&&MO.builders(kit),made={};let going=null;if(MB&&window.DERBY4)MB.haz=window.DERBY4.hazards(kit);
const stage3=(set,k)=>{const n=set+k;if(!made[n]){const p=new T.Group();scene.add(p);made[n]={p,f:MB[set][k](p)};p.visible=false}return made[n]};
const CAMS=[[5.4,3.2,3.3],[1.6,3.4,6.6],[6.2,3.6,.4],[4,5.6,4.4],[6,4.4,-1.2]];
const eye=V(0,0,0),e2=V(0,0,0),l2=V(0,0,0);let was='',last=0,seen=-1;
return{shots,frame({c,t,ms,mode,pos,calm}){
  if(c.id!==seen){seen=c.id;world.dress(c.track||0);team.forEach(r=>r.h.visible=false);c.field.forEach((f,i)=>{const r=team[f];r.h.visible=true;r.flag.material.map=flagTex[i];r.flag.material.needsUpdate=true})}
  const box=stage.getBoundingClientRect();if(box.bottom<0||box.top>innerHeight)return;
  const now=ms/1000,q=floor(now*FPS)/FPS,qt=floor(t*FPS)/FPS,run=mode!=='bet'&&t>0,rs=c.field.map(f=>team[f]);
  const ps=c.field.map((_,i)=>pos(c,i,t));
  rs.forEach((r,i)=>{r.h.position.set(ps[i]*LEN-r.d.nose*(run?1:.55)-(run?0:.9),0,laneZ(i));reset(r)});
  /* the winner takes a lap of honour out in front while the rest hang back */
  const cel=run?E(0,.8,t-max(c.fin[c.order[0]]+1.5,max(...c.fin)+.3)):0;if(cel)rs.forEach((r,i)=>{const p=r.h.position;if(i===c.order[0]){p.z=mix(p.z,2.5,cel);p.x+=1.2*cel}else{p.x-=(2.6+c.order.indexOf(i)*.55)*cel;p.z=mix(p.z,-.6+(p.z>0?1:-1)*abs(p.z)*.75,cel)}});
  /* reactions first, so attackers know how high the victim is */
  const vy=[0,0,0,0,0,0];
  c.atk.forEach((a,n)=>{const k=t-a.t-1,v=rs[a.j],fx=FX[n],on=k>0&&k<1.6;fx.s.forEach(m=>m.visible=false);fx.b.forEach(m=>m.visible=false);if(!on)return;
    const A=rs[a.i].h.position,P=v.h.position;HIT[rs[a.i].d.hit](v.w,k,V(A.x-P.x,0,A.z-P.z));vy[a.j]=v.w.position.y;
    fx.b.forEach((m,i)=>{const u=k/.45;m.visible=u<1;const an=i*TAU/10;m.position.set(P.x+cos(an)*(.3+u*1.7),1+sin(an)*(.3+u*1.4),P.z+.3+sin(i*4)*.6);m.scale.setScalar(.32*(1-u)+.02)});
    fx.s.forEach((m,i)=>{m.visible=k>.1;const an=i*TAU/5+k*7;m.position.set(P.x+v.w.position.x+cos(an)*.8,v.d.top+.25+vy[a.j]*.8,P.z+v.w.position.z+sin(an)*.6);m.rotation.y=k*8+i})});
  FX.slice(c.atk.length).forEach(f=>[...f.s,...f.b].forEach(m=>m.visible=false));
  const hz=run&&MB&&MB.haz&&c.haz?c.haz.find(h=>t>=h.t&&t<h.t+4.2):null;const now3=[];if(going)going.forEach(a=>a.p.visible=false);let lead=-1,lk=0;rs.forEach((r,i)=>{const at=c.atk.find(a=>a.i===i&&t>=a.t&&t<a.t+2.6),oo=c.oops.find(o=>o.i===i&&t>=o.t&&t<o.t+1.6),s={...S0,t:q+i*.77};
    s.r=run?1:.32;s.p=run?pos(c,i,qt)*LEN*1.45+q*2:q*5+i*1.7;s.o=oo?(qt-oo.t)/1.6:-1;if(s.o<0)s.o=oo?0:-1;s.ok=oo?sin(PI*clamp(s.o)):0;
    const bo=c.boost.find(b=>b.i===i&&t>=b.t&&t<b.t+2.6);if(bo){s.b=max(0,qt-bo.t);s.k=E(0,.3,s.b)-E(2.1,2.5,s.b)}
    if(at){const V2=rs[at.j].h.position;s.a=max(0,qt-at.t);s.to=V(V2.x-r.h.position.x,0,V2.z-r.h.position.z);s.vy=vy[at.j];s.ak=E(0,.35,s.a)-E(2.1,2.5,s.a);s.yaw=Math.atan2(-s.to.z,s.to.x)}
    const mo=run&&MO&&c.mom.find(m=>m.i===i&&t>=m.t&&t<m.t+3.2),mk=mo?E(0,.35,qt-mo.t)-E(2.85,3.2,qt-mo.t):0;if(mo&&mo.idle)s.r*=1-.85*mk;
    r.pose(s);
    /* googly eyes: pupils wander, lids blink, and they pop wide when hit or boosting */
    const hurt=c.atk.some(a=>a.j===i&&t>a.t+1&&t<a.t+2.6)||!!hz&&hz.hit.includes(i)&&t>hz.t+1.45&&t<hz.t+3.6,bl=(s.t*1.0+i*.37)%2.9<.14&&!hurt;r.ey.forEach((e,k)=>{e.rotation.z=hurt?s.t*14+k*2:sin(s.p*1.3+k*2)*.7*s.r+sin(s.t*3)*.2;e.scale.set(1,bl?.12:1,1);if(hurt||s.k)e.scale.setScalar(1+.35*max(s.k,hurt?1:0))});
    /* body language: bow and hop on the line, crouch and spring away, lean into it, slump if beaten */
    if(!calm){const pre=ms/1000,hi=clamp((pre-.35-i*.62)/.6);if(!run){r.w.position.y+=sin(PI*hi)*.75;r.w.rotation.y+=E(0,1,hi)*TAU*(i%2?1:-1);const cr=E(4.3,4.9,pre);r.w.scale.y*=1-.24*cr;r.w.scale.x*=1+.12*cr;r.w.rotation.z+=.1*cr}
      else if(t<.9){const u=sin(PI*clamp(t/.9));r.w.scale.x*=1+.3*u;r.w.scale.y*=1-.14*u;r.w.rotation.z+=.16*u}
      if(run&&s.o<0&&!at&&!hurt){const v=(pos(c,i,qt+.15)-pos(c,i,qt-.15))/.3*c.fin[i];r.w.rotation.z-=clamp((v-1)*.3,-.12,.16)}
      if(t>c.fin[i]+.5&&c.order[0]!==i){const u=E(.5,1.6,t-c.fin[i]),kk=c.order.indexOf(i);if(kk>2){r.w.scale.y*=1-.17*u;r.w.scale.x*=1+.08*u;r.w.rotation.z+=.1*u}else r.w.position.y+=abs(sin(t*7+i))*.35*u}}
    if(mo){const a=stage3('solo',mo.k);a.p.visible=true;now3.push(a);a.p.position.set(r.h.position.x,0,r.h.position.z);a.f(max(0,qt-mo.t),r.w,mk,r);if(mo.shut&&mk>.3)r.ey.forEach(e=>e.scale.y=.1);r.flag.visible=r.pole.visible=!(r.w.position.y>.8||!r.w.visible||mo.k==='sleep')}else if(run)r.flag.visible=r.pole.visible=true;
    /* the little wobble of hand-moved clay */
    if(!calm){const j=floor(q*FPS)+i*13;r.g.rotation.y+=sin(j*12.9)*.018;r.g.rotation.z+=sin(j*7.7)*.012}
    const wn=t-c.fin[i];if(run&&wn>.25&&c.order[0]===i){r.w.position.y=abs(sin(wn*6))*.9;r.w.rotation.y=wn*5}
    if(c.order[0]===i){crown.visible=run&&wn>.9;const k=E(.9,1.5,wn);crown.position.set(r.h.position.x,r.d.top+.2+r.w.position.y+(1-k)*3,r.h.position.z);crown.rotation.y=wn*3;r.flag.visible=r.pole.visible=!crown.visible}
    if(bo&&!calm){lead=i;lk=s.k}
    r.puff.forEach((m,k)=>{const u=(q*2.6+k/5)%1;m.visible=run&&s.o<0&&!(mo&&(mo.idle||!r.w.visible||r.w.position.y>.6))&&ps[i]<1.043;m.position.set(-.7-u*1.9,.12+u*.35,sin(k*7+i)*.35);m.scale.setScalar(.2*(1-u)+.02)})});
  const tm=run&&MO&&c.tm&&t>=c.tm.t&&t<c.tm.t+4.2?c.tm:null;let dk=0;
  if(tm){const a=stage3('track',tm.k),x3=rs.map(r=>r.h.position.x),m=qt-tm.t;a.p.visible=true;now3.push(a);a.f(max(0,m),E(0,.4,m)-E(3.7,4.2,m),rs,max(...x3)*.55+x3.reduce((a,b)=>a+b)/6*.45,k=>dk=k)}
  if(hz){const a=stage3('haz',hz.k),x3=rs.map(r=>r.h.position.x);a.p.visible=true;now3.push(a);a.f(max(0,qt-hz.t),E(0,.4,qt-hz.t)-E(3.7,4.2,qt-hz.t),rs,max(...x3)*.55+x3.reduce((a,b)=>a+b)/6*.45,k=>dk=k,hz.hit);hz.hit.forEach(i=>{const r=rs[i];r.flag.visible=r.pole.visible=r.w.visible&&r.w.position.y<.8})}
  world.air(calm?0:now,look.x);
  world.dim(calm?min(dk,.5):dk,c.track||0);going=now3;
  lines.visible=lead>=0;if(lead>=0){const P=rs[lead].h.position;lines.children.forEach((m,i)=>{const w=(q*3.1+i*.37)%1,a=i*2.4;m.position.set(P.x+1.4-w*6.5,1.15+sin(a)*1.15,P.z+cos(a)*.95);m.scale.set(max(.01,lk*(.6+i%3*.5)),1,1)})}
  world.live(calm?0:now,run?t:-(5-now));
  /* crowd, balloon, confetti */
  const win=c.fin[c.order[0]],party=max(win+1.5,max(...c.fin)+.3),cheer=run?clamp((t-win+3)/3):.05;world.cheer(calm?0:now,cheer);
  /* confetti at the post, then a second burst over the winner */
  const fete=t>party,ca=t-(fete?party:win),cx0=fete?rs[c.order[0]].h.position.x:LEN+3;conf.visible=run&&ca>0&&!calm;if(conf.visible){for(let i=0;i<110;i++){const a=i*2.4,v=2+i%7*.7,y=5+i%5+ca*3-ca*ca*1.8;cob.position.set(cx0+cos(a)*v*min(ca*1.6,2),max(.05,y),sin(a)*v*min(ca,1.4));cob.rotation.set(ca*5+i,ca*7+i,i);cob.updateMatrix();conf.setMatrixAt(i,cob.matrix)}conf.instanceMatrix.needsUpdate=true}
  /* cameras */
  const far=clamp(2.1/cam.aspect,1,1.75),xs=rs.map(r=>r.h.position.x),fr=max(...xs),av=xs.reduce((a,b)=>a+b)/6,sp=fr-min(...xs);
  const hot=!calm&&c.atk.find(a=>t>a.t-.15&&t<a.t+2.35),zoom=!calm&&!hot&&t<win-1.1&&(c.boost.find(b=>t>b.t-.1&&t<b.t+2)||c.mom&&c.mom.find(b=>t>b.t-.1&&t<b.t+2.95)||c.haz&&c.haz.find(b=>t>b.t+1.15&&t<b.t+3.75));let shot;
  if(!run){shot='gate';const k=sin(now*.42)*1.6;e2.set(9.4*far+1.5,2.9+far*.4,2.6+k);l2.set(-1.6,1.25,.35)}
  else if(hot){shot='hit';const A=rs[hot.i].h.position,B2=rs[hot.j].h.position,mx=(A.x+B2.x)/2,d=max(7.6,abs(A.x-B2.x)*1.15+5.3)*mix(1,far,.75);l2.set(mx,1.35,(A.z+B2.z)/2);const near=A.z>B2.z,sd=near&&B2.x<A.x-.8?-1:1;e2.set(mx+sd*d*(near?.7:.4),near?5.4:3.6,(A.z+B2.z)/2+d*(near?.72:.95))}
  else if(zoom){shot='b'+zoom.t;const p=rs[zoom.i].h.position,up=zoom.k?min(3,max(0,rs[zoom.i].w.position.y)):0,z=1.2*(zoom.hit?1.75:zoom.k?1.32:rs[zoom.i].d.top>2.6?1.12:1);l2.set(p.x-.5,1.2+rs[zoom.i].g.position.y*.45+up*.5+(zoom.k?.35:0),p.z);/* pick the angle where nobody else is standing in front of the lens, once per boost */
    if(zoom.cam===undefined){const X=i=>pos(c,i,zoom.t+1.1)*LEN-rs[i].d.nose;let best=-1;CAMS.forEach((o,n)=>{const dx=o[0]*far,dz=o[2]*far;let m=9;rs.forEach((_,i)=>{if(i===zoom.i)return;const x=X(i)-X(zoom.i),zz=laneZ(i)-p.z,u=clamp((x*dx+zz*dz)/(dx*dx+dz*dz)),y=1.2+(o[1]-1.2)*u;m=min(m,u<.08?9:Math.hypot(x-dx*u,zz-dz*u)+max(0,y-2.2)*.9)});if(m>best+.35){best=m;zoom.cam=n}})}
    const o=CAMS[zoom.cam];e2.set(p.x+o[0]*far*z,o[1]*1.1,p.z+o[2]*far*z)}
  else if(fete&&!calm){shot='win';const p=rs[c.order[0]].h.position;l2.set(p.x,1.5,p.z);e2.set(p.x+6.2*far,2.3,min(4.8,p.z+2))}
  else if(t>win-1.1&&!calm){shot='post';l2.set(LEN-1.5,1.4,0);e2.set(LEN+10*far,3.9,5.4)}
  else{shot='side';const d=clamp(sp*.62+8.5+(tm&&tm.k==='cat'?5:0),11.5,21)*min(far,1.3),cx=fr*.55+av*.45;l2.set(cx,1+(tm&&tm.k==='cat'?2.2*sin(PI*clamp((t-tm.t)/4.2)):0),-.4);e2.set(cx+(t<2.6?5:1.5+sin(t*.6)*3),4+d*.13,d)}
  const dt=clamp(now-last,0,1),cut=last>now||dt>.4||(was==='gate')!==(shot==='gate')||shot==='post'&&was!=='post'||shot==='hit'&&was!=='hit'||shot!==was&&shot[0]==='b';last=now;was=shot;
  if(cut){eye.copy(e2);look.copy(l2)}else{/* keep up with the pack exactly, ease everything else */
    const k=1-Math.exp(-dt*5),mv=shot==='side'||shot==='hit'||shot[0]==='b'?dt*LEN/33:0;eye.x+=mv;look.x+=mv;eye.lerp(e2,k);look.lerp(l2,k)}
  cam.position.copy(eye);world.bl.position.set(look.x*.9+20,13+sin(now*.6)*.6,-28);
  if(!calm)c.atk.forEach(a=>{const k=t-a.t-1;if(k>0&&k<.35){cam.position.y+=sin(k*90)*.12*(1-k/.35);cam.position.x+=cos(k*70)*.1*(1-k/.35)}});
  cam.lookAt(look);sun.target.position.set(look.x,0,0);sun.position.set(look.x-6,15,10);
  if(tm&&tm.k==='quake'&&!calm){const u=sin(PI*clamp((t-tm.t)/4.2));cam.position.y+=sin(t*47)*.13*u;cam.position.x+=cos(t*39)*.13*u}
  gl.render(scene,cam);
}}};
}
