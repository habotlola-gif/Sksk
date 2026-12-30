/* Третий режим: пошаговые 2D-танки на двоих за одним экраном. Подключается из index.html. */
window.Tanks=(()=>{
const $=i=>document.getElementById(i);
const W=1600,H=800,SIDE=[{n:'Красный',win:'Красный победил!',c:'#ff4f3a',d:'#b32617',l:'#ff9a86'},{n:'Синий',win:'Синий победил!',c:'#2f8be6',d:'#155aa6',l:'#8cc4ff'}],INK='#17204a';
const LANDS=[
  {n:'Луга',sky:['#3f9bf0','#cdeeff'],far:['#a9d6e6','#7fc0ae'],soil:'#96603a',deep:'#5f371f',rock:'#b98a5e',top:['#86e052','#3f9e35'],sea:['#2f8fe0','#0f4c96'],g:1},
  {n:'Пустыня',sky:['#f0785a','#ffdf9f'],far:['#eeb080','#d58a5c'],soil:'#d0924f',deep:'#8d5529',rock:'#e6b877',top:['#fbe19a','#dfae58'],sea:['#2ba3a8','#0f5f70'],g:1},
  {n:'Зима',sky:['#22336f','#9cc3ea'],far:['#7d9dca','#5b7db0'],soil:'#66779b',deep:'#374465',rock:'#8c9dbf',top:['#ffffff','#c4daf0'],sea:['#28589a','#102f5c'],g:1},
  {n:'Марс, слабая гравитация',sky:['#3b1739','#ea8a5f'],far:['#b9593f','#96402f'],soil:'#b44d33',deep:'#6b2620',rock:'#d9744f',top:['#f59a68','#cf5f3d'],sea:['#ff8a2a','#b3260f'],g:.7}];

/* ================= Оружие: [ключ, имя, описание, запас, значок] ================= */
const I=(b,x='')=>`<svg viewBox="0 0 24 24">${b}</svg>`+x,Y='#ffd02e',R='#ff4f3a',N='#d5def5',G2='#6fd04a',B='#58b4ff',O='#ff9a2e',V='#b06cf0';
const f=(d,c)=>`<path d="${d}" fill="${c}" stroke="none"/>`,l=(d,c,w=2.4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,o=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
const ARMS=[
  ['shell','Снаряд','Простой и точный',1/0,o(12,13,7,N)+o(9.5,10.5,2,'#fff')],
  ['triple','Тройной залп','Три снаряда веером',3,o(6,16,4,N)+o(12,8,4,N)+o(18,16,4,N)],
  ['gun','Пулемёт','Очередь из 14 пуль',3,f('M3 7h9l3 2-3 2H3zM9 14h9l3 2-3 2H9z',Y)],
  ['big','Фугас','Огромная воронка',3,o(11,14,8,R)+l('M16 8l3-4',Y)+o(8,11,2,'#ffb3a6')],
  ['cluster','Кассета','В полёте делится на семь',3,o(12,7,5,O)+o(5,17,2.6,Y)+o(12,19,2.6,Y)+o(19,17,2.6,Y)],
  ['nade','Граната','Скачет, потом взрывается',3,f('M7 9h10v8a5 5 0 0 1-10 0z',G2)+f('M10 4h5v4h-5z',N)+l('M15 5h4v5',N)],
  ['hop','Попрыгун','Четыре взрыва подряд',2,l('M2 19q3-12 6 0q3-10 6 0q3-8 6 0',V)+o(20,17,3,Y)],
  ['roll','Каток','Катится под горку',3,l('M3 9l18 9',N)+o(10,7,5,O)+l('M10 4v6',INK,1.6)],
  ['drill','Бур','Проходит сквозь землю',3,f('M6 5h12L12 22z',N)+l('M7.5 9.5h9M9 14h6',INK,1.6)],
  ['napalm','Напалм','Горящая лужа',2,f('M12 2q8 8 6 14a6 6 0 0 1-12 0q0-4 3-6 0 3 2 3 2-4 1-11z',O)+f('M12 13q4 4 2 8h-4q-2-4 2-8z',Y)],
  ['laser','Лазер','Прожигает всё по прямой',2,l('M3 20L21 4',R,5)+l('M3 20L21 4','#fff',1.6)],
  ['home','Самонаводка','Сама ищет врага',2,f('M4 20l3-8L18 3l3 3-9 11z',N)+f('M4 20l3-8 5 5z',R)+o(16,8,1.8,B)],
  ['bolt','Молния','Бьёт с неба в точку попадания',2,f('M13 1L5 13h6l-2 10 10-13h-7z',Y)],
  ['air','Авиаудар','Самолёт сбрасывает шесть бомб',1,f('M2 10l20-3v4l-8 2-4 7H7l2-6-5 1z',B)],
  ['meteor','Метеориты','Девять камней с неба',1,o(8,16,5,O)+l('M12 12L21 3M8 9l6-6M15 16l6-6',R)],
  ['hole','Чёрная дыра','Засасывает землю и танки',1,o(12,12,10,V)+o(12,12,6,'#0b0620')+l('M2 12q10-6 20 0','#e7ccff',1.6)],
  ['nuke','Ядерная бомба','Полкарты в пыль',1,f('M4 9a8 6 0 0 1 16 0q0 4-5 4l2 8H7l2-8q-5 0-5-4z',O)+f('M8 8a4 3 0 0 1 8 0q0 2-4 2t-4-2z',Y)],
  ['dirt','Ком земли','Закапывает врага или строит стену',3,f('M2 20q2-12 10-13 8 1 10 13z','#b98a5e')+f('M4 14q3-7 8-7t8 7q-4-3-8-1-4-2-8 1z',G2)],
  ['jump','Телепорт','Переносит твой танк',2,l('M5 20a8 9 0 1 1 14 0',B)+l('M12 21v-9M8.5 15L12 11.5 15.500 15','#fff')],
  ['shield','Щит','Поглотит 50 урона, ход тратится',1,f('M12 2l9 3v7q0 7-9 10-9-3-9-10V5z',B)+f('M12 5l6 2v5q0 5-6 7z','#bfe2ff')],
  ['fix','Ремонт','Плюс 35 здоровья, ход тратится',1,f('M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',G2)],
  ['liz','Удар Годзиллы','Встаёт из моря и жжёт атомным лучом',1,f('M3 21q-1-9 4-13l1-4 3 2q5-3 10 1v4l-7 1 6 2-1 2-6 0q3 4 2 7z','#4f7a6c')+o(15,7.500,1.300,Y)+f('M5 9L1 8l3 5-3 1 2 4z',B)],
  ['ape','Удар Кинг-Конга','Бьёт кулаками, земля трясётся',1,f('M4 22q-2-9 3-11 0-9 5-9t5 9q5 2 3 11z','#6b4c3d')+f('M8.500 8q3.500-4 7 0v4q-3.500 3-7 0z','#c4a792')+o(10.500,8.500,1.100,INK)+o(13.500,8.500,1.100,INK)+l('M10 12h4',INK,1.500)],
  ['ufo','Удар пришельцев','Поднимают танк лучом и палят плазмой',1,f('M8 13l-4 10h16l-4-10z','#8cf5a8')+f('M7 9a5 6 0 0 1 10 0z','#bfe2ff')+f('M1 11q11-7 22 0-11 7-22 0z',V)+o(6,11,1.200,Y)+o(12,12,1.200,Y)+o(18,11,1.200,Y)],
  ['supply','Сброс ресурсов','Три ящика к твоему танку, ход тратится',1,f('M3 9a9 8 0 0 1 18 0z',R)+l('M4 9l5 7M20 9l-5 7','#fff',1.500)+f('M7 15h10v8H7z','#c98f4c')+l('M7 19h10','#8d5c28',1.600)]
].map(([id,n,d,c,i])=>({id,n,d,c,i:I(i)}));
/* самое мощное открывается с третьего хода каждого игрока */
const SUPER=['meteor','hole','nuke','liz','ape','ufo'];for(const a of ARMS)a.s=SUPER.includes(a.id);
const ORDER=['shell','triple','gun','big','cluster','nade','hop','roll','drill','napalm','laser','home','bolt','air','liz','ape','ufo','meteor','hole','nuke','dirt','jump','shield','fix','supply'];
const shut=i=>ARMS[i].s&&G.count<4;
const armIx=Object.fromEntries(ARMS.map((a,i)=>[a.id,i]));

/* ================= Состояние ================= */
const G={mode:'off',phase:'aim',turn:0,count:0,wind:0,sea:H-34,land:LANDS[0],li:0,seed:1,t:0,calm:0,shake:0,flash:0,wins:[0,0],slow:0,over:null};
let tanks=[],shots=[],jobs=[],fires=[],beams=[],bits=[],texts=[],crates=[],ops=[],planes=[],holes=[],giants=[];
const mask=new Uint8Array(W*H);let ground,gx,hush=false,surf=[];
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const solid=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&mask[(y|0)*W+(x|0)]===1;
const disc=(x,y,r,v)=>{for(let j=Math.max(0,Math.ceil(y-r));j<=Math.min(H-1,y+r);j++){const h=Math.sqrt(r*r-(j-y)**2),a=Math.max(0,Math.ceil(x-h)),b=Math.min(W-1,Math.floor(x+h));if(b>=a)mask.fill(v,j*W+a,j*W+b+1)}};
const circ=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7)};
const dig=(x,y,r,log=true)=>{if(log)ops.push([0,x|0,y|0,r|0]);disc(x,y,r,0);gx.globalCompositeOperation='source-atop';gx.fillStyle='rgba(38,20,14,.5)';circ(gx,x,y,r+Math.min(9,3+r*.12));gx.fill();gx.globalCompositeOperation='destination-out';gx.fillStyle='#000';circ(gx,x,y,r);gx.fill();gx.globalCompositeOperation='source-over'};
const pile=(x,y,r,log=true)=>{if(log)ops.push([1,x|0,y|0,r|0]);disc(x,y,r,1);gx.fillStyle=G.land.soil;circ(gx,x,y,r);gx.fill();gx.fillStyle=G.land.rock;for(let i=0;i<r/6;i++){const a=i*2.4,d=r*.75*Math.sqrt((i+.5)/(r/6));circ(gx,x+Math.cos(a)*d,y+Math.sin(a)*d,2+i%3);gx.fill()}gx.strokeStyle=G.land.top[1];gx.lineWidth=7;gx.beginPath();gx.arc(x,y,r-3,-2.6,-.55);gx.stroke()};
function terrain(seed,li){
  const Q=rng(seed),L=G.land=LANDS[li];G.li=li;G.seed=seed;ops=[];mask.fill(0);surf=[];
  const k=[...Array(5)].map((_,i)=>[(.0022+i*.0031)*(.75+Q()*.5),Q()*6.3,(130/(i+1.15))*(.6+Q()*.6)]),base=455+Q()*50;
  const spots=[[230+Q()*170],[W-230-Q()*170]];
  const raw=x=>{let y=base;for(const[a,b,c]of k)y+=Math.sin(x*a*2.4+b)*c*.62;return clamp(y,235,625)};
  for(const s of spots)s[1]=raw(s[0]);
  for(let x=0;x<W;x++){let y=raw(x);for(const[a,b]of spots){const t=Math.exp(-(((x-a)/64)**4));y=y*(1-t)+b*t}const e=Math.min(x-26,W-26-x);if(e<130){const t=clamp(e/130,0,1),q=t*t*(3-2*t);y=(H+30)*(1-q)+y*q}surf[x]=y;for(let j=Math.max(0,Math.ceil(y));j<H;j++)mask[j*W+x]=1}
  /* пещеры и летающие островки */
  const cut=[];for(let i=0;i<4;i++){const x=300+Q()*(W-600),y=(surf[x|0]||500)+80+Q()*90,n=4+Q()*4;let a=Q()*6.3;for(let j=0,X=x,Yy=y;j<n;j++){cut.push([X,Yy,20+Q()*20]);a+=(Q()-.5);X+=Math.cos(a)*26;Yy+=Math.sin(a)*12}}
  const isl=[];for(let i=0;i<1+Q()*2;i++){const x=480+Q()*(W-960),y=Math.min(330,(surf[x|0]||500)-150);if(y>120)for(let j=-3;j<=3;j++)isl.push([x+j*23,y+Math.abs(j)*-3+Q()*8,26-Math.abs(j)*4.2])}
  ground=document.createElement('canvas');ground.width=W;ground.height=H;gx=ground.getContext('2d');
  gx.beginPath();gx.moveTo(0,H);surf.forEach((y,x)=>gx.lineTo(x,y));gx.lineTo(W,H);gx.closePath();gx.fillStyle='#000';gx.fill();
  for(const[x,y,r]of isl){disc(x,y,r,1);circ(gx,x,y,r);gx.fill()}
  gx.globalCompositeOperation='source-atop';const s=gx.createLinearGradient(0,260,0,H);s.addColorStop(0,L.soil);s.addColorStop(1,L.deep);gx.fillStyle=s;gx.fillRect(0,0,W,H);
  gx.lineWidth=9;for(let i=0;i<9;i++){gx.strokeStyle=i%2?L.deep:L.rock;gx.globalAlpha=.16;gx.beginPath();for(let x=0;x<=W;x+=20)gx.lineTo(x,(surf[Math.min(W-1,x)]||H)*.55+230+i*44+Math.sin(x*.011+i)*13);gx.stroke()}
  gx.globalAlpha=1;for(let i=0;i<230;i++){const x=Q()*W,y=250+Q()*550,r=2+Q()*9;gx.fillStyle=L.deep;gx.beginPath();gx.ellipse(x+1.5,y+2,r*1.25,r,Q()*3,0,7);gx.fill();gx.fillStyle=L.rock;gx.beginPath();gx.ellipse(x,y,r*1.2,r*.9,Q()*3,0,7);gx.fill()}
  const rim=(w,c,d)=>{gx.strokeStyle=c;gx.lineWidth=w;gx.lineJoin='round';gx.beginPath();surf.forEach((y,x)=>x%3||gx.lineTo(x,y+d));gx.stroke();for(const[x,y,r]of isl){gx.beginPath();gx.arc(x,y+d,r-1,-2.7,-.44);gx.stroke()}};
  rim(30,L.top[1],0);gx.fillStyle=L.top[1];for(let x=4;x<W;x+=11){gx.beginPath();gx.ellipse(x,surf[x]+13,6,5+Q()*8,0,0,7);gx.fill()}rim(13,L.top[0],0);
  gx.globalCompositeOperation='source-over';for(const c of cut)dig(...c,false);
  return spots.map(q=>[q[0],q[1]]);
}
const tank=(i,x,y)=>({i,x,y,vx:0,vy:0,hp:100,ang:i?130:50,pow:60,fuel:170,tilt:0,shield:0,rec:0,roll:0,arm:0,ammo:ARMS.map(a=>a.c),dead:false,last:[],hurt:0});
function match(s){
  const seed=s?.seed||(Math.random()*1e9|0),li=s?s.li:(G.li+1+Math.floor(Math.random()*3))%4,sp=terrain(seed,li);
  shots=[];jobs=[];fires=[];beams=[];bits=[];texts=[];crates=[];planes=[];holes=[];giants=[];
  Object.assign(G,{phase:'aim',turn:s?s.turn:G.over===0||G.over===1?1-G.over:Math.round(Math.random()),count:s?.count||0,sea:s?.sea||H-34,t:0,calm:0,shake:0,flash:0,slow:0,over:null});
  tanks=sp.map(([x,y],i)=>tank(i,x,y-1));
  if(s){(s.ops||[]).forEach(q=>(q[0]?pile:dig)(q[1],q[2],q[3]));s.tanks.forEach((q,i)=>Object.assign(tanks[i],q,{ammo:ARMS.map((a,i)=>q.ammo[i]===undefined?a.c:q.ammo[i]<0?1/0:q.ammo[i])}))}
  else tanks[1-G.turn].shield=10; // второй по ходу стартует с маленьким щитом: первый выстрел даёт перевес
  begin(true);
}
const loot=()=>{if(Math.random()<.3)return'hp';let i;do i=1+Math.floor(Math.random()*(ARMS.length-1));while(ARMS[i].id==='supply'||ARMS[i].s&&Math.random()<.75);return i};
const me=()=>tanks[G.turn],foe=()=>tanks[1-G.turn];
function begin(first){
  const t=me();G.phase='aim';t.fuel=170;G.wind=Math.round(rand(-10,10));if(!t.ammo[t.arm]||shut(t.arm))t.arm=0;
  if(solid(t.x,t.y-16)||solid(t.x-16,t.y-20)||solid(t.x+16,t.y-20)){dig(t.x,t.y-21,36);puff(t.x,t.y-20,14,G.land.soil)}
  if(!first){G.count++;if(G.count%2===0&&crates.length<3)crates.push({x:rand(170,W-170),y:-30,vy:0,air:true,k:loot()});if(G.count>=22){G.sea-=16;toast('Вода поднимается!')}}
  hooks.turn();
}
/* ================= Физика ================= */
const box=(t,x,y)=>solid(x-17,y-3)||solid(x+17,y-3)||solid(x,y-1)||solid(x-16,y-20)||solid(x+16,y-20)||solid(x,y-33);
const stand=(x,y)=>solid(x-15,y)||solid(x+15,y)||solid(x,y)||solid(x-7,y)||solid(x+7,y);
/* опора под гусеницами или прямо в них: крошка в один пиксель тоже держит, иначе ход не кончится */
const rest=t=>stand(t.x,t.y+1)||stand(t.x,t.y+.5);
const shift=(t,dx)=>{const x=clamp(t.x+dx,20,W-20);for(let k=0;k<=3;k++)if(!box(t,x,t.y-k)){t.x=x;t.y-=k;for(let j=0;j<5&&!stand(t.x,t.y+1)&&t.vy>=0;j++)if(stand(t.x,t.y+j+2)){t.y+=j+1;break}return true}return false};
function stepTank(t,dt){
  if(t.gone)return;t.rec=Math.max(0,t.rec-dt*5);t.hurt=Math.max(0,t.hurt-dt*2);
  const on=rest(t);
  if(!on||t.vy<0){t.vy+=430*G.land.g*dt;let d=t.vy*dt;const s=Math.sign(d);while(Math.abs(d)>0){const q=s*Math.min(1,Math.abs(d));if(s>0?stand(t.x,t.y+q+.5):solid(t.x,t.y-35)){if(s>0&&t.vy>340){harm(t,(t.vy-340)*.07);puff(t.x,t.y,8,G.land.soil)}t.vy=0;break}t.y+=q;d-=q}}
  else t.vy=0;
  if(Math.abs(t.vx)>4){let d=t.vx*dt;const s=Math.sign(d);while(Math.abs(d)>0){const q=s*Math.min(1,Math.abs(d));if(!shift(t,q)){t.vx=0;break}d-=q}t.vx*=Math.exp(-dt*(on?5:.6))}else t.vx=0;
  const gy=x=>{for(let j=-18;j<19;j++)if(solid(x,t.y+j))return j;return 19};const a=on?Math.atan2(gy(t.x+16)-gy(t.x-16),32):t.tilt*.96;t.tilt+=(clamp(a,-.8,.8)-t.tilt)*Math.min(1,dt*12);
  if(t.y>G.sea+14&&!t.dead){t.hp=0;t.dead=true;t.gone=true;splash(t.x);say(t.x,G.sea-40,'Утонул!','#fff')}
  for(const c of crates)if(!c.got&&!t.dead&&Math.abs(c.x-t.x)<36&&Math.abs(c.y-t.y)<40){c.got=true;S('crate');if(c.k==='hp'){t.hp=Math.min(100,t.hp+25);say(t.x,t.y-66,'+25 здоровья',G2)}else{t.ammo[c.k]++;say(t.x,t.y-66,'+1 '+ARMS[c.k].n,Y)}hooks.hud()}
}
const harm=(t,d)=>{if(t.dead)return;d=Math.round(d);if(d<=0)return;if(t.shield>0){const a=Math.min(t.shield,d);t.shield-=a;d-=a;say(t.x-14,t.y-78,'щит '+a,'#bfe2ff')}if(d>0){t.hp=Math.max(0,t.hp-d);t.hurt=1;say(t.x,t.y-60,'−'+d,SIDE[t.i].l)}hooks.hud()};
function boom(x,y,r,p,q={}){
  if(!q.nodig)dig(x,y,q.dig||r);
  for(const t of tanks){if(t.gone)continue;const dx=t.x-x,dy=t.y-18-y,d=hyp(dx,dy),R2=r+25;if(d<R2){const k=1-d/R2;harm(t,p*Math.min(1,.2+k*1.15));const kn=q.push??1;t.vx+=(dx/(d||1))*k*(150+r*1.5)*kn;t.vy-=k*(90+r*1.1)*kn;if(t.vy<0)t.y-=1}}
  for(const c of crates)if(hyp(c.x-x,c.y-12-y)<r+10&&!c.got){c.got=true;puff(c.x,c.y-12,8,'#c08a4e')}
  G.shake=Math.min(1.6,G.shake+r/70);S('boom',r);
  bits.push({k:'ring',x,y,l:.35,L:.35,r:r*1.25},{k:'ball',x,y,l:.32,L:.32,r:r*1.08});
  const n=Math.min(46,10+r*.45);for(let i=0;i<n;i++){const a=rand(-3.5,.4),v=rand(60,170+r*2.3);bits.push({k:'chunk',x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,l:rand(.6,1.5),L:1.5,r:rand(2,6),c:i%3?G.land.soil:i%2?G.land.top[1]:G.land.rock})}
  for(let i=0;i<n*.6;i++){const a=rand(0,6.3),v=rand(10,40+r*.8);bits.push({k:'smoke',x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,l:rand(.6,1.4),L:1.4,r:rand(r*.12,r*.32)+4,c:i%3?'#5b5563':'#ffb347'})}
  if(bits.length>620)bits.splice(0,bits.length-620);
}
const puff=(x,y,n,c)=>{for(let i=0;i<n;i++)bits.push({k:'chunk',x,y,vx:rand(-110,110),vy:rand(-190,-20),l:rand(.4,.9),L:.9,r:rand(2,5),c})};
const splash=x=>{S('splash');for(let i=0;i<18;i++)bits.push({k:'chunk',x:x+rand(-10,10),y:G.sea,vx:rand(-90,90),vy:rand(-300,-80),l:rand(.5,1),L:1,r:rand(2,5),c:G.land.sea[0]})};
const say=(x,y,t,c)=>{const n=texts.filter(q=>Math.abs(q.x-x)<70&&q.l>1).length;texts.push({x,y:y-n*20,t,c,l:1.7})};
const after=(t,f)=>jobs.push({t,f});
const normal=(x,y)=>{let nx=0,ny=0;for(let i=0;i<16;i++){const a=i*.3927;for(const r of[4,8])if(solid(x+Math.cos(a)*r,y+Math.sin(a)*r)){nx-=Math.cos(a);ny-=Math.sin(a)}}const d=hyp(nx,ny);return d<.01?[0,-1]:[nx/d,ny/d]};
const muzzle=t=>{const a=t.ang*Math.PI/180,s=Math.sin(t.tilt);return[t.x+s*26+Math.cos(a)*45,t.y-26-Math.sin(a)*45,Math.cos(a),-Math.sin(a)]};
const shoot=q=>{const p={t:0,g:1,w:1,rad:5,c:'#2b2f45',own:me(),vx:0,vy:0,trail:[],...q};shots.push(p);return p};
const blast=(r,p)=>q=>{boom(q.x,q.y,r,p);return true};
const bounce=(p,k,fr=.8)=>{p.x=p.px;p.y=p.py;const[nx,ny]=normal(p.x,p.y),d=p.vx*nx+p.vy*ny;if(d<0){const tx=p.vx-d*nx,ty=p.vy-d*ny;p.vx=tx*fr-d*nx*k;p.vy=ty*fr-d*ny*k}p.x+=nx*1.2;p.y+=ny*1.2;return-d};
function stepShot(p,dt){
  p.t+=dt;if(p.t>14||(p.tick&&p.tick(p,dt)===true))return false;
  p.vy+=430*G.land.g*p.g*dt;p.vx+=G.wind*10*p.w*dt;
  const n=Math.max(1,Math.ceil(hyp(p.vx,p.vy)*dt/3));
  for(let i=0;i<n;i++){p.px=p.x;p.py=p.y;p.x+=p.vx*dt/n;p.y+=p.vy*dt/n;
    if(p.y>G.sea){splash(p.x);return false}if(p.x<-500||p.x>W+500)return false;
    let h=null;for(const t of tanks)if(!t.gone&&(t!==p.own||p.t>.3)&&hyp(p.x-t.x,p.y-t.y+18)<22+p.rad)h=t;
    if(h||(!p.ghost&&solid(p.x,p.y))){if(p.hit(p,h)===true)return false;break}}
  if(p.log&&(p.n=(p.n||0)+1)%3===0)p.log.push([p.x,p.y]);
  if(p.smoke&&Math.random()<.7)bits.push({k:'smoke',x:p.x,y:p.y,vx:rand(-8,8),vy:rand(-14,4),l:.5,L:.5,r:p.smoke,c:p.sc||'#e8e4ea'});
  return true;
}
/* ================= Что делает каждое оружие ================= */
function fire(){
  const t=me(),a=ARMS[t.arm];if(G.phase!=='aim'||!t.ammo[t.arm]||shut(t.arm)||hush)return;
  t.ammo[t.arm]--;G.phase='fly';G.calm=0;hooks.hud();
  const[x,y,cx,cy]=muzzle(t),v=t.pow*9.2,base={x,y,vx:cx*v,vy:cy*v,own:t},en=foe();t.last=[];
  const gun=(k=1)=>{t.rec=1;S('shot',k);for(let i=0;i<9;i++)bits.push({k:'smoke',x,y,vx:cx*rand(20,120),vy:cy*rand(20,120),l:.5,L:.5,r:rand(4,9)*k,c:i%2?'#fff3c4':'#ffb347'})};
  const main=q=>shoot({...base,log:t.last,smoke:3,main:true,...q}),turn=(d,k=1)=>{const r=(t.ang+d)*Math.PI/180;return{vx:Math.cos(r)*v*k,vy:-Math.sin(r)*v*k}};
  switch(a.id){
    case'shell':gun();main({hit:blast(46,36)});break;
    case'triple':gun(1.2);[-5,0,5].forEach((d,i)=>main({...turn(d),log:i===1?t.last:null,hit:blast(36,25)}));break;
    case'gun':for(let i=0;i<14;i++)after(i*.075,()=>{t.rec=.6;S('tick');const d=rand(-2.6,2.6);main({...turn(d,rand(.97,1.03)),rad:2,smoke:0,c:Y,log:i?null:t.last,hit:(p,h)=>{dig(p.x,p.y,10);if(h)harm(h,5);puff(p.x,p.y,3,h?Y:G.land.soil);S('tick');return true}})});break;
    case'big':gun(1.6);main({rad:9,c:R,hit:blast(88,46)});break;
    case'cluster':{gun(1.2);const split=(p,up)=>{S('pop');for(let i=0;i<7;i++)shoot({x:p.x,y:p.y-(up?8:0),own:t,vx:p.vx*(up?.15:.75)+(i-3)*48,vy:(up?-230:-60)-Math.abs(3-i)*-9,rad:4,c:Y,smoke:2,hit:blast(36,22)});return true};main({rad:8,c:O,tick:p=>p.vy>40&&p.t>.35?split(p):0,hit:p=>{boom(p.x,p.y,28,16);p.x=p.px;p.y=p.py;return split(p,1)}});break}
    case'nade':gun();main({c:G2,rad:6,spin:1,tick:p=>p.t0&&p.t-p.t0>1.1||p.t>8?blast(72,46)(p):0,hit:(p,h)=>{if(h&&h!==t)return blast(72,46)(p);p.t0=p.t0||p.t;if(bounce(p,.42,.7)>70)S('tock')}});break;
    case'hop':gun();main({c:V,rad:7,left:4,tick:p=>{p.cool=(p.cool||0)-1/60},hit:p=>{const vx=p.vx;boom(p.x,p.y,42,27,{push:.55});if(--p.left<=0)return true;p.x=p.px;p.y-=8;p.vx=clamp(vx*.8,-260,260);p.vy=-330}});break;
    case'roll':gun();main({c:O,rad:9,spin:1,hit:(p,h)=>{if(h&&h!==t||h&&p.t>1.2)return blast(58,42)(p);p.down=true;bounce(p,.12,.995)},tick:p=>{if(!p.down)return;p.w=0;p.life=(p.life||0)+1/60;p.idle=hyp(p.vx,p.vy)<26?(p.idle||0)+1/60:0;if(p.life>6||p.idle>.5)return blast(58,42)(p)}});break;
    case'drill':gun();main({c:N,rad:6,shape:'drill',hit:(p,h)=>{if(h)return blast(68,50)(p);if(!p.in){p.in=.001;p.ghost=true;const s=290/(hyp(p.vx,p.vy)||1);p.vx*=s;p.vy*=s;p.g=p.w=0;S('drill')}},tick:(p,dt)=>{if(!p.in)return;p.in+=dt;dig(p.x,p.y,10);if(Math.random()<.5)puff(p.x,p.y,1,G.land.soil);if(p.in>.95||(p.in>.12&&!solid(p.x+p.vx*.06,p.y+p.vy*.06)&&!solid(p.x+p.vx*.1,p.y+p.vy*.1)))return blast(68,50)(p)}});break;
    case'napalm':gun(1.2);main({c:O,rad:8,sc:'#ffb347',hit:p=>{boom(p.x,p.y,24,10);S('fire');for(let i=0;i<30;i++)fires.push({x:p.px+rand(-6,6),y:p.py-8,vx:rand(-150,150),vy:rand(-230,-30),l:rand(2.4,4),s:rand(.7,1.3)});return true}});break;
    case'laser':{t.rec=.4;S('laser');let X=x,Yy=y,hit=false,n=0;for(;n<330;n++){X+=cx*4;Yy+=cy*4;if(Yy>G.sea||X<-40||X>W+40||Yy<-300)break;if(solid(X,Yy)&&n%2===0)dig(X,Yy,10);if(!hit&&hyp(X-en.x,Yy-en.y+18)<26&&!en.dead){hit=true;harm(en,34);en.vx+=cx*90;puff(X,Yy,12,Y)}}beams.push({x,y,X,Y:Yy,l:.6,L:.6,c:R});G.shake=.5;after(.7,()=>{});break}
    case'home':gun();main({c:R,shape:'rocket',sc:'#ffb347',smoke:4,tick:(p,dt)=>{if(p.t<.45||p.t>7)return;const dx=en.x-p.x,dy=en.y-18-p.y,d=hyp(dx,dy)||1;p.g=.25;p.w=0;p.vx+=dx/d*1500*dt;p.vy+=dy/d*1500*dt;const s=hyp(p.vx,p.vy);if(s>520){p.vx*=520/s;p.vy*=520/s}},hit:blast(52,42)});break;
    case'bolt':gun();main({c:Y,hit:p=>{const X=p.x,Yy=p.y;S('zap');G.flash=.5;const z=[[X+rand(-60,60),-200]];for(let i=1;i<12;i++)z.push([X+rand(-26,26)*(1-i/12),-200+(Yy+200)*i/12]);z.push([X,Yy]);beams.push({z,l:.5,L:.5,c:Y});for(let i=0;i<5;i++)dig(X+rand(-6,6),Yy+i*22,18-i*2);boom(X,Yy,54,42);after(.5,()=>{});return true}});break;
    case'air':gun(.8);main({c:B,sc:'#ff7ab0',hit:p=>{const X=p.x,d=Math.random()<.5?1:-1;S('plane');planes.push({x:X-d*900,y:70,d,v:700});for(let i=0;i<6;i++)after(1.05+i*.13,()=>{S('tick');shoot({x:X+d*(i-2.5)*46-d*40,y:80,vx:d*60,vy:60,w:.2,own:t,rad:6,c:R,smoke:2,hit:blast(42,19)})});return true}});break;
    case'meteor':gun(.8);main({c:O,hit:p=>{const X=p.x;boom(X,p.y,20,8);for(let i=0;i<9;i++)after(.5+i*.22,()=>{const s=rand(-190,190),k=rand(-.35,.35);shoot({x:X+s-k*700,y:-160,vx:k*560,vy:560,g:.2,w:0,own:t,rad:9,c:O,smoke:7,sc:'#ff7a2e',hit:blast(rand(34,48),24)})});return true}});break;
    case'hole':gun(1.2);main({c:V,rad:7,sc:V,hit:p=>{S('hole');holes.push({x:p.px,y:p.py-46,t:0});return true}});break;
    case'nuke':gun(1.8);main({c:Y,rad:11,shape:'rocket',smoke:6,hit:p=>{const X=p.x,Yy=p.y;boom(X,Yy,178,58,{dig:138,push:.6});G.flash=1;G.shake=2.2;S('nuke');for(let i=0;i<60;i++){const u=i/60;after(u*.9,()=>{bits.push({k:'smoke',x:X+rand(-16,16),y:Yy-u*250,vx:u>.62?rand(-150,150):rand(-12,12),vy:rand(-34,-4),l:rand(1.4,2.6),L:2.6,r:rand(18,34)+(u>.62?14:0),c:i%3?'#6b5a5e':i%2?'#ff8a2a':'#ffd98a'})})}return true}});break;
    case'dirt':gun();main({c:G.land.soil,rad:9,sc:G.land.soil,hit:p=>{S('thud');for(const[a,b,r]of[[0,-26,48],[-40,-8,30],[40,-8,30]])pile(clamp(p.px+a,30,W-30),p.py+b,r);puff(p.x,p.y-40,16,G.land.soil);return true}});break;
    case'jump':gun(.8);main({c:B,sc:'#9fd6ff',smoke:4,hit:p=>{S('warp');for(const[X,Yy]of[[t.x,t.y-13],[p.px,p.py-13]])for(let i=0;i<20;i++)bits.push({k:'smoke',x:X,y:Yy,vx:rand(-90,90),vy:rand(-90,90),l:.7,L:.7,r:rand(3,9),c:i%2?B:'#fff'});t.x=clamp(p.px,24,W-24);t.y=p.py-2;t.vx=t.vy=0;if(box(t,t.x,t.y))dig(t.x,t.y-21,36);return true}});break;
    case'liz':case'ape':case'ufo':gun(.8);main({c:a.id==='liz'?'#7fe3ff':a.id==='ape'?'#c98f4c':'#8cf5a8',sc:'#fff',smoke:4,hit:p=>{giants.push({k:a.id,x:clamp(p.px,40,W-40),y:p.py,t:0,own:t,d:p.px>t.x?1:-1});return true}});break;
    case'supply':S('plane');planes.push({x:t.x-900,y:70,d:1,v:700});[0,-105,105].forEach((d,i)=>after(1.15+i*.12,()=>crates.push({x:clamp(t.x+d,60,W-60),y:60,vy:0,air:true,fast:true,k:i?loot():'hp'})));break;
    case'shield':t.shield=50;S('warp');say(t.x,t.y-66,'Щит 50','#bfe2ff');after(.8,()=>{});break;
    case'fix':{const d=Math.min(35,100-t.hp);t.hp+=d;S('crate');say(t.x,t.y-66,'+'+Math.round(d),G2);after(.8,()=>{});break}
  }
  hooks.hud();
}
/* ================= Гиганты ================= */
const cross=(q,p,v)=>p<v&&q.t>=v,ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
/* верх видимой части мира: гиганты не должны вылезать за край экрана */
const roof=()=>sc?Math.max(0,-oy/sc):0;
const lizAt=q=>{const k=(G.sea+20-Math.max(clamp(q.y-170,215,430),roof()+105))/392,X=clamp(q.x-q.d*430,60,W-60),up=ease(q.t/1.1)*(1-ease((q.t-4)/.9));return{k,X,up,Y:G.sea+20+(1-up)*430*k,mx:X+q.d*122*k,my:G.sea+20-392*k}};
const GIANT={
  liz(q,dt,p){if(p===0){S('rise');G.shake=1}if(cross(q,p,.75))S('roar');if(cross(q,p,1.6))S('charge');if(q.t<2.3||q.t>3.7){q.ray=null;if(cross(q,p,3.72))boom(q.x,q.y,58,LIZ.end);if(q.t>4.9)q.end=true;return}
    const a=lizAt(q),u=(q.t-2.3)/1.4,ex=q.x+q.d*(u-.5)*150,ey=q.y+6,dx=ex-a.mx,dy=ey-a.my,L=hyp(dx,dy)||1,nx=dx/L,ny=dy/L;let X=a.mx,Yy=a.my,n=0;while(n<L+260&&!solid(X,Yy)&&Yy<G.sea){X+=nx*4;Yy+=ny*4;n+=4}q.ray=[a.mx,a.my,X,Yy];G.shake=Math.max(G.shake,.45);
    if(cross(q,p,2.31))S('ray');q.tick=(q.tick||0)-dt;if(q.tick<=0){q.tick=.14;for(let i=0;i<4;i++)dig(X+nx*i*13,Yy+ny*i*13,17);puff(X,Yy,7,'#7fe3ff');for(const t of tanks){if(t.gone)continue;const k=clamp((t.x-a.mx)*nx+(t.y-18-a.my)*ny,0,n+30);if(hyp(a.mx+nx*k-t.x,a.my+ny*k-t.y+18)<34)harm(t,LIZ.ray)}}},
  ape(q,dt,p){if(p===0){S('rise');G.shake=.8}if(cross(q,p,.7))S('roar2');for(const v of[1,1.2,1.4,1.6])if(cross(q,p,v)){S('chest');G.shake=Math.max(G.shake,.5)}
    if(cross(q,p,2.35)){boom(q.x-48,q.y+4,46,0);boom(q.x+48,q.y+4,46,0);boom(q.x,q.y,76,APE.hit);S('nuke');G.shake=2;for(const t of tanks){if(t.gone)continue;const d=Math.abs(t.x-q.x);if(d<430&&stand(t.x,t.y+2)){t.vy=-190*(1-d/600);t.y-=1;t.vx+=(t.x<q.x?-1:1)*50*(1-d/430);harm(t,APE.quake*(1-d/430))}}for(let i=-8;i<=8;i++)puff(q.x+i*46,(surf[clamp(q.x+i*46|0,0,W-1)]||q.y),2,G.land.soil)}
    if(q.t>3.9)q.end=true},
  ufo(q,dt,p){q.Y=Math.max(clamp(q.y-240,135,460),roof()+75);if(p===0)S('ufo');if(q.t>.95&&q.t<2.5){if(Math.random()<.4)bits.push({k:'suck',x:q.x+rand(-60,60),y:q.y+rand(-10,20),h:{x:q.x,y:q.Y},l:.7,L:.7,r:5,c:'#8cf5a8'});for(const t of tanks)if(!t.gone&&Math.abs(t.x-q.x)<105&&t.y>q.Y&&t.y<q.y+150){t.vy=clamp((q.Y+105-t.y)*3,-150,60)-430*G.land.g*dt;t.vx=(q.x-t.x)*2.4;t.up=q;if(t.vy<0)t.y-=.4}}
    if(cross(q,p,2.5))for(const t of tanks)if(t.up===q){t.up=null;t.vy=60;harm(t,UFO.drop)}
    for(let i=0;i<5;i++)if(cross(q,p,2.65+i*.17)){S('laser');const s=(i%3-1)*70,X=q.x+s;shoot({x:X,y:q.Y+(s?-14:24),vx:-s*.5+rand(-50,50),vy:560,g:0,w:0,own:null,rad:6,c:'#8cf5a8',smoke:3,sc:'#8cf5a8',hit:blast(34,UFO.bolt)})}
    if(q.t>4.4)q.end=true}
};
const LIZ={ray:8,end:22},APE={hit:48,quake:12},UFO={drop:14,bolt:15};
function step(dt){
  G.t+=dt;G.shake=Math.max(0,G.shake-dt*2.2);G.flash=Math.max(0,G.flash-dt*1.1);
  const t=me();
  if(G.phase==='aim'&&t.go&&t.fuel>0&&!t.dead){const d=Math.min(t.fuel,95*dt)*t.go;let left=Math.abs(d),ok=false;while(left>0){const q=Math.min(1,left);if(!shift(t,q*t.go))break;ok=true;left-=q}if(ok){t.fuel-=Math.abs(d);t.roll+=d;if((G.eng=(G.eng||0)-dt)<0){G.eng=.09;S('engine')}hooks.fuel()}}
  for(const q of jobs.slice()){q.t-=dt;if(q.t<=0){jobs.splice(jobs.indexOf(q),1);q.f()}}
  for(const q of shots.slice())if(!stepShot(q,dt))shots.splice(shots.indexOf(q),1);
  for(const h of holes){h.t+=dt;const r=Math.min(100,24+h.t*34);for(const k of tanks){if(k.gone)continue;const dx=h.x-k.x,dy=h.y-k.y+13,d=hyp(dx,dy);if(d<330&&d>14){const p=(1-d/330)*1500*dt;k.vx+=dx/d*p*1.3;k.vy+=dy/d*p-(d<190?430*G.land.g*dt*.8:0);if(k.vy<0)k.y-=.6}}
    if(Math.random()<.65){const a=rand(0,6.3),X=h.x+Math.cos(a)*r*rand(.4,1),Yy=h.y+Math.sin(a)*r*rand(.4,1);if(solid(X,Yy)){dig(X,Yy,rand(9,17));bits.push({k:'suck',x:X,y:Yy,h,l:.6,L:.6,r:5,c:G.land.soil})}}if(h.t>2.5){h.end=true;boom(h.x,h.y,96,44)}}
  holes=holes.filter(h=>!h.end);
  for(const q of giants){const p=q.t;q.t+=dt;GIANT[q.k](q,dt,p)}giants=giants.filter(q=>!q.end);
  /* огонь стекает и жжёт */
  const burn=new Map();for(const q of fires){q.l-=dt;q.vy+=430*dt;const x=q.x+q.vx*dt,y=q.y+q.vy*dt;if(solid(x,y)){if(!solid(x,q.y))q.x=x;else q.vx*=-.3;q.vy=0;q.vx*=.93;const s=normal(q.x,q.y+2)[0];q.vx+=s*60*dt;if(Math.random()<dt*.35)dig(q.x,q.y+3,6)}else{q.x=x;q.y=y}if(q.y>G.sea)q.l=0;for(const k of tanks)if(!k.dead&&hyp(k.x-q.x,k.y-14-q.y)<31)burn.set(k,(burn.get(k)||0)+1);if(Math.random()<.12)bits.push({k:'smoke',x:q.x,y:q.y-8,vx:rand(-8,8),vy:-50,l:.6,L:.6,r:4,c:'#4a4550'})}
  fires=fires.filter(q=>q.l>0);for(const[k,n]of burn){k.heat=(k.heat||0)+dt*(5+Math.min(6,n)*1.3);if(k.heat>=4){harm(k,4);k.heat-=4}}
  for(const p of planes)p.x+=p.d*p.v*dt;planes=planes.filter(p=>Math.abs(p.x-W/2)<2400);
  for(const c of crates){if(c.got)continue;if(!solid(c.x,c.y+1)){c.vy=c.air?(c.fast?170:70):c.vy+430*dt;c.y+=c.vy*dt;while(solid(c.x,c.y))c.y--}else{c.air=false;c.vy=0}if(c.y>G.sea){c.got=true;splash(c.x)}}crates=crates.filter(c=>!c.got);
  for(const k of tanks)stepTank(k,dt);
  for(const b of bits){b.l-=dt;if(b.k==='chunk'){b.vy+=430*dt;b.x+=b.vx*dt;b.y+=b.vy*dt}else if(b.k==='smoke'){b.x+=b.vx*dt+G.wind*dt*2;b.y+=b.vy*dt;b.vx*=.97}else if(b.k==='suck'){b.x+=(b.h.x-b.x)*dt*6;b.y+=(b.h.y-b.y)*dt*6}}bits=bits.filter(b=>b.l>0);
  for(const b of beams)b.l-=dt;beams=beams.filter(b=>b.l>0);for(const q of texts){q.l-=dt;q.y-=dt*24}texts=texts.filter(q=>q.l>0);
  /* конец хода */
  if(G.phase==='aim'){if(t.dead||t.hp<=0){G.phase='fly';G.calm=0}return}
  if(G.phase!=='fly')return;
  const busy=shots.length||jobs.length||fires.length||holes.length||giants.length||crates.some(c=>c.fast&&c.air)||planes.some(p=>p.x>-200&&p.x<W+200)||tanks.some(k=>!k.gone&&(Math.abs(k.vx)>5||Math.abs(k.vy)>8||!rest(k)));
  G.calm=busy?0:G.calm+dt;if(G.calm<.55)return;G.calm=0;
  const dying=tanks.find(k=>k.hp<=0&&!k.gone);if(dying){dying.dead=dying.gone=true;boom(dying.x,dying.y-10,62,26);puff(dying.x,dying.y-10,24,SIDE[dying.i].c);return}
  const live=tanks.filter(k=>!k.dead);if(live.length<2){G.phase='over';G.over=live.length?live[0].i:2;if(live.length)G.wins[G.over]++;hooks.over();return}
  G.turn=1-G.turn;begin();
}

/* ================= Звук ================= */
let ac,out,nz,mute=false;
const audio=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}ac.resume().catch(()=>{});if(out)return;const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=10;c.connect(ac.destination);out=ac.createGain();out.gain.value=mute?0:.8;out.connect(c);nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1};
const ev=(v,t,n)=>{const g=ac.createGain();g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+t);g.connect(out);return g};
const tn=(f,f2,t,v=.2,type='sine',d=0)=>{const n=ac.currentTime+d,q=ac.createOscillator();q.type=type;q.frequency.setValueAtTime(f,n);q.frequency.exponentialRampToValueAtTime(f2,n+t);q.connect(ev(v,t,n));q.start(n);q.stop(n+t)};
const ns=(f,f2,t,v=.3,type='lowpass',d=0)=>{const n=ac.currentTime+d,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=nz;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+t);s.connect(b).connect(ev(v,t,n));s.start(n,Math.random()*.5);s.stop(n+t)};
const SFX={shot:k=>{ns(1800,200,.22,.5);tn(190*(1.3-k*.3),45,.22,.5)},boom:r=>{const k=clamp(r/80,.35,2);ns(1500/k,60,.35+k*.55,.4+k*.3);tn(110/k,26,.3+k*.5,.45+k*.25)},nuke:()=>{ns(700,40,3,.9);tn(60,20,2.8,.9)},tick:()=>ns(3200,900,.05,.18,'bandpass'),tock:()=>tn(420,260,.07,.2,'triangle'),pop:()=>tn(500,1200,.12,.16,'square'),laser:()=>{tn(1900,240,.55,.16,'sawtooth');tn(2400,300,.5,.1,'square')},zap:()=>{ns(6000,500,.5,.6,'highpass');tn(90,30,.8,.7)},plane:()=>{tn(90,140,1.3,.16,'sawtooth');tn(140,75,1.2,.16,'sawtooth',1.3)},drill:()=>{for(let i=0;i<9;i++)tn(130+i*9,100,.09,.14,'sawtooth',i*.1)},fire:()=>ns(900,300,2.4,.25,'bandpass'),hole:()=>{tn(50,240,2.5,.4);tn(75,330,2.5,.12,'sawtooth')},warp:()=>{tn(300,1400,.35,.16);tn(450,1900,.35,.08,'triangle',.06)},thud:()=>ns(500,80,.3,.7),splash:()=>ns(2600,400,.5,.3,'bandpass'),crate:()=>[660,880,1320].forEach((q,i)=>tn(q,q,.14,.12,'square',i*.08)),engine:()=>tn(74,58,.1,.13,'sawtooth'),turn:()=>{tn(520,520,.09,.1,'square');tn(780,780,.12,.1,'square',.1)},click:()=>tn(900,700,.03,.06,'square'),rise:()=>{ns(300,60,1.4,.7);tn(38,55,1.3,.5)},roar:()=>{tn(210,620,.25,.22,'sawtooth');tn(620,130,1.2,.26,'sawtooth',.22);tn(655,121,1.2,.2,'square',.24);ns(2400,500,1.4,.4,'bandpass')},roar2:()=>{tn(95,190,.2,.3,'sawtooth');tn(190,62,1,.34,'sawtooth',.18);ns(900,240,1.1,.6,'bandpass')},chest:()=>{tn(120,58,.13,.7);ns(400,90,.1,.4)},charge:()=>{for(let i=0;i<6;i++)tn(300+i*140,360+i*170,.11,.13,'triangle',i*.1)},ray:()=>{tn(170,90,1.4,.24,'sawtooth');tn(1400,700,1.4,.09,'sawtooth');ns(5000,1200,1.4,.3,'bandpass')},ufo:()=>{for(let i=0;i<13;i++)tn(i%2?520:760,i%2?760:520,.17,.09,'sine',i*.17)},win:()=>[523,659,784,1047,784,1047].forEach((q,i)=>tn(q,q,.22,.13,'square',i*.14))};
const S=(k,v)=>{if(ac&&out&&!mute&&G.mode!=='test')SFX[k](v)};

/* ================= Рисование ================= */
let cv,g,vw=0,vh=0,dpr=1,sc=1,camX=0,oy=0,api,touch=false,peek=false,clouds=[],hills=[],raf=0,prev=0,aimId=null;
const fit=()=>{const w=innerWidth,h=innerHeight,p=$('tkp').offsetHeight,d=Math.min(2,devicePixelRatio||1);if(w!==vw||h!==vh||d!==dpr){vw=w;vh=h;dpr=d;cv.width=w*d;cv.height=h*d}
  const a=h-p,full=Math.min(w/W,a/600);sc=full>=.4?full:Math.min(a/600,w/820);oy=h-p-H*sc;$('tkeye').hidden=W*sc<=w*1.05};
const focus=()=>{if(peek)return foe().x;const s=shots.filter(q=>q.main).concat(shots)[0];if(s&&G.phase==='fly')return s.x;if(giants[0]){const q=giants[0];return q.k==='liz'&&q.t<2.2?(lizAt(q).X+q.x)/2:q.x}if(holes[0])return holes[0].x;if(G.phase==='fly'&&(G.calm===0||jobs.length))return null;return me().x+(me().ang<90?1:-1)*90};
const cam=(dt,snap)=>{const v=vw/sc,t=focus();let x=t===null?camX:t-v/2;x=v>=W?(W-v)/2:clamp(x,0,W-v);camX=snap||v>=W?x:camX+(x-camX)*(1-Math.exp(-dt*(G.phase==='fly'?5:4)))};
const back=()=>{const L=G.land,q=g.createLinearGradient(0,0,0,vh);q.addColorStop(0,L.sky[0]);q.addColorStop(.85,L.sky[1]);g.fillStyle=q;g.fillRect(0,0,vw,vh);
  const sx=vw*.76-camX*.02,sy=Math.max(90,vh*.2);g.fillStyle='rgba(255,246,205,.28)';circ(g,sx,sy,62);g.fill();g.fillStyle='#fff6cd';circ(g,sx,sy,38);g.fill();
  if(G.li===2){g.fillStyle='#fff';for(let i=0;i<50;i++)g.fillRect((i*197.3)%vw,(i*83.7)%(vh*.5),i%3?1.5:2.5,i%3?1.5:2.5)}
  if(G.li!==3)for(const c of clouds){const x=((c.x+G.t*c.v-camX*.1*sc)%(vw+300)+vw+300)%(vw+300)-150,y=c.y*vh;g.fillStyle=`rgba(255,255,255,${c.a})`;for(const[a,b,r]of[[0,0,20],[24,-9,26],[52,0,20],[26,6,22]]){circ(g,x+a*c.s,y+b*c.s,r*c.s);g.fill()}}
  hills.forEach((h,i)=>{g.fillStyle=L.far[i];g.beginPath();g.moveTo(0,vh);for(let x=0;x<=vw+12;x+=12){const u=(x+camX*sc*(.15+i*.18))/Math.max(.55,sc);g.lineTo(x,oy+H*sc*(.52+i*.12)+(Math.sin(u*.006+h)*52+Math.sin(u*.0137+h*2)*24)*sc)}g.lineTo(vw,vh);g.fill()})};
const sea=(k)=>{const y=G.sea+Math.sin(G.t*1.6+k*2)*3+k*7-7,a=camX-20,b=camX+vw/sc+20;const q=g.createLinearGradient(0,y,0,H);q.addColorStop(0,G.land.sea[0]);q.addColorStop(1,G.land.sea[1]);g.globalAlpha=k?.82:1;g.fillStyle=q;g.beginPath();g.moveTo(a,H+300);for(let x=a;x<=b+14;x+=14)g.lineTo(x,y+Math.sin(x*.028+G.t*2+k*2.4)*4);g.lineTo(b,H+300);g.fill();g.globalAlpha=1;if(k){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2.5;g.beginPath();for(let x=a;x<=b+14;x+=14)g.lineTo(x,y+Math.sin(x*.028+G.t*2+k*2.4)*4);g.stroke()}};
const drawTank=q=>{if(q.gone)return;g.save();g.translate(q.x,q.y);g.scale(1.36,1.36);const t={...q,x:0,y:0};paintTank(t,q===me());g.restore()};
const paintTank=(t,act)=>{const C=SIDE[t.i],a=t.ang*Math.PI/180,sx=t.x+Math.sin(t.tilt)*19;g.lineJoin=g.lineCap='round';
  g.save();g.translate(sx,t.y-19);g.rotate(-a);const r=t.rec*8;g.fillStyle=INK;rr(4-r,-5.5,31,11,4);g.fill();g.fillStyle=C.d;rr(6-r,-3.5,22,7,2);g.fill();g.fillStyle=INK;rr(27-r,-7,10,14,3);g.fill();g.fillStyle=C.l;rr(29-r,-4.5,6,4,1.5);g.fill();g.restore();
  g.save();g.translate(t.x,t.y);g.rotate(t.tilt);
  g.fillStyle=INK;rr(-15,-31,30,18,10);g.fill();g.fillStyle=C.c;rr(-12.5,-28.5,25,15,8);g.fill();g.fillStyle=C.l;rr(-9,-27,14,4,2);g.fill();
  g.fillStyle=INK;g.beginPath();g.moveTo(-24,-9);g.lineTo(-19,-19);g.lineTo(19,-19);g.lineTo(24,-9);g.closePath();g.lineWidth=3;g.strokeStyle=INK;g.stroke();g.fill();g.fillStyle=C.c;g.beginPath();g.moveTo(-21,-9);g.lineTo(-17.500,-17);g.lineTo(17.5,-17);g.lineTo(21,-9);g.closePath();g.fill();g.fillStyle=C.d;g.fillRect(-20,-11,40,3);
  g.fillStyle=INK;rr(-25,-11,50,12,6);g.fill();g.fillStyle='#5a6594';rr(-22.5,-8.500,45,7,3.5);g.fill();for(let i=-2;i<3;i++){g.fillStyle=INK;circ(g,i*9,-5,4.2);g.fill();g.fillStyle='#c4cde8';circ(g,i*9,-5,2.4);g.fill();g.fillStyle=INK;const q=t.roll*.2+i;g.fillRect(i*9+Math.cos(q)*1.3-.7,-5+Math.sin(q)*1.3-.7,1.4,1.4)}
  /* глаза следят за прицелом */
  const lx=Math.cos(a-t.tilt)*1.8,ly=-Math.sin(a-t.tilt)*1.6,bl=(G.t*1000+t.i*900)%3400<120;for(const e of[-5,5]){g.fillStyle='#fff';g.beginPath();g.ellipse(e,-21.5,4,bl?.8:4.6,0,0,7);g.fill();if(!bl){g.fillStyle=INK;circ(g,e+lx,-21.500+ly,2);g.fill()}}
  if(t.hurt>.02){g.globalAlpha=t.hurt*.6;g.fillStyle='#fff';rr(-24,-31,48,32,9);g.fill();g.globalAlpha=1}g.restore();
  if(t.shield>0){g.strokeStyle='rgba(191,226,255,.9)';g.fillStyle='rgba(88,180,255,.2)';g.lineWidth=2.5;circ(g,t.x,t.y-14,33+Math.sin(G.t*4)*1.5);g.fill();g.stroke()}
  if(act&&G.phase==='aim'){const b=Math.sin(G.t*5)*4;g.fillStyle=Y;g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(t.x-10,t.y-72+b);g.lineTo(t.x+10,t.y-72+b);g.lineTo(t.x,t.y-58+b);g.closePath();g.stroke();g.fill()}};
const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const text=(s,x,y,px,c)=>{g.font=`700 ${px}px Rubik,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=px*.28;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)};
const blob=q=>{g.beginPath();const n=q.length;g.moveTo((q[n-1][0]+q[0][0])/2,(q[n-1][1]+q[0][1])/2);for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}g.closePath()},inked=(q,c,w=9)=>{blob(q);g.lineWidth=w;g.strokeStyle=INK;g.stroke();g.fillStyle=c;g.fill()};
const tri=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x+w/2,y);g.lineTo(x,y+h);g.fill()};
const drawLiz=q=>{const a=lizAt(q),hot=clamp((q.t-1.5)/.7,0,1)*(q.t<3.8?1:0),o=q.t>.7&&q.t<1.4?1:q.t>2.1&&q.t<3.8?1:.15;g.save();g.translate(a.X+(q.t<1.1?rand(-3,3):0),a.Y);g.scale(q.d*a.k,a.k);g.lineJoin='round';
  /* спинные пластины загораются снизу вверх */
  [[-128,-70,46],[-136,-150,66],[-128,-238,78],[-104,-312,62],[-74,-372,44],[-46,-418,26]].forEach(([x,y,s],i)=>{const on=hot*6>i;g.save();g.translate(x+14,y);g.rotate(-1.15+i*.09);g.beginPath();g.moveTo(-s*.5,8);g.lineTo(-s*.62,-s*.5);g.lineTo(-s*.25,-s*.55);g.lineTo(0,-s*1.12);g.lineTo(s*.25,-s*.55);g.lineTo(s*.6,-s*.45);g.lineTo(s*.5,8);g.closePath();g.lineWidth=8;g.strokeStyle=INK;g.stroke();g.fillStyle=on?'#a8f1ff':'#8ea3b8';g.fill();g.fillStyle=on?'#fff':'#b9c8d8';g.beginPath();g.moveTo(-s*.18,4);g.lineTo(0,-s*.8);g.lineTo(s*.18,4);g.fill();g.restore()});
  inked([[-120,60],[-142,-110],[-134,-240],[-92,-340],[-40,-410],[20,-420],[42,-350],[72,-280],[108,-170],[118,60]],'#4f7a6c');
  blob([[20,60],[4,-120],[22,-250],[34,-340],[50,-318],[76,-250],[104,-150],[108,60]]);g.fillStyle='#a9bd97';g.fill();g.strokeStyle='#7f9775';g.lineWidth=5;for(let y=-290;y<20;y+=34){g.beginPath();g.moveTo(24,y);g.quadraticCurveTo(62,y+12,58+(y+290)*.17,y+2);g.stroke()}
  g.fillStyle='#3c6054';for(const[x,y,z]of[[-90,-200,15],[-62,-250,11],[-96,-130,18],[-50,-160,13],[-70,-60,20],[-40,-320,9]]){circ(g,x,y,z);g.fill()}
  /* лапа */
  inked([[-10,-262],[30,-280],[66,-252],[112,-236],[128,-216],[104,-206],[58,-216],[6,-226]],'#456b5f',8);for(const[x,y]of[[122,-226],[128,-214],[116,-204]]){g.fillStyle='#fff';g.beginPath();g.moveTo(x-6,y-6);g.lineTo(x+20,y+5);g.lineTo(x-6,y+6);g.fill()}
  /* нижняя челюсть и голова */
  g.save();g.translate(18,-394);g.rotate(o*.42);inked([[-16,-6],[36,-2],[104,-4],[112,10],[70,26],[4,30]],'#456b5f',8);for(let i=0;i<6;i++)tri(34+i*12,-2,8,-13,'#fff');g.restore();
  if(o>.5){g.fillStyle=hot>.5?'#a8f1ff':'#8c1f2c';g.beginPath();g.moveTo(18,-398);g.lineTo(112,-404);g.lineTo(100,-362);g.closePath();g.fill()}
  inked([[-58,-400],[-34,-452],[22,-474],[76,-456],[130,-438],[140,-412],[112,-400],[40,-398],[-20,-380]],'#4f7a6c');for(let i=0;i<8;i++)tri(40+i*11.500,-404,8,i%3?12:18,'#fff');
  g.fillStyle='#3c6054';blob([[10,-456],[50,-462],[78,-446],[40,-440]]);g.fill();g.fillStyle=hot>.4?'#c9f7ff':Y;g.beginPath();g.ellipse(54,-436,11,8,.15,0,7);g.fill();g.fillStyle=INK;circ(g,57,-435,3.600);g.fill();g.lineWidth=7;g.strokeStyle=INK;g.beginPath();g.moveTo(34,-450);g.lineTo(70,-442);g.stroke();circ(g,122,-428,3);g.fill();g.restore()};
const drawRay=q=>{if(!q.ray)return;const[x,y,X,Yy]=q.ray,j=Math.sin(G.t*60)*2;g.lineCap='round';for(const[c,w,al]of[['#3fb6ff',44,.35],['#7fe3ff',26,.8],['#fff',12,1]]){g.globalAlpha=al;g.strokeStyle=c;g.lineWidth=w+j;g.beginPath();g.moveTo(x,y);g.lineTo(X,Yy);g.stroke()}g.globalAlpha=1;g.fillStyle='#fff';circ(g,X,Yy,24+j*2);g.fill();g.fillStyle='#a8f1ff';circ(g,x,y,18+j);g.fill()};
const apeAt=q=>{const k=(G.sea+20-Math.min(q.y-150,430))/400,up=ease(q.t/.9)*(1-ease((q.t-3.1)/.8));return{k,X:q.x-q.d*20,Y:G.sea+20+(1-up)*420*k,up}};
const apeBody=q=>{const a=apeAt(q),yell=q.t>.6&&q.t<2.5;g.save();g.translate(a.X+(q.t<.9?rand(-3,3):0),a.Y);g.scale(a.k,a.k);g.lineJoin='round';
  inked([[-96,60],[-122,-120],[-150,-250],[-104,-318],[0,-330],[104,-318],[150,-250],[122,-120],[96,60]],'#5c4236');g.fillStyle='#a58975';blob([[-4,-292],[-74,-284],[-84,-222],[-40,-192],[-4,-206]]);g.fill();blob([[4,-292],[74,-284],[84,-222],[40,-192],[4,-206]]);g.fill();g.fillStyle='#8d7261';blob([[-52,-180],[52,-180],[60,-60],[0,0],[-60,-60]]);g.fill();
  inked([[-62,-306],[-66,-372],[-38,-420],[0,-440],[38,-420],[66,-372],[62,-306],[0,-288]],'#5c4236');inked([[-44,-312],[-46,-356],[-24,-378],[0,-368],[24,-378],[46,-356],[44,-312],[0,-292]],'#c4a792',5);
  g.fillStyle='#4a342a';blob([[-48,-376],[0,-366],[48,-376],[44,-360],[0,-352],[-44,-360]]);g.fill();for(const e of[-19,19]){g.fillStyle='#fff';g.beginPath();g.ellipse(e,-350,9,7,0,0,7);g.fill();g.fillStyle='#b3260f';circ(g,e+q.d*2,-349,4);g.fill()}g.fillStyle=INK;for(const e of[-7,7]){g.beginPath();g.ellipse(e,-331,4.500,3.500,0,0,7);g.fill()}
  if(yell){g.fillStyle='#6b141c';g.beginPath();g.ellipse(0,-308,24,14,0,0,7);g.fill();for(const e of[-13,13]){tri(e,-320,9,14,'#fff');tri(e*.7,-296,7,-10,'#fff')}}else{g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(-20,-310);g.quadraticCurveTo(0,-318,20,-310);g.stroke()}g.restore()};
const apeArms=q=>{const a=apeAt(q),t=q.t;if(a.up<.03)return;for(const s of[-1,1]){const S0=[a.X+s*122*a.k,a.Y-272*a.k],beat=[a.X+s*44*a.k,a.Y-232*a.k],out=[a.X+s*112*a.k,a.Y-205*a.k],high=[a.X+s*62*a.k,Math.max(a.Y-520*a.k,roof()+58)],low=[q.x+s*36,q.y-10],rest=[a.X+s*150*a.k,a.Y-120*a.k];
    const mix=(p,b,u)=>[p[0]+(b[0]-p[0])*u,p[1]+(b[1]-p[1])*u];let F=rest;if(t>.9&&t<1.7){const u=Math.max(0,Math.sin((t-.9)*15.7+(s>0?Math.PI:0)));F=mix(out,beat,u)}else if(t>=1.7&&t<2.2)F=mix(out,high,ease((t-1.7)/.4));else if(t>=2.2&&t<2.35)F=mix(high,low,((t-2.2)/.15)**2);else if(t>=2.35)F=mix(low,rest,ease((t-3)/.6));
    const L=Math.max(118*a.k,hyp(F[0]-S0[0],F[1]-S0[1])*.52),dx=F[0]-S0[0],dy=F[1]-S0[1],D=Math.min(hyp(dx,dy),L*1.98)||1,h=Math.sqrt(Math.max(0,L*L-D*D/4)),nx=-dy/D,ny=dx/D,o=(nx*s>0?1:-1)*h,E=[S0[0]+dx/2+nx*o,S0[1]+dy/2+ny*o];
    g.lineCap=g.lineJoin='round';for(const[c,w]of[[INK,74],['#5c4236',60]]){g.strokeStyle=c;g.lineWidth=w*a.k;g.beginPath();g.moveTo(...S0);g.lineTo(...E);g.lineTo(...F);g.stroke()}
    g.fillStyle=INK;circ(g,F[0],F[1],44*a.k);g.fill();g.fillStyle='#8d7261';circ(g,F[0],F[1],38*a.k);g.fill();g.strokeStyle=INK;g.lineWidth=4*a.k;for(let i=-1;i<2;i++){g.beginPath();g.moveTo(F[0]+i*15*a.k,F[1]+8*a.k);g.lineTo(F[0]+i*15*a.k,F[1]+32*a.k);g.stroke()}}};
const saucer=(x,y,k,a)=>{g.save();g.translate(x,y);g.scale(k,k);g.rotate(Math.sin(G.t*3+x)*.05);g.fillStyle='rgba(191,226,255,.85)';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.arc(0,-8,34,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillStyle='#6fd04a';g.beginPath();g.ellipse(0,-20,13,15,0,0,7);g.fill();g.fillStyle=INK;for(const e of[-6,6]){g.beginPath();g.ellipse(e,-21,4,6.500,e*.05,0,7);g.fill()}
  g.beginPath();g.ellipse(0,0,86,21,0,0,7);g.fillStyle='#7d6bd6';g.fill();g.stroke();g.fillStyle='#a99bf0';g.beginPath();g.ellipse(0,-6,70,10,0,0,7);g.fill();for(let i=-3;i<=3;i++){g.fillStyle=(Math.floor(G.t*8)+i+30)%3?'#fff2b0':'#ff4fa3';circ(g,i*22,5+(3-Math.abs(i))*2,5);g.fill()}g.restore()};
const drawUfo=q=>{const v=q.t<.9?1-ease(q.t/.9):q.t>3.6?-ease((q.t-3.6)/.8):0,x=q.x-q.d*v*1100,y=q.Y-Math.abs(v)*200+Math.sin(G.t*4)*4;if(q.t>.95&&q.t<2.5){const h=g.createLinearGradient(0,y,0,q.y+40);h.addColorStop(0,'rgba(140,245,168,.75)');h.addColorStop(1,'rgba(140,245,168,.12)');g.fillStyle=h;g.beginPath();g.moveTo(x-34,y+12);g.lineTo(x+34,y+12);g.lineTo(x+108,q.y+40);g.lineTo(x-108,q.y+40);g.fill()}saucer(x-118,y-34,.5);saucer(x+118,y-34,.5);saucer(x,y,1.05)};
function draw(){
  g.setTransform(dpr,0,0,dpr,0,0);back();const k=G.shake*9;g.setTransform(dpr*sc,0,0,dpr*sc,dpr*(-camX*sc+rand(-k,k)*sc),dpr*(oy+rand(-k,k)*sc));
  sea(0);for(const q of giants)if(q.k==='liz')drawLiz(q);else if(q.k==='ape')apeBody(q);g.drawImage(ground,0,0);
  for(const c of crates){if(c.air){g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=2.5;g.beginPath();g.moveTo(c.x-13,c.y-24);g.lineTo(c.x-24,c.y-48);g.moveTo(c.x+13,c.y-24);g.lineTo(c.x+24,c.y-48);g.stroke();g.beginPath();g.arc(c.x,c.y-46,26,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillStyle=R;g.beginPath();g.moveTo(c.x-9,c.y-46);g.quadraticCurveTo(c.x,c.y-96,c.x+9,c.y-46);g.fill()}
    g.fillStyle=INK;rr(c.x-15,c.y-27,30,28,4);g.fill();g.fillStyle=c.k==='hp'?'#fff':'#c98f4c';rr(c.x-12,c.y-24,24,22,2);g.fill();if(c.k==='hp'){g.fillStyle=R;g.fillRect(c.x-2.5,c.y-21,5,16);g.fillRect(c.x-8,c.y-15.5,16,5)}else{g.fillStyle='#8d5c28';g.fillRect(c.x-12,c.y-15,24,3);text('?',c.x,c.y-7,16,Y)}}
  if(G.phase==='aim'){const t=me(),[x,y,cx,cy]=muzzle(t);
    if(t.last.length){g.fillStyle='rgba(255,255,255,.5)';t.last.forEach((q,i)=>{if(i%2===0){circ(g,q[0],q[1],2);g.fill()}})}
    const v=t.pow*9.2;g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=2;for(let i=1;i<=9;i++){const s=i*.052;circ(g,x+cx*v*s+G.wind*5*s*s,y+cy*v*s+215*G.land.g*s*s,5.2-i*.36);g.stroke();g.fill()}}
  for(const h of holes){const r=20+Math.min(1,h.t*2)*24+Math.sin(G.t*20)*2;const q=g.createRadialGradient(h.x,h.y,r*.4,h.x,h.y,r*2.6);q.addColorStop(0,'rgba(11,6,32,1)');q.addColorStop(.35,'rgba(130,60,220,.75)');q.addColorStop(1,'rgba(130,60,220,0)');g.fillStyle=q;circ(g,h.x,h.y,r*2.6);g.fill();g.fillStyle='#07031a';circ(g,h.x,h.y,r);g.fill();g.strokeStyle='#e7ccff';g.lineWidth=3;g.beginPath();g.ellipse(h.x,h.y,r*1.9,r*.45,-.35,0,7);g.stroke()}
  tanks.forEach(drawTank);for(const q of giants)if(q.k==='liz')drawRay(q);else if(q.k==='ape')apeArms(q);else if(q.Y)drawUfo(q);
  for(const q of fires){const s=(5+Math.min(1,q.l)*7)*q.s,w=Math.sin(G.t*17+q.x)*2.500;for(const[c,m]of[['#ff5a1f',1],['#ffb02e',.66],['#fff0a8',.34]]){g.fillStyle=c;g.beginPath();g.moveTo(q.x-s*m*.7,q.y);g.quadraticCurveTo(q.x-s*m,q.y-s*m,q.x+w*m,q.y-s*m*2.3);g.quadraticCurveTo(q.x+s*m,q.y-s*m,q.x+s*m*.7,q.y);g.fill()}}
  for(const p of shots){const a=p.spin?p.t*9:Math.atan2(p.vy,p.vx);g.save();g.translate(p.x,p.y);g.rotate(a);g.fillStyle=INK;if(p.shape){g.fillStyle=INK;rr(-15,-6.500,24,13,4);g.fill();g.beginPath();g.moveTo(6,-7);g.lineTo(18,0);g.lineTo(6,7);g.fill();g.fillStyle=p.c;rr(-12,-4,18,8,2);g.fill();g.fillStyle=p.shape==='drill'?'#fff':R;g.beginPath();g.moveTo(7,-4);g.lineTo(14.5,0);g.lineTo(7,4);g.fill()}
    else{circ(g,0,0,p.rad+2.5);g.fill();g.fillStyle=p.c;circ(g,0,0,p.rad);g.fill();g.fillStyle='rgba(255,255,255,.7)';circ(g,-p.rad*.3,-p.rad*.35,p.rad*.32);g.fill()}g.restore()}
  for(const p of planes){g.save();g.translate(p.x,p.y);g.scale(p.d,1);g.fillStyle=INK;g.beginPath();g.moveTo(58,2);g.quadraticCurveTo(44,-15,10,-14);g.lineTo(-44,-9);g.lineTo(-60,-30);g.lineTo(-48,-30);g.lineTo(-28,-12);g.lineTo(-58,6);g.quadraticCurveTo(0,20,58,2);g.fill();g.fillStyle=B;g.beginPath();g.moveTo(52,1);g.quadraticCurveTo(40,-11,8,-10);g.lineTo(-46,-4);g.quadraticCurveTo(0,14,52,1);g.fill();g.fillStyle='#fff';rr(18,-8,16,6,3);g.fill();g.fillStyle=SIDE[G.turn].c;g.beginPath();g.moveTo(6,2);g.lineTo(-22,20);g.lineTo(-34,20);g.lineTo(-18,2);g.fill();g.restore()}
  for(const b of bits){const u=Math.max(0,b.l/b.L);if(b.k==='chunk'){g.fillStyle=b.c;g.fillRect(b.x-b.r/2,b.y-b.r/2,b.r,b.r)}else if(b.k==='smoke'){g.globalAlpha=u*.75;g.fillStyle=b.c;circ(g,b.x,b.y,b.r*(1.5-u*.6));g.fill();g.globalAlpha=1}else if(b.k==='suck'){g.fillStyle=b.c;circ(g,b.x,b.y,b.r*u);g.fill()}
    else if(b.k==='ball'){for(const[c,m]of[['#ff7a1f',1],['#ffc23a',.76],['#fff8d8',.5]]){g.globalAlpha=Math.min(1,u*1.8);g.fillStyle=c;circ(g,b.x,b.y,b.r*m*(1.08-u*.3));g.fill()}g.globalAlpha=1}else{g.globalAlpha=u;g.strokeStyle='#fff';g.lineWidth=7*u+.5;circ(g,b.x,b.y,b.r*(1.5-u*.8));g.stroke();g.globalAlpha=1}}
  for(const b of beams){const u=b.l/b.L;for(const[c,w]of[[b.c,16],['#fff',6]]){g.globalAlpha=Math.min(1,u*1.6);g.strokeStyle=c;g.lineWidth=w*u;g.beginPath();if(b.z)b.z.forEach(q=>g.lineTo(...q));else{g.moveTo(b.x,b.y);g.lineTo(b.X,b.Y)}g.stroke()}g.globalAlpha=1}
  sea(1);for(const q of texts){g.globalAlpha=Math.min(1,q.l*2);text(q.t,q.x,q.y,Math.max(22,13/sc),q.c);g.globalAlpha=1}
  /* снаряд улетел выше экрана */
  g.setTransform(dpr,0,0,dpr,0,0);const m=shots.find(q=>q.main);if(m&&oy+m.y*sc<58){const x=clamp((m.x-camX)*sc,24,vw-24);g.fillStyle=Y;g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(x-9,84);g.lineTo(x+9,84);g.lineTo(x,70);g.closePath();g.stroke();g.fill();text(Math.round(-(m.y-300)/10)+' м',x,104,14,'#fff')}
  if(G.flash>0){g.fillStyle=`rgba(255,250,230,${G.flash*.8})`;g.fillRect(0,0,vw,vh)}
}
function frame(now){if(G.mode==='off')return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-prev)/1000);prev=now;fit();if(G.mode==='play'){const t=me();for(const h of held.values()){h.t-=dt;if(h.t<0){h.t=h.go?1:.045;if(!h.go)h.f()}}t.go=G.phase==='aim'?(keys.has('KeyD')||dir>0?1:0)-(keys.has('KeyA')||dir<0?1:0):0;keyAim(dt);const n=Math.ceil(dt*70)||1;for(let i=0;i<n;i++)step(dt/n)}cam(dt);draw();$('tkt').classList.toggle('dim',giants.length>0)}

/* ================= Интерфейс ================= */
let tt,dir=0;const keys=new Set(),held=new Map();
const toast=s=>{if(G.mode==='test')return;const q=$('tktoast');q.textContent=s;q.className='on';clearTimeout(tt);tt=setTimeout(()=>q.className='',1700)};
const cnt=n=>n===1/0?'∞':'×'+n;
const hooks={
  hud(){if(G.mode==='test')return;tanks.forEach((t,i)=>{$('tkh'+i).style.width=t.hp+'%';$('tkn'+i).textContent=Math.round(t.hp)+(t.shield?' +'+t.shield:'')});const t=me(),a=ARMS[t.arm],w=$('tkarm');w.firstElementChild.innerHTML=a.i;w.lastElementChild.firstElementChild.textContent=a.n;w.lastElementChild.lastElementChild.textContent=cnt(t.ammo[t.arm]);
    for(const i of[0,1])$('tks'+i).className='side'+(i===G.turn&&G.phase!=='over'?' on':'');$('tkp').dataset.off=G.phase!=='aim';$('tkfire').style.background=SIDE[t.i].c;$('tkfire').disabled=G.phase!=='aim';hooks.aim();hooks.fuel()},
  aim(){const t=me();$('tkang').textContent=Math.round(t.ang>90?180-t.ang:t.ang)+'°';$('tkpow').textContent=Math.round(t.pow)},
  fuel(){if(G.mode!=='test')$('tkfuel').style.width=me().fuel/1.7+'%'},
  turn(){if(G.mode==='test')return;hooks.hud();const w=G.wind;$('tkwind').innerHTML=w?`<svg viewBox="0 0 60 20" style="transform:scaleX(${Math.sign(w)})"><path d="M${30-Math.abs(w)*2.2} 10H${30+Math.abs(w)*2.2}M${22+Math.abs(w)*2.2} 3l8 7-8 7"/></svg>`:'<b>0</b>';$('tkwind').setAttribute('aria-label','Ветер '+w);S('turn');if(G.count<22)toast('Ходит '+SIDE[G.turn].n.toLowerCase());peek=false},
  over(){if(G.mode==='test')return;hooks.hud();setTimeout(()=>{if(G.mode!=='play'||G.phase!=='over')return;S('win');$('tkwt').textContent=G.over===2?'Ничья!':SIDE[G.over].win;$('tkws').textContent=`Счёт: красный ${G.wins[0]}, синий ${G.wins[1]}`;show('end')},900)}
};
const show=m=>{G.mode=m;$('tkstop').hidden=m!=='pause';$('tkend').hidden=m!=='end';$('tkbag').hidden=true;hush=false;keys.clear();held.clear();dir=0;aimId=null;peek=false;const b={pause:'tkgo',end:'tkmore'}[m];if(b)$(b).focus({preventScroll:true});else document.activeElement?.blur?.()};
const turnUp=d=>{const t=me();if(G.phase!=='aim')return;t.ang=clamp(t.ang+(t.ang>90?-d:d),-35,215);hooks.aim()},power=d=>{const t=me();if(G.phase!=='aim')return;t.pow=clamp(t.pow+d,5,100);hooks.aim()};
const keyAim=dt=>{const t=me();if(G.phase!=='aim'||hush)return;const f=keys.has('ShiftLeft')?12:46,a=(keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0),p=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0);if(a){t.ang=clamp(t.ang+a*f*dt,-35,215);hooks.aim()}if(p){t.pow=clamp(t.pow+p*f*dt,5,100);hooks.aim()}};
const bag=v=>{hush=v;$('tkbag').hidden=!v;if(!v){document.activeElement?.blur?.();return}const t=me();$('tklist').innerHTML=ORDER.map(k=>armIx[k]).map(i=>{const a=ARMS[i],z=shut(i);return`<button data-i="${i}" ${t.ammo[i]&&!z?'':'disabled'} aria-pressed="${i===t.arm}">${a.i}<span><b>${a.n}</b><small>${z?'Откроется на третьем ходу':a.d}</small></span><em>${cnt(t.ammo[i])}</em></button>`}).join('');$('tklist').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})};
const swap=d=>{const t=me();if(G.phase!=='aim')return;let j=ORDER.indexOf(ARMS[t.arm].id),i;do{j=(j+d+ORDER.length)%ORDER.length;i=armIx[ORDER[j]]}while(!t.ammo[i]||shut(i));t.arm=i;S('click');hooks.hud()};
let bound=false;
function bind(){
  bound=true;cv=$('tkv');g=cv.getContext('2d');
  const hold=(id,o)=>{const b=$(id),up=e=>{held.delete(id);if(o.go)dir=0;if(o.up)o.up()};b.addEventListener('pointerdown',e=>{e.preventDefault();audio();try{b.setPointerCapture(e.pointerId)}catch(x){}if(G.phase!=='aim'&&!o.up)return;if(o.go)dir=o.go;else o.f();held.set(id,{...o,t:.32})});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,up);b.addEventListener('keydown',e=>{if(e.code==='Enter'&&o.f)o.f()})};
  hold('tkl',{go:-1});hold('tkr',{go:1});hold('tka0',{f:()=>turnUp(-1)});hold('tka1',{f:()=>turnUp(1)});hold('tkp0',{f:()=>power(-1)});hold('tkp1',{f:()=>power(1)});hold('tkeye',{f:()=>peek=true,up:()=>peek=false});
  $('tkfire').onclick=()=>{audio();$('tkfire').blur();fire()};$('tkarm').onclick=()=>{if(G.phase==='aim'){S('click');bag(true)}};$('tkshut').onclick=()=>bag(false);
  $('tkbag').addEventListener('click',e=>{if(e.target===$('tkbag'))return bag(false);const b=e.target.closest('[data-i]');if(b){me().arm=+b.dataset.i;S('click');hooks.hud();bag(false)}});
  $('tkmenu').onclick=()=>show('pause');$('tkgo').onclick=()=>show('play');$('tknew').onclick=$('tkmore').onclick=()=>{show('play');match();cam(0,true)};$('tkquit').onclick=$('tkleave').onclick=close;
  $('tksnd').onclick=()=>{mute=!mute;if(out)out.gain.value=mute?0:.8;$('tksnd').textContent=mute?'Включить звук':'Выключить звук';$('tksnd').setAttribute('aria-pressed',!mute)};
  $('tkturn').onclick=async()=>{try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch(e){$('tkturn').textContent='Поверни телефон боком'}};
  const aim=e=>{const t=me();if(G.phase!=='aim')return;const x=t.x+Math.sin(t.tilt)*26,y=t.y-26,dx=e.clientX-(x-camX)*sc,dy=oy+y*sc-e.clientY;let a=Math.atan2(dy,dx)*180/Math.PI;if(a<-90)a+=360;t.ang=clamp(a,-35,215);t.pow=clamp(hyp(dx,dy)/Math.min(330,Math.max(170,Math.min(vw,vh)*.46))*100,5,100);hooks.aim()};
  cv.addEventListener('pointerdown',e=>{audio();if(G.mode!=='play'||hush||aimId!==null)return;aimId=e.pointerId;try{cv.setPointerCapture(aimId)}catch(x){}aim(e)});cv.addEventListener('pointermove',e=>{if(e.pointerId===aimId)aim(e)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId===aimId)aimId=null});
  addEventListener('keydown',e=>{if(G.mode==='off'||G.mode==='test')return;if(e.code==='Escape'){if(hush)bag(false);else if(G.mode==='play')show('pause');else if(G.mode==='pause')show('play');return}if(G.mode!=='play'||hush)return;
    if(e.code==='Space'){e.preventDefault();if(!e.repeat){audio();fire()}}else if(e.code==='KeyQ')swap(-1);else if(e.code==='KeyE')swap(1);else if(e.code==='Tab'){e.preventDefault();if(G.phase==='aim')bag(true)}else if(/^(Arrow|Key[AD]$|ShiftLeft)/.test(e.code)){keys.add(e.code);e.preventDefault()}});
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();held.clear();dir=0});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&G.phase!=='over')show('pause')});
}
function close(){show('off');cancelAnimationFrame(raf);ac?.suspend();$('tk').hidden=true;api.back()}
function open(a,saved){
  api=a;touch=a.touch;$('tk').hidden=false;if(!bound)bind();vw=0;G.wins=saved?.wins||[0,0];
  const Q=rng(4);clouds=[...Array(7)].map(()=>({x:Q()*1600,y:.12+Q()*.3,s:.6+Q()*.9,v:4+Q()*7,a:.5+Q()*.4}));hills=[Q()*6,Q()*6];
  $('tkhint').hidden=touch;$('tkturn').hidden=!(touch&&innerHeight>innerWidth);$('tkhint').style.opacity=1;setTimeout(()=>$('tkhint').style.opacity=0,9000);setTimeout(()=>$('tkturn').hidden=true,9000);
  show('play');match(saved?.tanks?saved:null);fit();cam(0,true);if(saved?.tanks)show('pause');prev=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
}
const save=()=>G.mode==='off'||G.mode==='test'?null:G.phase==='over'||!tanks.length?{wins:G.wins}:{wins:G.wins,seed:G.seed,li:G.li,turn:G.turn,count:G.count,sea:G.sea,ops:ops.slice(-3000),tanks:tanks.map(t=>({x:t.x,y:t.y,hp:t.hp,ang:t.ang,pow:t.pow,shield:t.shield,arm:t.arm,dead:t.dead,gone:!!t.gone,ammo:t.ammo.map(v=>v===1/0?-1:v)}))};
return{open,close,save,wake:audio,_:{G,ARMS,step,fire,match,solid,show,dig,get tanks(){return tanks},get shots(){return shots},get jobs(){return jobs},get giants(){return giants},shut,get crates(){return crates},get ops(){return ops}}};
})();
