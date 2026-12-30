/* Пятый режим: «Сонные гонки», 3D-гонки на кроватях по снам. Один игрок или двое на разделённом экране, остальные места занимают соперники. */
window.Race=(()=>{
const $=i=>document.getElementById(i),PI=Math.PI,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),ang=a=>{a%=TAU;return a>PI?a-TAU:a<-PI?a+TAU:a},ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const seeded=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
const clock=t=>{const m=t/60|0,s=t%60;return m+':'+(s<10?'0':'')+s.toFixed(1).replace('.',',')};

/* ================= Гонщики ================= */
const WHO=[
 {id:'r',n:'Роджоп',b:'Кровать на пружинах',c:'#ff4f3a',c2:'#ffd9a8',sp:1,ac:1.100,ha:1,w:1},
 {id:'o',n:'Осман',b:'Двухэтажная кровать',c:'#12aeb4',c2:'#ffe08a',sp:1.010,ac:.980,ha:1.040,w:1.100},
 {id:'h',n:'Храпун',b:'Старый диван',c:'#7a5230',c2:'#e8a04c',sp:1.040,ac:.860,ha:.930,w:1.500},
 {id:'z',n:'Зевака',b:'Кошачья лежанка',c:'#ff8fb1',c2:'#fff1d6',sp:.975,ac:1.220,ha:1.100,w:.750},
 {id:'b',n:'Баба Дрёма',b:'Кресло-качалка',c:'#8a5cd0',c2:'#c9f0d8',sp:1.025,ac:.920,ha:1,w:1},
 {id:'k',n:'Кошмарик',b:'Сундук со страхами',c:'#3f4aa8',c2:'#8cf5a8',sp:.990,ac:1.060,ha:1.070,w:.950}
];

/* ================= Трассы: точки [x, z, высота] ================= */
const TRACKS=[
 {nm:'Одеяльные облака',s:'Облака',hw:9,pts:[[0,-90,0],[0,-20,0],[5,50,2],[45,100,7],[110,105,11],[152,60,10],[132,5,6],[86,-15,4],[80,-62,3],[122,-98,2],[128,-152,0],[80,-188,0],[20,-160,0]],
  gaps:[[.235,15,2.300],[.720,13,2]],pads:[[.090,-3],[.420,3],[.565,-2],[.860,2]],items:[.150,.360,.620,.830],open:[[.215,.300],[.700,.760]],mobs:[[.480,0],[.500,.45],[.930,.2]],mob:'sheep',
  sky:['#3b2a7a','#7a4fb0','#e88fc0','#ffd0b0','#ffe9d0'],fog:[0,110,470],hemi:['#fff0f8','#9a78d0',.95],sun:['#ffe6c0',.75,[-.5,.8,.3]],bpm:104,key:0,mode:[0,2,4,7,9]},
 {nm:'Кухня великана',s:'Кухня',hw:8.500,pts:[[-20,0,0],[50,0,0],[110,15,0],[142,65,1],[116,115,3],[60,122,7],[30,75,11],[30,8,14.500],[30,-60,13],[0,-110,9],[-60,-122,5],[-106,-82,2],[-104,-28,0],[-66,0,0]],
  gaps:[[.660,14,2.300]],pads:[[.060,3],[.270,-3],[.590,0],[.900,-3]],items:[.120,.350,.560,.800],open:[[.640,.700]],mobs:[[.200,0],[.420,.3],[.870,.6]],mob:'fruit',
  sky:['#1b2550','#2f4a86','#5f7fb8','#f0b070','#ffcf8a'],fog:[0,130,520],hemi:['#ffe8c8','#50609a',.9],sun:['#ffd9a0',.85,[.4,.9,-.3]],bpm:118,key:5,mode:[0,2,4,7,9]},
 {nm:'Море над звёздами',s:'Море',hw:8.500,pts:[[0,-60,0],[0,20,2],[-30,80,6],[-90,98,10],[-134,52,8],[-116,-10,4],[-152,-66,2],[-132,-132,6],[-72,-160,10],[-10,-168,8],[50,-192,5],[98,-152,2],[78,-100,0],[32,-92,0]],
  gaps:[[.165,15,2.400],[.560,16,2.500]],pads:[[.050,0],[.300,3],[.480,-3],[.700,3],[.905,0]],items:[.110,.340,.520,.760],open:[[.140,.215],[.430,.470],[.540,.610],[.660,.700]],mobs:[[.260,0],[.640,.5],[.840,.25]],mob:'jelly',
  sky:['#070b2c','#121a56','#2a2f86','#4a4ab0','#2f7fb0'],fog:[0,90,430],hemi:['#b8d0ff','#3a2a80',.85],sun:['#a8e8ff',.6,[.2,.9,.5]],bpm:96,key:-3,mode:[0,3,5,7,10]}
];
const DS=1.500;
function lay(t){
  if(t.S)return t;const c=new THREE.CatmullRomCurve3(t.pts.map(p=>new THREE.Vector3(p[0],p[2],p[1])),true,'centripetal');c.arcLengthDivisions=1600;const L=c.getLength(),n=Math.round(L/DS),P=c.getSpacedPoints(n);t.n=n;t.L=L;t.ds=L/n;
  const S=t.S=[];for(let i=0;i<n;i++){const p=P[i],a=P[(i-1+n)%n],b=P[(i+1)%n];S.push({x:p.x,y:p.y,z:p.z,yaw:Math.atan2(b.x-a.x,b.z-a.z),hw:t.hw,wall:true,gap:false})}
  for(let i=0;i<n;i++){let k=0;for(let j=-6;j<6;j++)k+=ang(S[(i+j+1+n)%n].yaw-S[(i+j+n)%n].yaw);S[i].k=k/12/t.ds}
  for(const s of S){s.ry=clamp(s.k*5.500,-.200,.200);s.rx=-Math.cos(s.yaw);s.rz=Math.sin(s.yaw)}
  for(const[f,len,rise]of t.gaps){const a=Math.round(f*n),m=Math.round(len/t.ds);for(let j=0;j<9;j++){const s=S[(a-j+n)%n];s.y+=rise*(1-j/9)**2;s.ramp=true;s.ry*=.3}for(let j=0;j<m;j++)S[(a+j)%n].gap=true;for(let j=0;j<m+3;j++)S[(a+j)%n].after=(a+m+2)%n}
  for(const[a,b]of t.open)for(let i=Math.round(a*n);i<b*n;i++)S[i%n].wall=false;
  t.boxes=t.items.flatMap(f=>[-.660,-.220,.220,.660].map(q=>({s:Math.round(f*n),lat:q*t.hw,off:0})));t.jets=t.pads.map(([f,l])=>({s:Math.round(f*n),lat:l}));t.foes=t.mobs.map(([f,p])=>({s:Math.round(f*n),p}));return t;
}
let T=null;
const at=(s,lat,o={})=>{const n=T.n;s=((s%n)+n)%n;const i=s|0,f=s-i,a=T.S[i],b=T.S[(i+1)%n];o.x=mix(a.x,b.x,f)+mix(a.rx,b.rx,f)*lat;o.z=mix(a.z,b.z,f)+mix(a.rz,b.rz,f)*lat;o.y=mix(a.y,b.y,f)+mix(a.ry,b.ry,f)*lat;o.yaw=a.yaw+ang(b.yaw-a.yaw)*f;o.bank=mix(a.ry,b.ry,f);o.slope=(b.y-a.y)/T.ds;return o};
/* где кровать на трассе: индекс, доля отрезка, смещение вбок; переход через старт меняет круг */
function find(k){const n=T.n;for(let c=0;c<14;c++){const a=T.S[k.i],b=T.S[(k.i+1)%n],dx=b.x-a.x,dz=b.z-a.z,t=((k.x-a.x)*dx+(k.z-a.z)*dz)/(dx*dx+dz*dz);if(t>1&&c<13){if(++k.i===n){k.i=0;k.lap++}}else if(t<0&&c<13){if(--k.i<0){k.i=n-1;k.lap--}}else{k.f=clamp(t,0,1);break}}
  const a=T.S[k.i],b=T.S[(k.i+1)%n],f=k.f,rx=mix(a.rx,b.rx,f),rz=mix(a.rz,b.rz,f);k.lat=(k.x-mix(a.x,b.x,f))*rx+(k.z-mix(a.z,b.z,f))*rz;k.s=k.i+f;k.sec=a;return k}

/* ================= Правила гонки ================= */
const G={mode:'off',phase:'menu',t:0,ct:0,pl:1,who:[0,1],tr:0,cup:null,lvl:1,laps:3,best:{},order:[]};
let K=[],shots=[],traps=[],boxes=[],mobs=[];
const pad=()=>({st:0,l:0,r:0,gas:0,br:0,dr:0,it:0}),IN=[pad(),pad()];
const ITEMS={
 pillow:{n:'Подушка',d:'Летит вперёд',i:'<path d="M5 6q7 2 14 0-1.500 6 0 12-7-2-14 0 1.500-6 0-12z" fill="#fff1d6"/><path d="M8 9l2 2M16 9l-2 2M8 15l2-2M16 15l-2-2"/>'},
 blanket:{n:'Одеяло',d:'Ловушка сзади',i:'<path d="M3 8q4-4 9 0t9 0v9q-4 4-9 0t-9 0z" fill="#ff8fb1"/><path d="M8 7v10M15 9v10M3 13q4-4 9 0t9 0"/>'},
 alarm:{n:'Будильник',d:'Догоняет и звенит',i:'<circle cx="12" cy="13" r="7" fill="#ff6a4a"/><path d="M12 9v4l3 2M4 7l3-3M20 7l-3-3M7 19l-2 2M17 19l2 2"/>'},
 coffee:{n:'Кофе',d:'Рывок',i:'<path d="M5 9h11v7q0 4-4 4H9q-4 0-4-4z" fill="#fff"/><path d="M16 11q4 0 4 3t-4 3M8 3q2 2 0 4M12 3q2 2 0 4"/>'},
 lamp:{n:'Ночник',d:'Щит',i:'<path d="M8 4h8l3 9H5z" fill="#ffe08a"/><path d="M12 13v6M8 20h8"/>'},
 moon:{n:'Лунатик',d:'Летит сам',i:'<path d="M15 3a9 9 0 1 0 6 12 7 7 0 0 1-6-12z" fill="#ffe08a"/>'}
};
const near=(a,b)=>{const n=T.n;let d=a-b;d%=n;return d>n/2?d-n:d<-n/2?d+n:d};
const pos=k=>k.lap*T.n+k.s;
function grid(){
  const who=[...G.who.slice(0,G.pl)];for(let i=0;who.length<6;i++)if(!who.includes(i))who.push(i);const bots=who.slice(G.pl).sort(()=>Math.random()-.5),order=[...bots.slice(0,3),...who.slice(0,G.pl),...bots.slice(3)];
  K=who.map((w,j)=>{const g=order.indexOf(w),s=T.n-4-g*3.200,p=at(s,(g%2?1:-1)*3.200);return{w,W:WHO[w],hu:j<G.pl?j:-1,in:j<G.pl?IN[j]:pad(),x:p.x,y:p.y,z:p.z,yaw:p.yaw,mv:p.yaw,v:0,vy:0,st:0,i:Math.floor(s),f:0,s,lat:0,lap:-1,ground:true,dr:0,ch:0,boost:0,spin:0,safe:0,shield:0,moon:0,item:null,roll:0,n:0,fall:0,fin:0,place:g+1,lane:rnd(-4,4),lt:rnd(1,3),ut:2,rb:1,sk:rnd(-.012,.012),idle:0,air:0,gp:p.y,tilt:0,trick:0}});K.forEach(find);
}
function start(){T=lay(TRACKS[G.tr]);shots=[];traps=[];boxes=T.boxes.map(b=>({...b,...at(b.s,b.lat)}));mobs=T.foes.map(m=>({...m}));grid();Object.assign(G,{phase:'count',t:0,ct:3.600,end:0,order:[]})}
const speedUp=(k,t)=>{k.boost=Math.max(k.boost,t);ev('boost',k)};
function knock(k,why,by){if(k.safe>0||k.moon>0||k.fall)return false;if(k.shield>0){k.shield=0;k.safe=.800;ev('pop',k);return false}k.spin=1.050;k.safe=k.hu>=0?4:3;k.dr=0;k.ch=0;k.boost=0;k.vy=Math.max(k.vy,4.500);k.ground=false;k.why=why;ev(why,k,by);return true}
const wake=k=>{const s=T.S[k.i],i=s.after??k.i,p=at(i,0);Object.assign(k,{x:p.x,y:p.y+5,z:p.z,yaw:p.yaw,mv:p.yaw,v:6,vy:0,fall:0,spin:0,safe:2,dr:0,ch:0,boost:0,ground:false,gp:p.y});if(s.after!==undefined&&i<k.i)k.lap++;k.i=i;find(k);ev('wake',k)};
function use(k){
  if(!k.item||k.spin>0||k.fall||k.roll>0)return;const it=k.item,me=pos(k);if(--k.n<=0)k.item=null;ev('use',k,it);
  if(it==='pillow')shots.push({k:it,own:k,s:k.s+2,lat:k.lat,v:Math.max(k.v,14)+25,t:0});
  else if(it==='blanket'){const p=at(k.s-2.500,k.lat);traps.push({own:k,s:k.s-2.500,lat:k.lat,t:0,...p})}
  else if(it==='alarm'){let q=null;for(const o of K)if(o!==k&&!o.fin&&pos(o)>me&&(!q||pos(o)<pos(q)))q=o;shots.push({k:it,own:k,to:q,s:k.s+2,lat:k.lat,v:46,t:0})}
  else if(it==='coffee')speedUp(k,1.700);else if(it==='lamp')k.shield=8;else if(it==='moon'){k.moon=4.200;k.safe=0;k.spin=0}
}
const draw3=k=>{const r=(k.place-1)/5,t=Math.random();return r<.150?(t<.45?'blanket':t<.7?'lamp':t<.9?'pillow':'coffee'):r<.550?(t<.34?'pillow':t<.52?'alarm':t<.72?'coffee':t<.86?'lamp':'blanket'):(t<.24?'pillow':t<.48?'alarm':t<.72?'coffee':t<.80?'lamp':'moon')};
function brain(k,dt){
  const q=k.in,n=T.n,look=5+k.v*.400;let c=0;for(let j=2;j<22;j+=2)c+=T.S[(k.i+j)%n].k;c/=10;
  k.lt-=dt;if(k.lt<0){k.lt=rnd(1.5,4);k.lane=rnd(-.5,.5)*T.hw}let lat=clamp(k.lane*.6-c*150,-T.hw*.62,T.hw*.62);
  if(!k.item&&k.roll<=0){let b=null;for(const o of boxes)if(o.off<=0){const d=near(o.s,k.s)*T.ds;if(d>4&&d<45){const e=Math.abs(o.lat-k.lat)+d*.02;if(!b||e<b.e)b={e,l:o.lat}}}if(b)lat=b.l}
  for(const o of[...traps,...mobs]){const d=near(o.s,k.s)*T.ds;if(d>1&&d<26&&Math.abs(lat-o.lat)<3.2)lat=clamp(o.lat+(lat>=o.lat?3.8:-3.8),-T.hw+2,T.hw-2)}
  if(T.S[(k.i+12)%n].ramp||k.sec.ramp||k.sec.gap)lat*=.4;
  const p=at(k.s+look/T.ds,lat),e=ang(Math.atan2(p.x-k.x,p.z-k.z)-mix(k.yaw,k.yaw+ang(k.mv-k.yaw),.5));q.st=clamp(-e*2.600,-1,1);q.gas=1;q.br=Math.abs(e)>1.100&&k.v>13?1:0;
  q.dr=k.dr?(k.dr*-c>.006&&k.ch<2.4?1:0):Math.abs(c)>.0270&&k.v>17&&Math.abs(q.st)>.35&&Math.sign(q.st)===-Math.sign(c)?1:0;
  k.ut-=dt;if(k.item&&k.roll<=0&&k.ut<0){const me=pos(k),a=K.some(o=>o!==k&&pos(o)-me>3&&(pos(o)-me)*T.ds<34&&Math.abs(o.lat-k.lat)<2.6),b=K.some(o=>o!==k&&me-pos(o)>2&&(me-pos(o))*T.ds<22),it=k.item;if(it==='pillow'?a:it==='blanket'?b:it==='coffee'?Math.abs(c)<.012:true){use(k);k.ut=rnd(.8,2.6)}else k.ut=.25}
  /* соперники держатся рядом с игроками, но не волшебно */
  const H=K.filter(o=>o.hu>=0&&!o.fin);if(H.length){const d=(pos(k)-Math.max(...H.map(pos)))*T.ds;k.rb=[.860,.915,.985][G.lvl]+k.sk+clamp(-d/450,-.100,.050)}
}
function move(k,dt){
  const q=k.in,W=k.W;k.safe-=dt;k.shield-=dt;k.moon-=dt;k.boost-=dt;if(k.roll>0){k.roll-=dt;if(k.roll<=0){k.item=draw3(k);k.n=k.item==='pillow'?3:1;k.ut=rnd(.5,3)*[2.2,1.5,1][G.lvl];ev('got',k)}}
  if(k.fall){k.fall+=dt;k.vy-=26*dt;k.y+=k.vy*dt;k.x+=Math.sin(k.mv)*k.v*dt;k.z+=Math.cos(k.mv)*k.v*dt;if(k.fall>1.150)wake(k);return}
  if(k.hu>=0&&!k.fin&&k.moon<=0)q.st=(q.r?1:0)-(q.l?1:0);else brain(k,dt);
  if(q.it&&!k.wi&&k.hu>=0&&!k.fin)use(k);k.wi=q.it;
  const go=G.phase!=='count',spin=k.spin>0,top=27*W.sp*(k.hu>=0&&!k.fin?1:k.rb)*(k.moon>0?1.480:k.boost>0?1.360:1)*(k.fin?.8:1);
  k.st+=((spin?0:q.st)-k.st)*Math.min(1,dt*9);
  if(!go){k.rev=(k.auto?q.dr:q.gas)?(k.rev||0)+dt:0;k.v=0}
  else if(spin){k.spin-=dt;k.v*=Math.exp(-1.700*dt)}
  else{if(q.br)k.v=Math.max(-7,k.v-34*dt);else if(q.gas||k.boost>0||k.moon>0){if(k.v<top)k.v=Math.min(top,k.v+(5+(top-Math.max(0,k.v))*.72)*W.ac*(k.boost>0||k.moon>0?2.600:1)*dt)}else k.v*=Math.exp(-.8*dt);if(k.v>top)k.v+=(top-k.v)*1.500*dt}
  /* занос: держишь направление, копишь рывок */
  if(!k.dr&&q.dr&&Math.abs(k.st)>.220&&k.v>11&&k.ground&&!spin){k.dr=Math.sign(k.st);k.ch=0;k.vy=3;k.ground=false;ev('hop',k)}
  if(k.dr){k.ch+=dt*(.750+.550*Math.max(0,k.st*k.dr));const lv=k.ch>2.6?3:k.ch>1.6?2:k.ch>.75?1:0;if(lv!==k.lv){k.lv=lv;if(lv)ev('charge',k)}if(!q.dr||k.v<9||spin){k.dr=0;if(lv&&!spin)speedUp(k,[0,.600,1.150,1.800][lv]);k.lv=0}}
  const S=clamp(k.v/9,-1,1),w=k.dr?k.dr*(1.180+.780*k.dr*k.st)*W.ha:k.st*(1.620-.012*k.v)*W.ha;
  k.yaw-=w*S*dt*(k.ground?1:.550);k.mv+=ang(k.yaw-k.mv)*Math.min(1,dt*(k.dr?3.600:k.ground?10:2.200));
  if(k.hu>=0&&(G.lvl===0||k.auto)){const p=at(k.s+7,0);k.yaw+=ang(p.yaw-k.yaw)*dt*(G.lvl===0?.9:.35)}
  k.x+=Math.sin(k.mv)*k.v*dt;k.z+=Math.cos(k.mv)*k.v*dt;find(k);
  const s=k.sec,lim=s.hw-1.150;
  if(s.wall&&Math.abs(k.lat)>lim){const e=k.lat-Math.sign(k.lat)*lim,rx=s.rx,rz=s.rz,out=(Math.sin(k.mv)*rx+Math.cos(k.mv)*rz)*k.v*Math.sign(k.lat);k.x-=rx*e;k.z-=rz*e;if(out>0){const h=out/Math.max(6,Math.abs(k.v));k.v*=1-h*.420;if(out>5)ev('wall',k);k.mv+=ang(s.yaw-k.mv)*Math.min(1,.300+h);k.yaw+=ang(s.yaw+(Math.cos(k.yaw-s.yaw)<0?PI:0)-k.yaw)*Math.min(1,dt*5+h*.140)}find(k)}
  /* высота */
  const p=at(k.s,k.lat),floor=!k.sec.gap&&Math.abs(k.lat)<k.sec.hw+.250,g=p.y;k.bank=p.bank;k.slope=p.slope;k.vy-=26*dt;k.y+=k.vy*dt;
  if(k.moon>0){const y=g+1.500;k.y+=(y-k.y)*Math.min(1,dt*7);k.vy=0;k.ground=false;k.air=0}
  else if(floor&&(k.y<=g||k.ground&&k.y-g<.450)&&k.y>g-3){if(!k.ground){if(k.air>.350){ev('land',k);if(k.trick&&k.air>.5)speedUp(k,.7)}k.trick=0}const vy=clamp(k.slope*k.v*Math.cos(k.mv-k.sec.yaw),-16,16);k.y=g;k.vy=vy;k.ground=true;k.air=0}
  else{if(k.ground&&k.sec.gap){ev('jump',k);k.trick=1}k.ground=false;k.air+=dt;if(k.y<g-(floor?3.2:7)){k.fall=.010;k.vy=Math.min(k.vy,-4);ev('fall',k)}}
  /* застрял */
  if(go&&!k.fin&&(Math.abs(k.v)<2.5&&k.hu<0||Math.cos(k.yaw-k.sec.yaw)<-.3)){k.idle+=dt;if(k.idle>(k.hu<0?1.6:2.6)){k.idle=0;wake(k)}}else k.idle=0;
}
function step(dt){
  G.t+=dt;if(G.phase==='count'){const a=Math.ceil(G.ct);G.ct-=dt;const b=Math.ceil(G.ct);if(a!==b&&b<=3&&b>0)ev('tick',null,b);if(G.ct<=0){G.phase='race';G.t=0;ev('go');for(const k of K){if(k.rev>.250&&k.rev<1.300)speedUp(k,1.100);if(k.hu<0&&Math.random()<.35)speedUp(k,.7)}}}
  for(const k of K)move(k,dt);
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const a=K[i],b=K[j];if(a.fall||b.fall||Math.abs(a.y-b.y)>1.900)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz)||.01;if(d<2.350){if(a.moon>0!==b.moon>0){knock(a.moon>0?b:a,'bump',a.moon>0?a:b);continue}const e=(2.350-d)/d,m=b.W.w/(a.W.w+b.W.w);a.x-=dx*e*m;a.z-=dz*e*m;b.x+=dx*e*(1-m);b.z+=dz*e*(1-m);const rv=a.v-b.v;if(Math.abs(rv)>7&&!(a.bt>G.t)){a.bt=G.t+.4;ev('bump',Math.abs(a.v)>Math.abs(b.v)?a:b)}a.v-=rv*.040;b.v+=rv*.040}}
  for(const b of boxes){if(b.off>0){b.off-=dt;continue}for(const k of K)if(Math.abs(near(b.s,k.s))*T.ds<1.900&&Math.abs(b.lat-k.lat)<1.950&&k.y-b.y<3){b.off=3.500;ev('box',k,b);if(!k.item&&k.roll<=0&&!k.fin)k.roll=.850;break}}
  for(const j of T.jets)for(const k of K)if(k.ground&&Math.abs(near(j.s,k.s))*T.ds<3&&Math.abs(j.lat-k.lat)<2.5&&k.boost<.6)speedUp(k,1);
  for(const m of mobs){const w=T.S[m.s].hw,t=((G.t*(T.mob==='fruit'?.17:.13)+m.p)%1+1)%1;m.u=t;if(T.mob==='jelly'){m.lat=Math.sin(t*TAU)*w*.6;m.h=1.1+Math.sin(t*TAU*2)*.5}else{const e=t<.5?t*2:2-t*2;m.lat=(e*2-1)*(w-1.6);m.dir=t<.5?1:-1;m.h=T.mob==='sheep'?Math.abs(Math.sin(t*TAU*4))*2.500:0}for(const k of K)if(Math.abs(near(m.s,k.s))*T.ds<2.200&&Math.abs(m.lat-k.lat)<1.900&&Math.abs(k.y-T.S[m.s].y-m.h)<1.900&&knock(k,'mob',m))m.hit=G.t}
  for(const q of traps){q.t+=dt;for(const k of K)if((q.t>.6||k!==q.own)&&k.y-q.y<1.200&&Math.abs(near(q.s,k.s))*T.ds<1.900&&Math.abs(q.lat-k.lat)<1.900&&k.safe<=0&&!k.fall){q.end=1;knock(k,'trap',q.own);break}if(q.t>40)q.end=1}traps=traps.filter(q=>!q.end);
  for(const q of shots){q.t+=dt;q.s+=q.v/T.ds*dt;if(q.s>=T.n)q.s-=T.n;const S=T.S[q.s|0],lim=S.hw-1;
    if(q.k==='pillow'){let o=null,b=30;for(const k of K){const d=near(k.s,q.s)*T.ds;if(k!==q.own&&d>0&&d<b&&Math.abs(k.lat-q.lat)<4.500){b=d;o=k}}if(o)q.lat+=clamp(o.lat-q.lat,-5*dt,5*dt)}else if(q.to){if(q.to.fin)q.to=null;else q.lat+=clamp(q.to.lat-q.lat,-16*dt,16*dt)}
    q.lat=clamp(q.lat,-lim,lim);Object.assign(q,at(q.s,q.lat));
    for(const k of K)if((k!==q.own||q.t>1.5)&&!k.fall&&Math.abs(near(k.s,q.s))*T.ds<2.300&&Math.abs(k.lat-q.lat)<2.100&&Math.abs(k.y-q.y)<3.200){if(q.k==='pillow'){q.end=1;knock(k,'hit',q.own);ev('feather',k)}else if(!q.to||k===q.to){q.end=1;ev('ring',k);for(const o of K)if(o!==q.own&&hyp(o.x-k.x,o.z-k.z)<7)knock(o,'hit',q.own)}break}
    if(q.t>(q.k==='pillow'?2.400:9))q.end=1}shots=shots.filter(q=>!q.end);
  const R=[...K].sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:pos(b)-pos(a));R.forEach((k,i)=>k.place=i+1);
  if(G.phase==='race'){for(const k of K)if(!k.fin&&k.lap>=G.laps){k.fin=G.t;ev('finish',k)}const H=K.filter(k=>k.hu>=0);if(H.some(k=>k.fin)){if(!G.end)G.end=G.t;if(H.every(k=>k.fin)||G.t-G.end>30){for(const k of R)if(!k.fin){const left=(G.laps*T.n-pos(k))*T.ds;k.est=G.t+Math.max(.3,left/24)}G.phase='done';G.order=[...K].sort((a,b)=>(a.fin||a.est)-(b.fin||b.est));ev('done')}}}
}
const ev=(e,k,x)=>{if(G.mode==='play')show3d.ev(e,k,x)};

/* ================= Лепка моделей ================= */
const col=c=>new THREE.Color(c).convertSRGBToLinear();
let GEO,MAT;
function kit(){
  if(GEO)return;const n=g=>{const q=g.toNonIndexed();q.deleteAttribute('uv');return q};
  /* мягкий кубик: сверхэллипсоид, от подушки до бруска */
  const soft=(e,a=16,b=12)=>{const g=new THREE.SphereGeometry(1,a,b),p=g.attributes.position,m=g.attributes.normal,f=(v,q)=>Math.sign(v)*Math.abs(v)**q;for(let i=0;i<p.count;i++){const th=Math.asin(clamp(p.getY(i),-1,1)),r=Math.cos(th),x=r>1e-6?p.getX(i)/r:0,z=r>1e-6?p.getZ(i)/r:0,cr=f(r,e);p.setXYZ(i,cr*f(x,e)*.5,f(Math.sin(th),e)*.5,cr*f(z,e)*.5);const h=2-e,nx=f(r,h)*f(x,h),ny=f(Math.sin(th),h),nz=f(r,h)*f(z,h),l=hyp(nx,ny,nz)||1;m.setXYZ(i,nx/l,ny/l,nz/l)}return n(g)};
  GEO={box:n(new THREE.BoxGeometry(1,1,1)),ball:n(new THREE.SphereGeometry(.5,14,10)),lo:n(new THREE.SphereGeometry(.5,9,7)),cyl:n(new THREE.CylinderGeometry(.5,.5,1,18)),cone:n(new THREE.ConeGeometry(.5,1,16)),tor:n(new THREE.TorusGeometry(.5,.12,8,22)),thin:n(new THREE.TorusGeometry(.5,.05,6,24)),half:n(new THREE.TorusGeometry(.5,.1,7,14,PI)),puff:soft(.55),puff0:soft(.55,10,7),brick0:soft(.24,12,8),brick:soft(.24),cup:n(new THREE.CylinderGeometry(.5,.36,1,20,1,true)),drop:n(new THREE.LatheGeometry([[0,-.5],[.3,-.46],[.48,-.25],[.46,0],[.28,.28],[.1,.45],[0,.5]].map(p=>new THREE.Vector2(...p)),14))};
  MAT={lam:new THREE.MeshLambertMaterial({vertexColors:true}),two:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),glow:new THREE.MeshBasicMaterial({vertexColors:true}),sky:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})};
}
const M4=()=>new THREE.Matrix4();
class Bag{
  constructor(){this.p=[];this.n=[];this.c=[];this.m=M4()}
  at(x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0){this.m.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(s,s,s));return this}
  add(g,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0){
    const m=M4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)).premultiply(this.m),nm=new THREE.Matrix3().getNormalMatrix(m),q=GEO[g].attributes,k=col(c),v=new THREE.Vector3();
    for(let i=0;i<q.position.count;i++){v.fromBufferAttribute(q.position,i);const sh=.86+.28*(v.y+.5)*.5;v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(q.normal,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(k.r*sh,k.g*sh,k.b*sh)}return this}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}
  mesh(m='lam'){return new THREE.Mesh(this.geo(),MAT[m])}
}
/* лицо, общее для всех: глаза, веки, рот */
const eyes=(b,y,z,d,s,c='#1b1430',lid)=>{for(const e of[-1,1]){b.add('ball','#ffffff',e*d,y,z,s,s*1.150,s*.35);b.add('ball',c,e*d*.92,y-.01,z+s*.13,s*.5,s*.62,s*.2);b.add('ball','#ffffff',e*d*.92+s*.1,y+s*.14,z+s*.22,s*.16,s*.16,s*.1);if(lid)b.add('ball',lid,e*d,y+s*.34,z+s*.03,s*1.120,s*.6,s*.42)}};
const cap=(b,x,y,z,c,c2,s=1)=>{b.add('ball',c,x,y,z,.78*s,.5*s,.76*s);b.add('tor',c2,x,y-.05*s,z,.76*s,.74*s,1.2*s,PI/2);b.add('cone',c,x,y+.3*s,z-.16*s,.5*s,.6*s,.5*s,-.7);b.add('cone',c,x,y+.42*s,z-.46*s,.28*s,.5*s,.28*s,-1.9);b.add('ball',c2,x,y+.3*s,z-.76*s,.2*s)};
/* каждый гонщик: тело и кровать в одной сетке, голова отдельно */
const RIDE={
 r(b,h,W){b.add('brick','#8d5c28',0,.5,0,2,.26,3.1);for(const x of[-.8,.8])for(const z of[-1.2,1.2]){for(let i=0;i<4;i++)b.add('thin','#c9d0dc',x,.12+i*.09,z,.34,.34,.6,PI/2);b.add('ball','#59627a',x,.06,z,.24)}
   b.add('brick','#a86a30',0,1.05,-1.55,2.1,1.35,.2);for(const x of[-.95,.95]){b.add('cyl','#a86a30',x,1,-1.55,.2,1.7,.2);b.add('ball','#ffd02e',x,1.92,-1.55,.32);b.add('cyl','#a86a30',x,.75,1.55,.18,.8,.18);b.add('ball','#ffd02e',x,1.2,1.55,.27)}b.add('brick','#a86a30',0,.75,1.55,2,.5,.16);
   b.add('puff','#fff8ea',0,.8,0,1.86,.42,2.95);b.add('puff',W.c,0,.93,.62,1.94,.34,1.7);b.add('puff','#ffffff',0,1.12,-1.12,1.3,.36,.66);for(const x of[-.55,0,.55])b.add('box','#ffb09f',x,1.095,.62,.1,.03,1.5);block(b,h,W,'#eab58c','#27408f');h.add('brick','#ffcf3f',0,.36,-.02,.8,.22,.8).add('brick','#ffcf3f',.16,.27,.34,.44,.16,.2);cap(h,0,.46,0,'#ff4f3a','#ffffff',.98)},
 o(b,h,W){for(const x of[-.92,.92])for(const z of[-1.45,1.45])b.add('cyl','#e9edf5',x,1.25,z,.15,2.5,.15).add('ball','#ffd02e',x,2.52,z,.24);for(const y of[.42,2.05]){b.add('brick','#e9edf5',0,y,0,1.9,.16,3);b.add('puff',y<1?'#fff8ea':'#ffe08a',0,y+.2,0,1.72,.32,2.8)}b.add('puff',W.c,0,.72,.7,1.8,.26,1.4);b.add('puff','#ffffff',0,2.4,-1,1.1,.28,.55);b.add('puff',W.c,0,2.32,.55,1.78,.24,1.7);for(let i=0;i<4;i++)b.add('cyl','#c9d0dc',1.02,.7+i*.42,.9,.07,.62,.07,PI/2);for(const z of[.6,1.2])b.add('cyl','#c9d0dc',1.02,1.3,z,.08,2,.08);for(const x of[-.92,.92])for(const z of[-1.45,1.45])b.add('ball','#59627a',x,.12,z,.28);
   b.m.multiply(M4().makeTranslation(0,-.12,.1));block(b,h,W,'#d79a6b','#3c2c68');h.add('brick','#2a1a14',0,.36,-.02,.82,.24,.82);for(const x of[-.44,.44])h.add('cyl','#ff4fa3',x,.06,0,.34,.14,.34,0,0,PI/2);h.add('half','#ff4fa3',0,.1,0,.98,1.1,1);cap(h,0,.48,0,'#12aeb4','#ffe08a',.96)},
 h(b,h,W){b.add('puff','#7a5230',0,.55,0,2.5,.7,2.5);b.add('puff','#8f6238',0,1.25,-1.15,2.5,1.5,.75);for(const x of[-1.15,1.15]){b.add('puff','#6a4526',x,.95,.05,.6,.85,2.3);b.add('cyl','#c98f4c',x,.98,1.15,.38,.1,.38,PI/2)}for(const x of[-.52,.52])b.add('puff','#a87444',x,.98,.2,1.05,.4,1.7);b.add('box','#5a8f6a',.55,1.2,.75,.8,.05,.9,0,.2).add('box','#e8d08a',.55,1.23,.75,.55,.04,.6,0,.2);for(const x of[-.95,.95])for(const z of[-1,1])b.add('ball','#3a2a1c',x,.14,z,.3);
   b.add('puff','#e8a04c',0,1.85,-.2,1.5,1.5,1.2);for(let i=0;i<3;i++)b.add('box','#fff1d6',0,1.5+i*.3,-.18,1.36-.1*Math.abs(i-1),.08,1.14);for(const x of[-.78,.78])b.add('puff','#e8a04c',x,1.75,.35,.44,.46,1.1,.25,-x*.4).add('ball','#f2b98a',x*.62,1.58,.9,.36);b.add('puff','#4a5a8c',-.4,1.25,.75,.5,.5,1.1).add('puff','#4a5a8c',.4,1.25,.75,.5,.5,1.1);
   h.add('puff','#f2b98a',0,.1,0,1.1,1,1);h.add('ball','#e8906a',0,.02,.54,.34,.3,.3);h.add('puff','#6a4526',-.22,-.13,.5,.46,.2,.2,0,0,.3).add('puff','#6a4526',.22,-.13,.5,.46,.2,.2,0,0,-.3);eyes(h,.2,.43,.23,.24,'#1b1430','#d99a6c');h.add('brick','#6a4526',-.23,.4,.46,.3,.08,.1,0,0,.2).add('brick','#6a4526',.23,.4,.46,.3,.08,.1,0,0,-.2);for(const x of[-.55,.55])h.add('ball','#f2b98a',x,.08,0,.24);cap(h,0,.5,0,'#5a8f6a','#e8d08a',1.260)},
 z(b,h,W){b.add('puff','#ff8fb1',0,.42,0,2.35,.6,2.7);b.add('tor','#ff6f9a',0,.7,0,2.35,2.75,3,PI/2);b.add('puff','#fff1d6',0,.68,0,1.7,.4,2);b.add('puff','#ffc4d6',0,.95,-1.15,1.7,.8,.5);for(const x of[-.35,.35])b.add('ball','#fff1d6',x*2,1.45,-1.15,.34);for(const x of[-.8,.8])for(const z of[-.9,.9])b.add('ball','#8a5a7a',x,.12,z,.26);b.add('ball','#7fd8be',.75,.98,.95,.36).add('thin','#ffffff',.75,.98,.95,.37,.37,.6,.5);
   b.add('puff','#8d93a8',0,1.2,-.15,.95,1,1.1);b.add('puff','#ffffff',0,1.2,.32,.6,.75,.3);for(const x of[-.34,.34])b.add('puff','#8d93a8',x,1,.55,.28,.3,.75).add('ball','#ffffff',x,.96,.95,.28);for(let i=0;i<7;i++)b.add('ball',i%2?'#5e647a':'#8d93a8',Math.sin(i*.6)*.35,1.1+i*.14,-.75-i*.1,.3-i*.012);
   h.add('puff','#8d93a8',0,.12,0,1.05,.88,.9);h.add('ball','#ffffff',-.14,-.04,.42,.34,.27,.24).add('ball','#ffffff',.14,-.04,.42,.34,.27,.24).add('ball','#ff6f9a',0,.06,.54,.12,.09,.09);eyes(h,.2,.4,.25,.27,'#2f7a4e','#7a8096');for(const x of[-1,1]){h.add('cone','#8d93a8',x*.34,.62,0,.34,.42,.2,0,0,-x*.25).add('cone','#ffb0c8',x*.34,.6,.06,.2,.28,.12,0,0,-x*.25);for(const y of[-.05,.03])h.add('box','#ffffff',x*.5,y,.42,.42,.015,.015,0,0,x*y*4)}for(const x of[-.2,0,.2])h.add('box','#5e647a',x,.5,.18,.07,.05,.4)},
 b(b,h,W){for(const x of[-.8,.8]){b.add('half','#6a4526',x,1.95,0,3.6,3.6,1.2,0,PI/2,PI);for(const z of[-.75,.75])b.add('cyl','#8d5c28',x,.75,z,.13,1.1,.13)}b.add('brick','#8d5c28',0,.95,0,1.8,.16,1.8);b.add('puff','#c9f0d8',0,1.12,.05,1.6,.3,1.6);b.add('brick','#8d5c28',0,2.35,-.85,1.8,.2,.16,-.15);for(let i=-2;i<=2;i++)b.add('cyl','#a86a30',i*.36,1.75,-.8,.1,1.4,.1,-.12);for(const x of[-.85,.85])b.add('brick','#a86a30',x,1.5,.05,.18,.12,1.7);
   b.add('puff','#8a5cd0',0,1.6,-.15,1.15,1.15,.95);b.add('puff','#7a4cc0',0,1.25,.4,1.3,.55,1.2);b.add('puff','#f4d8f0',0,2.02,-.12,1.3,.4,1.05);for(const x of[-.6,.6])b.add('puff','#8a5cd0',x,1.65,.25,.32,.34,.85,.2,-x*.5).add('ball','#eec0a0',x*.6,1.5,.68,.26);b.add('ball','#ff8fb1',.55,1.45,.95,.5).add('thin','#ffffff',.55,1.45,.95,.51,.51,.6,.4).add('thin','#ffffff',.55,1.45,.95,.51,.51,.6,1.7);for(const s of[-1,1])b.add('cyl','#e9edf5',.55+s*.12,1.75,.95,.05,.75,.05,0,0,s*.45);
   h.add('puff','#eec0a0',0,.1,0,.88,.9,.84);h.add('ball','#e9e6f0',0,.32,-.12,1,.72,.9).add('ball','#e9e6f0',0,.72,-.22,.46);eyes(h,.12,.36,.19,.2);for(const x of[-.2,.2])h.add('thin','#ffd02e',x,.12,.46,.36);h.add('box','#ffd02e',0,.13,.47,.08,.03,.03);h.add('ball','#e0a080',0,0,.45,.15);h.add('half','#b8506a',0,-.13,.4,.24,.2,.5,0,0,PI)},
 k(b,h,W){b.add('brick','#5a3f86',0,.62,0,2,.85,2.7);b.add('brick','#3f2b66',0,.95,-1.2,2.05,1.5,.4,-.3);for(const z of[-.8,.8])b.add('brick','#ffd02e',0,.64,z,2.06,.9,.18);b.add('brick','#ffd02e',0,.75,1.36,.4,.46,.12).add('ball','#1b1430',0,.77,1.42,.14);b.add('puff','#8cf5a8',0,1.08,.1,1.7,.4,2.2);for(const x of[-.85,.85])for(const z of[-1,1])b.add('ball','#2a1d48',x,.14,z,.3);for(const[x,z]of[[-.7,1],[.75,.6],[-.75,-.2]])b.add('ball','#ffffff',x,1.3,z,.24).add('ball','#1b1430',x,1.34,z+.09,.12);
   b.add('puff','#3f4aa8',0,1.6,-.1,1.2,1.2,1);b.add('puff','#7f8cf0',0,1.5,.32,.75,.75,.35);for(const x of[-.66,.66])b.add('puff','#3f4aa8',x,1.55,.35,.32,.34,.9,.1,-x*.5).add('ball','#8cf5a8',x*.62,1.5,.8,.3);
   h.add('puff','#3f4aa8',0,.12,0,1.15,1,.98);h.add('ball','#ffffff',0,.24,.38,.5,.54,.3).add('ball','#ff9a2e',0,.23,.5,.28,.3,.14).add('ball','#1b1430',0,.23,.56,.15,.2,.08);h.add('brick','#1b1430',0,-.16,.45,.62,.15,.1);for(let i=0;i<4;i++)h.add('cone','#ffffff',-.21+i*.14,-.13,.5,.1,.13,.06,PI);for(const x of[-1,1])h.add('cone','#ffd02e',x*.36,.68,0,.22,.46,.22,0,0,-x*.35);for(let i=0;i<5;i++)h.add('cone','#7f8cf0',0,.62-i*.16,-.2-i*.07,.18,.3,.18,-.7-i*.25)}
};
function block(b,h,W,skin,legs){b.add('brick',W.c,0,1.62,-.2,.82,.86,.5);for(const x of[-.26,.26])b.add('brick',legs,x,1.2,.28,.36,.34,.95).add('brick','#ffffff',x,1.24,.82,.34,.4,.26);for(const x of[-.54,.54])b.add('brick',W.c,x,1.72,.16,.26,.28,.8,.15,-x*.35).add('brick',skin,x*.72,1.64,.6,.24,.24,.26);b.add('cyl','#c9d0dc',0,1.55,.72,.07,.95,.07,0,0,PI/2);b.add('cyl','#c9d0dc',0,1.15,.9,.07,.85,.07,-.4);
  h.add('brick',skin,0,.06,0,.78,.74,.74);for(const x of[-.18,.18])h.add('brick','#1b1430',x,.1,.37,.11,.17,.04).add('box','#ffffff',x+.02,.14,.395,.04,.05,.01);h.add('half','#8c1f2c',0,-.1,.365,.24,.2,.4,0,0,PI)}
const HEADY=[2.42,2.32,2.95,2.02,2.62,2.55],HEADZ=[-.2,-.1,-.15,.05,-.1,-.05];
function kart(w){const W=WHO[w],b=new Bag(),h=new Bag(),g=new THREE.Group(),tip=new THREE.Group();b.at();h.at();RIDE[W.id](b,h,W);const body=b.mesh(),head=h.mesh();head.position.set(0,HEADY[w],HEADZ[w]);tip.add(body,head);g.add(tip);
  /* одеяло-хвост развевается сзади */
  const f=new THREE.PlaneGeometry(1.500,2.300,4,7).toNonIndexed(),c=col(W.c),c2=col(W.c2),q=[];for(let i=0;i<f.attributes.position.count;i++){const v=f.attributes.uv.getY((i/3|0)*3),e=(v*7|0)%2?c:c2;q.push(e.r,e.g,e.b)}f.setAttribute('color',new THREE.Float32BufferAttribute(q,3));f.userData=f.attributes.position.array.slice();const tail=new THREE.Mesh(f,MAT.two);tail.position.set(0,.95,W.id==='b'?-1:-1.5);tip.add(tail);
  return{g,tip,head,tail,w}}
const flap=(m,t,v)=>{const p=m.tail.geometry.attributes.position,o=m.tail.geometry.userData,k=clamp(v/27,0,1.4);for(let i=0;i<p.count;i++){const x=o[i*3],d=1.150-o[i*3+1],a=Math.sin(t*(7+k*6)-d*2.6+x*.8)*.120*d*(.5+k);p.setXYZ(i,x*(1+d*.08),-d*(.62-k*.42)+a,-d*(.35+k*.55))}p.needsUpdate=true;m.tail.geometry.computeVertexNormals()};

/* ================= Рисованные текстуры ================= */
const tex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const ROAD=[
 (g,w)=>{const P=['#f58fb0','#f7c65c','#79cdb4','#84adf0','#b996ee','#f6e6c8'],R=seeded(21),q=w/4;for(let y=0;y<4;y++)for(let x=0;x<4;x++){const a=P[(x*2+y*3+(x*y)%2)%6];g.fillStyle=a;g.fillRect(x*q,y*q,q,q);g.fillStyle=g.strokeStyle='rgba(255,255,255,.42)';const m=(x+y*3)%4;if(m===0)for(let i=0;i<9;i++){g.beginPath();g.arc(x*q+(i%3+.5)*q/3,y*q+((i/3|0)+.5)*q/3,q*.065,0,7);g.fill()}else if(m===1)for(let i=0;i<5;i++)g.fillRect(x*q+i*q/5,y*q,q*.07,q);else if(m===2){for(let i=0;i<4;i++){g.fillRect(x*q+i*q/4+q*.08,y*q,q*.08,q);g.fillRect(x*q,y*q+i*q/4+q*.08,q,q*.08)}}else{g.lineWidth=q*.05;for(let i=-3;i<4;i++){g.save();g.beginPath();g.rect(x*q,y*q,q,q);g.clip();g.beginPath();g.moveTo(x*q+i*q/3,y*q);g.lineTo(x*q+i*q/3+q,y*q+q);g.stroke();g.restore()}}}
   g.setLineDash([q*.09,q*.06]);g.lineWidth=q*.026;g.strokeStyle='#fffaf0';for(let i=0;i<4;i++)for(const e of[.045,-.045]){g.beginPath();g.moveTo((i+e)*q,0);g.lineTo((i+e)*q,w);g.moveTo(0,(i+e)*q);g.lineTo(w,(i+e)*q);g.stroke()}for(let i=0;i<900;i++){g.fillStyle=`rgba(60,20,80,${R()*.05})`;g.fillRect(R()*w,R()*w,3,1)}},
 (g,w)=>{g.fillStyle='#d98f3f';g.fillRect(0,0,w,w);const n=6,q=w/n,R=seeded(4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.fillStyle='#b56c26';g.fillRect(x*q+q*.13,y*q+q*.13,q*.74,q*.74);g.fillStyle='#c47c30';g.fillRect(x*q+q*.2,y*q+q*.24,q*.67,q*.63);g.fillStyle='#f0b664';g.fillRect(x*q,y*q,q,q*.07);g.fillRect(x*q,y*q,q*.07,q)}for(let i=0;i<5;i++){const x=R()*w,y=R()*w;g.fillStyle='rgba(255,236,190,.55)';for(let j=0;j<4;j++){g.beginPath();g.ellipse(x+R()*50-25,y+R()*50-25,16+R()*22,12+R()*14,R()*3,0,7);g.fill()}}},
 (g,w)=>{const a=g.createLinearGradient(0,0,w,0);a.addColorStop(0,'#2a5fc8');a.addColorStop(.5,'#5a3fc0');a.addColorStop(1,'#2a5fc8');g.fillStyle=a;g.fillRect(0,0,w,w);const R=seeded(17),P=[...Array(14)].map(()=>[R()*w,R()*w]);g.strokeStyle='rgba(150,225,255,.55)';g.lineWidth=3;for(let i=0;i<13;i++)if(i%4!==3){g.beginPath();g.moveTo(...P[i]);g.lineTo(...P[i+1]);g.stroke()}for(const[x,y]of P){g.fillStyle='#e8fbff';g.beginPath();for(let i=0;i<8;i++){const r=i%2?5:15,e=i*PI/4;g.lineTo(x+Math.cos(e)*r,y+Math.sin(e)*r)}g.fill()}for(let i=0;i<160;i++){g.fillStyle=`rgba(200,240,255,${R()*.7})`;g.fillRect(R()*w,R()*w,2,2)}g.fillStyle='rgba(120,220,255,.16)';for(let i=0;i<4;i++)g.fillRect(0,i*w/4,w,w/16)}
];
let TX;
const paints=()=>TX=TX||{
 road:ROAD.map(f=>tex(512,512,f,1)),
 jet:tex(128,128,(g,w)=>{g.clearRect(0,0,w,w);g.fillStyle='#ff5fa0';g.fillRect(0,0,w,w);g.fillStyle='#ffe98a';for(const y of[0,64]){g.beginPath();g.moveTo(10,y+44);g.lineTo(64,y+4);g.lineTo(118,y+44);g.lineTo(118,y+64);g.lineTo(64,y+26);g.lineTo(10,y+64);g.fill()}},1),
 flag:tex(256,64,(g)=>{for(let y=0;y<4;y++)for(let x=0;x<16;x++){g.fillStyle=(x+y)%2?'#fff':'#2a1f5e';g.fillRect(x*16,y*16,16,16)}}),
 sign:tex(512,96,(g)=>{g.fillStyle='#2a1f5e';g.fillRect(0,0,512,96);g.fillStyle='#ffe08a';for(let i=0;i<18;i++){g.beginPath();g.arc(14+i*28.5,i%2?10:86,4,0,7);g.fill()}g.font='400 54px "Dela Gothic One",Rubik,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText('Сладких снов!',256,50)}),
 blob:tex(64,64,g=>{const a=g.createRadialGradient(32,32,4,32,32,31);a.addColorStop(0,'rgba(20,8,50,.62)');a.addColorStop(.6,'rgba(20,8,50,.36)');a.addColorStop(1,'rgba(20,8,50,0)');g.fillStyle=a;g.fillRect(0,0,64,64)}),
 soft:tex(64,64,g=>{const a=g.createRadialGradient(32,32,2,32,32,31);a.addColorStop(0,'#fff');a.addColorStop(.5,'rgba(255,255,255,.75)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,64,64)}),
 star:tex(64,64,g=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const r=i%2?12:30,a=i*PI/5-PI/2;g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}g.fill()}),
 zed:tex(64,64,g=>{g.strokeStyle='#fff';g.lineWidth=11;g.lineJoin=g.lineCap='round';g.beginPath();g.moveTo(14,14);g.lineTo(50,14);g.lineTo(14,50);g.lineTo(50,50);g.stroke()}),
 plume:tex(64,64,g=>{g.fillStyle='#fff';g.translate(32,32);g.rotate(.7);g.beginPath();g.ellipse(0,-4,10,24,0,0,7);g.fill();g.strokeStyle='#d8d0e8';g.lineWidth=3;g.beginPath();g.moveTo(0,-24);g.lineTo(0,30);g.stroke()}),
 cloth:tex(256,256,g=>{g.fillStyle='#e9e4f4';g.fillRect(0,0,256,256);g.fillStyle='rgba(210,65,74,.62)';g.fillRect(0,0,128,256);g.fillRect(0,0,256,128);g.fillStyle='rgba(160,30,50,.4)';g.fillRect(0,0,128,128)},1),
 deep:tex(256,256,g=>{g.fillStyle='#101a5c';g.fillRect(0,0,256,256);const R=seeded(6);for(let i=0;i<70;i++){g.fillStyle=`rgba(${R()<.5?'150,220,255':'220,170,255'},${.2+R()*.6})`;g.beginPath();g.arc(R()*256,R()*256,.6+R()*1.8,0,7);g.fill()}g.strokeStyle='rgba(110,170,255,.16)';g.lineWidth=5;for(let i=0;i<7;i++){g.beginPath();for(let x=0;x<=256;x+=8)g.lineTo(x,i*40+Math.sin(x/256*TAU+i)*9);g.stroke()}},1)
};

/* ================= Предметы мира ================= */
const PROP={
 lamp(b){b.add('puff','#ffd0a0',0,.5,0,6,1,6).add('cyl','#c98f4c',0,5,0,.6,9,.6).add('cone','#ff8fb1',0,11,0,9,7,9).add('ball','#fff3c0',0,8,0,3).add('tor','#fff1d6',0,7.7,0,9,9,5,PI/2)},
 clock(b){b.add('cyl','#ff6a4a',0,5,0,9,3,9,PI/2).add('cyl','#fff8ea',0,5,1.3,7.4,.6,7.4,PI/2).add('box','#2a1f5e',0,6.2,1.7,.5,2.8,.2).add('box','#2a1f5e',1,4.6,1.7,2.4,.5,.2,0,0,-.3);for(const x of[-1,1])b.add('ball','#ffd02e',x*3.2,9.3,0,3,2.2,3,0,0,-x*.6).add('cyl','#c9d0dc',x*2.8,.9,0,.7,2.4,.7,0,0,x*.5);b.add('ball','#c9d0dc',0,10.4,0,1.1);for(let i=0;i<12;i++)b.add('box','#ff6a4a',Math.sin(i*PI/6)*3.1,5+Math.cos(i*PI/6)*3.1,1.68,.32,.32,.1)},
 books(b,R){let y=0;for(let i=0;i<4;i++){const c=['#4f8ad0','#f7c65c','#79cdb4','#b996ee'][i],a=R()*.7-.35;b.add('box',c,0,y+.9,0,8-i*.7,1.8,6,0,a).add('box','#fffaf0',.3,y+.9,.15,7.5-i*.7,1.3,5.95,0,a);y+=1.8}},
 blocks(b){[['#ff8fb1',-2.4,2,0,.2],['#7fd8be',2.3,2,.6,-.3],['#ffd166',0,6,.2,.5]].forEach(([c,x,y,z,a])=>{b.add('brick',c,x,y,z,4,4,4,0,a);b.add('ball','#ffffff',x+Math.sin(a)*2,y,z+Math.cos(a)*2,2,2,.3,0,a)})},
 star(b){for(let i=0;i<5;i++){const a=i*TAU/5;b.add('cone','#ffe08a',Math.sin(a)*2.2,4+Math.cos(a)*2.2,0,2.7,4,1.6,0,0,-a)}b.add('ball','#ffe08a',0,4,0,4,4,2);b.add('ball','#2a1f5e',-.6,4.2,.95,.4,.12,.2).add('ball','#2a1f5e',.6,4.2,.95,.4,.12,.2);b.add('cyl','#ffffff',0,14,0,.12,14,.12)},
 isle(b,R){b.add('puff','#fff4f8',0,0,0,18,6,14).add('puff','#ffd9e6',3,2.6,2,8,3,7);sheep(b,-3,4.2,0,1.7,true);b.add('puff',['#84adf0','#f7c65c','#b996ee'][R()*3|0],4,4.6,-1,6,2.4,5,0,.5)},
 mug(b){b.add('cyl','#4f8ad0',0,8,0,15,16,15).add('cyl','#fff8ea',0,12,0,15.3,1.4,15.3).add('cyl','#6a3a1c',0,16.1,0,13.4,.3,13.4).add('tor','#4f8ad0',9,8.5,0,8.5,9.5,9);for(let i=0;i<5;i++)b.add('puff','#ffffff',Math.sin(i*2.3)*3.6,16.9,Math.cos(i*2.3)*3.6,3.6,2,3.6)},
 cakes(b){for(let i=0;i<6;i++)b.add('cyl',i%2?'#e8a850':'#d08a38',Math.sin(i*2)*.6,1.2+i*2,Math.cos(i*2)*.6,18-i*.5,1.8,18-i*.5);b.add('brick','#ffe98a',0,13.6,0,4.6,2,4.6,0,.4);b.add('cyl','#b8621c',0,12.3,0,14,.4,14);for(let i=0;i<7;i++){const a=i*.9;b.add('puff','#b8621c',Math.sin(a)*8,10.8-i%3*1.4,Math.cos(a)*8,1.9,4+i%3*2,1.9)}b.add('cyl','#ffffff',0,.2,0,24,.6,24)},
 pot(b){b.add('ball','#ff8fb1',0,8,0,18,15,18).add('cyl','#ff8fb1',0,1,0,10,2,10).add('ball','#fff1d6',0,15,0,9,3.4,9).add('ball','#ffd02e',0,17.4,0,2.4).add('tor','#ff8fb1',-10,8.5,0,9,9,9).add('cyl','#ff8fb1',10.5,9.5,0,3,10,3,0,0,-.8).add('cyl','#ff8fb1',14.2,13.6,0,3.8,1.4,3.8,0,0,-.8);for(let i=0;i<9;i++)b.add('ball','#ffffff',Math.sin(i*.7)*8.8,8,Math.cos(i*.7)*8.8,2.2,2.2,.8,0,i*.7)},
 cheese(b){for(let i=0;i<9;i++)b.add('box',i%2?'#ffd24a':'#ffc93a',0,4,-8+i*2,17-i*1.8,8,2.02);for(const[x,y,z,s]of[[5,6,-7,3],[-6,8,-3,3.6],[2,8,0,2.6],[-2,8,4,2]])b.add('ball','#d99a1e',x,y,z,s)},
 jar(b){b.add('cyl','#d2304a',0,6,0,12,11,12).add('cyl','#ff9aa8',0,11.9,0,12.2,1,12.2).add('cyl','#fff1d6',0,13.6,0,13,3,13).add('box','#fffaf0',0,6,5.9,7.4,5,.5);b.add('ball','#d2304a',0,6,6.2,3,3.4,.6).add('cone','#4fae54',0,8,6.3,2,1.2,.5)},
 spoon(b){b.add('ball','#dfe5ef',0,1.2,-10,8,2.4,11).add('ball','#9aa3b5',0,1.9,-10,6.4,1.6,9).add('brick','#dfe5ef',0,1.6,6,1.8,.9,24).add('ball','#dfe5ef',0,1.6,18,3.2,1,4)},
 berry(b){b.add('drop','#e8304a',0,4.6,0,9,9,9,PI);for(let i=0;i<20;i++){const a=i*2.4,y=2+i*.32,r=2+Math.sin((y-1)/8*PI)*2.4;b.add('lo','#ffe08a',Math.sin(a)*r,y,Math.cos(a)*r,.5,.8,.5)}for(let i=0;i<6;i++)b.add('cone','#4fae54',Math.sin(i)*1.8,9,Math.cos(i)*1.8,1.4,3.4,.7,Math.cos(i)*1.3,0,-Math.sin(i)*1.3)},
 cookie(b,R){for(let j=0;j<3;j++){const x=R()*2-1,z=R()*2-1;b.add('puff','#d99a4c',x,1.2+j*2,z,14,2.6,14);for(let i=0;i<8;i++)b.add('lo','#5a3018',x+Math.sin(i*2.4)*(1+i*.6),2.4+j*2,z+Math.cos(i*2.4)*(1+i*.6),1.5,1,1.5)}},
 coral(b,R){const c=['#ff7aa8','#ff9a5a','#c98cff','#5ae0c8'][R()*4|0];b.add('puff','#3a4a9a',0,-1,0,15,7,13);for(let i=0;i<9;i++){const a=R()*TAU,r=R()*4.6,h=4+R()*8;b.add('puff',c,Math.sin(a)*r,1+h/2,Math.cos(a)*r,1.6,h,1.6,Math.cos(a)*.35,0,-Math.sin(a)*.35).add('ball','#ffffff',Math.sin(a)*(r+h*.35),1.4+h,Math.cos(a)*(r+h*.35),1.2)}},
 shell(b){for(let i=-4;i<=4;i++)b.add('puff',i%2?'#ffc8b0':'#ff9ab0',Math.sin(i*.34)*4.6,Math.cos(i*.34)*4.8+1,0,2.7,9,2.6,0,0,-i*.34);b.add('ball','#fff8ea',0,1.4,1.8,3.4)},
 bulb(b,R){const c=['#8ff0ff','#d0a0ff','#ffe08a'][R()*3|0];b.add('ball',c,0,6,0,8,7,8).add('tor','#ffffff',0,3.9,0,7.4,7.4,4,PI/2);for(let i=0;i<7;i++)for(let j=0;j<5;j++)b.add('lo',c,Math.sin(i*.9)*2.6+Math.sin(j+i)*.5,2.6-j*1.5,Math.cos(i*.9)*2.6,.7-j*.09,1.3,.7-j*.09)}
};
function sheep(b,x,y,z,s,nap){b.m.multiply(M4().makeTranslation(x,y,z)).multiply(M4().makeScale(s,s,s));const R=seeded(3);b.add('puff','#ffffff',0,.95,0,1.2,1,1.7);for(let i=0;i<16;i++){const a=i*2.4,u=i/16*2-1,r=Math.sqrt(1-u*u);b.add('lo','#fffafc',Math.sin(a)*r*.62,.98+Math.cos(a)*r*.46,u*.82,.52)}b.add('puff','#4a3f6a',0,1.25,.98,.52,.6,.56).add('lo','#ffffff',0,1.6,.9,.5);for(const e of[-1,1]){b.add('ball','#4a3f6a',e*.34,1.3,.9,.34,.14,.2,0,0,-e*.5);if(nap)b.add('box','#ffffff',e*.12,1.28,1.25,.14,.03,.04);else b.add('ball','#ffffff',e*.13,1.32,1.22,.16,.18,.08).add('ball','#1b1430',e*.13,1.32,1.27,.08,.1,.05);for(const q of[-.5,.5])b.add('cyl','#4a3f6a',e*.3,.25,q,.18,.55,.18)}}
const mobMesh=k=>{const b=new Bag();b.at();if(k==='sheep')sheep(b,0,0,0,1.300);else if(k==='fruit'){b.add('ball','#ff8a2e',0,1.350,0,2.700);for(let i=0;i<40;i++){const a=i*2.4,u=i/20-1,r=Math.sqrt(Math.max(0,1-u*u));b.add('lo','#ffb05a',Math.sin(a)*r*1.32,1.35+u*1.32,Math.cos(a)*r*1.32,.13)}b.add('puff','#4fae54',.35,2.85,0,.9,.14,.45,0,0,.4).add('cyl','#6a4526',0,2.8,0,.14,.36,.14)}else{b.at(0,0,0,0,.42);PROP.bulb(b,()=>.1)}return b.mesh(k==='jelly'?'glow':'lam')};
function whale(){const b=new Bag();b.at();b.add('drop','#3f6ad0',0,0,0,12,30,10,PI/2).add('drop','#dff0ff',0,-1.7,1.8,10,24,7.8,PI/2);for(const e of[-1,1])b.add('puff','#3558b4',e*6.6,-1.5,4,7,.9,3.4,0,e*.5,-e*.35).add('puff','#3558b4',e*3.1,.6,-16.5,6,.8,3.2,0,-e*.55).add('ball','#ffffff',e*4.5,.6,8,1.3).add('ball','#101a4c',e*4.95,.6,8.3,.8);const R=seeded(9);for(let i=0;i<34;i++){const z=-9+R()*18,a=R()*2.4-1.2,r=5.4*Math.sqrt(Math.max(.1,1-((z-1)/14)**2));b.add('lo','#fff6c0',Math.sin(a)*r*1.02,Math.cos(a)*r*.86,z,.35+R()*.4)}return b.mesh()}

/* ================= Сборка мира ================= */
let gl,scene,cams=[],wld,men=[],garage,FXM,W0=0,H0=0,PR=0,slow=0,prQ=1;
function world(i){
  if(wld){if(wld.i===i)return;scene.remove(wld.g);wld.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.own)o.material.dispose()})}
  kit();paints();const t=T=lay(TRACKS[i]),g=new THREE.Group(),n=t.n,S=t.S,R=seeded(i*77+5);wld={i,g,spin:[],whales:[],t:0};scene.add(g);scene.fog=new THREE.Fog(col(t.sky[3]).lerp(col(t.sky[4]),.54),t.fog[1],t.fog[2]);
  g.add(new THREE.HemisphereLight(col(t.hemi[0]),col(t.hemi[1]),t.hemi[2]));const L=new THREE.DirectionalLight(col(t.sun[0]),t.sun[1]);L.position.set(...t.sun[2]);g.add(L);
  /* небо */
  const sg=new THREE.SphereGeometry(760,32,20),sp=sg.attributes.position,sc=[],cs=t.sky.map(col);for(let j=0;j<sp.count;j++){const v=clamp(1-(sp.getY(j)/760+.12)/1.05,0,.9999)*4,q=v|0,c=cs[q].clone().lerp(cs[q+1],v-q);sc.push(c.r,c.g,c.b)}sg.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));wld.sky=new THREE.Mesh(sg,MAT.sky);wld.sky.renderOrder=-5;wld.sky.frustumCulled=false;g.add(wld.sky);
  const st=[];for(let j=0;j<420;j++){const a=R()*TAU,u=(i===2?-.5:.12)+R()*(i===2?1.4:.85),r=Math.sqrt(Math.max(0,1-u*u));st.push(Math.sin(a)*r*700,u*700,Math.cos(a)*r*700)}const stg=new THREE.BufferGeometry();stg.setAttribute('position',new THREE.Float32BufferAttribute(st,3));const sm=new THREE.PointsMaterial({color:0xffffff,size:i===2?3.4:2.4,sizeAttenuation:false,map:TX.star,transparent:true,depthWrite:false,fog:false,opacity:i===2?.95:.7});sm.own=1;const pts=new THREE.Points(stg,sm);pts.renderOrder=-4;pts.frustumCulled=false;wld.sky.add(pts);
  /* спящая луна */
  {const b=new Bag();b.at();b.add('ball','#fff0c0',0,0,0,90);for(const e of[-1,1])b.add('half','#c98a5a',e*15,4,40,16,12,14,0,e*.35,PI).add('ball','#ffc0a8',e*25,-9,35,13,9,6);b.add('half','#c98a5a',0,-12,43,12,8,12,0,0,PI);cap(b,0,38,-4,i===1?'#d2414a':'#7a5cf0','#ffffff',86);const m=new THREE.Mesh(b.geo(),new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));m.material.own=1;m.position.set(...[[-330,250,420],[-380,230,-330],[300,240,430]][i]);m.lookAt(0,20,0);m.renderOrder=-3;wld.sky.add(m)}
  /* дорога */
  const p=[],uv=[],no=[],sd=new Bag(),edge=['#fffaf0','#6a3a1c','#8ff0ff'][i],under=['#b080c8','#a8642f','#3a2a90'][i],V=(s,l,d=0)=>{const q=S[(s+n)%n];return[q.x+q.rx*l,q.y+q.ry*l-d,q.z+q.rz*l]},quad=(a,b,c,d,U,N,to)=>{to.p.push(...a,...b,...c,...a,...c,...d);if(U)uv.push(...U[0],...U[1],...U[2],...U[0],...U[2],...U[3]);for(let q=0;q<6;q++)to.n.push(...N)},road={p,n:no};
  const flat=(a,b,c,d,co)=>{const k=col(co),e1=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],e2=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];let N=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=hyp(...N)||1;N=N.map(v=>-v/l);quad(a,b,c,d,null,N,sd);for(let q=0;q<6;q++)sd.c.push(k.r,k.g,k.b)};
  for(let s=0;s<n;s++){const q=S[s];if(q.gap)continue;const h=q.hw,nx=S[(s+1)%n],v0=s*t.ds/17,v1=(s+1)*t.ds/17,N=new THREE.Vector3(-q.rx*q.ry-Math.sin(q.yaw)*(nx.y-q.y)/t.ds,1,-q.rz*q.ry-Math.cos(q.yaw)*(nx.y-q.y)/t.ds).normalize();
    quad(V(s,-h),V(s,h),V(s+1,h),V(s+1,-h),[[0,v0],[1,v0],[1,v1],[0,v1]],[N.x,N.y,N.z],road);
    for(const e of[-1,1]){const a=h*e,b=(h+.55)*e;const A=V(s,a,-.02),B=V(s+1,a,-.02),C=V(s+1,b,.05),D=V(s,b,.05),E=V(s+1,b,1.3),F=V(s,b,1.3);e>0?(flat(A,D,C,B,edge),flat(D,F,E,C,under)):(flat(B,C,D,A,edge),flat(C,E,F,D,under))}
    flat(V(s+1,-h-.55,1.3),V(s+1,h+.55,1.3),V(s,h+.55,1.3),V(s,-h-.55,1.3),under);
    for(const[z,o]of[[s,0],[s+1,1]])if(o?nx.gap:S[(s-1+n)%n].gap){const a=V(z,-h-.55,0),b=V(z,h+.55,0),c=V(z,h+.55,1.3),d=V(z,-h-.55,1.3);flat(a,b,c,d,edge);flat(d,c,b,a,edge)}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(p,3));rg.setAttribute('normal',new THREE.Float32BufferAttribute(no,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const rm=new THREE.MeshLambertMaterial({map:TX.road[i],side:THREE.DoubleSide,emissive:i===2?new THREE.Color(.10,.08,.32):new THREE.Color(0,0,0)});rm.own=1;g.add(new THREE.Mesh(rg,rm),sd.mesh('two'));
  /* бортики */
  const bars=[];let last=[-9,-9];for(let s=0;s<n;s++)if(S[s].wall&&!S[s].gap&&!S[s].ramp)[-1,1].forEach((e,j)=>{if(s-last[j]>=2&&s<n-1){last[j]=s;bars.push([s,e])}});
  const bg=[GEO.puff0,GEO.brick0,GEO.lo][i].clone(),bw=new Float32Array(bg.attributes.position.count*3).fill(1);bg.setAttribute('color',new THREE.BufferAttribute(bw,3));const im=new THREE.InstancedMesh(bg,new THREE.MeshLambertMaterial(i===2?{emissive:new THREE.Color(.05,.10,.22)}:{}),bars.length);im.material.own=1;im.frustumCulled=false;
  const pal=[['#ffffff','#ff9ec0','#a9c4ff'],['#ffffff','#f4ead8','#ffffff'],['#6fe0ff','#ff8fd0','#b49cff']][i].map(col),m4=M4(),Q=new THREE.Quaternion(),Eu=new THREE.Euler(0,0,0,'YXZ');bars.forEach(([s,e],j)=>{const q=S[s],v=V(s,e*(q.hw+.15)),w=i===2?1.5+((s*7)%5)*.13:1;Eu.set(-Math.atan((S[(s+1)%n].y-q.y)/t.ds),q.yaw+(i===1?((s*13)%7-3)*.05:0),i?0:e*.08);m4.compose(new THREE.Vector3(v[0],v[1]+(i===2?.55:.62),v[2]),Q.setFromEuler(Eu),i===0?new THREE.Vector3(1.350,1.250,3.150):i===1?new THREE.Vector3(1.500,1.400,1.900):new THREE.Vector3(w,w,w*1.300));im.setMatrixAt(j,m4);im.setColorAt(j,pal[(s>>1)%3])});g.add(im);
  /* старт, стрелки, полосы на трамплинах */
  const decal=(s0,s1,l,w,map,rep,o={})=>{const dp=[],du=[];for(let s=s0;s<s1;s++){const a=V(s,l-w,-.06),b=V(s,l+w,-.06),c=V(s+1,l+w,-.06),d=V(s+1,l-w,-.06),f=(s-s0)/(s1-s0)*rep,h=(s-s0+1)/(s1-s0)*rep;dp.push(...a,...b,...c,...a,...c,...d);du.push(0,f,1,f,1,h,0,f,1,h,0,h)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(du,2));const m=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,transparent:!!o.op,opacity:o.op||1,polygonOffset:true,polygonOffsetFactor:-2});m.own=1;const h=new THREE.Mesh(q,m);g.add(h);return h};
  decal(0,2,0,t.hw,TX.flag,1);for(const j of t.jets)decal(j.s-2,j.s+2,j.lat,2.200,TX.jet,1.500);for(const[f]of t.gaps){const a=Math.round(f*n);decal(a-7,a,0,t.hw*.8,TX.jet,3,{op:.8})}
  const big={};const chunk=(x,z)=>{const k=Math.round(x/130)+','+Math.round(z/130);return big[k]=big[k]||new Bag()};
  {const a=S[0],b=chunk(a.x,a.z);b.at(a.x,a.y,a.z,a.yaw);const c=['#ff8fb1','#a8642f','#8c6cf0'][i],w=t.hw+1.600;for(const e of[-1,1])b.add('cyl',c,e*w,4.6,0,.9,9.4,.9).add('ball','#ffe08a',e*w,9.7,0,1.9).add('puff','#ffffff',e*w,.4,0,2.4,1.4,2.4);const h=new THREE.Mesh(new THREE.PlaneGeometry(w*2,2.900),new THREE.MeshBasicMaterial({map:TX.sign,side:THREE.DoubleSide}));h.material.own=1;h.position.set(a.x,a.y+8,a.z);h.rotation.y=a.yaw+PI;g.add(h)}
  /* украшения вокруг трассы */
  const kinds=[['lamp','clock','books','blocks','star','isle','isle'],['mug','cakes','pot','cheese','jar','spoon','berry','cookie'],['coral','shell','bulb','coral','bulb']][i],rad={lamp:6,clock:7,books:7,blocks:6,star:5,isle:11,mug:14,cakes:14,pot:18,cheese:12,jar:9,spoon:17,berry:7,cookie:9,coral:10,shell:7,bulb:6},put=[];let xs=S.map(q=>q.x),zs=S.map(q=>q.z),x0=Math.min(...xs)-95,x1=Math.max(...xs)+95,z0=Math.min(...zs)-95,z1=Math.max(...zs)+95;
  const want=[46,34,46][i];for(let c=0,k=0;c<1400&&put.length<want;c++){const x=mix(x0,x1,R()),z=mix(z0,z1,R()),kd=kinds[k%kinds.length],r=rad[kd];let d=1e9,q=null,lo=1e9;for(let s=0;s<n;s+=3){const e=hyp(S[s].x-x,S[s].z-z);if(e<d){d=e;q=S[s]}if(e<r+t.hw+5)lo=Math.min(lo,S[s].y)}if(d<r+t.hw+4||d>105||put.some(o=>hyp(o.x-x,o.z-z)<o.r+r+3))continue;const y=i===1?-5:q.y+(kd==='star'?4+R()*6:-9+R()*12),b=chunk(x,z);b.at(x,y,z,Math.atan2(q.x-x,q.z-z)+(R()-.5)*.8,i===1?1:.9+R()*.5);PROP[kd](b,R);put.push({x,z,r});k++}
  for(const k in big)g.add(big[k].mesh());
  if(i===0){const N=230,q=GEO.lo.clone();q.setAttribute('color',new THREE.BufferAttribute(new Float32Array(q.attributes.position.count*3).fill(1),3));const c=new THREE.InstancedMesh(q,new THREE.MeshLambertMaterial({emissive:new THREE.Color(.16,.08,.16)}),N),cc=['#ffffff','#ffd6e6','#d9c8ff','#ffe6d0'].map(col);c.material.own=1;c.frustumCulled=false;for(let j=0;j<N;j++){const f=j%5===0,x=mix(x0-120,x1+120,R()),z=mix(z0-120,z1+120,R()),s=26+R()*46;m4.compose(new THREE.Vector3(x,-34-R()*22,z),Q.identity(),new THREE.Vector3(s*1.500,s*.62,s*1.200));c.setMatrixAt(j,m4);c.setColorAt(j,cc[j%4])}g.add(c)}
  else{const mp=(i===1?TX.cloth:TX.deep).clone();mp.needsUpdate=true;mp.repeat.set(i===1?26:14,i===1?26:14);const q=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),i===1?new THREE.MeshLambertMaterial({map:mp}):new THREE.MeshBasicMaterial({map:mp}));q.material.own=1;q.rotation.x=-PI/2;q.position.set((x0+x1)/2,i===1?-5:-22,(z0+z1)/2);g.add(q);if(i===2)wld.sea=mp}
  if(i===2)for(let j=0;j<5;j++){const w=whale();w.userData={a:j*1.300,r:70+j*24,cx:[-60,-60,30,-100,20][j],cz:[-30,-60,-100,40,40][j],y:22+j%3*11,v:(j%2?1:-1)*(.05-.004*j)};w.scale.setScalar(.85+j%3*.22);g.add(w);wld.whales.push(w)}
  /* пузыри с подарками */
  const bn=t.boxes.length,bm=new THREE.MeshLambertMaterial({color:i===2?0xffd0f8:0xe8f4ff,transparent:true,opacity:.42,depthWrite:false,emissive:new THREE.Color(.25,.25,.4)});bm.own=1;wld.bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1.350,16,12),bm,bn);const mb=new Bag();mb.at();for(let j=0;j<9;j++){const a=-2+j*.5;mb.add('ball','#ffd84a',Math.cos(a)*-.5+.2,Math.sin(a)*.62,0,.52-Math.abs(j-4)*.08)}wld.gift=new THREE.InstancedMesh(mb.geo(),MAT.glow,bn);wld.bub.frustumCulled=wld.gift.frustumCulled=false;g.add(wld.gift,wld.bub);
  wld.mobs=t.foes.map(()=>{const m=mobMesh(t.mob);g.add(m);return m});
}
const pool={};
const thing=(k,j)=>{const p=pool[k]=pool[k]||[];if(!p[j]){const b=new Bag();b.at();if(k==='pillow')b.add('puff','#fff8ea',0,0,0,1.500,.700,1.150).add('box','#ff8fb1',0,.02,0,.12,.66,1);else if(k==='alarm'){b.add('cyl','#ff6a4a',0,.9,0,1.700,.700,1.700,PI/2).add('cyl','#ffffff',0,.9,.3,1.350,.200,1.350,PI/2).add('box','#2a1f5e',0,1.12,.44,.1,.5,.05);for(const x of[-1,1])b.add('ball','#ffd02e',x*.55,1.75,0,.62,.48,.62).add('cyl','#c9d0dc',x*.5,.1,0,.16,.5,.16,0,0,x*.5)}else if(k==='blanket'){b.add('puff','#ff8fb1',0,.16,0,3.300,.4,2.900).add('puff','#ffc4d6',.4,.34,.3,1.900,.36,1.500,0,.5).add('puff','#b996ee',-.7,.3,-.5,1.300,.34,1.100)}p[j]=b.mesh();scene.add(p[j])}p[j].visible=true;return p[j]};

/* частицы: плоские картинки, всегда лицом к камере */
const FX=[];const KIND=['soft','star','zed','plume'],FN=110;
const puffs=(k,n,x,y,z,c,o={})=>{for(let i=0;i<n;i++){if(FX.length>300)FX.shift();const v=o.v??3;FX.push({k,x:x+rnd(-1,1)*(o.r??.4),y:y+rnd(-1,1)*(o.r??.4)*.5,z:z+rnd(-1,1)*(o.r??.4),vx:rnd(-v,v)+(o.vx||0),vy:rnd(0,v)+(o.vy||0),vz:rnd(-v,v)+(o.vz||0),g:o.g??0,l:0,L:rnd(.7,1.2)*(o.L??.8),s:rnd(.7,1.3)*(o.s??.5),c:col(Array.isArray(c)?c[i%c.length]:c),a:rnd(0,6),w:rnd(-4,4)})}};
function fxMake(){FXM=KIND.map(k=>{const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:TX[k],transparent:true,depthWrite:false,fog:false}),FN);m.frustumCulled=false;m.setColorAt(0,new THREE.Color());m.renderOrder=6;scene.add(m);return m})}
const fxDraw=cam=>{const m=M4(),q=new THREE.Quaternion(),z=new THREE.Vector3(0,0,1),r=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),n=[0,0,0,0];for(const f of FX){const k=KIND.indexOf(f.k);if(n[k]>=FN)continue;const t=f.l/f.L,e=f.s*(t<.15?t/.15:1-((t-.15)/.85)**2)*clamp((hyp(f.x-cam.position.x,f.y-cam.position.y,f.z-cam.position.z)-2.5)/3,0,1);if(e<.01)continue;q.copy(cam.quaternion).multiply(r.setFromAxisAngle(z,f.k==='zed'?Math.sin(f.a)*.3:f.a));m.compose(p.set(f.x,f.y,f.z),q,s.set(e,e,e));FXM[k].setMatrixAt(n[k],m);FXM[k].setColorAt(n[k]++,f.c)}FXM.forEach((h,k)=>{h.count=n[k];h.instanceMatrix.needsUpdate=true;h.instanceColor.needsUpdate=true})};

/* ================= Показ ================= */
const NAMES={hit:'Подушкой по лбу!',trap:'Одеяло-ловушка!',mob:{sheep:'Овечка!',fruit:'Апельсин!',jelly:'Медуза!'},bump:'Лунатик сбил!'};
const show3d={
  ev(e,k,x){
    const h=k&&k.hu>=0&&!k.fin?k.hu:-1,X=k?.x,Y=k?.y,Z=k?.z,near2=k&&K.some(o=>o.hu>=0&&hyp(o.x-X,o.z-Z)<45);
    if(e==='tick'){S('tick');UI.big(String(x))}else if(e==='go'){S('go');UI.big('Поехали!')}
    else if(e==='boost'){if(near2)puffs('star',10,X,Y+.6,Z,['#ffe08a','#ff8fb1','#ffffff'],{v:5,L:.6,s:.6});if(h>=0){S('boost');cams[h].kick=1}}
    else if(e==='charge'){if(h>=0)S('charge',k.lv)}else if(e==='hop'){if(h>=0)S('hop')}
    else if(e==='land'){if(near2)puffs('soft',9,X,Y+.2,Z,'#ffffff',{v:4,L:.5,s:1.1});if(h>=0){S('land');cams[h].shake=.25}}
    else if(e==='jump'){if(h>=0)S('jump')}
    else if(e==='wall'){if(near2)puffs(wld.i===0?'plume':'star',5,X,Y+.8,Z,['#ffffff','#ffd6e6'],{v:4,g:4,L:.9,s:.5});if(h>=0&&!(k.wt>G.t)){k.wt=G.t+.3;S('wall');cams[h].shake=.2}}
    else if(e==='bump'&&k.spin<=0){if(h>=0)S('wall')}
    else if(['hit','trap','mob','bump'].includes(e)){puffs('plume',18,X,Y+1.2,Z,['#ffffff','#fff1d6'],{v:7,g:6,L:1.4,s:.7});puffs('star',7,X,Y+2,Z,'#ffe08a',{v:5,L:.8,s:.6});if(near2)S(e==='mob'?T.mob:'hit');if(h>=0){UI.say(h,e==='mob'?NAMES.mob[T.mob]:NAMES[e]);cams[h].shake=.5}if(x&&x.hu>=0&&x!==k&&(e==='hit'||e==='trap')){UI.say(x.hu,'Попадание: '+k.W.n+'!');S('yes')}}
    else if(e==='ring'){puffs('star',26,X,Y+1.4,Z,['#ffe08a','#ff6a4a','#ffffff'],{v:11,L:.8,s:.9});if(near2)S('ring')}
    else if(e==='pop'){puffs('star',14,X,Y+1.2,Z,'#ffe98a',{v:7,L:.6,s:.6});if(near2)S('pop');if(h>=0)UI.say(h,'Ночник спас!')}
    else if(e==='box'){puffs('star',9,x.x,x.y+1.5,x.z,['#ffe08a','#bfe2ff','#ffc4e0'],{v:5,L:.6,s:.5});if(h>=0)S('box')}
    else if(e==='got'){if(h>=0){S('got');UI.item(k)}}
    else if(e==='use'){if(h>=0||near2)S(x);if(h>=0)UI.item(k)}
    else if(e==='fall'){if(h>=0){S('fall');UI.say(h,'Ой, просыпаюсь!')}}
    else if(e==='wake'){puffs('soft',14,X,Y,Z,'#ffffff',{v:3,L:.8,s:1.6});if(h>=0){S('wake');cams[h].snap=1;UI.say(h,'И снова в сон')}}
    else if(e==='finish'){if(k.hu>=0){S('win');UI.say(k.hu,k.place===1?'Первое место!':k.place+'-е место');for(let i=0;i<4;i++)puffs('star',14,X+rnd(-6,6),Y+rnd(3,7),Z+rnd(-6,6),['#ff8fb1','#ffe08a','#7fd8be','#84adf0'],{v:6,g:4,L:2,s:.8})}}
    else if(e==='done')setTimeout(()=>{if(G.mode==='play'&&G.phase==='done')UI.results()},1500)
  }
};
function crew(){men.forEach(m=>{scene.remove(m.g,m.sh);m.g.traverse(o=>o.geometry?.dispose());m.sh.geometry.dispose()});men=K.map(k=>{const m=kart(k.w);m.sh=new THREE.Mesh(new THREE.PlaneGeometry(3.200,4.200).rotateX(-PI/2),men.sm=men.sm||new THREE.MeshBasicMaterial({map:TX.blob,transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4}));m.sh.renderOrder=2;const s=new THREE.Mesh(new THREE.SphereGeometry(2.250,18,12),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.28,depthWrite:false}));s.position.y=1.300;m.shield=s;m.g.add(s);scene.add(m.g,m.sh);return m})}
function pose(dt){
  wld.t+=dt;const t=wld.t,m=M4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),s=new THREE.Vector3();
  K.forEach((k,j)=>{const o=men[j];o.g.position.set(k.x,k.y+(k.moon>0?Math.sin(t*5)*.2:0),k.z);o.g.rotation.set(-Math.atan(k.ground?k.slope||0:clamp(k.vy*.022,-.4,.3)),k.yaw,-(k.bank||0),'YXZ');k.tilt+=(k.st*(k.dr?.13:.08)-k.tilt)*Math.min(1,dt*8);
    const sp=k.spin>0?(1-k.spin/1.050)*TAU*2:0,flip=k.trick&&!k.ground&&k.air>.050?ease(k.air/.75)*TAU:0;o.tip.rotation.set(flip&&k.air<.75?-flip:0,sp+(k.dr?-k.dr*.260:0),k.tilt);if(k.W.id==='b')o.tip.rotation.x+=Math.sin(t*4+j)*.05;o.tip.position.y=k.ground?Math.abs(Math.sin(t*17+j))*.035*clamp(k.v/20,0,1):0;const fs=k.fall?clamp(1-k.fall*.7,.2,1):1;o.g.scale.setScalar(fs);
    o.head.rotation.set(k.moon>0?-.35:Math.sin(t*3+j)*.03,-k.st*.42,-k.st*.12);flap(o,t+j,k.v);o.shield.visible=k.shield>0||k.moon>0;if(o.shield.visible){o.shield.scale.setScalar(1+Math.sin(t*7)*.04);o.shield.material.color.set(k.moon>0?0xb8d8ff:0xffe08a);o.shield.material.opacity=k.shield<1.5&&k.moon<=0?.14+.14*Math.sin(t*20):.28}
    const S=k.sec,p=at(k.s,k.lat);o.sh.visible=!k.fall&&!S.gap&&Math.abs(k.lat)<S.hw+.5;o.sh.position.set(p.x,p.y+.07,p.z);o.sh.rotation.set(-Math.atan(p.slope),k.yaw,-p.bank,'YXZ');const h=clamp(1-(k.y-p.y)*.12,.35,1);o.sh.scale.set(h,1,h);
    if(G.mode==='play'){const bx=k.x-Math.sin(k.yaw)*1.7,bz=k.z-Math.cos(k.yaw)*1.7;if(k.boost>0||k.moon>0){if(Math.random()<dt*45)puffs('soft',1,bx,k.y+.7,bz,['#ff8fb1','#ffe08a','#ffffff'],{v:1.2,L:.45,s:1.3})}if(k.dr&&k.ground&&Math.random()<dt*50)for(const w of[-1,1])puffs('star',1,bx+Math.cos(k.yaw)*w*.9,k.y+.25,bz-Math.sin(k.yaw)*w*.9,['#ffffff','#8fe0ff','#ffc04a','#ff6fd0'][k.lv||0],{v:1.8,vy:1.5,L:.4,s:.5+.12*(k.lv||0),r:.1});if(k.v>8&&Math.random()<dt*1.6)puffs('zed',1,k.x,k.y+HEADY[k.w]+.9,k.z,'#ffffff',{v:.3,vy:1.6,vx:Math.sin(k.mv)*k.v*1.1,vz:Math.cos(k.mv)*k.v*1.1,L:1.1,s:.62,r:.1})}});
  boxes.forEach((b,j)=>{const z=b.off>0?0:1,y=b.y+1.750+Math.sin(t*2.4+j)*.18;q.setFromEuler(e.set(0,t*1.6+j,0));m.compose(v.set(b.x,y,b.z),q,s.set(z,z,z));wld.gift.setMatrixAt(j,m);const w=z*(1+Math.sin(t*3.1+j)*.04);m.compose(v,q,s.set(w,z*2-w,w));wld.bub.setMatrixAt(j,m)});wld.gift.instanceMatrix.needsUpdate=wld.bub.instanceMatrix.needsUpdate=true;
  mobs.forEach((o,j)=>{const h=wld.mobs[j],p=at(o.s,o.lat||0);h.position.set(p.x,p.y+(o.h||0),p.z);if(T.mob==='sheep')h.rotation.set(0,p.yaw-(o.dir||1)*PI/2,0);else if(T.mob==='fruit'){h.rotation.set(0,p.yaw,0);h.rotation.order='YXZ';h.rotation.z=(o.lat||0)/1.35;const r=1.35;h.position.y+=r-Math.cos(h.rotation.z)*r;h.position.x-=-Math.sin(h.rotation.z)*r*Math.cos(p.yaw)*1;h.position.z-=Math.sin(h.rotation.z)*r*Math.sin(p.yaw)*1}else h.rotation.y=t});
  for(const k in pool)for(const o of pool[k])o.visible=false;const c={};for(const o of shots){const h=thing(o.k,c[o.k]=(c[o.k]??-1)+1);h.position.set(o.x,o.y+(o.k==='alarm'?Math.abs(Math.sin(o.t*12))*.8:1.1),o.z);h.rotation.set(o.k==='pillow'?o.t*9:0,(o.yaw||0)+(o.k==='pillow'?o.t*3:0),o.k==='alarm'?Math.sin(o.t*40)*.12:0)}for(const o of traps){const h=thing('blanket',c.blanket=(c.blanket??-1)+1);h.position.set(o.x,o.y,o.z);h.rotation.set(-Math.atan(o.slope||0),o.yaw,-(o.bank||0),'YXZ')}
  for(const w of wld.whales){const u=w.userData;u.a+=u.v*dt;w.position.set(u.cx+Math.sin(u.a)*u.r,u.y+Math.sin(t*.5+u.r)*4,u.cz+Math.cos(u.a)*u.r);w.rotation.set(Math.cos(t*.5+u.r)*.12,u.a+(u.v>0?PI/2:-PI/2),Math.sin(t*.8+u.r)*.09)}
  if(wld.sea){wld.sea.offset.x=t*.004;wld.sea.offset.y=t*.007}TX.jet.offset.y=-t*1.600%1;
  for(const f of FX){f.l+=dt;f.vy-=f.g*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.vx*=1-dt*1.5;f.vz*=1-dt*1.5;f.a+=f.w*dt}for(let i=FX.length;i--;)if(FX[i].l>=FX[i].L)FX.splice(i,1);
}
function shoot(c,k,dt){
  const intro=G.phase==='count'?clamp((G.ct-1.4)/2.2,0,1):0,done=k.fin?clamp((G.t-k.fin)*.7,0,1):0,base=k.yaw+ang(k.mv-k.yaw)*.55;if(c.snap||c.yaw===undefined){c.yaw=base;c.y=k.y;c.snap=0;c.kick=c.kick||0;c.shake=c.shake||0}
  c.yaw+=ang(base-c.yaw)*Math.min(1,dt*(k.spin>0?1.5:5.500));c.y+=((k.fall?c.y:k.y)-c.y)*Math.min(1,dt*(k.ground?11:5));c.kick=Math.max(0,c.kick-dt*1.3);c.shake=Math.max(0,c.shake-dt);
  const a=c.yaw-(Math.sign(k.lat)||1)*intro*PI*.94+done*(2.300+Math.sin(G.t*.3)*.3),D=mix(mix(7.300,6.300,done),8.500,intro)+c.kick*1.1,H=mix(3.550,2.200,Math.max(intro*.6,done))+Math.sin(intro*PI)*3.200,x=k.x-Math.sin(a)*D,z=k.z-Math.cos(a)*D,sh=c.shake*c.shake*1.6;
  c.cam.position.set(x+rnd(-sh,sh),c.y+H+rnd(-sh,sh),z);const f=mix(4.500,0,Math.max(intro,done));c.cam.lookAt(k.x+Math.sin(a)*f,c.y+mix(1.500,1.7,done),k.z+Math.cos(a)*f);const asp=c.cam.aspect,fov=(asp<.8?82:asp<1.15?74:64)+c.kick*9+clamp(k.v-27,0,14)*.35;if(Math.abs(fov-c.cam.fov)>.05){c.cam.fov=fov;c.cam.updateProjectionMatrix()}
  wld.sky.position.copy(c.cam.position);
}
/* гараж в меню: выбранные гонщики на облаке */
function makeGarage(){kit();paints();const s=new THREE.Scene(),c=['#4a2f8a','#8a5cc0','#f0a0c8','#ffd8c0','#fff0dc'].map(col),g=new THREE.SphereGeometry(200,24,16),p=g.attributes.position,q=[];for(let j=0;j<p.count;j++){const v=clamp(.5-p.getY(j)/200*1.1,0,.9999)*4,i=v|0,k=c[i].clone().lerp(c[i+1],v-i);q.push(k.r,k.g,k.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(q,3));s.add(new THREE.Mesh(g,MAT.sky));s.add(new THREE.HemisphereLight(col('#fff4fa'),col('#9a78d0'),.95));const L=new THREE.DirectionalLight(col('#ffe6c0'),.8);L.position.set(3,6,5);s.add(L);
  const b=new Bag(),R=seeded(8);b.at();for(let i=0;i<26;i++)b.add('ball',['#ffffff','#ffe0ec','#e6d8ff'][i%3],mix(-15,15,R()),-1.9-R()*1.400,mix(-9,4,R()),4+R()*4,2.6,4+R()*3);for(const x of[-3.6,3.6])b.add('ball','#ffffff',x,-1.05,0,6.4,2.2,5.6);b.at(-9,-1.5,-9,.5,.62);PROP.lamp(b);b.at(9.5,-1.8,-10,-.4,.6);PROP.clock(b);b.at(0,3.4,-15,0,.7);PROP.star(b);s.add(b.mesh());garage={s,cam:new THREE.PerspectiveCamera(40,1,.1,500),m:[null,null],w:[-1,-1]}}
function garageDraw(dt){garage.t=(garage.t||0)+dt;for(const i of[0,1]){const w=i<G.pl?G.who[i]:-1;if(garage.w[i]!==w){garage.w[i]=w;if(garage.m[i]){garage.s.remove(garage.m[i].g);garage.m[i].g.traverse(o=>o.geometry?.dispose())}garage.m[i]=null;if(w>=0){garage.m[i]=kart(w);garage.s.add(garage.m[i].g);garage.pop=1}}const m=garage.m[i];if(m){const x=G.pl>1?(i?2.500:-2.500):0;m.g.position.set(x,.1+Math.sin(garage.t*2+i)*.08,0);m.g.rotation.y=(G.pl>1?(i?-.5:.5):.55)+Math.sin(garage.t*.7+i)*.45;m.head.rotation.y=Math.sin(garage.t*1.3+i)*.3;flap(m,garage.t,9)}}
  const c=garage.cam,box=$('rcbed').getBoundingClientRect(),tall=H0>W0;c.aspect=W0/H0;c.fov=tall?52:36;const top=tall?box.top/H0:1;const free=tall?W0:W0-box.width-30,need=(G.pl>1?8.6:4.6)/2/Math.tan(c.fov*PI/360)/(free/H0);c.position.set(0,2.6,Math.max(tall?13:11,need));c.lookAt(0,1.500,0);if(tall)c.setViewOffset(W0,H0,0,(H0-box.top)/2-10,W0,H0);else c.setViewOffset(W0,H0,box.width/2,0,W0,H0);c.updateProjectionMatrix();gl.setScissorTest(false);gl.setViewport(0,0,W0,H0);gl.render(garage.s,c)}
function fit(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,touch?1.6:2)*prQ;if(w===W0&&h===H0&&pr===PR)return;W0=w;H0=h;PR=pr;gl.setPixelRatio(pr);gl.setSize(w,h,false);UI.lay()}
/* если телефон не тянет, снижаем чёткость, а не скорость */
const pace=dt=>{slow+=dt>.0235?dt:-dt*.5;slow=clamp(slow,0,3);if(slow>=2.5&&prQ>.55){prQ*=.82;slow=0}};
let raf=0,prev=0,api,touch=false;
function frame(now){
  if(G.mode==='off')return;raf=requestAnimationFrame(frame);const raw=(now-prev)/1000,dt=Math.min(.05,raw);prev=now;fit();
  if(G.mode==='menu'){garageDraw(dt);tune();return}
  if(G.mode==='play'){pace(raw);const n=Math.ceil(dt*70)||1;for(let i=0;i<n;i++)step(dt/n);UI.hud()}tune();
  const live=G.mode==='play'||G.mode==='end';pose(live?dt:0);const H=K.filter(k=>k.hu>=0),split=H.length>1,side=W0>=H0;gl.setScissorTest(split);H.forEach((k,j)=>{const c=cams[j],w=split&&side?W0/2:W0,h=split&&!side?H0/2:H0,x=split&&side?j*w:0,y=split&&!side?(1-j)*h:0;if(c.cam.aspect!==w/h){c.cam.aspect=w/h;c.cam.updateProjectionMatrix()}shoot(c,k,live?dt:0);c.cam.updateMatrixWorld();fxDraw(c.cam);gl.setViewport(x,y,w,h);gl.setScissor(x,y,w,h);gl.render(scene,c.cam)});
}

/* ================= Звук ================= */
let ac,out,mus,nz,mute=false,eng=[],nt=0,ns=0,tun=-9;
const audio=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}ac.resume().catch(()=>{});if(out)return;const c=ac.createDynamicsCompressor();c.threshold.value=-15;c.ratio.value=8;c.connect(ac.destination);out=ac.createGain();out.gain.value=mute?0:.8;out.connect(c);mus=ac.createGain();mus.gain.value=.55;mus.connect(out);const d=ac.createDelay(1),f=ac.createGain();d.delayTime.value=.29;f.gain.value=.32;mus.connect(d);d.connect(f).connect(d);f.connect(out);nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const q=nz.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;
  eng=[0,1].map(()=>{const o=ac.createOscillator(),p=ac.createOscillator(),l=ac.createBiquadFilter(),g=ac.createGain();o.type='triangle';p.type='sawtooth';p.detune.value=9;l.type='lowpass';l.frequency.value=420;g.gain.value=0;o.connect(l);p.connect(l);l.connect(g).connect(out);o.start();p.start();return{o,p,l,g}})};
const tn=(a,b,l,v,w='sine',d=0,t0,to)=>{if(!out)return;const t=(t0||ac.currentTime)+d,o=ac.createOscillator(),e=ac.createGain();o.type=w;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+l);e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(v,t+Math.min(.012,l*.2));e.gain.exponentialRampToValueAtTime(.0008,t+l);o.connect(e).connect(to||out);o.start(t);o.stop(t+l+.03)};
const no=(f,l,v,ty='lowpass',d=0,t0,to)=>{if(!out)return;const t=(t0||ac.currentTime)+d,s=ac.createBufferSource(),q=ac.createBiquadFilter(),e=ac.createGain();s.buffer=nz;q.type=ty;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(Math.max(60,f*.3),t+l);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.0008,t+l);s.connect(q).connect(e).connect(to||out);s.start(t,Math.random()*.6);s.stop(t+l+.03)};
const SND={tick:()=>tn(440,440,.18,.3,'triangle'),go:()=>{tn(880,880,.5,.3,'triangle');tn(1320,1320,.5,.16,'sine')},boost:()=>{no(900,.5,.3,'bandpass');tn(300,900,.35,.16,'triangle')},charge:n=>tn(500+n*180,700+n*220,.14,.14,'triangle'),hop:()=>tn(220,380,.1,.14),land:()=>{no(400,.18,.4);tn(130,60,.16,.3)},jump:()=>tn(280,760,.5,.16,'triangle'),wall:()=>{no(700,.14,.34);tn(170,80,.13,.22)},hit:()=>{no(1500,.22,.5);tn(420,110,.3,.22,'triangle')},sheep:()=>{for(let i=0;i<6;i++)tn(i%2?440:380,i%2?380:440,.09,.13,'sawtooth',i*.08);no(1000,.15,.3)},fruit:()=>{tn(240,90,.22,.4);no(800,.15,.35)},jelly:()=>{for(let i=0;i<5;i++)tn(300+i*130,900,.08,.12,'sine',i*.05)},ring:()=>{for(let i=0;i<14;i++)tn(i%2?1900:1500,i%2?1900:1500,.06,.14,'square',i*.05);no(2000,.3,.4)},pop:()=>{tn(700,1500,.12,.2);no(3500,.1,.2,'highpass')},box:()=>{tn(900,1500,.1,.14);tn(1300,2000,.12,.1,'sine',.06)},got:()=>[660,880,1100].forEach((f,i)=>tn(f,f,.12,.13,'triangle',i*.07)),yes:()=>{tn(700,700,.09,.13,'triangle');tn(1050,1050,.16,.13,'triangle',.08)},pillow:()=>no(1400,.25,.3,'bandpass'),blanket:()=>no(600,.3,.3,'bandpass'),alarm:()=>{for(let i=0;i<5;i++)tn(1700,1700,.04,.12,'square',i*.06)},coffee:()=>{for(let i=0;i<3;i++)tn(240,150,.1,.2,'sine',i*.1)},lamp:()=>{tn(520,1040,.4,.15);tn(780,1560,.4,.08)},moon:()=>[523,659,784,1047,1319].forEach((f,i)=>tn(f,f,.3,.11,'sine',i*.07)),fall:()=>tn(800,120,.9,.2,'triangle'),wake:()=>{tn(300,600,.25,.15);no(1500,.25,.2,'bandpass')},win:()=>[523,659,784,1047,784,1047].forEach((f,i)=>tn(f,f,.26,.16,'triangle',i*.12)),click:()=>tn(600,820,.06,.1)};
const S=(k,a)=>{if(G.mode==='play'||G.mode==='menu')SND[k]?.(a||1)};
/* музыка сочиняется на ходу: у каждого сна свои лад, темп и мелодия из своего зерна */
const song={};const compose=i=>{if(song[i])return song[i];const t=i<0?{bpm:84,key:2,mode:[0,2,4,7,9]}:TRACKS[i],R=seeded(i*991+4242),ch=[[0,4,7],[-3,0,4],[5,9,12],[7,11,14]],cm=[[0,3,7],[-4,0,3],[3,7,10],[-2,2,5]],C=t.mode[1]===3?cm:ch,M=[];let n=5;for(let b=0;b<8;b++)for(let s=0;s<16;s++){const strong=s%4===0;if(R()<(strong?.62:s%2===0?.42:.1)){n=clamp(n+[-2,-1,-1,1,1,2][R()*6|0],2,12);M.push(b%4===3&&s>11?null:n)}else M.push(null)}for(let s=0;s<16;s++)M[64+s]=M[s];return song[i]={t,C,M}};
const tune=()=>{if(!out)return;const pl=G.mode==='play',want=G.mode==='menu'?-1:pl?wld?.i??-1:-9;eng.forEach((e,j)=>{const k=pl?K.find(q=>q.hu===j&&!q.fin):null,v=k?Math.abs(k.v):0,t=ac.currentTime,f=52+v*4.4+(k&&!k.ground?22:0)+(k?.boost>0?26:0)+(G.phase==='count'&&k?.in.gas?40:0);e.o.frequency.setTargetAtTime(f,t,.06);e.p.frequency.setTargetAtTime(f*1.5,t,.06);e.l.frequency.setTargetAtTime(260+v*18+(k?.dr?500:0),t,.08);e.g.gain.setTargetAtTime(k&&!k.fall?.055+v*.0012:0,t,.08)});
  if(want===-9){nt=0;return}if(want!==tun){tun=want;ns=0;nt=0}const{t,C,M}=compose(want),last=pl&&K.some(k=>k.hu>=0&&k.lap===G.laps-1&&!k.fin),q=60/(t.bpm*(last?1.12:1))/4;if(nt<ac.currentTime)nt=ac.currentTime+.06;
  while(nt<ac.currentTime+.14){const f=n=>220*2**((n+t.key)/12),b=(ns>>4)%8,s=ns%16,c=C[b%4],m=M[b*16+s];if(s%8===0||s===6||s===14)tn(f(c[0]-24),f(c[0]-24),q*3,.24,'triangle',0,nt,mus);if(s%2===0){const a=c[[0,1,2,1][(s>>1)%4]]+(s>8?12:0);tn(f(a),f(a),q*2.2,.07,'sine',0,nt,mus)}if(m!=null&&(ns>>7)%4!==3){const o=t.mode[m%5]+12*(m/5|0);tn(f(o),f(o),q*3.4,.12,'triangle',0,nt,mus);tn(f(o)*2,f(o)*2,q*1.5,.03,'sine',0,nt,mus)}if(want>=0){if(s%8===0)tn(130,45,.14,.34,'sine',0,nt,mus);if(s%8===4)no(1800,.12,.13,'bandpass',0,nt,mus);if(s%2===0)no(7500,.03,.045,'highpass',0,nt,mus)}ns++;nt+=q*(s%2?.88:1.12)}};

/* ================= Интерфейс ================= */
const put=(e,t)=>{if(e._t!==t){e._t=t;e.textContent=t}},svg=b=>`<svg viewBox="0 0 24 24">${b}</svg>`;
let bt,HU=[];
const UI={
  hud(){$('rctip').hidden=G.phase!=='count';K.forEach(k=>{if(k.hu<0)return;const h=HU[k.hu],lap=clamp(k.lap+1,1,G.laps);put(h.p,String(k.place));put(h.l,'Круг '+lap+' из '+G.laps);put(h.t,clock(k.fin||(G.phase==='count'?0:G.t)));h.w.hidden=!(k.idle>.7);if(k.roll>0){const a=Object.keys(ITEMS),i=a[(G.t*14|0)%6];if(h.r!==i){h.r=i;h.i.innerHTML=svg(ITEMS[i].i);h.i.className='it roll'}}else if(h.r){h.r=null;UI.item(k)}const lv=k.dr?k.lv||0:0;if(h.lv!==lv+(k.dr?10:0)){h.lv=lv+(k.dr?10:0);h.c.parentNode.style.opacity=k.dr?1:0;h.c.style.width=k.dr?[18,45,72,100][lv]+'%':'0';h.c.style.background=['#fff','#8fe0ff','#ffc04a','#ff6fd0'][lv]}});
    const g=UI.g,M=UI.M;if(g&&M){g.clearRect(0,0,240,240);g.drawImage(M.c,0,0);for(const k of[...K].sort((a,b)=>a.hu-b.hu)){const x=M.x(k.x,k.z),y=M.y(k.x,k.z);g.beginPath();g.arc(x,y,k.hu>=0?13:9,0,7);g.fillStyle=k.W.c;g.fill();g.lineWidth=k.hu>=0?5:3;g.strokeStyle=k.hu>=0?'#fff':'#2a1f5e';g.stroke()}}},
  item(k){const h=HU[k.hu];if(!h)return;h.i.innerHTML=k.item?svg(ITEMS[k.item].i)+(k.n>1?`<b>${k.n}</b>`:''):'';h.i.className='it'+(k.item?' on':'');h.i.setAttribute('aria-label',k.item?ITEMS[k.item].n:'Нет предмета');put(h.n,k.item?ITEMS[k.item].n:'');h.b.innerHTML=k.item?svg(ITEMS[k.item].i):'Бросок';h.b.setAttribute('aria-label',k.item?'Использовать: '+ITEMS[k.item].n:'Бросок')},
  say(i,s){const h=HU[i];if(!h)return;h.s.textContent=s;h.s.classList.remove('on');void h.s.offsetWidth;h.s.classList.add('on')},
  big(s){const e=$('rcbig');e.textContent=s;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(bt);bt=setTimeout(()=>e.classList.remove('on'),900)},
  map(){const c=document.createElement('canvas');c.width=c.height=240;const g=c.getContext('2d'),S=T.S,X=S.map(s=>s.x),Z=S.map(s=>s.z),x0=Math.min(...X),x1=Math.max(...X),z0=Math.min(...Z),z1=Math.max(...Z),k=200/Math.max(x1-x0,z1-z0),ox=(240-(x1-x0)*k)/2,oy=(240-(z1-z0)*k)/2,M=UI.M={c,x:x=>ox+(x1-x)*k,y:(x,z)=>oy+(z1-z)*k};g.lineJoin='round';for(const[w,q]of[[24,'#2a1f5ecc'],[13,'#ffffff']]){g.lineWidth=w;g.strokeStyle=q;g.beginPath();S.forEach(s=>g.lineTo(M.x(s.x),M.y(0,s.z)));g.closePath();g.stroke()}g.fillStyle='#ff5fa0';g.fillRect(M.x(S[0].x)-14,M.y(0,S[0].z)-4,28,8);UI.g=$('rcmap').getContext('2d')},
  tip(){const a=touch?['Держи «Занос» в повороте и отпусти: будет рывок','Нажми «Занос» на счёт «1»: старт с рывком','Пузыри дают предметы, розовые стрелки разгоняют']:['Держи занос в повороте и отпусти: будет рывок','Нажми газ на счёт «1»: старт с рывком','Пузыри дают предметы, розовые стрелки разгоняют'];UI.k=((UI.k??-1)+1)%3;$('rctip').textContent=a[UI.k]},
  lay(){const two=G.pl>1,side=W0>=H0;$('rc').dataset.view=two?(side?'side':'stack'):'one';$('rc').classList.toggle('touch',touch)},
  menu(){for(const b of document.querySelectorAll('#rcmenu [data-set]')){const[k,v]=b.dataset.set.split(':');b.setAttribute('aria-pressed',String(k==='tr'?(G.cup?3:G.tr):G[k])===v)}for(const i of[0,1]){const W=WHO[G.who[i]];$('rcq'+i).innerHTML=`<b>${W.n}</b><span>${W.b}</span>`+[['Скорость',(W.sp-.94)/.11],['Разгон',(W.ac-.8)/.45],['Поворот',(W.ha-.88)/.24]].map(([n,v])=>`<i><em>${n}</em><u><s style="width:${Math.round(clamp(v,.12,1)*100)}%"></s></u></i>`).join('')}$('rcp1').hidden=G.pl<2;const t=G.best[G.tr];$('rcnote').textContent=G.cup?'Три сна подряд, очки складываются':t?'Твой рекорд: '+clock(t):touch?'Газ нажимается сам, рули и заноси':G.pl>1?'Первый: WASD, предмет F, занос G. Второй: стрелки, предмет K, занос L':'WASD или стрелки. Пробел: предмет. Shift: занос'},
  results(){const L=G.order,P=[10,7,5,3,2,1];let rec='';for(const k of L)if(k.hu>=0&&k.fin&&(!G.best[G.tr]||k.fin<G.best[G.tr])){G.best[G.tr]=k.fin;rec='Рекорд трассы: '+clock(k.fin);keep()}
    if(G.cup)L.forEach((k,i)=>G.cup.p[k.w]=(G.cup.p[k.w]||0)+P[i]);const fin=G.cup&&G.cup.n>=2,rows=fin?[...L].sort((a,b)=>G.cup.p[b.w]-G.cup.p[a.w]):L,win=rows[0];
    $('rcet').textContent=fin?(win.hu>=0?(G.pl>1?win.W.n+' берёт кубок!':'Кубок снов твой!'):'Победитель кубка: '+win.W.n):win.hu>=0?(G.pl>1?win.W.n+' побеждает!':'Победа!')
      :G.pl>1?'Первое место: '+win.W.n:(()=>{const h=L.find(k=>k.hu>=0);return(L.indexOf(h)+1)+'-е место'})();
    $('rces').textContent=[G.cup?`Гонка ${G.cup.n+1} из 3`:TRACKS[G.tr].nm,rec].filter(Boolean).join('. ');$('rclist').innerHTML=rows.map((k,i)=>`<li class="${k.hu>=0?'me':''}"><b>${i+1}</b><i style="background:${k.W.c}"></i><span>${k.W.n}</span><em>${G.cup?G.cup.p[k.w]+(fin?' очк.':' (+'+P[L.indexOf(k)]+')'):k.fin?clock(k.fin):'≈ '+clock(k.est)}</em></li>`).join('');
    $('rcmore').textContent=G.cup&&!fin?'Следующий сон':'Ещё раз';show('end')}
};
const KEY='dream-race';const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(G.best))}catch(e){}};
const quiet=()=>{for(const q of IN)Object.assign(q,pad());for(const k of K)if(k.hu>=0){k.in=IN[k.hu];k.auto=touch;if(touch)k.in.gas=1}};
const show=m=>{G.mode=m;$('rcmenu').hidden=m!=='menu';$('rchud').hidden=m==='menu'||m==='off';$('rcstop').hidden=m!=='pause';$('rcend').hidden=m!=='end';quiet();for(const b of document.querySelectorAll('.rcpad .on'))b.classList.remove('on');const b={pause:'rcgo',end:'rcmore'}[m];if(b)$(b).focus({preventScroll:true});else document.activeElement?.blur?.()};
function race(){
  $('rcload').hidden=false;requestAnimationFrame(()=>setTimeout(()=>{if(G.mode==='off')return;world(G.tr);start();crew();if(!FXM)fxMake();FX.length=0;for(const c of cams)Object.assign(c,{yaw:undefined,kick:0,shake:0});UI.map();UI.tip();$('rch1').hidden=G.pl<2;for(const h of HU){h.r=h.lv=null;h.i.innerHTML='';h.i.className='it';h.b.textContent='Бросок';put(h.n,'');h.s.className='say'}UI.lay();show('play');UI.hud();$('rcload').hidden=true;prev=performance.now()},30))}
const toMenu=()=>{G.cup=null;G.phase='menu';show('menu');UI.menu()};
const KEYS={KeyA:[0,'l'],KeyD:[0,'r'],KeyW:[0,'gas'],KeyS:[0,'br'],KeyF:[0,'it'],KeyG:[0,'dr'],ArrowLeft:[1,'l'],ArrowRight:[1,'r'],ArrowUp:[1,'gas'],ArrowDown:[1,'br'],KeyK:[1,'it'],KeyL:[1,'dr'],Space:[2,'it'],ShiftLeft:[2,'dr'],ShiftRight:[2,'dr']};
let bound=false;
function bind(){
  bound=true;const A=d=>svg(`<path d="${d}"/>`),down=new Map();
  for(const i of[0,1]){$('rch'+i).innerHTML=`<div class="pl"><b></b><span>из 6</span></div><div class="lp"><b></b><span></span></div><div class="slot"><div class="it"></div><small></small></div><p class="say" role="status"></p><p class="bad" hidden>Не туда!</p><div class="ch"><i></i></div><div class="rcpad"><button data-k="l" aria-label="Влево">${A('M15 4l-8 8 8 8')}</button><button data-k="r" aria-label="Вправо">${A('M9 4l8 8-8 8')}</button><span></span><button data-k="dr">Занос</button><button data-k="it">Бросок</button></div>`;
    const e=$('rch'+i),q=s=>e.querySelector(s);HU[i]={p:q('.pl b'),l:q('.lp b'),t:q('.lp span'),i:q('.it'),n:q('.slot small'),s:q('.say'),w:q('.bad'),c:q('.ch i'),b:q('[data-k=it]')};
    const pd=q('.rcpad'),on=new Map(),set=(id,b)=>{const a=on.get(id);if(a===b)return;on.delete(id);if(a&&![...on.values()].includes(a)){IN[i][a.dataset.k]=0;a.classList.remove('on')}if(b){on.set(id,b);IN[i][b.dataset.k]=1;b.classList.add('on')}},hit=v=>{const b=document.elementFromPoint(v.clientX,v.clientY)?.closest?.('.rcpad button');return b&&pd.contains(b)?b:null};
    pd.addEventListener('pointerdown',v=>{v.preventDefault();audio();try{pd.setPointerCapture(v.pointerId)}catch(x){}set(v.pointerId,hit(v))});pd.addEventListener('pointermove',v=>{if(on.has(v.pointerId)){const b=hit(v);if(b)set(v.pointerId,b)}});for(const n of['pointerup','pointercancel'])pd.addEventListener(n,v=>set(v.pointerId,null));pd.addEventListener('contextmenu',v=>v.preventDefault());
    const turn=d=>{audio();S('click');do G.who[i]=(G.who[i]+d+6)%6;while(G.pl>1&&G.who[0]===G.who[1]);UI.menu()};$('rca'+i).onclick=()=>turn(-1);$('rcb'+i).onclick=()=>turn(1)}
  $('rcmenu').addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b)return;audio();S('click');const[k,v]=b.dataset.set.split(':');if(k==='tr'){G.cup=v==='3'?{n:0,p:{}}:null;G.tr=v==='3'?0:+v}else G[k]=+v;if(G.pl>1&&G.who[0]===G.who[1])G.who[1]=(G.who[0]+1)%6;UI.menu()});
  $('rcstart').onclick=()=>{audio();if(G.cup)G.cup={n:0,p:{}};race()};$('rcback').onclick=close;$('rcquit').onclick=$('rcleave').onclick=toMenu;
  $('rcpause').onclick=()=>show('pause');$('rcgo').onclick=()=>show('play');$('rcnew').onclick=()=>race();$('rcmore').onclick=()=>{if(G.cup){if(G.cup.n<2){G.cup.n++;G.tr=G.cup.n}else{G.cup={n:0,p:{}};G.tr=0}}race()};
  $('rcsnd').onclick=()=>{mute=!mute;if(out)out.gain.value=mute?0:.8;$('rcsnd').textContent=mute?'Включить звук':'Выключить звук';$('rcsnd').setAttribute('aria-pressed',!mute)};
  addEventListener('keydown',e=>{if(G.mode==='off'||G.mode==='test')return;if(e.code==='Escape'){if(G.mode==='play'&&G.phase!=='done')show('pause');else if(G.mode==='pause')show('play');return}const k=KEYS[e.code];if(!k||G.mode!=='play'||e.ctrlKey||e.metaKey)return;e.preventDefault();if(e.repeat)return;audio();const i=G.pl>1?(k[0]===2?-1:k[0]):0;if(i>=0){down.set(e.code,1);IN[i][k[1]]=1}});
  addEventListener('keyup',e=>{const k=KEYS[e.code];if(!k||G.mode!=='play')return;down.delete(e.code);const i=G.pl>1?k[0]:0;if(i<2&&!Object.keys(KEYS).some(c=>down.has(c)&&KEYS[c][1]===k[1]&&(G.pl<2||KEYS[c][0]===i)))IN[i][k[1]]=k[1]==='gas'&&touch?1:0});
  addEventListener('blur',()=>{down.clear();quiet()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&G.phase!=='done')show('pause')});
}
function close(){show('off');$('rcload').hidden=true;cancelAnimationFrame(raf);ac?.suspend();gl.setScissorTest(false);gl.setViewport(0,0,innerWidth,innerHeight);$('rc').hidden=true;W0=0;api.back()}
function open(a,saved){
  api=a;gl=a.gl;touch=a.touch;$('rc').hidden=false;if(!bound)bind();if(!scene){scene=new THREE.Scene();cams=[0,1].map(()=>({cam:new THREE.PerspectiveCamera(64,1,.3,1500)}));makeGarage()}
  try{G.best=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}if(saved){G.pl=saved.pl;G.who=saved.who;G.tr=saved.tr;G.lvl=saved.lvl}W0=0;toMenu();if(saved?.cup)G.cup={n:0,p:{}};UI.menu();prev=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
}
const save=()=>G.mode==='off'||G.mode==='test'?null:{pl:G.pl,who:G.who,tr:G.tr,lvl:G.lvl,cup:!!G.cup};
return{open,close,save,wake:audio,_:{G,WHO,TRACKS,IN,lay,start,step,use,at,near,pos,show,race,FX,get T(){return T},set T(t){T=t},get K(){return K},get shots(){return shots},get traps(){return traps},get mobs(){return mobs},get wld(){return wld},get cams(){return cams},get gl(){return gl}}};
})();
