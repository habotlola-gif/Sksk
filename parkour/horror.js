/* Второй режим: хоррор «Не оборачивайся». Подключается из index.html, рисует тем же рендерером. */
window.Horror=(()=>{
const $=i=>document.getElementById(i);
const MAP=[
'#########################',
'#aaa#bbbb#ccc#dddd#eeeee#',
'#aaa#bbbb#ccc#dddd#eeeee#',
'#aaa#bbbb#ccc#dddd#eeeee#',
'##.####.###.####.####.###',
'#.......................#',
'#.#####.#########.#####.#',
'#.#fff#.#ggggggg#.#hhh#.#',
'#.#fff..#ggggggg..#hhh#.#',
'#.#fff#.#ggggggg#.#hhh..#',
'#.#####.###.#####.#####.#',
'#.......................#',
'##.####.###.####.####.###',
'#iii#jjjj#kkk#llll#mmmmm#',
'#iii#jjjj#kkk#llll#mmmmm#',
'#iii#jjjj#kkk#llll#mmmmm#',
'#########################'];
const C=2.6,HT=2.9,COLS=25,ROWS=17,NEED=5;
const DOORS=[[2,4],[7,4],[11,4],[16,4],[21,4],[2,12],[7,12],[11,12],[16,12],[21,12],[6,8],[16,8],[11,10],[22,9]];
const START={c:23,r:11,yaw:Math.PI/2},EXIT={c:1,r:8};
const WORDS=[['НЕ ОБОРАЧИВАЙСЯ',20,11,'n'],['ОНО СТОИТ,\nПОКА ТЫ СМОТРИШЬ',14,11,'n'],['ОНО УЖЕ ЗДЕСЬ',12,5,'n'],['НЕ МИГАЙ',5,5,'s'],['НАС БЫЛО\nДВЕНАДЦАТЬ',4,11,'s'],['ОНО ПОМНИТ\nТВОЁ ЛИЦО',20,5,'s'],['СЗАДИ',1,5,'w']];
const free=(c,r)=>c>=0&&r>=0&&c<COLS&&r<ROWS&&MAP[r][c]!=='#',mid=c=>(c+.5)*C,cell=v=>Math.floor(v/C);
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rand=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.floor(Math.random()*a.length)];

/* ================= Правила игры (без графики) ================= */
const G={mode:'off',t:0,n:0,seed:1,black:0,dark:false,hunt:false,shake:0,ev:18,aspect:1.6,fov:72,cause:''};
const p={x:0,z:0,yaw:0,pitch:0,st:1,tired:false,bob:0,run:false,sp:0};
const m={x:0,z:0,on:false,st:'rest',t:1e9,stare:0,cuts:0,enc:0,seen:false,was:false,pose:0,first:true,bone:0,look:0};
const inp={x:0,y:0,run:false};
let fuses=[],dolls=[],boxes=[],props=[],lamps=[],field=[],fcell=-1,cue=()=>{};
const layout=seed=>{
  const R=rng(seed);boxes=[];props=[];fuses=[];dolls=[];lamps=[];
  const solid=(x,z,w,d)=>boxes.push({x,z,w,d});
  for(const[c,r]of DOORS){const ns=free(c,r-1)&&free(c,r+1);for(const s of[-1,1]){const x=mid(c)+(ns?s*.98:0),z=mid(r)+(ns?0:s*.98),w=ns?.64:.3,d=ns?.3:.64;solid(x,z,w,d);props.push({k:'jamb',x,z,w,d})}props.push({k:'lintel',x:mid(c),z:mid(r),w:ns?C:.3,d:ns?.3:C})}
  const rooms={};MAP.forEach((q,r)=>[...q].forEach((l,c)=>{if(/[a-m]/.test(l))(rooms[l]=rooms[l]||[]).push([c,r])}));
  const names=Object.keys(rooms).sort(()=>R()-.5),near=([c,r])=>DOORS.some(d=>Math.abs(d[0]-c)+Math.abs(d[1]-r)<=1);
  names.forEach((l,i)=>{
    const cs=rooms[l].filter(q=>!near(q)).sort(()=>R()-.5);let k=0;
    if(i<NEED){const[c,r]=cs[k++],x=mid(c),z=mid(r);solid(x,z,.6,.6);props.push({k:'table',x,z});fuses.push({x,z,got:false})}
    for(let b=0;b<2+R()*2&&k<cs.length;b++){const[c,r]=cs[k++],up=!free(c,r-1),dn=!free(c,r+1);if(!up&&!dn)continue;const x=mid(c)+(R()<.5?-.75:.75),z=mid(r)+(up?-.2:.2);
      if(R()<.7){solid(x,z,.9,2);props.push({k:'bed',x,z,s:up?1:-1,v:R()})}else{const zz=mid(r)+(up?-1.02:1.02);solid(x,zz,.95,.5);props.push({k:'case',x,z:zz,v:R(),s:up?1:-1})}}
    if(k<cs.length&&i%2===0&&dolls.length<6){const[c,r]=cs[k];dolls.push({x:mid(c),z:mid(r),a:R()*6.28,u:0,home:true})}
  });
  for(const[c,r]of[[20,11],[15,11],[9,11],[3,11],[23,6],[20,5],[13,5],[7,5],[2,5],[17,8],[7,9],[1,9],[12,8],[21,2],[7,14]])lamps.push({x:mid(c),z:mid(r),on:R()<.8||c===20,k:1});
};
const flood=()=>{const c0=cell(p.x),r0=cell(p.z),id=r0*COLS+c0;if(id===fcell)return;fcell=id;field=Array(COLS*ROWS).fill(999);field[id]=0;const q=[id];
  for(let i=0;i<q.length;i++){const c=q[i]%COLS,r=q[i]/COLS|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const j=(r+b)*COLS+c+a;if(free(c+a,r+b)&&field[j]===999){field[j]=field[q[i]]+1;q.push(j)}}}};
const clear=(x,z,X,Z)=>{const d=Math.hypot(X-x,Z-z),n=Math.ceil(d/.2);for(let i=1;i<n;i++)if(!free(cell(x+(X-x)*i/n),cell(z+(Z-z)*i/n)))return false;return true};
const dist=o=>Math.hypot(o.x-p.x,o.z-p.z);
const inView=(o,far=24,pad=.06)=>{const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz);if(d>far)return false;if(d<.05)return true;
  const f=-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw),half=Math.atan(Math.tan(G.fov*Math.PI/360)*G.aspect)+pad+.25/d;return Math.acos(Math.max(-1,Math.min(1,f/d)))<half&&clear(p.x,p.z,o.x,o.z)};
const bump=(x,z,r)=>{for(const[a,b]of[[-r,-r],[r,-r],[-r,r],[r,r]])if(!free(cell(x+a),cell(z+b)))return true;
  return boxes.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)};
const cut=(t,then)=>{G.black=t;G.then=then||null;cue('cut')};
const hide=(t)=>{m.on=false;m.st='rest';m.t=t;m.seen=m.was=false};
const appear=(x,z,st)=>{Object.assign(m,{x,z,on:true,st,stare:0,cuts:0,enc:0,seen:false,was:false,first:true,look:0})};
const pickCell=(lo,hi,ok)=>{const a=[];for(let i=0;i<field.length;i++)if(field[i]>=lo&&field[i]<=hi){const o={x:mid(i%COLS),z:mid(i/COLS|0)};if(ok(o))a.push(o)}return a.length?any(a):null};
const step1=(o,d)=>{ // шаг к игроку по коридорам
  const D=dist(o);let tx=p.x,tz=p.z;
  if(!(D<4.5&&clear(o.x,o.z,p.x,p.z))){const c=cell(o.x),r=cell(o.z),f=field[r*COLS+c];let best=null;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(free(c+a,r+b)&&field[(r+b)*COLS+c+a]<f)best=[c+a,r+b];if(best){tx=mid(best[0]);tz=mid(best[1])}}
  const L=Math.hypot(tx-o.x,tz-o.z)||1,s=Math.min(d,L);o.x+=(tx-o.x)/L*s;o.z+=(tz-o.z)/L*s};
const behind=()=>{const x=p.x+Math.sin(p.yaw)*1.75,z=p.z+Math.cos(p.yaw)*1.75;if(bump(x,z,.25)||!clear(p.x,p.z,x,z))return false;appear(x,z,'back');cue('breath',m);return true};
const glimpse=()=>{const o=pickCell(4,8,o=>inView(o,20,-.15)&&dist(o)>8);if(!o)return false;appear(o.x,o.z,'far');return true};
const die=()=>{G.mode='dying';G.t0=0;cue('die')};
const SPEED=[0,3.1,3.4,3.8,4.2,4.4],REST=[0,15,12,9,7];
function sim(dt){
  G.t+=dt;flood();
  /* игрок */
  let l=Math.hypot(inp.x,inp.y);const q=l>1?1/l:1;l=Math.min(1,l);
  p.run=inp.run&&l>.5&&(G.hunt||!p.tired);
  if(!G.hunt){p.st=Math.max(0,Math.min(1,p.st+dt*(p.run?-.2:.13)));if(p.st===0)p.tired=true;if(p.st>.35)p.tired=false}else p.st=1;
  const v=(p.run?(G.hunt?5:4.7):2.8),s=Math.sin(p.yaw),c=Math.cos(p.yaw),mx=(inp.x*c-inp.y*s)*q*v*dt,mz=(-inp.x*s-inp.y*c)*q*v*dt,ox=p.x,oz=p.z;
  if(!bump(p.x+mx,p.z,.3))p.x+=mx;if(!bump(p.x,p.z+mz,.3))p.z+=mz;
  const go=Math.hypot(p.x-ox,p.z-oz);p.sp=go/dt;const was=Math.floor(p.bob);p.bob+=go/(p.run?1.15:.85);if(Math.floor(p.bob)!==was)cue('step');
  /* предохранители */
  for(const f of fuses)if(!f.got&&Math.hypot(f.x-p.x,f.z-p.z)<1.25){f.got=true;G.n++;cue('fuse',f);taken()}
  if(G.hunt&&cell(p.x)===EXIT.c&&Math.abs(p.z-mid(EXIT.r))<1&&p.x<(EXIT.c+.75)*C){G.mode='winning';G.t0=0;cue('win');return}
  /* темнота */
  if(G.black>0){G.black-=dt;if(G.black<=0){G.black=0;cue('back');if(G.then){const f=G.then;G.then=null;f()}}}
  for(const w of G.wait.slice()){w.t-=dt;if(w.t<=0&&w.f()!==false)G.wait.splice(G.wait.indexOf(w),1);else if(w.t<-12)G.wait.splice(G.wait.indexOf(w),1)}
  monster(dt);if(G.mode!=='play')return;
  /* фигуры под простынями */
  dolls.forEach((d,i)=>{const D=dist(d);if(inView(d,16)){d.u=0;return}d.u+=dt;if(d.u>1&&D<14)d.a=Math.atan2(p.x-d.x,p.z-d.z);
    if(G.n>1&&(i<2||G.n>2)&&d.u>5&&D>5.5&&D<30&&!G.hunt){const o={x:d.x,z:d.z};step1(o,C);const X=mid(cell(o.x))+(i%2?.7:-.7),Z=mid(cell(o.z))+(i%2?.6:-.6);
      if(!inView({x:X,z:Z},16)&&Math.hypot(X-p.x,Z-p.z)>3.4&&!bump(X,Z,.25)&&!dolls.some(e=>e!==d&&Math.hypot(e.x-X,e.z-Z)<1)){d.x=X;d.z=Z;d.home=false;cue('drag',d)}d.u=1.1}});
  /* случайная жуть */
  G.ev-=dt;if(G.ev<=0&&!G.hunt){G.ev=rand(9,17)-G.n;if(m.on)cue('breath',m);else{const a=rand(0,6.28),o={x:p.x+Math.sin(p.yaw+rand(-.6,.6))*3,z:p.z+Math.cos(p.yaw+rand(-.6,.6))*3},f={x:p.x+Math.cos(a)*9,z:p.z+Math.sin(a)*9};
    const e=any(['steps','whisper','bang','box','far','scratch','steps','far']);if(e==='far'){if(!glimpse())cue('bang',f)}else cue(e,e==='steps'||e==='whisper'?o:f)}}
}
function taken(){
  G.wait=[];const later=(t,f)=>G.wait.push({t,f});
  if(G.n===1){lamps.map(l=>[dist(l),l]).sort((a,b)=>b[0]-a[0]).forEach(([,l],i)=>later(.8+i*.28,()=>{if(l.on){l.on=false;cue('lamp',l)}}));G.dark=true;later(6,()=>{cue('say','Свет погас. Здесь кто-то есть.')});hide(9)}
  else if(G.n===2){hide(26);later(2.5,()=>behind())}
  else if(G.n===3){hide(12);later(1.5,()=>cue('box',{x:p.x+Math.sin(p.yaw)*4,z:p.z+Math.cos(p.yaw)*4}));later(7,()=>cut(1.6))}
  else if(G.n===4){hide(20);later(1.2,()=>{cut(2.4);cue('whisper',{x:p.x+Math.sin(p.yaw)*.8,z:p.z+Math.cos(p.yaw)*.8})});later(4.2,()=>behind())}
  else{hide(1e9);cut(2.2,()=>{G.hunt=true;cue('hunt');flood();const ex=o=>Math.hypot(o.x-mid(EXIT.c),o.z-mid(EXIT.r)),o=pickCell(7,11,o=>ex(o)>ex(p)-3&&!inView(o))||pickCell(7,14,o=>!inView(o))||pickCell(7,14,()=>true);appear(o.x,o.z,'hunt')})}
}
function monster(dt){
  if(!m.on){m.t-=dt;if(m.t<=0&&G.n>0&&!G.black){const f=o=>!inView(o)&&dist(o)>7,o=pickCell(5,9,o=>f(o)&&(o.x-p.x)*Math.sin(p.yaw)+(o.z-p.z)*Math.cos(p.yaw)>0)||pickCell(5,10,f);if(o){appear(o.x,o.z,'stalk');cue('breath',m)}else m.t=1}return}
  const D=dist(m);m.seen=!G.black&&inView(m);
  if(m.seen&&!m.was)cue('seen',m,D);m.was=m.seen;
  if(m.st==='far'){m.enc+=dt;if(m.seen)m.look+=dt;if(m.look>.9||D<6||m.enc>9){const f=m.look>0;cut(f?.35:.01,()=>hide(G.n?8:1e9))}return}
  if(m.st==='back'){m.enc+=dt;if(m.seen){m.look+=dt;if(m.look>1&&!G.black)cut(.7,()=>hide(REST[G.n]||12))}else if(m.enc>13)hide(8);else if(D>4)hide(6);return}
  const v=SPEED[Math.min(G.n,5)];
  if(m.st==='hunt'){step1(m,v*dt);m.bone-=dt;if(m.bone<0){m.bone=.24;cue('gallop',m)}if(D<1)die();return}
  /* охота: двигается, только когда на неё не смотрят */
  m.enc+=dt;
  if(m.seen){m.stare+=dt;if(D<.95)return die();
    if(m.stare>3.6-G.n*.35){m.stare=0;m.cuts++;if(m.cuts>=3)cut(1,()=>{hide(REST[G.n]);cue('gone')});else cut(.9)}}
  else{
    if(G.black){if(D>2)step1(m,Math.min(3*dt,D-1.9))}
    else{step1(m,v*dt);if(D<1.05)return die()}
    m.bone-=dt;if(m.bone<0){m.bone=rand(.18,.5);cue('bones',m)}
    if(m.enc>32&&D>6&&!G.black){hide(REST[G.n]);cue('gone')}
  }
}
function reset(seed,s){
  G.seed=seed;layout(seed);Object.assign(G,{t:0,n:0,black:0,then:null,dark:false,hunt:false,shake:0,ev:14,wait:[],cause:''});
  Object.assign(p,{x:mid(START.c)-.2,z:mid(START.r),yaw:START.yaw,pitch:0,st:1,tired:false,bob:0});hide(1e9);fcell=-1;
  if(s?.got){s.got.forEach(i=>{if(fuses[i]&&!fuses[i].got&&G.n<NEED-1){fuses[i].got=true;G.n++}});G.t=+s.t||0;if(G.n){G.dark=true;lamps.forEach(l=>l.on=false);m.t=14}if(!bump(+s.x,+s.z,.3)){p.x=+s.x;p.z=+s.z;p.yaw=+s.yaw||0}}
}

/* ================= Звук: всё синтезируется на лету ================= */
let ac,out,wet,ten,noise,mute=false,hrtf=true;
const audio=()=>{
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  ac.resume().catch(()=>{});if(out)return;
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=14;comp.attack.value=.002;comp.connect(ac.destination);
  out=ac.createGain();out.gain.value=mute?0:.9;out.connect(comp);
  const sr=ac.sampleRate,ir=ac.createBuffer(2,sr*2.6,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3.2)*(i<sr*.02?.3:1)}
  const cv=ac.createConvolver();cv.buffer=ir;wet=ac.createGain();wet.gain.value=.5;wet.connect(cv).connect(out);
  noise=ac.createBuffer(1,sr*2,sr);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* гул здания */
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=130;const g=ac.createGain();g.gain.value=.17;lp.connect(g).connect(out);
  for(const f of[41,43.4,61.7]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(lp);o.start()}
  const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.07;lg.gain.value=60;lfo.connect(lg).connect(lp.frequency);lfo.start();
  const w=ac.createBufferSource(),wf=ac.createBiquadFilter(),wg=ac.createGain(),wl=ac.createOscillator(),wlg=ac.createGain();w.buffer=noise;w.loop=true;wf.type='bandpass';wf.frequency.value=420;wf.Q.value=5;wg.gain.value=.035;wl.frequency.value=.11;wlg.gain.value=190;wl.connect(wlg).connect(wf.frequency);w.connect(wf).connect(wg).connect(out);w.start();wl.start();
  /* писк напряжения: громче, когда оно рядом */
  ten=ac.createGain();ten.gain.value=0;ten.connect(out);for(const f of[1870,1981,2099,2230]){const o=ac.createOscillator(),q=ac.createGain();q.gain.value=.25;o.frequency.value=f;o.connect(q).connect(ten);o.start()}
};
const route=(g,pos,w=1)=>{let n=g;if(pos){const a=ac.createPanner();a.panningModel=hrtf?'HRTF':'equalpower';a.refDistance=2;a.rolloffFactor=1.1;const y=pos.y||1.5;if(a.positionX){a.positionX.value=pos.x;a.positionY.value=y;a.positionZ.value=pos.z}else a.setPosition(pos.x,y,pos.z);g.connect(a);n=a}n.connect(out);if(w)n.connect(wet)};
const env=(v,a,t,n)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(v,n+a);g.gain.exponentialRampToValueAtTime(.0001,n+a+t);return g};
const hiss=({f=800,f2,q=1,type='bandpass',t=.1,a=.003,v=.3,pos,del=0,w})=>{if(!ac)return;const n=ac.currentTime+del,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=env(v,a,t,n);s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,n);if(f2)b.frequency.exponentialRampToValueAtTime(f2,n+a+t);s.connect(b).connect(g);route(g,pos,w);s.start(n,Math.random());s.stop(n+a+t+.05)};
const tone=({f=100,f2,type='sine',t=.2,a=.004,v=.3,pos,del=0,w})=>{if(!ac)return;const n=ac.currentTime+del,o=ac.createOscillator(),g=env(v,a,t,n);o.type=type;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+a+t);o.connect(g);route(g,pos,w);o.start(n);o.stop(n+a+t+.05)};
const sting=k=>{tone({f:78,f2:26,t:1.9,v:.9*k});hiss({f:3200,f2:300,t:.5,v:.6*k,q:.6});for(const f of[1108,1174,1245,1397,1661])tone({f:f*.94,f2:f*1.05,type:'sawtooth',t:1.3,a:.01,v:.13*k})};
const scream=()=>{if(!ac)return;const n=ac.currentTime,T=1.7,sh=ac.createWaveShaper(),cu=new Float32Array(257);for(let i=0;i<257;i++)cu[i]=Math.tanh((i/128-1)*7);sh.curve=cu;
  const g=ac.createGain();g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(.75,n+.02);g.gain.setValueAtTime(.75,n+T*.75);g.gain.exponentialRampToValueAtTime(.0001,n+T);
  const bp=ac.createBiquadFilter();bp.type='peaking';bp.frequency.value=1500;bp.gain.value=12;sh.connect(bp).connect(g);route(g,null);
  const rough=ac.createOscillator(),rg=ac.createGain();rough.type='sawtooth';rough.frequency.value=47;rg.gain.value=110;rough.connect(rg);rough.start(n);rough.stop(n+T);
  for(const[f,v]of[[410,.3],[587,.3],[873,.25],[1190,.2]]){const o=ac.createOscillator(),q=ac.createGain();q.gain.value=v;o.type='sawtooth';o.frequency.setValueAtTime(f*.6,n);o.frequency.exponentialRampToValueAtTime(f*1.35,n+.14);o.frequency.exponentialRampToValueAtTime(f*.85,n+T);rg.connect(o.frequency);o.connect(q).connect(sh);o.start(n);o.stop(n+T)}
  hiss({f:2600,f2:1300,q:.7,t:T,a:.01,v:.55});tone({f:62,f2:30,t:1.4,v:.9})};
const SND={
  step:()=>{const v=p.run?.22:.12;hiss({f:190,type:'lowpass',t:.1,v:v*2});hiss({f:1500+rand(0,500),t:.035,v:v*.3})},
  steps:o=>{for(let i=0;i<4;i++){hiss({f:200,type:'lowpass',t:.12,v:.75,pos:o,del:i*.52});hiss({f:1300,t:.04,v:.16,pos:o,del:i*.52})}},
  whisper:o=>{let t=0;for(let i=0;i<13;i++){hiss({f:rand(1400,3800),f2:rand(1200,3600),q:4,t:rand(.07,.2),a:.03,v:1,pos:o,del:t});t+=rand(.1,.24)}},
  bang:o=>{for(const f of[92,181,277,413,622])tone({f,f2:f*.97,type:'triangle',t:1.2,v:.35,pos:o});hiss({f:420,type:'lowpass',t:.3,v:1.4,pos:o})},
  box:o=>{[659,622,659,494,587,523,440,415].forEach((f,i)=>{const d=i*(.34+i*.025);tone({f:f*(1-i*.004),t:1.1,v:.3,pos:o,del:d});tone({f:f*3.01,t:.3,v:.07,pos:o,del:d})})},
  scratch:o=>{for(let i=0;i<6;i++)hiss({f:rand(1800,2600),f2:rand(3000,4600),q:6,t:.32,a:.05,v:.7,pos:o,del:i*.4+rand(0,.1)})},
  breath:o=>{hiss({f:420,f2:950,q:2.5,t:.9,a:.5,v:1.1,pos:o});for(let i=0;i<22;i++)hiss({f:620-i*13,q:4,t:.05,v:1.1-i*.03,pos:o,del:1.6+i*.055})},
  bones:o=>{for(let i=0;i<4;i++)hiss({f:rand(1500,4200),q:3,t:.028,v:rand(.6,1.5),pos:o,del:rand(0,.16)});tone({f:rand(90,150),f2:60,t:.06,v:.5,pos:o})},
  drag:o=>hiss({f:340,f2:220,q:2,t:.7,a:.2,v:.9,pos:o}),
  gallop:o=>{hiss({f:170,type:'lowpass',t:.12,v:2,pos:o});hiss({f:2600,q:3,t:.03,v:.9,pos:o,del:.05});if(Math.random()<.16)hiss({f:900,f2:1700,q:5,t:.5,a:.1,v:1.6,pos:o})},
  lamp:o=>{tone({f:120,f2:55,type:'square',t:.13,v:.5,pos:o});hiss({f:3000,t:.05,v:.5,pos:o})},
  fuse:()=>{hiss({f:4200,t:.12,v:.35});tone({f:99,type:'sawtooth',t:.5,v:.16});tone({f:740,t:.5,v:.12});tone({f:1109,t:.7,v:.1,del:.09})},
  cut:()=>tone({f:140,f2:48,type:'square',t:.09,v:.18}),
  back:()=>tone({f:210,f2:120,type:'square',t:.04,v:.1}),
  gone:()=>hiss({f:900,f2:130,q:1.5,t:1.6,a:.2,v:.3}),
  heart:v=>{tone({f:60,f2:36,t:.16,v,w:0});tone({f:52,f2:32,t:.18,v:v*.75,del:.2,w:0})}
};

/* ================= Картинка ================= */
let gl,T3,scene,cam,ready=false,api,touch=false,spot,pts=[],beast,dollM=[],fuseM=[],lampM,signM,deadLight,stage,W=0,H=0,pix=0;
const col=c=>new T3.Color(c).convertSRGBToLinear();
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T3.CanvasTexture(c);t.encoding=T3.sRGBEncoding;t.anisotropy=4;return t};
const blot=(g,x,y,r,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
const crack=(g,R,x,y,n,c)=>{g.strokeStyle=c;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);let a=R()*6.28;for(let i=0;i<n;i++){a+=(R()-.5)*1.3;x+=Math.cos(a)*13;y+=Math.sin(a)*13;g.lineTo(x,y)}g.stroke()};
function textures(){
  const R=rng(99),S=512;
  const wall=paint(S*4,S,g=>{for(let k=0;k<4;k++){g.save();g.beginPath();g.rect(k*S,0,S,S);g.clip();g.translate(k*S,0);
    g.fillStyle='#8f8c7a';g.fillRect(0,0,S,S);g.fillStyle='#3f5a50';g.fillRect(0,S*.46,S,S*.54);g.fillStyle='#26352f';g.fillRect(0,S*.455,S,7);
    for(let i=0;i<46;i++)blot(g,R()*S,R()*S,20+R()*90,R()<.6?'38,30,20':'150,146,124',.05+R()*.15);
    for(let i=0;i<9+k*5;i++){const x=R()*S,y=S*.44+R()*S*.5,r=8+R()*34;g.fillStyle=R()<.5?'#8a8672':'#5e5a4b';g.beginPath();for(let a=0;a<6.28;a+=.5)g.lineTo(x+Math.cos(a)*r*(.5+R()*.8),y+Math.sin(a)*r*(.5+R()*.8));g.fill();g.strokeStyle='#1a241f';g.lineWidth=1.5;g.stroke()}
    for(let i=0;i<7;i++){const x=R()*S,h=60+R()*230,q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(40,26,14,.55)');q.addColorStop(1,'rgba(40,26,14,0)');g.fillStyle=q;g.fillRect(x,0,3+R()*13,h)}
    for(let i=0;i<4;i++)crack(g,R,R()*S,R()*S*.6,14,'rgba(16,14,10,.75)');
    let q=g.createLinearGradient(0,S*.72,0,S);q.addColorStop(0,'rgba(8,7,5,0)');q.addColorStop(1,'rgba(8,7,5,.85)');g.fillStyle=q;g.fillRect(0,S*.72,S,S*.28);
    q=g.createLinearGradient(0,0,0,S*.2);q.addColorStop(0,'rgba(8,7,5,.75)');q.addColorStop(1,'rgba(8,7,5,0)');g.fillStyle=q;g.fillRect(0,0,S,S*.2);g.restore()}});
  const floor=paint(S,S,g=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=((i+j)%2?70:108)+R()*18;g.fillStyle=`rgb(${v},${v*.92},${v*.78})`;g.fillRect(i*128,j*128,128,128);g.strokeStyle='#17130d';g.lineWidth=3;g.strokeRect(i*128,j*128,128,128)}
    for(let i=0;i<40;i++)blot(g,R()*S,R()*S,20+R()*100,'14,10,6',.12+R()*.24);for(let i=0;i<9;i++)crack(g,R,R()*S,R()*S,12,'rgba(8,6,4,.8)')});
  const ceil=paint(S,S,g=>{g.fillStyle='#6e6a5c';g.fillRect(0,0,S,S);for(let i=0;i<34;i++)blot(g,R()*S,R()*S,30+R()*100,R()<.6?'44,30,14':'20,20,16',.1+R()*.24);for(let i=0;i<10;i++)crack(g,R,R()*S,R()*S,16,'rgba(12,10,8,.8)')});
  const grime=paint(256,256,g=>{g.fillStyle='#d8d4c8';g.fillRect(0,0,256,256);for(let i=0;i<60;i++)blot(g,R()*256,R()*256,8+R()*50,'40,28,16',.08+R()*.25)});
  const skin=paint(512,512,g=>{g.fillStyle='#cfc8b8';g.fillRect(0,0,512,512);for(let i=0;i<90;i++)blot(g,R()*512,R()*512,10+R()*60,R()<.5?'92,70,74':'70,80,72',.06+R()*.16);for(let i=0;i<46;i++)crack(g,R,R()*512,R()*512,10,`rgba(62,44,66,${.25+R()*.35})`)});
  const sheet=paint(512,512,g=>{g.fillStyle='#b9b3a2';g.fillRect(0,0,512,512);for(let i=0;i<50;i++)blot(g,R()*512,R()*512,16+R()*70,'70,54,30',.05+R()*.17);
    for(const u of[.052,.948]){g.fillStyle='#050303';g.beginPath();g.ellipse(u*512,56,15,13,0,0,7);g.fill();blot(g,u*512,58,30,'10,6,5',.85);const q=g.createLinearGradient(0,60,0,230);q.addColorStop(0,'rgba(16,8,6,.9)');q.addColorStop(1,'rgba(16,8,6,0)');g.fillStyle=q;g.fillRect(u*512-4,60,8,170)}g.fillStyle='#0a0605';for(const u of[0,512]){g.beginPath();g.ellipse(u,86,20,9,0,0,7);g.fill()}});
  for(const t of[floor,ceil,grime,skin])t.wrapS=t.wrapT=T3.RepeatWrapping;
  return{wall,floor,ceil,grime,skin,sheet};
}
const acc=()=>({p:[],n:[],u:[],c:[]});
const quad=(a,v,n,u,c)=>{for(const i of[0,1,2,0,2,3]){a.p.push(...v[i]);a.n.push(...n);a.u.push(...u[i]);if(c)a.c.push(c.r,c.g,c.b)}};
const geo=a=>{const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new T3.Float32BufferAttribute(a.u,2));if(a.c.length)g.setAttribute('color',new T3.Float32BufferAttribute(a.c,3));return g};
const box=(a,x,y,z,w,h,d,color)=>{const c=col(color),l=x-w/2,r=x+w/2,b=y,t=y+h,f=z-d/2,k=z+d/2,U=(s,q)=>[[0,0],[s,0],[s,q],[0,q]];
  quad(a,[[l,b,k],[r,b,k],[r,t,k],[l,t,k]],[0,0,1],U(w,h),c);quad(a,[[r,b,f],[l,b,f],[l,t,f],[r,t,f]],[0,0,-1],U(w,h),c);quad(a,[[r,b,k],[r,b,f],[r,t,f],[r,t,k]],[1,0,0],U(d,h),c);
  quad(a,[[l,b,f],[l,b,k],[l,t,k],[l,t,f]],[-1,0,0],U(d,h),c);quad(a,[[l,t,k],[r,t,k],[r,t,f],[l,t,f]],[0,1,0],U(w,d),c);quad(a,[[l,b,f],[r,b,f],[r,b,k],[l,b,k]],[0,-1,0],U(w,d),c)};
/* труба с меняющимся радиусом: кольца [y, rx, rz, тень, x, z] */
const loft=(rings,seg=12)=>{const P=[],U=[],K=[],I=[];rings.forEach(([y,rx,rz,s=1,x=0,z=0],i)=>{for(let j=0;j<=seg;j++){const a=j/seg*6.283;P.push(x+Math.cos(a)*rx,y,z+Math.sin(a)*rz);U.push(j/seg,y*1.4);K.push(s,s*.95,s*.92);if(i&&j){const A=i*(seg+1)+j,B=A-seg-1;I.push(B-1,A-1,B,B,A-1,A)}}});
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U,2));g.setAttribute('color',new T3.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g};

function makeBeast(tx){
  const skin=new T3.MeshPhongMaterial({map:tx.skin,vertexColors:true,shininess:30,specular:0x171615,side:T3.DoubleSide}),R=rng(5);
  const add=(g,to,x=0,y=0,z=0,mat=skin)=>{const e=new T3.Mesh(g,mat);e.position.set(x,y,z);e.castShadow=true;e.frustumCulled=false;to.add(e);return e},grp=(to,x,y,z)=>{const g=new T3.Group();g.position.set(x,y,z);to.add(g);return g};
  const root=new T3.Group(),hip=grp(root,0,1.26,0),tor=grp(hip,0,0,0);
  const key=[[0,.12,.085],[.1,.1,.07],[.24,.078,.062],[.42,.14,.1],[.58,.172,.118],[.7,.185,.11],[.8,.15,.08],[.87,.055,.055],[1.06,.042,.045]],rings=[];
  for(let i=0;i<=70;i++){const y=1.06*i/70;let k=0;while(k<key.length-2&&key[k+1][0]<y)k++;const a=key[k],b=key[k+1],t=(y-a[0])/(b[0]-a[0]),e=t*t*(3-2*t),rib=y>.3&&y<.74?Math.sin(y*78):0;rings.push([y,(a[1]+(b[1]-a[1])*e)*(1+rib*.045),(a[2]+(b[2]-a[2])*e)*(1+rib*.07),.62+rib*.3])}
  add(loft(rings,20),tor);
  const limb=(L,r0,r1)=>{const a=[];for(let i=0;i<=14;i++){const t=i/14,kn=Math.exp(-(((t-.98)/.09)**2))*.013+Math.exp(-(((t-.02)/.08)**2))*.01;const r=r0+(r1-r0)*t+Math.sin(t*3.1)*.008+kn;a.push([-t*L,r,r*.92,.72-kn*14])}return loft(a,10)};
  const arm=s=>{const A=grp(tor,s*.185,.76,0),B=(add(limb(.68,.036,.026),A),grp(A,0,-.68,0)),h=(add(limb(.7,.03,.019),B),grp(B,0,-.7,0));add(loft([[0,.02,.018,.6],[-.05,.045,.018,.6],[-.12,.05,.018,.5]],10),h);
    for(let i=0;i<5;i++){const f=grp(h,(i-2)*.022,-.11,0);f.rotation.z=(i-2)*.11;f.rotation.x=-.12;const L=.15+(i===4||i===0?-.03:.03);add(loft([[0,.0095,.0095,.5],[-L,.008,.008,.4]],7),f);const q=grp(f,0,-L,0);q.rotation.x=-.5;add(loft([[0,.0095,.0095,.4],[-.11,.006,.006,.3],[-.2,.0008,.0008,.12]],7),q)}return[A,B,h]};
  const leg=s=>{const A=grp(hip,s*.075,0,0),B=(add(limb(.64,.05,.033),A),grp(A,0,-.64,0));add(limb(.6,.035,.022),B);const f=grp(B,0,-.6,0);add(new T3.SphereGeometry(1,10,8).scale(.04,.025,.13),f,0,0,.06).geometry.setAttribute('color',new T3.Float32BufferAttribute(Array(99*3).fill(.5),3));return[A,B]};
  const AL=arm(-1),AR=arm(1),LL=leg(-1),LR=leg(1),neck=grp(tor,0,1.02,.01),head=grp(neck,0,.17,.02);
  /* голова: провалы глаз и рот, который раскрывается */
  const g=new T3.SphereGeometry(1,96,84),src=g.attributes.position.clone(),pos=g.attributes.position,cc=new Float32Array(src.count*3);g.setAttribute('color',new T3.BufferAttribute(cc,3));
  const jaw=(y,cy,o)=>y<cy?.11*o*Math.min(1,(cy-y)/.22):0,form=o=>({cy:-.42-.12*o,w:.6-.16*o,h:.075+.34*o,cu:.5*(1-o*.8)});
  const face=o=>{const{cy,w,h,cu}=form(o);for(let i=0;i<src.count;i++){const x=src.getX(i),y=src.getY(i),z=src.getZ(i);let X=x*.148*(y<0?1+y*.3:1),Y=y*.23,Z=z*.175,s=.95;
    if(z>-.1){for(const e of[-1,1]){const d=((x-e*.39)/.23)**2+((y-.17-(x*e-.39)*.25)/.21)**2,k=Math.exp(-Math.pow(d,1.7));Z-=.062*k;s*=1-.985*Math.exp(-d*d*.8)}
      const br=Math.exp(-(((Math.abs(x)-.36)/.3)**2+((y-.46)/.12)**2));Z+=.012*br;
      const n=Math.exp(-((x/.1)**2+((y+.05)/.2)**2));Z+=.014*n;const no=Math.exp(-(((Math.abs(x)-.05)/.035)**2+((y+.17)/.06)**2));s*=1-.9*no;Z-=.012*no;
      const ch=Math.exp(-(((Math.abs(x)-.58)/.17)**2+((y+.22)/.26)**2));Z-=.016*ch;X*=1-.07*ch;s*=1-.4*ch;
      const yy=y-cy-x*x*cu,q=(x/w)**2+(yy/h)**2,mo=q<1?1:Math.exp(-(q-1)*(2.4-o));Z-=(.02+.1*o)*mo;s*=1-.985*mo;const lip=Math.exp(-((q-1.35)**2)*6);s*=1-.3*lip;Y-=jaw(y,cy,o)}
    s*=.9+.1*Math.sin(x*31+y*17);pos.setXYZ(i,X,Y,Z);cc[i*3]=s;cc[i*3+1]=s*.94;cc[i*3+2]=s*.9}
    pos.needsUpdate=true;g.attributes.color.needsUpdate=true;g.computeVertexNormals();
    let k=0;for(const up of[1,-1])for(let i=0;i<15;i++){const a=Math.PI*(i+.5)/15,x=Math.cos(a)*w*.93,y=cy+up*h*.86*Math.sin(a)+x*x*cu,zz=Math.sqrt(Math.max(.05,1-x*x-y*y)),L=teeth.L[k]*(.55+.6*o);
      Mx.compose(new T3.Vector3(x*.148*(1+y*.3),y*.23-(up<0?jaw(cy-.22,cy,o):0)-up*L*.08,zz*.175-.016-.03*o),Qt.setFromEuler(new T3.Euler(up>0?Math.PI:0,0,teeth.r[k])),new T3.Vector3(.0062,L,.0062));teeth.setMatrixAt(k++,Mx)}teeth.instanceMatrix.needsUpdate=true};
  const Mx=new T3.Matrix4(),Qt=new T3.Quaternion(),teeth=new T3.InstancedMesh(new T3.ConeGeometry(1,1,7),new T3.MeshPhongMaterial({color:col(0xb8a77c),shininess:70}),30);teeth.L=[...Array(30)].map(()=>.028+R()*.03);teeth.r=[...Array(30)].map(()=>(R()-.5)*.35);teeth.frustumCulled=false;
  add(g,head);head.add(teeth);
  const glint=new T3.MeshBasicMaterial({color:0xfff6e0,fog:false}),eyes=[-1,1].map(s=>add(new T3.SphereGeometry(.0085,8,8),head,s*.056,.041,.112,glint));
  /* редкие длинные волосы */
  const ha=acc(),hc=col(0x090707);for(let i=0;i<150;i++){const a=i<9?(i%2?1:-1)*(.5+R()*.5):Math.PI*(.4+R()*1.2),e=.35+R()*.6,x=Math.sin(a)*Math.cos(e)*.15,z=Math.cos(a)*Math.cos(e)*.178,y=Math.sin(e)*.232,L=.25+R()*.55,w=.004+R()*.005,ox=Math.sin(a)*.05,oz=Math.cos(a)*.05,dx=Math.cos(a)*w,dz=-Math.sin(a)*w,N=[Math.sin(a),.2,Math.cos(a)],uv=[[0,0],[1,0],[1,1],[0,1]];
    const A=[x*1.03,y*1.02,z*1.03],B=[x+ox,y-.1,z+oz],D=[x+ox*1.2+(R()-.5)*.05,y-.1-L,z+oz*1.2+(R()-.5)*.05];quad(ha,[[B[0]-dx,B[1],B[2]-dz],[B[0]+dx,B[1],B[2]+dz],[A[0]+dx,A[1],A[2]+dz],[A[0]-dx,A[1],A[2]-dz]],N,uv,hc);quad(ha,[[D[0],D[1],D[2]],[D[0]+dx*.3,D[1],D[2]+dz*.3],[B[0]+dx,B[1],B[2]+dz],[B[0]-dx,B[1],B[2]-dz]],N,uv,hc)}
  add(geo(ha),head,0,0,0,new T3.MeshPhongMaterial({vertexColors:true,side:T3.DoubleSide,shininess:60,specular:0x222222}));
  /* позы: [наклон, крен, таз, руки: вперёд, вбок, локоть; голова: наклон, крен; ноги; рот] */
  const POSE=[
    {t:.05,r:0,y:1.26,l:[.05,-.06,-.1],R:[.02,.06,-.08],h:[.15,.5],g:[0,0,0,0],o:0},
    {t:.32,r:.06,y:1.2,l:[-1.35,-.12,-.35],R:[-1.15,.18,-.5],h:[-.3,-.3],g:[-.45,.5,.2,.35],o:.25},
    {t:.12,r:-.14,y:1.24,l:[-2.5,-.55,-.4],R:[.1,.08,-.15],h:[.1,.75],g:[-.1,.1,.1,.1],o:.1},
    {t:1.15,r:0,y:.86,l:[-1.35,-.35,-.35],R:[-1.1,.35,-.6],h:[-1.15,.35],g:[-1.2,1.5,-.7,1.45],o:.35},
    {t:.42,r:0,y:1.14,l:[-1.75,-.75,-.95],R:[-1.7,.75,-.95],h:[-.4,.18],g:[-.6,.8,.15,.6],o:.8}];
  let mouth=-1;const set=(i,k=0,o)=>{const q=POSE[i],s=Math.sin(k),c=Math.sin(k+Math.PI);hip.position.y=q.y+(k?Math.abs(s)*.09:0);tor.rotation.set(q.t+(k?s*.08:0),0,q.r+(k?s*.12:0));
    AL[0].rotation.set(q.l[0]+(k?s*.85:0),0,q.l[1]);AL[1].rotation.x=q.l[2];AR[0].rotation.set(q.R[0]+(k?c*.85:0),0,q.R[1]);AR[1].rotation.x=q.R[2];
    neck.rotation.set(q.h[0]*.4,0,q.h[1]*.3);head.rotation.set(q.h[0]*.6,0,q.h[1]*.7+(k?Math.sin(k*2.3)*.3:0));LL[0].rotation.x=q.g[0]+(k?c*.7:0);LL[1].rotation.x=q.g[1];LR[0].rotation.x=q.g[2]+(k?s*.7:0);LR[1].rotation.x=q.g[3];
    const a=o??q.o;if(Math.abs(a-mouth)>.01)face(mouth=a)};
  set(0);root.visible=false;return{root,set,head,eyes};
}
function makeDoll(tx,R){ // фигура под простынёй
  const g=new T3.CylinderGeometry(1,1,1,40,30,true),q=g.attributes.position,s1=R()*6,s2=R()*6;
  for(let i=0;i<q.count;i++){const y=q.getY(i)+.5,a=Math.atan2(q.getX(i),q.getZ(i)),h=y*1.74;let r=h>1.7?.001:h>1.36?.128*Math.sqrt(Math.max(0,1-((h-1.55)/.19)**2))+.012:h>1.2?.12+(1.36-h)*.9:.25+(1.2-h)*.1;
    const f=(1-y)*.05+.004;r+=Math.sin(a*7+s1)*f+Math.sin(a*11+s2)*f*.5;q.setXYZ(i,Math.sin(a)*r*(h>.9&&h<1.36?1.18:1)+(h>1.3?.03:0),Math.max(.01,h),Math.cos(a)*r+(h>1.3?.045:0))}
  g.computeVertexNormals();const e=new T3.Mesh(g,new T3.MeshPhongMaterial({map:tx.sheet,side:T3.DoubleSide,shininess:4}));e.castShadow=true;
  const o=new T3.Group();o.add(e);e.rotation.z=(R()-.5)*.06;return o;
}
let tx,world;
function build(){
  scene=new T3.Scene();scene.background=new T3.Color(0x010202);scene.fog=new T3.FogExp2(0x010202,.075);cam=new T3.PerspectiveCamera(72,1,.05,70);cam.rotation.order='YXZ';scene.add(cam);
  scene.add(new T3.AmbientLight(col(0x5a7288),.075));
  spot=new T3.SpotLight(col(0xfff0d2),2.1,22,.56,.75,1.5);spot.castShadow=true;spot.shadow.mapSize.set(touch?512:1024,touch?512:1024);spot.shadow.camera.near=.2;spot.shadow.bias=-.002;scene.add(spot,spot.target);
  for(let i=0;i<(touch?2:3);i++){const l=new T3.PointLight(col(0xcfe0b8),0,8.5,1.6);pts.push(l);scene.add(l)}
  deadLight=new T3.PointLight(col(0xffa040),0,3.6,1.6);scene.add(deadLight);
  tx=textures();beast=makeBeast(tx);scene.add(beast.root);
  const wa=acc(),fl=acc(),ce=acc(),R=rng(3);
  MAP.forEach((q,r)=>[...q].forEach((l,c)=>{if(l==='#')return;const a=c*C,b=a+C,f=r*C,k=f+C,U=[[0,0],[1,0],[1,1],[0,1]];
    quad(fl,[[a,0,k],[b,0,k],[b,0,f],[a,0,f]],[0,1,0],U);quad(ce,[[a,HT,f],[b,HT,f],[b,HT,k],[a,HT,k]],[0,-1,0],U);
    const w=(v,n)=>{const i=Math.floor(R()*4),u=(i+.002)/4,x=(i+.998)/4;quad(wa,v,n,[[u,0],[x,0],[x,1],[u,1]])};
    if(!free(c,r-1))w([[a,0,f],[b,0,f],[b,HT,f],[a,HT,f]],[0,0,1]);if(!free(c,r+1))w([[b,0,k],[a,0,k],[a,HT,k],[b,HT,k]],[0,0,-1]);
    if(!free(c-1,r))w([[a,0,k],[a,0,f],[a,HT,f],[a,HT,k]],[1,0,0]);if(!free(c+1,r))w([[b,0,f],[b,0,k],[b,HT,k],[b,HT,f]],[-1,0,0])}));
  const ph=(map,o={})=>new T3.MeshPhongMaterial({map,shininess:8,specular:0x111111,...(touch?{}:{bumpMap:map,bumpScale:.018}),...o});
  for(const[a,mt]of[[wa,ph(tx.wall)],[fl,ph(tx.floor,{shininess:46,specular:0x37342c})],[ce,ph(tx.ceil)]]){const e=new T3.Mesh(geo(a),mt);e.receiveShadow=true;scene.add(e)}
  /* надписи и двери */
  const stick=(map,w,h,c,r,s,y,o={})=>{const e=new T3.Mesh(new T3.PlaneGeometry(w,h),o.basic?new T3.MeshBasicMaterial({map}):new T3.MeshPhongMaterial({map,transparent:true,shininess:o.sh||6,polygonOffset:true,polygonOffsetFactor:-2}));
    const x=mid(c),z=mid(r),E=.012+(o.out||0);if(s==='n')e.position.set(x,y,r*C+E);if(s==='s'){e.position.set(x,y,(r+1)*C-E);e.rotation.y=Math.PI}if(s==='w'){e.position.set(c*C+E,y,z);e.rotation.y=Math.PI/2}if(s==='e'){e.position.set((c+1)*C-E,y,z);e.rotation.y=-Math.PI/2}scene.add(e);return e};
  const Q=rng(12);
  for(const[t,c,r,s]of WORDS)stick(paint(1024,512,g=>{const L=t.split('\n');g.textAlign='center';L.forEach((q,i)=>{let sz=L.length>1?210:230;g.font=`700 ${sz}px "Amatic SC",Rubik,sans-serif`;while(g.measureText(q).width>940)g.font=`700 ${sz-=10}px "Amatic SC",Rubik,sans-serif`;const y=L.length>1?210+i*210:310;
    for(let k=0;k<5;k++){g.fillStyle='rgba(38,8,6,.5)';g.fillText(q,512+(Q()-.5)*9,y+(Q()-.5)*9)}const wd=g.measureText(q).width;for(let k=0;k<9;k++){const x=512+(Q()-.5)*wd,h=40+Q()*150,b=g.createLinearGradient(0,y,0,y+h);b.addColorStop(0,'rgba(38,8,6,.85)');b.addColorStop(1,'rgba(38,8,6,0)');g.fillStyle=b;g.fillRect(x,y-20,3+Q()*5,h)}})}),2.4,1.2,c,r,s,1.6);
  const door=paint(512,640,g=>{g.fillStyle='#4a4f4c';g.fillRect(0,0,512,640);for(const x of[14,262]){g.fillStyle='#5b625d';g.fillRect(x,14,236,626);g.fillStyle='#0a0d0d';g.fillRect(x+68,90,100,130);g.strokeStyle='#2a2f2c';g.lineWidth=6;g.strokeRect(x+68,90,100,130);g.strokeRect(x+22,300,192,290)}g.fillStyle='#8d8674';g.fillRect(226,330,16,90);g.fillRect(270,330,16,90);for(let i=0;i<50;i++)blot(g,Q()*512,Q()*640,10+Q()*70,'60,30,12',.1+Q()*.3);
    g.strokeStyle='rgba(190,186,170,.5)';g.lineWidth=2;for(let i=0;i<5;i++)for(let k=0;k<4;k++){const x=60+i*85+k*8,y=380+Q()*40;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+14,y+60,x+6,y+150);g.stroke()}});
  stick(door,1.9,2.35,EXIT.c,EXIT.r,'w',1.175,{sh:30});stick(door,1.9,2.35,START.c,START.r,'e',1.175,{sh:30});
  const sign=(bg,fg)=>paint(256,80,g=>{g.fillStyle=bg;g.fillRect(0,0,256,80);g.fillStyle=fg;g.font='700 54px Rubik,sans-serif';g.textAlign='center';g.fillText('ВЫХОД',128,60)});
  signM=stick(sign('#3a0503','#ff4a36'),.85,.27,EXIT.c,EXIT.r,'w',2.6,{basic:1});signM.red=signM.material.map;signM.green=sign('#03290f','#58ff8c');
  lampM={on:new T3.MeshBasicMaterial({color:col(0xe9f5cf)}),off:new T3.MeshPhongMaterial({color:col(0x5d5f58)}),red:new T3.MeshBasicMaterial({color:col(0xff2a18)})};
}
function dress(){ // предметы зависят от раскладки
  if(world){scene.remove(world);world.traverse(e=>e.geometry?.dispose())}
  world=new T3.Group();scene.add(world);const a=acc(),R=rng(G.seed+1);
  for(const q of props){const{x,z}=q;
    if(q.k==='jamb')box(a,x,0,z,q.w,HT,q.d,'#4a4438');
    if(q.k==='lintel')box(a,x,2.2,z,q.w,HT-2.2,q.d,'#4a4438');
    if(q.k==='table'){box(a,x,.74,z,.62,.04,.62,'#8b8f88');for(const i of[-1,1])for(const j of[-1,1])box(a,x+i*.27,0,z+j*.27,.035,.74,.035,'#5b5f5a')}
    if(q.k==='bed'){for(const i of[-1,1])for(const j of[-1,1])box(a,x+i*.42,0,z+j*.96,.04,j===-q.s?1.05:.75,.04,'#6a6f6a');box(a,x,.42,z,.86,.05,1.94,'#5a5e58');box(a,x,.47,z,.84,.13,1.9,q.v<.4?'#7a5a48':'#a49c86');box(a,x+.03,.6,z-q.s*.72,.55,.1,.34,'#b5ad97');for(let i=-2;i<3;i++)box(a,x+i*.16,.6,z-q.s*.96,.02,.42,.02,'#6a6f6a');if(q.v>.55){box(a,x,.6,z+q.s*.2,.5,.24,1.2,'#aaa28d');box(a,x,.6,z-q.s*.5,.28,.22,.3,'#aaa28d')}}
    if(q.k==='case'){box(a,x,0,z,.95,1.9,.46,'#6f766e');for(const i of[-1,1])box(a,x+i*.235,.12,z+q.s*.235,.44,1.7,.02,q.v<.5?'#7d857b':'#20231f')}
  }
  const e=new T3.Mesh(geo(a),new T3.MeshPhongMaterial({map:tx.grime,vertexColors:true,shininess:14,specular:0x1a1a1a}));e.castShadow=e.receiveShadow=true;world.add(e);
  dollM=dolls.map(()=>{const d=makeDoll(tx,R);world.add(d);return d});
  fuseM=fuses.map(f=>{const g=new T3.Group(),glass=new T3.Mesh(new T3.CylinderGeometry(.05,.05,.2,14),new T3.MeshBasicMaterial({color:col(0xffb347)}));for(const s of[-1,1]){const c=new T3.Mesh(new T3.CylinderGeometry(.06,.06,.06,14),new T3.MeshPhongMaterial({color:col(0xb0a690),shininess:80}));c.position.y=s*.12;g.add(c)}g.add(glass);g.rotation.set(0,.6,Math.PI/2);g.position.set(f.x,.84,f.z);world.add(g);return g});
  for(const l of lamps){l.o=new T3.Mesh(new T3.BoxGeometry(1.2,.07,.2),lampM.off);l.o.position.set(l.x,HT-.05,l.z);world.add(l.o)}
}

/* ================= Экран и управление ================= */
let sayT,beat=0,lagY=0,lagP=0,prev=0,raf=0,stareP=0,best=0;
try{best=+localStorage.getItem('sky-parkour-horror')||0}catch(e){}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const say=(t,ms=4200)=>{$('hsay').textContent=t;$('hsay').className='on';clearTimeout(sayT);sayT=setTimeout(()=>$('hsay').className='',ms)};
const hud=()=>{$('hfuse').innerHTML=Array.from({length:NEED},(_,i)=>`<i class="${i<G.n?'on':''}"></i>`).join('');$('hfuse').setAttribute('aria-label',`Предохранители: ${G.n} из ${NEED}`)};
const keys=new Set(),st={id:null,x:0,y:0,ox:0,oy:0},lk={id:null,x:0,y:0};
const release=()=>{keys.clear();st.id=lk.id=null;st.x=st.y=0;inp.x=inp.y=0;inp.run=false;knob()},knob=()=>$('hstick').firstElementChild.style.transform=`translate(${st.x*38}px,${st.y*38}px)`;
const lock=()=>{if(!touch)try{$('hpad').requestPointerLock?.()?.catch?.(()=>{})}catch(e){}},unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
const show=md=>{G.mode=md;$('hmenu').hidden=md!=='menu';$('hhud').hidden=md!=='play'&&md!=='pause';$('hstop').hidden=md!=='pause';$('hend').hidden=md!=='end';$('hstick').hidden=!touch;$('hkeys').hidden=touch;release();if(md!=='play')unlock();
  $('hview').style.cursor=md==='play'?'none':'';const f={menu:'hgo',pause:'hresume',end:'hagain'}[md];if(f)$(f).focus({preventScroll:true});else document.activeElement?.blur?.()};
const black=(a,c='#000')=>{$('hblack').style.background=c;$('hblack').style.opacity=a};
const start=s=>{audio();if(ac&&out)out.gain.setTargetAtTime(mute?0:.9,ac.currentTime,.05);shade(true);reset(s?.seed||(Math.random()*1e9|0),s);dress();hud();black(0);beat=0;lagY=p.yaw;lagP=0;signM.material.map=signM.red;$('hkeys').style.opacity=1;setTimeout(()=>$('hkeys').style.opacity=0,8000);
  show('play');lock();if(!s?.got){if(ac)SND.bang({x:p.x+1,z:p.z});G.shake=.5;say('Дверь за спиной захлопнулась. Чтобы открыть выход, найди 5 предохранителей.',6000)}};
const finish=win=>{black(0);$('hend').dataset.win=win;$('hendt').textContent=win?'Побег удался':'Оно тебя нашло';
  if(win){const rec=!best||G.t<best;if(rec){best=G.t;try{localStorage.setItem('sky-parkour-horror',best)}catch(e){}}$('hendp').textContent=`Время ${clock(G.t)}${rec?', это рекорд':', рекорд '+clock(best)}. Но оно запомнило твоё лицо.`}
  else $('hendp').textContent=G.hunt?'До выхода оставалось совсем чуть-чуть.':`Предохранителей найдено: ${G.n} из ${NEED}. Слышишь хруст костей, ищи его взглядом и не отворачивайся.`;show('end')};
let told=false;
cue=(e,o,D)=>{
  if(e==='say')return say(o);
  if(e==='seen'){m.pose=D<3.2?4:D<7?any([1,3,2]):any([0,2,0]);if(m.first){m.first=false;if(ac)sting(m.st==='far'?.35:D<4?1:D<9?.75:.4);G.shake=D<4?.7:.25;if(m.st==='stalk'&&!told){told=true;say('Не отводи взгляд. Оно двигается, когда ты не смотришь.',5000)}}else if(D<5&&ac){sting(.45);G.shake=.3}return}
  if(e==='fuse'){hud();if(G.n<NEED)say(G.n===1?'Первый есть. Осталось четыре.':`Осталось ${NEED-G.n}.`,2600)}
  if(e==='hunt'){say('ВЫХОД ОТКРЫТ. БЕГИ НА ЗЕЛЁНУЮ ТАБЛИЧКУ!',5000);signM.material.map=signM.green;if(ac){sting(1);SND.breath(p)}G.shake=1;return}
  if(e==='die'||e==='win'){clearTimeout(sayT);$('hsay').className='';$('hhud').hidden=true}
  if(e==='die'){if(ac)out.gain.setTargetAtTime(0,ac.currentTime,.03);return}
  if(e==='win'){black(1,'#fff');if(ac)out.gain.setTargetAtTime(0,ac.currentTime,.25);return}
  if(ac&&SND[e])SND[e](o)
};
const jump=()=>{ // лицо вплотную к камере
  if(ac){out.gain.cancelScheduledValues(ac.currentTime);out.gain.value=mute?0:.95;scream()}
  black(0);beast.root.visible=true;shade(false)};
const shade=v=>beast.root.traverse(e=>{if(e.isMesh)e.castShadow=v});
const faceCam=(t,k)=>{beast.set(4,0,Math.min(1,.15+t*5));const f=new T3.Vector3(-Math.sin(p.yaw),0,-Math.cos(p.yaw)),d=Math.max(.34,.62-t*.5);beast.root.position.set(0,0,0);beast.root.rotation.y=p.yaw;beast.head.rotation.z=.12+Math.sin(t*41)*.09*k;beast.root.updateMatrixWorld(true);
  const h=new T3.Vector3().setFromMatrixPosition(beast.head.matrixWorld);beast.root.position.set(p.x+f.x*d-h.x+Math.sin(t*57)*.012*k,1.6-h.y-.03+Math.sin(t*49)*.012*k,p.z+f.z*d-h.z)};
function frame(now){
  if(G.mode==='off')return;raf=requestAnimationFrame(frame);
  const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,touch?1.25:1.5);if(w!==W||h!==H||pr!==pix){W=w;H=h;pix=pr;gl.setPixelRatio(pr);gl.setSize(w,h,false);cam.aspect=G.aspect=w/h}
  const dt=Math.min(.05,(now-prev)/1000);prev=now;let lit=1,fov=w<h?84:72;
  if(G.mode==='play'){
    const k=(a,b)=>keys.has(a)||keys.has(b)?1:0;inp.x=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+st.x;inp.y=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')-st.y;inp.run=k('ShiftLeft','ShiftRight')>0||Math.hypot(st.x,st.y)>.93;
    G.fov=fov;const n=Math.ceil(dt*60)||1;for(let i=0;i<n&&G.mode==='play';i++)sim(dt/n);
    const D=m.on?dist(m):99,th=G.hunt?1:m.on?Math.max(0,1-D/13):G.n*.08;
    if(ac){ten.gain.setTargetAtTime(m.on&&m.st!=='far'?Math.max(0,1-D/11)**2*.05:0,ac.currentTime,.3);beat-=dt;if(beat<0){beat=1.15-th*.72;if(th>.12)SND.heart(.2+th*.5)}
      const L=ac.listener,fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);if(L.positionX){L.positionX.value=p.x;L.positionY.value=1.6;L.positionZ.value=p.z;L.forwardX.value=fx;L.forwardY.value=0;L.forwardZ.value=fz;L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(p.x,1.6,p.z);L.setOrientation(fx,0,fz,0,1,0)}}
    $('hrun').style.opacity=p.st<.99?1:0;$('hrun').firstElementChild.style.width=p.st*100+'%';$('hrun').className=p.tired?'low':'';
    if(p.run&&p.sp>3)fov+=G.hunt?9:5;lit=G.black>0?0:m.on&&m.st==='stalk'?.86+.14*Math.sin(now*.021)*Math.sin(now*.0047):1;
  }
  G.shake=Math.max(0,G.shake-dt*1.3);
  /* сцены смерти и побега */
  if(G.mode==='dying'){const was=G.t0;G.t0+=dt;const t=G.t0-.75;lit=t>0?1:0;if(was<.75&&G.t0>=.75)jump();if(t>0)faceCam(t,1);if(t>1.35)black(1);if(t>2.1)finish(false)}
  if(G.mode==='winning'){const was=G.t0;G.t0+=dt;if(was<2.6&&G.t0>=2.6)black(1,'#000');const t=G.t0-3.9;lit=t>0?1:0;if(was<3.9&&G.t0>=3.9)jump();if(t>0)faceCam(t,1);if(t>.95)black(1);if(t>1.9)finish(true)}
  cam.fov+=(fov-cam.fov)*Math.min(1,dt*6);cam.updateProjectionMatrix();
  if(G.mode==='menu'){ // в меню оно подходит всё ближе, пока гаснет лампа
    const t=(now/1000)%17,ph=t<4?0:t<4.7?-1:t<7.5?1:t<8.2?-1:t<10.4?2:t<11.3?-1:3;p.x=mid(17)+.6;p.z=mid(11);cam.position.set(p.x,1.55,p.z+.1);cam.rotation.set(Math.sin(now*.0005)*.012,Math.PI/2+(w>h?.24:0)+Math.sin(now*.0003)*.03,0);
    lamps.forEach((l,i)=>l.on=ph>=0&&i===1);lit=ph<0?.0:.4;beast.root.visible=ph>=0&&ph<3;if(ph>=0&&ph<3){beast.root.position.set(p.x-[8.6,5.4,2.7][ph],0,p.z+[.3,-.25,.1][ph]);beast.root.rotation.y=Math.PI/2;beast.set([0,2,1][ph])}
    p.yaw=Math.PI/2;p.pitch=0;lagY=p.yaw;lagP=0;
  }else{
    const b=Math.sin(p.bob*Math.PI*2)*.018,b2=Math.abs(Math.sin(p.bob*Math.PI))*.045,s=G.shake*.05;
    cam.position.set(p.x+Math.cos(p.yaw)*b,1.6+b2-.02+Math.sin(now*.0013)*.006,p.z-Math.sin(p.yaw)*b);
    cam.rotation.set((G.mode==='dying'||G.mode==='winning'?0:p.pitch)+(Math.random()-.5)*s,p.yaw+(Math.random()-.5)*s,b*.25+(Math.random()-.5)*s);
    if(G.mode==='play'||G.mode==='pause'){beast.root.visible=m.on&&!G.black;if(m.on){if(m.st==='hunt'){beast.set(3,Math.floor(now/70)*.95+.01);beast.root.rotation.y=Math.atan2(p.x-m.x,p.z-m.z)}else{beast.set(m.st==='back'?4:m.pose);if(!m.seen)beast.root.rotation.y=Math.atan2(p.x-m.x,p.z-m.z)}beast.root.position.set(m.x,0,m.z)}}
  }
  dolls.forEach((d,i)=>{dollM[i].position.set(d.x,0,d.z);dollM[i].rotation.y=d.a});fuseM.forEach((f,i)=>f.visible=!fuses[i].got);
  /* свет */
  const kY=Math.min(1,dt*13);let dy=p.yaw-lagY;dy=Math.atan2(Math.sin(dy),Math.cos(dy));lagY+=dy*kY;lagP+=(p.pitch-lagP)*kY;
  const cp=cam.position,scene2=G.mode==='dying'||G.mode==='winning';spot.intensity=lit*(scene2?1.7:2.1);const so=scene2?.06:.22;spot.position.set(cp.x+Math.cos(p.yaw)*so,cp.y-(scene2?.1:.24),cp.z-Math.sin(p.yaw)*so);
  const yw=scene2?p.yaw:lagY,pt=scene2?0:lagP;spot.target.position.set(spot.position.x-Math.sin(yw)*Math.cos(pt)*5,spot.position.y+Math.sin(pt)*5+.2,spot.position.z-Math.cos(yw)*Math.cos(pt)*5);
  const pulse=.55+.45*Math.sin(now*.004);for(const l of lamps)l.o.material=G.hunt?lampM.red:l.on?lampM.on:lampM.off;
  const near=lamps.filter(l=>l.on||G.hunt).map(l=>[Math.hypot(l.x-cp.x,l.z-cp.z),l]).sort((a,b)=>a[0]-b[0]);pts.forEach((q,i)=>{const n=near[i]?.[1];if(!n||scene2||n&&G.black>0){q.intensity=0;return}q.position.set(n.x,HT-.35,n.z);q.color.copy(col(G.hunt?0xff2410:0xcfe0b8));q.intensity=G.hunt?1.3*pulse:.8+.12*Math.sin(now*.013+i*3)*Math.sin(now*.0031)});
  if(scene2){deadLight.position.set(p.x-Math.sin(p.yaw)*.3,1.15,p.z-Math.cos(p.yaw)*.3);deadLight.color.copy(col(0xb03018));deadLight.intensity=lit*.9}
  else{let f=null,d=1e9;for(const q of fuses){const e=Math.hypot(q.x-cp.x,q.z-cp.z);if(!q.got&&e<d){d=e;f=q}}deadLight.color.copy(col(0xffa040));deadLight.intensity=f&&G.mode!=='menu'?.95:0;if(f)deadLight.position.set(f.x,1.1,f.z)}
  if(!touch||(now/90|0)%2)$('hgrain').style.transform=`translate(${(Math.random()*60|0)-60}px,${(Math.random()*60|0)-60}px)`;
  gl.render(scene,cam);
}
let bound=false;
function bind(){
  bound=true;const pad=$('hpad');
  pad.addEventListener('pointerdown',e=>{if(G.mode!=='play')return;if(e.pointerType==='touch'&&!touch){touch=true;$('hstick').hidden=false;$('hkeys').hidden=true}
    if(e.pointerType!=='touch'){lock()}try{pad.setPointerCapture(e.pointerId)}catch(x){}
    if(e.pointerType==='touch'&&e.clientX<innerWidth*.45&&st.id===null){st.id=e.pointerId;st.ox=e.clientX;st.oy=e.clientY;const b=$('hstick').getBoundingClientRect();if(Math.hypot(e.clientX-b.x-62,e.clientY-b.y-62)<75){st.ox=b.x+62;st.oy=b.y+62}drag(e)}else if(lk.id===null){lk.id=e.pointerId;lk.x=e.clientX;lk.y=e.clientY}});
  const drag=e=>{let x=(e.clientX-st.ox)/52,y=(e.clientY-st.oy)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}if(l<.14)x=y=0;st.x=x;st.y=y;knob()},turn=(dx,dy,k)=>{p.yaw-=dx*k;p.pitch=Math.max(-1.1,Math.min(1.1,p.pitch-dy*k))};
  pad.addEventListener('pointermove',e=>{if(G.mode!=='play')return;if(document.pointerLockElement)return turn(e.movementX,e.movementY,.0024);if(e.pointerId===st.id)drag(e);else if(e.pointerId===lk.id){turn(e.clientX-lk.x,e.clientY-lk.y,e.pointerType==='touch'?.0062:.005);lk.x=e.clientX;lk.y=e.clientY}});
  for(const n of['pointerup','pointercancel'])pad.addEventListener(n,e=>{if(e.pointerId===st.id){st.id=null;st.x=st.y=0;knob()}if(e.pointerId===lk.id)lk.id=null});
  addEventListener('keydown',e=>{if(G.mode==='play'){if(e.code==='Escape'||e.code==='KeyP')return pause();if(/^(Arrow|Space|Shift|Key[WASD])/.test(e.code)){keys.add(e.code);e.preventDefault()}}else if(G.mode==='pause'&&e.code==='KeyP')resume()});
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{if(G.mode==='play')release()});
  let had=false;document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)had=true;else if(had){had=false;if(G.mode==='play')pause()}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.mode==='play')pause();else if(G.mode!=='off'&&ac)ac.suspend()}else if(G.mode!=='off'&&G.mode!=='pause'&&ac)ac.resume()});
  $('hgo').onclick=$('hagain').onclick=()=>start();$('hresume').onclick=resume;$('hpause').onclick=pause;$('hquit').onclick=$('hback').onclick=$('hleave').onclick=close;
  $('hsnd').onclick=()=>{mute=!mute;$('hsnd').setAttribute('aria-pressed',!mute);$('hsnd').textContent=mute?'Включить звук':'Выключить звук';if(out)out.gain.value=mute?0:.9};
}
const pause=()=>{show('pause');ac?.suspend()},resume=()=>{ac?.resume();show('play');lock()};
function close(){show('off');cancelAnimationFrame(raf);ac?.suspend();$('hor').hidden=true;gl.shadowMap.autoUpdate=true;api.back()}
async function open(a,saved){
  api=a;gl=a.gl;T3=window.THREE;touch=a.touch;hrtf=!touch;$('hor').hidden=false;W=H=0;
  if(!bound){bind();const c=document.createElement('canvas');c.width=c.height=180;const g=c.getContext('2d'),d=g.createImageData(180,180);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=19}g.putImageData(d,0,0);$('hgrain').style.backgroundImage=`url(${c.toDataURL()})`}
  black(1);show('menu');$('hgo').disabled=true;$('hgo').textContent='Загрузка…';
  try{await Promise.race([document.fonts.load('700 90px "Amatic SC"','НЕ'),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  await new Promise(r=>setTimeout(r,30));if(G.mode==='off')return;
  if(!ready){build();ready=true}reset(77);dress();lamps.forEach(l=>l.on=false);black(0);$('hgo').disabled=false;$('hgo').textContent='Войти';$('hbest').textContent=best?'Рекорд побега '+clock(best):'';show('menu');
  if(ac&&out){ac.resume();out.gain.value=mute?0:.9}prev=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  if(saved?.seed){start(saved);pause()}
}
const save=()=>G.mode==='off'?null:G.mode==='play'||G.mode==='pause'?{seed:G.seed,got:fuses.flatMap((f,i)=>f.got?[i]:[]),t:G.t,x:p.x,z:p.z,yaw:p.yaw}:{};
return{open,close,save,wake:audio,_:{G,p,m,inp,sim,reset,free,mid,cell,inView,dist,appear,behind,glimpse,cut,taken,die,show,START,EXIT,MAP,get fuses(){return fuses},get dolls(){return dolls},get field(){return field},set cue(f){cue=f},get cue(){return cue}}};
})();
