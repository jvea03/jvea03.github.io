/* Wacky derby: sound effects. Everything is made with Web Audio, there are no sound files.
   DerbySfx(context, output) gives {play(name, when, volume), bed(track), names}.
   Times inside an effect are seconds from its start, matched to the animations:
   an attack lands at 1.0, a hazard at 1.45, moments last 3.2 and whole-track moments 4.2. */
window.DerbySfx=(ac,out)=>{
const R=Math.random,rr=(a,b)=>a+R()*(b-a),each=(n,f)=>{for(let i=0;i<n;i++)f(i)};
const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);{const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}
let T0=0,G=out;
/* long sounds hold and then fade; short ones and bells ring down from the start */
const env=(at,dur,vol,ring)=>{const g=ac.createGain(),p=g.gain,t=T0+at,a=Math.min(.02,dur*.12);p.setValueAtTime(.0001,t);p.linearRampToValueAtTime(vol,t+a);if(!ring&&dur>.3)p.setValueAtTime(vol,t+dur*.65);p.exponentialRampToValueAtTime(.0005,t+dur);g.connect(G);return g};
/* a tone sliding from f0 to f1. vib: wobble depth in Hz at vr per second. lp: soften above this */
const t=(f0,f1,at,dur,vol,type='triangle',vib=0,vr=6,lp=0,ring=0)=>{const o=ac.createOscillator(),s=T0+at;o.type=type;o.frequency.setValueAtTime(f0,s);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),s+dur);
  if(vib){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=vr;d.gain.value=vib;l.connect(d).connect(o.frequency);l.start(s);l.stop(s+dur)}
  let n=o;if(lp){const q=ac.createBiquadFilter();q.frequency.value=lp;o.connect(q);n=q}n.connect(env(at,dur,vol,ring));o.start(s);o.stop(s+dur+.02)};
/* filtered noise sweeping from f0 to f1 */
const n=(f0,f1,at,dur,vol,type='bandpass',q=1)=>{const b=ac.createBufferSource(),f=ac.createBiquadFilter(),s=T0+at;b.buffer=noise;b.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,s);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,s+dur);b.connect(f).connect(env(at,dur,vol));b.start(s,R()*1.5);b.stop(s+dur+.02)};

/* ---------- building blocks ---------- */
const ding=(a,f=1400,v=.16,d=.7)=>{t(f,f,a,d,v,'sine',0,0,0,1);t(f*2.76,f*2.76,a,d*.5,v*.35,'sine',0,0,0,1)};
const thud=(a,v=.5)=>{t(170,48,a,.2,v,'sine');n(500,150,a,.09,v*.7,'lowpass')};
const boom=(a,v=.6)=>{t(110,28,a,.8,v,'sine',0,0,0,1);n(1200,90,a,.7,v*.8,'lowpass')};
const crash=(a,v=.3)=>{n(3500,1200,a,.5,v,'highpass');each(5,i=>ding(a+i*.035,rr(1500,4200),v*.22,.3))};
const whoosh=(a,d=.4,v=.35,up=1)=>n(up?300:2600,up?2600:300,a,d,v,'bandpass',1.2);
const bonk=(a,v=.4)=>{t(760,190,a,.14,v,'triangle');t(1500,420,a,.05,v*.5,'square',0,0,2500)};
const boing=(a,f=150,v=.3,d=.5)=>t(f,f*2.3,a,d,v,'triangle',f*.3,17);
const pop=(a,f=420,v=.28)=>t(f,f*2.4,a,.07,v,'sine');
const slideUp=(a,d=.5,v=.2)=>t(420,1500,a,d,v,'sine',12,7),slideDn=(a,d=.6,v=.2)=>t(1500,300,a,d,v,'sine',14,7);
const zap=(a,d=.35,v=.18)=>{t(2200,140,a,d,v,'sawtooth',300,45);n(4000,2500,a,d,v*.7,'highpass')};
const splash=(a,v=.35)=>{n(2600,700,a,.55,v,'bandpass',.7);n(700,260,a,.3,v,'lowpass');each(5,i=>pop(a+.12+i*.07,rr(500,1100),v*.25))};
const bubbles=(a,d=1,v=.16)=>each(Math.round(d*11),i=>pop(a+i/11+R()*.05,rr(260,850),v));
const honk=(a,f=330,d=.22,v=.16)=>{t(f,f,a,d,v,'sawtooth',0,0,1800);t(f*1.26,f*1.26,a,d,v,'sawtooth',0,0,1800)};
const rocket=(a,d=1.6,v=.45)=>{n(300,1500,a,d,v,'lowpass');t(60,130,a,d,v*.5,'sawtooth',9,31,400)};
const engine=(a,d=1.5,v=.22,f=70)=>{t(f,f*2.6,a,d,v,'sawtooth',f*.18,27,900);t(f*.5,f*1.3,a,d,v,'square',f*.1,19,500)};
const click=(a,v=.25)=>n(3000,2200,a,.025,v,'bandpass',2);
const clank=(a,v=.2,f=620)=>[1,1.51,2.33,3.1].forEach(k=>t(f*k,f*k*.98,a,.28/k+.08,v/k,'square',0,0,5000,1));
const wah=(a,f=300,d=.5,v=.2)=>t(f,f*.72,a,d,v,'sawtooth',9,7,900);
const quack=(a,f=520,v=.18)=>t(f,f*.62,a,.13,v,'sawtooth',40,38,2200);
const chirp=(a,f=2600,v=.12)=>t(f,f*1.5,a,.09,v,'sine',200,30);
const roar=(a,d=.9,v=.32)=>{t(140,62,a,d,v,'sawtooth',26,29,800);n(700,250,a,d,v*.8,'bandpass',.8)};
const buzz=(a,d,f=210,v=.09)=>{t(f,f*1.1,a,d,v,'sawtooth',26,11,1800);t(f*1.34,f*1.2,a,d,v*.8,'sawtooth',30,8,1800)};
const siren=(a,d,v=.16)=>t(850,850,a,d,v,'triangle',290,2.6);
const steam=(a,d=.8,v=.3)=>n(5000,3200,a,d,v,'highpass');
const clap=(a,v=.25)=>n(1500,1100,a,.09,v,'bandpass',1.1);
const run=(fs,a,l,v=.16,type='triangle',d=1.7)=>fs.forEach((f,i)=>f&&t(f,f,a+i*l,l*d,v,type,0,0,0,1));
const ghost=(a,d=1.2,v=.2,f=420)=>t(f,f*.7,a,d,v,'sine',70,4.5);
const squish=(a,v=.35)=>{n(900,250,a,.18,v,'lowpass',6);t(300,90,a,.14,v*.7,'sine')};
const crunch=(a,v=.3)=>each(5,i=>n(rr(1400,3200),900,a+i*.032,.04,v,'bandpass',1.5));
const rumble=(a,d,v=.4)=>{n(140,90,a,d,v*1.4,'lowpass');t(46,38,a,d,v*.8,'sine',7,9)};
const wind=(a,d,v=.35)=>{n(350,900,a,d*.55,v,'bandpass',2.5);n(900,300,a+d*.45,d*.55,v,'bandpass',2.5)};
const squeak=(a,f=1500,v=.12)=>t(f,f*1.35,a,.12,v,'triangle',60,24);
const cheer=(a,d=1.2,v=.3)=>{n(900,1300,a,d,v,'bandpass',.7);each(7,()=>t(rr(500,900),rr(700,1300),a+R()*d*.5,rr(.25,.5),v*.1,'sawtooth',30,7,2200))};
const disco=(a,bars=2,v=.2)=>each(bars*4,i=>{const q=a+i*.24;t(150,45,q,.16,v*1.7,'sine');n(8000,8000,q+.12,.05,v*.5,'highpass');t([110,110,147,131][i%4],[110,110,147,131][i%4],q+.12,.11,v,'sawtooth',0,0,900)});
const ouch=(a=1.08,v=.13)=>t(rr(420,620),rr(230,300),a,.32,v,'sawtooth',22,10,1300);

const S={
/* ---------- the page ---------- */
pick:()=>{pop(0,520,.3);ding(.05,1320,.14,.35)},
beep:()=>t(660,660,0,.12,.17,'square',0,0,2200),
off:()=>{ding(0,1050,.3,1);ding(.03,1580,.18,.8);clank(.02,.16,420);cheer(.1,1.6,.3);n(300,1800,.02,.4,.3)},
bugle:()=>run([392,523,659,784,0,659,784],0,.13,.13,'sawtooth',1.3),
lock:()=>{click(0,.35);clank(.05,.14,820)},
stretch:()=>{cheer(0,2.2,.26);run([523,523,523,659],0,.1,.1,'square')},
finish:()=>{ding(0,1760,.24,1.1);cheer(0,2.6,.42);each(6,i=>click(.1+i*.16+R()*.08,.26))},
third:()=>{run([523,659,784],0,.12,.2);coins(.35,4)},
second:()=>{run([523,659,784,1047],0,.11,.2);coins(.4,7)},
first:()=>{run([523,659,784,1047,0,784,1047,1319],0,.11,.21);run([262,330,392,523,0,392,523,659],0,.11,.1,'square');coins(.5,12);cheer(.2,1.6,.2)},
lose:()=>[311,294,277].forEach((f,i)=>wah(i*.26,f,.24,.14))||wah(.78,262,.75,.15),
goal:()=>{run([523,523,523,698,880,1047,0,880,1047,1397],0,.13,.2);each(5,i=>{const q=.7+i*.38;whoosh(q,.25,.18);boom(q+.25,.24);crackle(q+.3)});cheer(.4,2.6,.36);coins(.6,16)},
hoof:()=>{const f=rr(80,120);t(f*1.6,f*.7,0,.07,.16,'sine');n(500,300,0,.045,.12,'lowpass')},
oops:()=>{slideDn(0,.45,.16);bonk(.5,.3);boing(.58,130,.14,.4)}
};
const coins=(a,k)=>each(k,i=>ding(a+i*.065,rr(2100,3100),.075,.22)),crackle=a=>each(9,()=>click(a+R()*.35,.2));

/* ---------- moments: one racer ---------- */
Object.assign(S,{
sleep:()=>{ding(0,900,.08);each(2,i=>{t(75,105,.4+i*1.3,.6,.4,'sawtooth',14,24,480);t(620,300,1.05+i*1.3,.5,.14,'sine',10,6)})},
van:()=>{engine(0,.8,.2,80);n(2400,1700,.6,.3,.22,'bandpass',7);thud(.8);whoosh(.85,.25);thud(1.25,.45);engine(1.3,.8,.2,90);n(2400,1700,2,.3,.2,'bandpass',7);boing(2.15,150,.22);engine(2.3,.8,.2,100)},
ufo:()=>{t(700,460,0,.6,.14,'sine',90,9);t(420,980,.6,1.1,.15,'sine',120,12);t(110,110,.5,2,.12,'sawtooth',20,18,600);t(900,380,2,.6,.14,'sine',110,12);t(500,2600,2.7,.45,.13,'sine',60,16)},
balloons:()=>{each(4,i=>squeak(.1+i*.12,rr(900,1500),.1));slideUp(.4,1.2,.13);each(9,i=>{pop(1.7+i/15,rr(500,900),.25);n(2500,1500,1.7+i/15,.05,.25)});slideDn(2.3,.4,.18);thud(2.75)},
hand:()=>{whoosh(.1,.6,.3,0);squish(.75,.3);t(180,420,.95,.6,.14,'triangle',12,6);wah(1.55,260,.5,.12);t(420,180,2.05,.5,.14,'triangle',12,6);pop(2.6,300);whoosh(2.65,.4,.25)},
trampoline:()=>[.25,1.12,1.98,2.85].forEach((q,i)=>i<3?(boing(q,120+i*25,.32,.55),slideUp(q+.08,.4,.07+i*.02)):thud(q)),
shrink:()=>{bubbles(0,.4,.14);t(900,2600,.15,.4,.14,'square',80,20,4000);each(7,i=>squeak(.7+i*.24,rr(1900,2600),.09));t(2600,500,2.45,.45,.14,'square',80,20,4000);pop(2.9,240)},
phone:()=>{each(2,k=>each(8,i=>t(i%2?1050:1320,i%2?1050:1320,k*.6+i*.05,.05,.15,'square',0,0,3500)));click(1.2,.35);each(8,i=>t(rr(500,900),rr(400,900),1.4+i*.2,.13,.11,'sawtooth',40,14,1500))},
birthday:()=>{[[262,.0,.14],[262,.16,.1],[294,.28,.24],[262,.54,.24],[349,.8,.24],[330,1.06,.45]].forEach(([f,a,d])=>{t(f*2,f*2,a,d,.17,'square',6,6,2600);t(f*3,f*3,a,d,.08,'square',0,0,3000)});whoosh(1.7,.35,.3,0);cheer(2.05,1,.24);t(500,900,2.1,.6,.12,'sawtooth',30,28,2200)},
eagle:()=>{t(2700,1500,0,.65,.17,'sawtooth',160,24,4200);each(8,i=>n(500,260,.6+i*.24,.15,.3,'lowpass'));t(2500,1400,1.5,.6,.13,'sawtooth',150,24,4000);slideDn(2,.5,.13);thud(2.5,.35)},
manhole:()=>{clank(.1,.2,300);slideDn(.35,.7,.2);clank(1.2,.17,260);bubbles(1,.5,.1);clank(1.5,.2,340);pop(1.65,220,.4);slideUp(1.68,.5,.17);clank(2.5,.15,280);thud(2.5,.35)},
police:()=>{siren(0,2.6,.15);engine(0,.8,.1);honk(1.1,420,.1,.12);each(5,i=>click(1.4+i*.09,.25));engine(2.6,.6,.18,90)},
portal:()=>{t(180,700,0,.9,.15,'sine',60,16);whoosh(.35,.6,.3);zap(.95,.3,.14);t(1100,260,1.05,.9,.15,'sine',80,16);pop(1.45,260,.35);slideDn(1.5,.65,.13);thud(2.35,.35)},
box:()=>{whoosh(.1,.35,.22,0);thud(.5,.35);each(3,k=>each(5,i=>n(900,600,.65+k*.6+i*.07,.045,.28,'bandpass',2)));[0,.05].forEach((a,i)=>t(i?1480:740,i?1480:740,2.5+a,.4,.17,'square',0,0,4000,1))},
taxi:()=>{t(1700,2500,0,.3,.17,'sine',90,30);n(2400,1700,.35,.25,.22,'bandpass',7);honk(.6,390,.16);honk(.82,390,.3);thud(.9,.35);engine(1,1.4,.16,60);honk(2,390,.2,.12);engine(2.5,.7,.24,95)},
bowling:()=>{n(150,320,0,1,.75,'lowpass');t(60,85,0,1,.2,'sine',6,22);each(9,i=>{bonk(1+i*.045,.3);n(2600,1500,1+i*.045,.06,.28)});slideUp(1.05,.6,.14);slideDn(1.7,.7,.12);thud(2.5);cheer(1.2,1.4,.2)},
yoga:()=>{ding(0,392,.22,2.6);ding(1.5,523,.15,1.7);t(131,131,.2,2.8,.17,'triangle',2,4);t(196,197,.2,2.8,.11,'sine',2,3)},
love:()=>{t(300,900,.3,.4,.12,'sine');bonk(.75,.2);run([523,659,784,1047,1319,1568],.8,.09,.12,'sine',4);each(4,i=>{t(80,50,1.5+i*.42,.12,.42,'sine');t(70,45,1.64+i*.42,.12,.34,'sine')})},
bees:()=>{slideDn(0,.4,.11);thud(.4,.3);buzz(.4,2.6,205,.11);buzz(.5,2.4,262,.09);each(3,i=>ouch(1+i*.6,.09))},
ice:()=>{wind(0,1.2,.22);each(8,i=>ding(.15+i*.045,1800+i*190,.09,.35));each(8,i=>click(1.9+i*.07,.2));crash(2.5,.3);each(5,i=>ding(2.55+i*.06,rr(2400,4000),.08,.3))},
piano:()=>{t(1700,300,0,.8,.17,'sine');boom(.8,.35);[65,69,98,131,139,196,277,370,466].forEach(f=>t(f*2,f*2,.8,1.5,.075,'triangle',0,0,0,1));wah(1.4,240,.5,.12);each(4,i=>ding(1.3+i*.17,rr(500,1200),.08));boing(2.3,170,.25)},
loo:()=>{whoosh(0,.4,.22,0);thud(.4,.35);squeak(.5,500,.12);each(5,i=>bonk(.75+i*.17,.14));n(700,2400,1.6,.4,.32,'bandpass',1.5);n(2400,250,1.95,.8,.36,'bandpass',2);bubbles(2,.6,.1);squeak(2.4,600,.12)},
photo:()=>each(13,i=>{const q=i*.22+R()*.08;click(q,.34);click(q+.05,.22);t(2500,5200,q+.08,.11,.035,'sine')}),
cannon:()=>{n(4500,5500,.1,1.15,.2,'highpass');slideUp(.15,.5,.12);boom(1.3,.65);t(1500,420,1.4,1,.17,'sine',8,6);thud(2.5)},
shark:()=>{each(6,i=>t(i%2?87:82,i%2?87:82,i<4?i*.32:1.28+(i-4)*.16,.15,.36,'sawtooth',0,0,420));boom(1.7,.4);roar(1.7,.7,.32);crunch(2,.32);slideDn(2.1,.55,.12);n(500,250,2.65,.4,.35,'lowpass')},
gift:()=>{thud(.33,.3);each(6,i=>n(3500,2500,.55+i*.09,.05,.2));run([523,659],.85,.12,.13);pop(1.2,200,.35);whoosh(1.2,.18);bonk(1.42,.5);ding(1.45,2200,.13);slideDn(1.55,.9,.13)},
spotlight:()=>{click(0,.4);const m=[523,659,784,659,880,784,659,523,1047];each(9,i=>{t(m[i],m[i],.15+i*.25,.2,.13,'square',7,6,2400);t(131*(i%2?1.5:1),131*(i%2?1.5:1),.15+i*.25,.15,.19,'triangle')});cheer(2.4,.8,.25)},
fishing:()=>{each(12,i=>click(.2+i*.045,.16));pop(.85,700,.24);each(17,i=>click(.95+i*.045,.18));wah(1.6,340,.4,.12);slideDn(2.1,.45,.18);thud(2.55)}
});

/* ---------- moments: the whole track ---------- */
Object.assign(S,{
dark:()=>{each(3,i=>zap(i*.11,.07,.12));t(420,40,.35,.8,.2,'sawtooth',0,0,1200);each(9,i=>chirp(1+i*.3+R()*.12,rr(3000,4200),.09));t(620,280,1.5,1,.12,'sine',35,4);each(3,i=>zap(3.75+i*.1,.07,.12));t(60,120,3.9,.3,.2,'sawtooth',0,0,800)},
float:()=>{t(160,640,0,1.3,.15,'sine',12,5);[262,330,392,494].forEach((f,i)=>t(f,f,.7+i*.12,2.8,.075,'sine',8,3+i*.4));t(900,140,3.35,.45,.18,'sine');thud(3.8,.6);thud(3.88,.4)},
quake:()=>{rumble(0,4.1,.4);each(6,i=>{boom(i*.7,.3);clank(i*.7+.2,.06,rr(300,600))})},
meatballs:()=>each(22,i=>{const q=.75+i*.095+R()*.05;squish(q,.3);i%4||t(900,300,q-.5,.48,.06,'sine')}),
sheep:()=>{[.2,1,1.5,2.3,3].forEach((q,i)=>{const f=[330,410,290,370,450][i];t(f,f*.9,q,.55,.18,'sawtooth',36,10,1500)});each(12,i=>boing(.4+i*.27,rr(150,230),.08,.2))},
cat:()=>{rumble(0,.8,.25);t(420,760,.7,.35,.2,'sawtooth',14,7,1700);t(760,330,1.04,.6,.2,'sawtooth',14,7,1500);[1.4,2.1,2.8].forEach(q=>{whoosh(q,.3,.3);thud(q+.2,.4)});t(48,46,3,1.1,.42,'sawtooth',12,23,260)},
sprinklers:()=>{each(26,i=>n(5500,4200,.2+i*.14,.085,.22,'highpass'));n(3000,3000,.3,3.5,.05,'highpass');each(5,i=>pop(.7+i*.12,rr(250,400),.22))},
party:()=>{disco(0,4,.21);run([659,784,880,784,659,587,659,0,659,784,880,1047,880,784,659],.24,.24,.1,'square',.8)},
streaker:()=>{const m=[392,440,494,523,587,523,494,440];each(26,i=>{t(m[i%8]*(i%16>7?1.335:1),m[i%8]*(i%16>7?1.335:1),i*.15,.11,.13,'square',0,0,2300);i%2||bonk(i*.15,.07)});[.5,1.7,3].forEach(q=>t(2500,2500,q,.4,.12,'sine',130,28));cheer(.6,2.6,.18)}
});

/* ---------- weather hazards, landing at 1.45 and again a little after ---------- */
const hit2=f=>{f(1.45);f(1.8)};
Object.assign(S,{
park:()=>{wind(0,2.2,.6);wind(1.6,2.5,.6);t(90,210,0,2,.16,'sawtooth',18,7,420);t(210,80,2,2.1,.16,'sawtooth',18,7,420);hit2(a=>slideUp(a,.6,.12));thud(3.6)},
gulch:()=>{wind(0,2.4,.5);n(5000,3500,.2,3.6,.14,'highpass');hit2(a=>{boing(a,130,.25);crunch(a,.3);ouch(a+.12)});each(7,i=>n(900,500,.7+i*.42,.1,.2))},
moon:()=>{each(7,i=>{const a=.4+i*.42;t(1700,250,a,.5,.08,'sine');boom(a+.5,.16)});hit2(a=>{t(1900,200,a-.7,.7,.13,'sine');boom(a,.5);ouch(a+.2)})},
cove:()=>{n(200,1100,0,1.45,.5,'lowpass');splash(1.45,.5);n(1300,300,1.5,2.5,.4,'lowpass');splash(1.8,.35);[2,2.3,2.7].forEach(a=>t(2100,1300,a,.25,.09,'sawtooth',110,12,3500))},
moor:()=>{rumble(0,1.4,.26);hit2(a=>{n(7000,2000,a,.16,.5,'highpass');zap(a,.4,.2);boom(a+.05,.6);ouch(a+.25)});rumble(2.2,1.9,.36)},
summit:()=>{wind(0,2.2,.6);wind(1.9,2.2,.5);hit2(a=>{n(300,900,a,.9,.4,'lowpass');crunch(a,.25)});each(6,i=>ding(.5+i*.5,rr(2200,3600),.05,.4));hit2(a=>{thud(a+2,.35);n(1800,600,a+2,.25,.25)})},
hollow:()=>{ghost(0,1.4,.17,460);ghost(.5,1.6,.14,620);hit2(a=>{t(330,900,a,.45,.13,'sawtooth',60,12,1500);ouch(a+.45,.11)});ghost(2.3,1.7,.17,520);t(55,55,0,4,.18,'triangle',3,3);[0,.22,.44].forEach(q=>t(700,480,2.6+q,.17,.09,'sawtooth',40,20,1500))},
custard:()=>{rumble(0,3.6,.4);boom(.5,.55);bubbles(.6,2.6,.1);each(6,i=>squish(1+i*.4,.22));hit2(a=>{squish(a,.45);splash(a,.2);ouch(a+.15)})},
candy:()=>{each(30,i=>{bonk(.65+i*.1+R()*.05,.12);i%3||ding(.65+i*.1,rr(1100,2400),.07,.2)});hit2(a=>{bonk(a,.45);boing(a+.05,180,.2);ouch(a+.15)})}
});

/* ---------- attacks: wind up, land at 1.0. Same order as the racers ---------- */
const jab=(up,land,o=1)=>()=>{up();land(1);if(o)ouch(1.1)};
const ATK=[
jab(()=>boing(.3,110,.22),a=>each(4,i=>{pop(a-.3+i*.12,220,.3);n(700,300,a-.05+i*.12,.09,.36,'lowpass')})),
jab(()=>whoosh(.55,.42,.4),a=>{bonk(a,.6);cheer(a+.1,1,.25);t(700,2200,a+.05,.7,.13,'sine')},0),
jab(()=>t(120,620,.1,.9,.2,'sawtooth',10,30,1800),a=>{n(500,3500,a-.1,1.1,.4,'bandpass',2);t(620,900,a,.9,.13,'sawtooth',10,30,2000);pop(a+.8,200,.35)},0),
jab(()=>{t(500,1600,.15,.35,.16,'sawtooth',0,0,3500);whoosh(.6,.35)},a=>thud(a,.7)),
jab(()=>{click(.2,.3);slideUp(.3,.6,.12)},a=>disco(a,1.5,.2),0),
jab(()=>{n(4500,5500,.1,.4,.22,'highpass');rocket(.45,.55,.35)},a=>{boom(a,.7);crackle(a+.2)}),
jab(()=>[0,.2,.4,.6].forEach(q=>quack(.15+q,820,.16)),a=>each(11,i=>quack(a+i*.1,rr(780,1150),.13))),
jab(()=>t(900,2300,.05,.9,.13,'sine',30,20),a=>{splash(a,.4);steam(a+.1,.9,.24)}),
jab(()=>whoosh(.4,.55,.4),a=>{n(1600,300,a-.1,.4,.4);each(3,i=>bonk(a+i*.09,.4))}),
jab(()=>squeak(.2,500,.16)||squeak(.55,650,.16),a=>each(14,i=>{t(3200,1800,a-.15+i*.04,.06,.11,'sine');click(a-.1+i*.04,.24)})),
jab(()=>ghost(0,1,.2),a=>{t(300,1300,a,.5,.15,'sine',90,14);ghost(a+.3,.8,.18,300)}),
jab(()=>each(4,i=>t(82+i%2*5,82+i%2*5,i*.23,.18,.36,'sawtooth',0,0,420)),a=>{splash(a-.1,.3);crunch(a,.42);roar(a,.6,.24)}),
jab(()=>each(5,i=>click(.1+i*.16,.24)),a=>each(4,i=>{boing(a-.25+i*.14,230,.2,.18);crunch(a+i*.14,.2)})),
jab(()=>engine(0,1,.25,55),a=>{engine(a,.9,.22,90);n(2500,1500,a,.8,.34)}),
jab(()=>{whoosh(.2,.35,.28);each(9,i=>click(.45+i*.05,.18))},a=>{pop(a,700,.35);each(9,i=>click(a+.1+i*.06,.2));t(400,900,a,.5,.13,'triangle',25,14)}),
jab(()=>whoosh(.6,.3,.25),a=>each(3,i=>{squish(a+i*.2,.35);clap(a+i*.2,.42)})),
jab(()=>rumble(.1,.9,.34),a=>each(3,i=>{bonk(a+i*.15,.42);thud(a+i*.15,.3)})),
jab(()=>whoosh(.55,.42,.32),a=>{clank(a,.42,370);ding(a,740,.2,1.2)}),
jab(()=>squish(.3,.25)||bubbles(.4,.5,.12),a=>{n(1800,250,a-.05,.6,.5,'lowpass',5);slideDn(a+.2,.5,.15);thud(a+.7,.4)}),
jab(()=>t(90,240,0,1,.2,'sawtooth',14,12,700),a=>each(4,i=>{squish(a+i*.17,.32);clap(a+i*.17,.3)})),
jab(()=>{ding(.05,1150,.2,.6);ding(.3,1150,.2,.6);whoosh(.7,.25,.3)},a=>{thud(a,.75);clap(a,.5);cheer(a+.1,.9,.24)}),
jab(()=>each(5,i=>n(3500,2500,.2+i*.12,.05,.2)),a=>each(6,i=>{whoosh(a-.2+i*.1,.12,.2);clap(a+i*.1,.28)})),
jab(()=>t(300,900,0,1,.14,'sine',80,11),a=>{t(900,1500,a,1,.16,'sine',160,13);wah(a+.35,220,.8,.17)},0),
jab(()=>each(3,i=>whoosh(.1+i*.28,.24,.26)),a=>{thud(a,.6);each(8,i=>ding(a+.05+i*.06,rr(1800,3600),.07,.2))}),
jab(()=>roar(.05,.8,.3),a=>{whoosh(a-.25,.25,.4);squeak(a,700,.2);thud(a,.65)}),
jab(()=>each(6,i=>click(.1+i*.15,.26)),a=>each(12,i=>t(i%2?1900:1500,i%2?1900:1500,a+i*.08,.07,.18,'square',0,0,5000))),
jab(()=>each(6,i=>squeak(.1+i*.15,rr(1300,1700),.1)),a=>each(7,i=>clank(a+i*.09,.16,rr(420,900)))),
jab(()=>n(250,600,.1,.8,.3,'bandpass',2),a=>{[233,349,466].forEach(f=>t(f,f,a,1.2,.11,'sawtooth',5,5,2400));t(932,932,a+.05,1.1,.11,'sawtooth',14,6,3200)}),
jab(()=>n(150,500,.05,.95,.6,'lowpass'),a=>{thud(a,.6);n(2200,700,a,.5,.42);crunch(a+.05,.25)}),
jab(()=>each(5,i=>click(.2+i*.14,.32)),a=>{click(a,.5);clank(a,.2,1100);t(500,1500,a+.03,.35,.16,'sawtooth',50,18,2500)},0),
jab(()=>honk(.1,480,.18,.12)||whoosh(.6,.35,.3),a=>{bonk(a,.55);thud(a,.4);honk(a+.35,520,.25,.12)}),
jab(()=>{t(170,120,.1,.35,.24,'sawtooth',30,30,900);t(170,130,.5,.3,.24,'sawtooth',30,30,900)},a=>{t(300,1500,a-.15,.16,.2,'triangle');clap(a,.5);squish(a+.03,.4);boing(a+.15,200,.2)}),
jab(()=>each(3,i=>thud(.15+i*.25,.28)),a=>each(10,i=>n(3800,2400,a+i*.065,.06,.32))),
jab(()=>bubbles(0,.8,.14),a=>{t(260,760,a-.2,.4,.2,'sine',20,9);wah(a+.3,300,.6,.09);pop(a+1.1,900,.35)},0),
jab(()=>each(8,i=>t(rr(400,2000),rr(400,2000),.05+i*.1,.07,.11,'square',0,0,3500)),a=>each(8,i=>{t(660,660,a+i*.11,.05,.15,'square',0,0,3500);t(494,494,a+.05+i*.11,.05,.15,'square',0,0,3500)})),
jab(()=>each(4,i=>whoosh(.05+i*.22,.2,.24)),a=>{n(900,3000,a-.1,.45,.35,'bandpass',4);boing(a+.1,170,.24)}),
jab(()=>rumble(0,.95,.32),a=>{n(7000,2000,a,.14,.5,'highpass');zap(a,.45,.22);boom(a+.05,.55)}),
jab(()=>slideUp(.2,.7,.17),a=>{bonk(a,.5);crunch(a,.38);squish(a+.08,.25)}),
jab(()=>slideDn(.25,.75,.2),a=>{boom(a,.65);thud(a,.6);crunch(a+.1,.2)}),
jab(()=>{squeak(.1,420,.18);clank(.5,.13,300)},a=>{each(7,i=>clank(a+i*.12,.13,rr(700,1500)));cheer(a,1,.24);honk(a-.1,392,.4,.13)}),
jab(()=>click(.2,.4)||t(300,1500,.3,.7,.1,'sine',10,20),a=>{t(1500,2600,a,.7,.15,'sine',40,24);ding(a,2093,.2,1);n(6000,6000,a,.5,.12,'highpass')}),
jab(()=>pop(.4,300,.25)||squish(.5,.24),a=>{slideDn(a-.05,.5,.24);thud(a+.45,.6);boing(a+.5,130,.14)},0)
];
/* ---------- boosts: 2.6 seconds. Same order as the racers ---------- */
const BST=[
()=>{clank(0,.18,380);rocket(.2,2)},
()=>{squish(0,.3);n(1200,2600,.2,1.8,.28,'bandpass',2);run([587,784,880,784,1047],.25,.16,.12,'square')},
()=>{each(20,i=>n(700,450,.1+i*Math.max(.07,.13-i*.004),.06,.3));t(130,340,.1,2.1,.13,'sawtooth',12,24,900)},
()=>{honk(0,392,.15);honk(.18,494,.15);honk(.36,587,.4);each(16,i=>{click(.6+i*.1,.28);bonk(.6+i*.1,.09)})},
()=>disco(0,2.4,.23),
()=>{n(4500,5500,0,.3,.2,'highpass');rocket(.25,1.1);rocket(.6,1.7);boom(.25,.3)},
()=>{n(250,1500,0,1.4,.45,'lowpass');splash(.6,.3);quack(.3);quack(.5,620);run([784,988,1175,1568],.8,.13,.12,'square')},
()=>{t(1200,2800,0,.5,.16,'sine',40,20);steam(.2,2.1,.3);each(12,i=>n(420,260,.3+i*Math.max(.1,.2-i*.01),.09,.36,'lowpass'))},
()=>each(4,i=>{boing(i*.5,120+i*18,.27,.45);slideUp(i*.5+.1,.3,.09)}),
()=>each(9,i=>{n(1500,600,i*.25,.16,.3);boing(i*.25,160,.1,.2)}),
()=>{honk(0,311,.35,.14);honk(.45,311,.7,.14);each(12,i=>n(900,500,.5+i*.16,.08,.3));ghost(.8,1.4,.12,600)},
()=>{t(60,120,0,.3,.24,'sawtooth',0,0,700);t(60,130,.32,.3,.24,'sawtooth',0,0,700);engine(.65,1.8,.26,85);n(900,1500,.7,1.7,.25)},
()=>{each(11,i=>click(i*.075,.28));ding(.9,2000,.24,.7);n(4000,5000,.95,1.4,.13,'highpass');boing(.95,180,.24);engine(1,1.4,.14,110)},
()=>{n(1500,900,0,.2,.35);t(70,110,.05,.25,.25,'sawtooth',0,0,800);engine(.35,2.1,.32,75)},
()=>{each(14,i=>n(1700,900,.15+i*.14,.11,.26));t(200,560,.1,2.1,.2,'sawtooth',50,28,1700)},
()=>{squish(0,.34);t(170,85,.05,.6,.25,'sawtooth',24,18,600);n(250,700,.4,1.9,.45,'lowpass');each(7,i=>thud(.5+i*.26,.18))},
()=>{wind(0,2.3,.55);each(16,i=>n(800,450,.2+i*.12,.06,.3))},
()=>{n(5000,6500,0,2.4,.3,'highpass');each(16,i=>pop(.1+i*.14+R()*.05,rr(600,1300),.18))},
()=>{squish(0,.3);each(5,i=>{n(1300,350,.2+i*.42,.32,.42,'lowpass',3);bubbles(.25+i*.42,.2,.13)})},
()=>{t(110,460,0,2.3,.19,'sawtooth',9,14,1100);each(9,i=>n(900,1700,.1+i*.24,.18,.24));ding(2.2,1320,.16)},
()=>{run([392,392,466,523,523,466,523,587],0,.2,.15,'sawtooth',1);each(8,i=>{thud(i*.27,.28);clap(i*.27+.13,.2)})},
()=>{ding(0,1850,.2);ding(.14,1850,.2);engine(.3,2,.22,110);n(2400,1800,.3,.3,.2,'bandpass',7)},
()=>{t(110,1700,0,1.1,.18,'sawtooth',14,15,2200);boom(1.1,.4);t(1800,500,1.15,1.1,.13,'sine',50,18)},
()=>{steam(0,.35,.34);rocket(.3,1.9);engine(.4,1.9,.17,100)},
()=>{t(300,900,0,.6,.15,'sawtooth',30,18,1700);each(5,i=>{boing(.6+i*.38,95+i*8,.33,.36);thud(.6+i*.38,.24)})},
()=>{click(0,.35);t(300,2300,.05,1.6,.13,'square',50,26,3000);each(20,i=>click(.1+i*.105,.24))},
()=>{ding(0,1047,.18);ding(.22,784,.18);each(16,i=>clank(.45+i*.115,.09,rr(700,1200)));each(6,i=>squeak(.6+i*.3,1600,.09))},
()=>{n(250,800,0,.35,.3,'bandpass',2);[233,349].forEach(f=>t(f,f*1.12,.2,2.1,.11,'sawtooth',6,6,1800));run([466,523,587,698,587,698,784,932],.35,.2,.11,'sawtooth',1);n(600,1300,.3,1.9,.24)},
()=>{thud(0,.45);n(1500,2600,.1,2.2,.35,'bandpass',.8);t(260,620,.1,.9,.17,'sawtooth',30,8,900);each(5,i=>ding(.5+i*.3,rr(2000,3200),.06,.3))},
()=>{ding(0,1568,.22);each(22,i=>click(.3+i*.09,.33));run([523,587,659,784,880,1047],.35,.17,.14,'square')},
()=>{n(500,2500,0,.5,.45);n(700,900,.3,2,.34);each(16,()=>click(.4+R()*1.8,.24));honk(.3,520,.3,.13)},
()=>{t(180,110,0,.3,.26,'sawtooth',30,30,900);boing(.35,130,.33,.6);slideUp(.4,.6,.16);slideDn(1.1,.7,.15);ding(1.85,2100,.18);ding(2,2100,.18)},
()=>{thud(0,.35);t(110,190,.1,2.2,.19,'sawtooth',8,38,900);n(700,1300,.2,2.1,.27)},
()=>{pop(0,170,.45);n(900,300,.05,2.1,.42,'bandpass',4);bubbles(.2,1.9,.14)},
()=>{each(14,i=>t(300*1.13**i,300*1.13**i,i*.07,.06,.14,'square',0,0,4500));t(1600,1700,1,1.4,.09,'square',200,22,4000);n(1500,3000,.9,1.5,.18)},
()=>{n(500,2300,0,.5,.42);roar(.1,.7,.24);n(800,1100,.5,1.8,.3);each(9,i=>bubbles(.5+i*.2,.1,.14))},
()=>{wind(0,1.5,.55);wind(1,1.6,.55);t(300,720,.1,2.1,.1,'sine',60,6)},
()=>{run([392,494,587,784,0,784,988],0,.14,.16,'square',1.2);slideUp(.1,.8,.12);crunch(1,.28);whoosh(1,1.2,.35)},
()=>{rumble(0,2.4,.45);each(14,i=>thud(.15+i*.15+R()*.05,rr(.18,.34)))},
()=>each(8,i=>{t(95,62,i*.3,.16,.42,'sine');clap(i*.3,.13);n(1300,500,i*.3+.13,.15,.27)}),
()=>{click(0,.4);t(200,3000,.1,1,.14,'sawtooth',20,20,3500);n(500,6000,.1,1,.32);ding(1.1,2637,.18,1.2);boom(1.1,.3)},
()=>{n(2600,1500,0,.7,.3,'bandpass',8);t(1500,1050,0,.6,.12,'sawtooth',70,20,3000);engine(.5,1.9,.26,90)}
];
ATK.forEach((f,i)=>S['atk'+i]=f);BST.forEach((f,i)=>S['boost'+i]=f);

/* measured volume corrections, so that no effect is lost and none is startling */
const LEVEL={off:.8,bugle:1.8,stretch:1.5,third:1.8,second:1.9,first:1.4,lose:1.5,sleep:.7,van:.7,hand:1.4,trampoline:.7,phone:2.1,eagle:1.3,police:.8,box:1.3,taxi:.7,bowling:.8,love:1.2,bees:1.2,piano:.8,loo:1.4,photo:2.8,cannon:.6,shark:.6,gift:1.2,spotlight:1.6,dark:1.2,quake:.6,meatballs:1.2,sheep:1.3,cat:.7,sprinklers:2,party:1.4,streaker:1.2,gulch:.8,moon:.7,cove:.8,moor:.6,summit:1.2,hollow:.8,custard:.6,
  atk2:1.2,atk4:1.3,atk5:.6,atk6:1.6,atk9:1.5,atk12:1.5,atk13:.6,atk14:1.2,atk15:1.4,atk16:.7,atk17:.7,atk19:1.2,atk20:.8,atk21:1.7,atk25:1.5,atk28:.8,atk32:1.6,atk34:1.4,atk36:.6,atk38:.6,atk41:.8,
  boost1:1.6,boost2:1.6,boost4:1.3,boost5:.8,boost9:2.8,boost11:.6,boost12:.7,boost13:.6,boost14:1.2,boost16:1.6,boost17:1.3,boost18:1.2,boost19:1.2,boost20:1.5,boost21:.7,boost22:.8,boost23:.7,boost24:.8,boost26:1.5,boost27:1.3,boost29:1.3,boost30:1.3,boost31:.7,boost33:1.6,boost34:1.3,boost36:1.2,boost37:1.2,boost38:.6,boost39:1.3,boost41:.6};
const play=(name,when=0,vol=1)=>{const f=S[name];if(!f)return;vol*=LEVEL[name]||1;T0=ac.currentTime+.01+when;G=ac.createGain();G.gain.value=vol;G.connect(out);f();const g=G;G=out;if(ac.state!=='closed'&&typeof setTimeout==='function')setTimeout(()=>g.disconnect(),(when+7)*1000)};

/* ---------- the background: a murmuring crowd and each track's own air ---------- */
const AIR={park:[500,.05,.8],gulch:[420,.11,2.5],moon:[95,.3,1],cove:[650,.12,.8],moor:[2600,.09,.4],summit:[620,.13,3],hollow:[260,.13,4],custard:[110,.3,1],candy:[1500,.03,1]};
let beds=null;
const bed=(k,excited)=>{if(!beds){const mk=()=>{const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=noise;b.loop=true;f.type='bandpass';g.gain.value=0;b.connect(f).connect(g).connect(out);b.start(0,R());return{f,g}};
    beds={crowd:mk(),air:mk()};beds.crowd.f.frequency.value=750;beds.crowd.f.Q.value=.6;
    const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=.23;d.gain.value=.03;l.connect(d).connect(beds.air.g.gain);l.start()}
  const n=ac.currentTime,a=AIR[k]||AIR.park;beds.crowd.g.gain.setTargetAtTime(.025+.13*excited,n,.5);beds.crowd.f.frequency.setTargetAtTime(700+500*excited,n,.5);
  beds.air.f.frequency.setTargetAtTime(a[0],n,.8);beds.air.f.Q.setTargetAtTime(a[2],n,.8);beds.air.g.gain.setTargetAtTime(a[1],n,.8)};
return{play,bed,names:Object.keys(S),has:k=>k in S};
};
