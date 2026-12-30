/* Четвёртый режим: «Шаткий бой», пиксельная драка на двоих. Тела на физике Верле: точки, кости и мышцы, которые тянут кости к позе. */
window.Duel=(()=>{
const $=i=>document.getElementById(i);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),rad=d=>d*Math.PI/180,mix=(a,b,t)=>a+(b-a)*t;
const C=h=>(0xff000000|parseInt(h.slice(5,7),16)<<16|parseInt(h.slice(3,5),16)<<8|parseInt(h.slice(1,3),16))>>>0;
const INK=C('#1b1430'),WHITE=C('#ffffff'),TEAM=[[C('#ff4b3e'),C('#a8202a')],[C('#3d9bff'),C('#1c4fae')]];

/* ================= Пиксельная кисть ================= */
const pic=(w,h)=>({w,h,b:new Uint32Array(w*h)});
const dot=(T,x,y,c)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<T.w&&y<T.h)T.b[y*T.w+x]=c};
const rect=(T,x,y,w,h,c)=>{const x0=Math.max(0,x|0),x1=Math.min(T.w,(x+w)|0),y1=Math.min(T.h,(y+h)|0);for(let j=Math.max(0,y|0);j<y1;j++)T.b.fill(c,j*T.w+x0,Math.max(j*T.w+x0,j*T.w+x1))};
const oval=(T,x,y,a,b,c)=>{for(let j=Math.ceil(-b);j<=b;j++){const k=a*Math.sqrt(Math.max(0,1-j*j/(b*b)));rect(T,Math.round(x-k),Math.round(y+j),Math.max(1,Math.round(k*2)),1,c)}};
const line=(T,x0,y0,x1,y1,c,w=1)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1)|0;for(let i=0;i<=n;i++){const x=Math.round(mix(x0,x1,i/n)),y=Math.round(mix(y0,y1,i/n));w>1?rect(T,x-(w>>1),y-(w>>1),w,w,c):dot(T,x,y,c)}};
/* капсула: конечность с тенью по одному краю */
const cap=(T,x0,y0,r0,x1,y1,r1,c,cd)=>{const R=Math.max(r0,r1)+1,ax=Math.max(0,Math.floor(Math.min(x0,x1)-R)),bx=Math.min(T.w-1,Math.ceil(Math.max(x0,x1)+R)),ay=Math.max(0,Math.floor(Math.min(y0,y1)-R)),by=Math.min(T.h-1,Math.ceil(Math.max(y0,y1)+R)),dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy||1;
  for(let y=ay;y<=by;y++)for(let x=ax;x<=bx;x++){const t=clamp(((x-x0)*dx+(y-y0)*dy)/L,0,1),ex=x-x0-dx*t,ey=y-y0-dy*t,r=r0+(r1-r0)*t;if(ex*ex+ey*ey<=r*r+.3)T.b[y*T.w+x]=cd&&ey*.8-ex*.35>r*.36?cd:c}};
/* спрайт с автоматической обводкой; ox, oy: точка крепления */
const spr=(w,h,ox,oy,f)=>{const a=pic(w+2,h+2);f((x,y,W,H,c)=>rect(a,x+1,y+1,W,H,C(c)),(x,y,A,B,c)=>oval(a,x+1,y+1,A,B,C(c)),(x,y,X,Y,c,k)=>line(a,x+1,y+1,X+1,Y+1,C(c),k));
  const o=pic(a.w,a.h);for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){const i=y*a.w+x;o.b[i]=a.b[i]||((x&&a.b[i-1])||(x<a.w-1&&a.b[i+1])||(y&&a.b[i-a.w])||(y<a.h-1&&a.b[i+a.w])?INK:0)}o.ox=ox+1;o.oy=oy+1;o.R=Math.ceil(Math.max(hyp(o.ox,o.oy),hyp(o.w-o.ox,o.oy),hyp(o.ox,o.h-o.oy),hyp(o.w-o.ox,o.h-o.oy)))+1;return o};
const turnSpr=(T,s,x,y,a,fx,fy,tint)=>{const ca=Math.cos(a),sa=Math.sin(a);x=Math.round(x);y=Math.round(y);for(let j=-s.R;j<=s.R;j++){const Y=y+j;if(Y<0||Y>=T.h)continue;for(let i=-s.R;i<=s.R;i++){const X=x+i;if(X<0||X>=T.w)continue;const u=Math.round((i*ca+j*sa)*fx+s.ox),v=Math.round((j*ca-i*sa)*fy+s.oy);if(u<0||v<0||u>=s.w||v>=s.h)continue;const c=s.b[v*s.w+u];if(c)T.b[Y*T.w+X]=tint&&c!==INK?tint:c}}};
const stamp=(T,s,x,y)=>{x|=0;y|=0;for(let j=Math.max(0,-y);j<s.h&&y+j<T.h;j++)for(let i=Math.max(0,-x);i<s.w&&x+i<T.w;i++){const c=s.b[j*s.w+i];if(c)T.b[(y+j)*T.w+x+i]=c}};

/* ================= Бойцы ================= */
const CAST=[
 {id:'bun',n:'Бублик',wn:'Скалка',pn:'Горячие бублики',pd:'Три бублика прыгают по полу и сбивают с ног',L:22,tw:1.2,dmg:1.08,slow:.97,sp:1.03,j:1,
  c:{t:'#f4efe2',td:'#c9bfb0',ac:'#e98b3a',a:'#f4efe2',ad:'#c9bfb0',h:'#f2b98a',l:'#5a6b8c',ld:'#3d4a68',f:'#7a4a2c',chip:['#f7d08a','#ffffff','#e98b3a']},
  head:spr(18,24,8,17,(r,o)=>{r(3,2,11,8,'#ffffff');o(5,4,4,4,'#ffffff');o(11,4,5,4,'#ffffff');r(4,8,10,3,'#d9dfec');o(8.500,16,6.500,6.500,'#f2b98a');r(3,19,9,3,'#d99a6c');r(10,14,2,3,'#1b1430');r(14,16,2,2,'#e09a68');r(9,18,7,2,'#7a4422');r(9,13,4,1,'#7a4422');r(4,14,2,4,'#7a4422')}),
  arm:spr(26,7,3,3,(r)=>{r(0,2,4,3,'#a8642f');r(4,0,16,7,'#e0a45c');r(4,5,16,2,'#b97838');r(4,1,16,1,'#f5cc8c');r(20,2,4,3,'#a8642f')})},
 {id:'cod',n:'Дед Треска',wn:'Мороженая рыба',pn:'Большая волна',pd:'Волна катится по арене и подбрасывает врага',L:26,tw:.8,dmg:1.08,slow:1.12,sp:.92,j:.95,
  c:{t:'#e8b92e',td:'#b3841a',ac:'#fff2b8',a:'#e8b92e',ad:'#b3841a',h:'#e8a884',l:'#2f4a6b',ld:'#1f3250',f:'#38a07a',chip:['#a9dcf2','#ffffff','#e8b92e']},
  head:spr(21,20,9,13,(r,o)=>{o(9,6,7,5,'#e8b92e');r(1,7,18,2,'#e8b92e');r(0,9,8,2,'#b3841a');r(1,8,18,1,'#b3841a');o(9,13,6,5,'#e8a884');r(10,10,2,3,'#1b1430');o(10,16,6.500,3.500,'#e6e9f2');r(4,12,3,5,'#e6e9f2');r(14,12,3,2,'#d98a68');r(10,15,5,1,'#b9c0d2')}),
  arm:spr(33,12,3,6,(r,o)=>{r(0,2,3,8,'#6fa9c9');r(2,4,3,4,'#6fa9c9');o(17,6,13,4.500,'#a9dcf2');o(17,8,12,2.500,'#e6f7ff');r(10,1,8,2,'#6fa9c9');r(25,4,2,2,'#1b1430');r(21,3,1,6,'#6fa9c9');r(8,4,2,1,'#ffffff');r(14,4,3,1,'#ffffff')})},
 {id:'rust',n:'Ржавый',wn:'Гаечный ключ',pn:'Магнит',pd:'Вырывает оружие и тянет врага к себе',L:23,tw:.95,dmg:1.03,slow:1.06,sp:.92,j:.95,
  c:{t:'#b8602e',td:'#7d3a1c',ac:'#58e0d0',a:'#8c95a6',ad:'#5e6678',h:'#c9d0dc',l:'#8c95a6',ld:'#5e6678',f:'#b8602e',chip:['#c9d0dc','#ffb347','#8c95a6']},
  head:spr(17,20,8,14,(r)=>{r(7,0,2,5,'#8c95a6');r(6,0,4,2,'#ff4b3e');r(1,5,15,13,'#b8602e');r(1,15,15,3,'#7d3a1c');r(1,5,15,1,'#e08a4c');r(6,8,10,5,'#1b1430');r(11,9,4,3,'#58e0d0');r(12,9,1,1,'#ffffff');r(3,8,2,2,'#7d3a1c');r(3,12,2,2,'#7d3a1c');r(8,15,1,2,'#c9d0dc');r(11,15,1,2,'#c9d0dc');r(14,15,1,2,'#c9d0dc')}),
  arm:spr(28,11,3,5,(r)=>{r(0,3,20,5,'#9aa3b5');r(0,6,20,2,'#666f82');r(2,4,14,1,'#dfe5ef');r(18,1,5,9,'#9aa3b5');r(22,0,6,4,'#9aa3b5');r(22,7,6,4,'#9aa3b5');r(22,9,6,2,'#666f82');r(22,0,6,1,'#dfe5ef')})},
 {id:'mush',n:'Мухомор',wn:'Коряга',pn:'Облако спор',pd:'Враг путает лево и право и теряет силы',L:22,tw:1.1,dmg:1.12,slow:.95,sp:1.08,j:1.05,
  c:{t:'#f1e3c4',td:'#c4ad84',ac:'#7fb05a',a:'#f1e3c4',ad:'#c4ad84',h:'#f1e3c4',l:'#7fb05a',ld:'#4f7a3a',f:'#4f7a3a',chip:['#ff5a4a','#ffffff','#b8f06a']},
  head:spr(24,20,11,14,(r,o)=>{o(11.500,8,11.500,7.500,'#e8382e');r(0,9,23,2,'#a81f22');o(11.500,14,6,5,'#f7ecd2');o(5,6,2,2,'#ffffff');o(12,3,2.500,1.800,'#ffffff');o(18,6,2,2,'#ffffff');r(12,12,2,4,'#1b1430');r(16,12,2,4,'#1b1430');r(13,12,1,1,'#ffffff');r(13,17,4,1,'#a8674c');r(8,15,3,1,'#f2b0a0')}),
  arm:spr(27,12,3,6,(r,o)=>{r(0,5,16,3,'#8a5a34');r(0,7,16,1,'#5d3a20');o(20,6,6,4.500,'#8a5a34');o(20,8,5,2,'#5d3a20');r(9,2,2,4,'#8a5a34');o(10,2,3,1.500,'#58e0d0');o(23,2,3,2,'#ff7ab8');r(18,4,3,1,'#b98250')})},
 {id:'comet',n:'Комета',wn:'Звёздный молот',pn:'Падение кометы',pd:'Взлетает и обрушивается врагу на голову',L:23,tw:.75,dmg:1.26,slow:1.03,sp:1.03,j:1.12,
  c:{t:'#eef2fb',td:'#a9b6d3',ac:'#7a5cf0',a:'#eef2fb',ad:'#a9b6d3',h:'#7a5cf0',l:'#eef2fb',ld:'#a9b6d3',f:'#7a5cf0',chip:['#ffd84a','#ffffff','#b79cff']},
  head:spr(18,18,8,12,(r,o)=>{o(8.500,8.500,8.500,8.500,'#eef2fb');o(8,13,6,3.500,'#a9b6d3');o(11,8.500,6,5,'#2a2160');o(12,7.500,4.500,3,'#5b48c8');r(13,5,3,1,'#ffffff');r(10,8,1,2,'#ffd84a');r(14,8,1,2,'#ffd84a');r(2,4,2,2,'#7a5cf0');r(3,3,1,1,'#ffffff')}),
  arm:spr(29,15,3,7,(r,o)=>{r(0,6,20,3,'#6b5a9e');r(0,8,20,1,'#443873');r(18,1,9,13,'#ffd84a');r(18,11,9,3,'#d99a1e');r(18,1,9,1,'#fff6b8');r(16,4,2,7,'#d99a1e');r(27,4,2,7,'#ffd84a');r(21,5,3,5,'#fff6b8');r(20,6,5,3,'#fff6b8')})},
 {id:'thorn',n:'Колючка',wn:'Грабли',pn:'Дождь иголок',pd:'Выстреливает иголками во все стороны',L:28,tw:1.25,dmg:.85,slow:1.03,sp:1,j:1,
  c:{t:'#4fae54',td:'#2f7a3e',ac:'#8fe07a',a:'#4fae54',ad:'#2f7a3e',h:'#8fe07a',l:'#c97a3e',ld:'#8f4f26',f:'#8f4f26',chip:['#8fe07a','#ff7ab8','#f7f2c0']},
  head:spr(18,22,8,15,(r,o)=>{o(8,1.500,3,1.800,'#ff7ab8');o(5.500,3,2.500,1.800,'#ff7ab8');o(11,3,2.500,1.800,'#ff7ab8');r(7,2,2,2,'#ffd84a');o(8.500,12.500,7,8.500,'#4fae54');r(3,8,2,10,'#2f7a3e');r(7,5,1,14,'#8fe07a');r(10,10,2,3,'#1b1430');r(14,10,2,3,'#1b1430');r(9,8,4,1,'#1b3d22');r(13,8,3,1,'#1b3d22');r(10,16,5,1,'#1b3d22');r(0,10,2,1,'#f7f2c0');r(1,15,2,1,'#f7f2c0');r(15,6,2,1,'#f7f2c0')}),
  arm:spr(33,14,3,7,(r)=>{r(0,6,28,3,'#c98f4c');r(0,8,28,1,'#8d5c28');r(27,0,3,14,'#d2414a');for(let i=0;i<4;i++)r(30,i*4,3,2,'#e9edf5')})}
];
for(const f of CAST){f.k={};for(const q in f.c)f.k[q]=q==='chip'?f.c[q].map(C):C(f.c[q])}

/* ================= Арены ================= */
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const fade=(T,y0,y1,cs,x0=0,x1=T.w)=>{for(let y=Math.max(0,y0|0);y<Math.min(T.h,y1);y++){const t=clamp((y-y0)/(y1-y0),0,.9999)*(cs.length-1),i=t|0,f=(t-i)*16;for(let x=x0;x<x1;x++)T.b[y*T.w+x]=cs[f>BAY[(y&3)*4+(x&3)]?i+1:i]}};
const seeded=s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
const cs=a=>a.map(C),LW=512,LH=190;
const LANDS=[
 {n:'Рыбный порт',sky:cs(['#2b1d58','#5e2a72','#b23f73','#f0714f','#ffb357','#ffe08a']),floor:cs(['#a8683c','#8a5230','#6d3f28','#4a2a20']),glow:C('#ffd98a'),
  sun(T,gy){const x=T.w*.68|0,y=gy-52;oval(T,x,y,24,24,C('#fff0b0'));oval(T,x,y,20,20,C('#fffbe0'));for(let i=0;i<4;i++)rect(T,x-24,y+6+i*5,48,1+(i>>1),C('#ffb357'))},
  far(T){const R=seeded(5);fade(T,LH-46,LH,cs(['#f08a5a','#b0507a','#5a3a80','#3a2a68']));for(let i=0;i<130;i++)rect(T,R()*LW,LH-44+R()*42,3+R()*10,1,C(R()<.5?'#ffd08a':'#7a4a90'));
   const S=C('#4a2560'),D=C('#371a4e');rect(T,60,LH-104,14,62,C('#f4e3d0'));for(let i=0;i<3;i++)rect(T,60,LH-96+i*20,14,9,C('#d2414a'));rect(T,57,LH-108,20,4,S);rect(T,61,LH-118,12,10,C('#ffe89a'));oval(T,67,LH-119,7,4,S);oval(T,67,LH-40,30,8,D);
   for(const[x,k]of[[190,1],[330,.7],[440,1.2]]){oval(T,x,LH-42,30*k,7*k,D);rect(T,x-30*k,LH-52,60*k,9,0);rect(T,x-28*k,LH-47,56*k,5,D);rect(T,x-1,LH-47-46*k,2,46*k,S);for(let j=0;j<40*k;j++)rect(T,x+2,LH-49-j,(40*k-j)*.62,1,C(j%9<5?'#f4d8c0':'#e0a898'))}},
  mid(T){const R=seeded(9);for(let i=0;i<6;i++){const x=20+i*86,w=C('#6b3f2c'),d=C('#48281f');rect(T,x,LH-92,5,92,w);rect(T,x+3,LH-92,2,92,d);rect(T,x-3,LH-94,11,3,d);let px=x+2,py=LH-90;for(let j=1;j<=20;j++){const X=x+2+j*4.300,Y=LH-90+Math.sin(j/20*Math.PI)*16;line(T,px,py,X,Y,d);px=X;py=Y;if(j%5===0&&j<20){oval(T,X,Y+4,3,3.500,C(['#ffd84a','#ff7a5a','#7fe0c8'][(i+j)%3]));dot(T,X-1,Y+3,WHITE)}}}
   for(const x of[70,250,420]){for(const[a,b]of[[0,0],[20,0],[9,16]]){rect(T,x+a,LH-20-b-12,18,16,C('#9a6236'));rect(T,x+a,LH-20-b-12,18,2,C('#c98f4c'));rect(T,x+a,LH-20-b+2,18,2,C('#5e3820'));line(T,x+a,LH-31-b,x+a+17,LH-19-b,C('#74451f'))}oval(T,x+46,LH-20,9,10,C('#4f8a8a'));oval(T,x+46,LH-22,6,6,C('#7fc0b8'))}}},
 {n:'Грибной лес',sky:cs(['#0b1433','#12284f','#17466a','#1f6f7c','#3da08a','#86d0a0']),floor:cs(['#5fc06a','#2f7a55','#4a3350','#2c1f38']),glow:C('#9affc8'),
  sun(T,gy){const x=T.w*.3|0,y=gy-84;oval(T,x,y,17,17,C('#f2ffe0'));oval(T,x+5,y-3,14,14,C('#17466a'));const R=seeded(3);for(let i=0;i<60;i++)dot(T,R()*T.w,R()*gy*.6,C(R()<.4?'#ffffff':'#86d0a0'))},
  far(T){const R=seeded(12);for(let i=0;i<15;i++){const x=i*36+R()*18,h=50+R()*70,k=10+h*.17,c=C(i%2?'#174a58':'#1d5b62'),d=C('#123a4a');rect(T,x-3,LH-h,6,h,d);oval(T,x,LH-h,k,k*.5,c);rect(T,x-k,LH-h,k*2,k*.6,0);rect(T,x-k,LH-h,k*2,3,d);rect(T,x-3,LH-h+3,6,k*.6,d);for(let j=0;j<4;j++)rect(T,x-k*.6+R()*k*1.200,LH-h-R()*k*.35,2,2,C('#58c8a0'))}fade(T,LH-26,LH,cs(['#1d5b62','#123a4a','#0f2a3a']))},
  mid(T){const R=seeded(31);for(const[x,h,k,a,b]of[[44,74,34,'#d8407a','#8f2458'],[150,48,22,'#4ac8c0','#22808a'],[238,88,40,'#7a5cf0','#4a34a0'],[352,56,26,'#ff9a4a','#b8552a'],[450,70,30,'#4ac8c0','#22808a']]){rect(T,x-6,LH-h,12,h,C('#e9dcc0'));rect(T,x+2,LH-h,4,h,C('#b5a184'));oval(T,x,LH-h,k,k*.55,C(a));rect(T,x-k-1,LH-h+1,k*2+2,k*.7,0);rect(T,x-6,LH-h+1,12,k*.7,C('#e9dcc0'));rect(T,x+2,LH-h+1,4,k*.7,C('#b5a184'));rect(T,x-k+1,LH-h,k*2-2,3,C(b));for(let j=0;j<k*.9;j+=3)rect(T,x-k*.8+j*1.800,LH-h+3,1,3,C(b));for(let j=0;j<6;j++)oval(T,x-k*.65+j*k*.26,LH-h-k*(.12+R()*.26),2,1.600,C('#fff6d0'))}
   for(let i=0;i<70;i++){const x=R()*LW,h=5+R()*13;line(T,x,LH,x+rnd(-1,1)*0+R()*8-4,LH-h,C(R()<.5?'#2f7a55':'#3f9a62'),R()<.3?2:1)}}},
 {n:'Свалка роботов',sky:cs(['#1c2338','#2e3a50','#4a5a62','#7a8262','#c0a85a','#f0d070']),floor:cs(['#8a94a8','#5e687e','#434c62','#2a3044']),glow:C('#ffb347'),
  sun(T,gy){const x=T.w*.42|0,y=gy-46;oval(T,x,y,18,18,C('#fff0a8'));for(let i=0;i<5;i++)rect(T,(i*97+20)%T.w,gy-120+i*13,60+i*9,3,C('#5a6660'))},
  far(T){const R=seeded(8),a=C('#3a4250'),b=C('#2c3340');for(let i=0;i<9;i++){const x=i*60+R()*20,h=34+R()*40;for(let j=0;j<h;j++)rect(T,x-(h-j)*.95+R()*4,LH-h+j-0,(j)*1.900,1,j%7<4?a:b);}for(let i=0;i<60;i++)rect(T,R()*LW,LH-R()*34,3+R()*7,2+R()*4,C(R()<.5?'#4a5462':'#252b38'));
   const x=300;rect(T,x,LH-104,46,38,b);rect(T,x+4,LH-108,38,4,b);rect(T,x+20,LH-120,3,14,b);rect(T,x+6,LH-94,13,9,C('#161b26'));rect(T,x+27,LH-94,13,9,C('#161b26'));rect(T,x+30,LH-92,6,5,C('#ff5a3a'));rect(T,x+32,LH-91,2,2,C('#ffe08a'));for(let i=0;i<6;i++)rect(T,x+7+i*6,LH-76,3,6,C('#161b26'));rect(T,x-14,LH-66,74,66,b);
   rect(T,96,LH-140,5,140,a);rect(T,60,LH-140,84,5,a);for(let i=0;i<84;i+=8)line(T,60+i,LH-140,64+i,LH-136,b);rect(T,136,LH-135,1,34,b);rect(T,128,LH-101,17,7,C('#d2414a'));rect(T,128,LH-94,5,4,C('#c9d0dc'));rect(T,140,LH-94,5,4,C('#c9d0dc'))},
  mid(T){const R=seeded(44);for(const x of[24,130,262,372,466]){const n=2+(R()*3|0);for(let j=0;j<n;j++){const c=['#a8553a','#4f7f8a','#b8963e','#6a6f82'][R()*4|0],X=x+R()*8-4,Y=LH-18-j*18;rect(T,X,Y,32,18,C(c));rect(T,X,Y,32,2,C('#ffffff')&0x55ffffff|0xff000000&C(c));rect(T,X,Y,32,1,C('#e6d8b0'));rect(T,X,Y+15,32,3,C('#2a3044'));for(let q=0;q<5;q++)rect(T,X+2+R()*24,Y+4+R()*9,3+R()*6,2,C(R()<.5?'#2a3044':'#c9d0dc'))}}
   for(const x of[90,212,330,430]){oval(T,x,LH-11,12,11,C('#232838'));oval(T,x,LH-11,6,5.500,C('#5e687e'));oval(T,x,LH-11,3,3,C('#232838'))}for(const x of[180,308]){rect(T,x,LH-70,9,70,C('#5e687e'));rect(T,x+6,LH-70,3,70,C('#3a4256'));rect(T,x-3,LH-72,15,5,C('#8a94a8'));rect(T,x-2,LH-34,13,3,C('#8a94a8'))}}}
];
const layers=L=>{if(L.L)return;L.L=[pic(LW,LH),pic(LW,LH)];L.far(L.L[0]);L.mid(L.L[1]);
  const t=L.tile=pic(64,96),R=seeded(77),f=L.floor;for(let y=0;y<96;y++)for(let x=0;x<64;x++){let c=y<3?f[0]:y<5?f[1]:f[2];if(y>=5){const row=(y-5)/11|0,o=row%2*32;if((y-5)%11===10||(x+o)%64===0)c=f[3];else if((y-5)%11===0)c=f[1]}t.b[y*64+x]=c}for(let i=0;i<120;i++)rect(t,R()*60,6+R()*88,2+R()*4,1,R()<.5?f[3]:f[1]);if(L===LANDS[1])for(let i=0;i<64;i+=2)rect(t,i,3,1,2+R()*4,f[0])};
const FANS=[['#ff9ac0','#c0567e'],['#8fe0ff','#4a90b8'],['#ffe07a','#c09a34'],['#b8f09a','#6fa04e'],['#d0b0ff','#8462c0']].map(([a,b])=>spr(11,11,5,11,(r,o)=>{o(5,5.500,5,5,a);r(1,8,9,3,b);r(3,4,2,2,'#1b1430');r(7,4,2,2,'#1b1430');r(4,7,3,1,'#1b1430')}));

/* ================= Состояние ================= */
const SUB=4,DT=1/60/SUB,GRAV=640,ARENA=190,HE=0,NE=1,HI=2,E1=3,H1=4,E2=5,H2=6,K1=7,F1=8,K2=9,F2=10,GR=11,TI=12;
const IM=[.8,.45,.32,1.500,1.600,1.500,1.600,1.200,1.300,1.200,1.300,2,1],RAD=[6.500,3,4,2,2,2,2,2,1.500,2,1.500,1,1.500];
const BONES=[[HI,NE,17],[NE,HE,9],[NE,E1,8],[E1,H1,8],[NE,E2,8],[E2,H2,8],[HI,K1,10],[K1,F1,11],[HI,K2,10],[K2,F2,11]];
const ZONES=[[NE,HE,6.500,1.300,'head'],[HI,NE,4.500,1,'body'],[NE,E1,2.500,.600,'arm'],[E1,H1,2.500,.600,'arm'],[NE,E2,2.500,.600,'arm'],[E2,H2,2.500,.600,'arm'],[HI,K1,3,.750,'leg'],[K1,F1,2.500,.750,'leg'],[HI,K2,3,.750,'leg'],[K2,F2,2.500,.750,'leg']];
const G={mode:'off',phase:'pick',pick:[0,1],ready:[false,false],land:0,round:1,wins:[0,0],score:[0,0],time:60,t:0,pt:0,stop:0,slow:1,shake:0,hype:0,cam:0,won:-1};
const inp=[{},{}];let F=[],fx=[],bits=[],parts=[];
const hud=()=>{if(G.mode!=='test')UI.hud()},say=(s,big)=>{if(G.mode!=='test')UI.say(s,big)};
const kick=(p,vx,vy)=>{p.px-=vx*DT;p.py-=vy*DT},velx=p=>(p.x-p.px)/DT,vely=p=>(p.y-p.py)/DT;
const push=(f,vx,vy)=>{for(let i=0;i<11;i++)kick(f.p[i],vx,vy);if(f.held){kick(f.p[GR],vx,vy);kick(f.p[TI],vx,vy)}};
function spawn(i,x){
  const c=CAST[G.pick[i]],d=i?-1:1,p=[],at=(j,X,Y)=>p[j]={x:x+X*d,y:Y,px:x+X*d,py:Y,w:IM[j]};
  at(HI,0,-20);at(NE,2,-37);at(HE,3,-46);at(E1,7,-32);at(H1,14,-35);at(E2,0,-29);at(H2,7,-26);at(K1,5,-11);at(F1,4,-1.500);at(K2,1,-10);at(F2,-6,-1.500);at(GR,14,-35);at(TI,14+c.L*.42,-35-c.L*.9);p[TI].w=c.tw;
  return{i,c,d,p,hp:100,mp:F[i]?.mp||0,bal:1,down:0,at:null,cd:0,held:true,lost:0,block:0,ground:true,jcd:0,walk:0,hop:0,mv:0,hit:0,flash:0,dizzy:0,cast:0,buf:{},was:{},spun:false,dead:false,dive:0,rope:[0,1,2,3,4].map(k=>({x:x-d*k*3,y:-36,px:x-d*k*3,py:-36}))};
}
const foe=f=>F[1-f.i];

/* ================= Приёмы: углы костей в градусах. 0 вперёд, 90 вниз, -90 вверх ================= */
const IDLE={T:-83,N:-86,u:48,o:-22,w:-66,U:98,O:18,t:64,s:104,h:88,g:126,hip:19.500};
const MOVES={
 slash:{t:[.130,.110,.170],u:[-150,28],o:[-132,14],w:[-178,42],T:[-101,-60],lunge:95,k:1},
 stab:{t:[.120,.080,.180],u:[152,2],o:[8,0],w:[-6,0],T:[-88,-58],lunge:185,k:.950},
 upper:{t:[.130,.110,.200],u:[128,-58],o:[112,-72],w:[132,-92],T:[-66,-100],lunge:60,k:1.050,up:150},
 low:{t:[.110,.100,.170],u:[-40,72],o:[-70,34],w:[-110,20],T:[-70,-48],lunge:80,k:.900,trip:.300,hip:11},
 spin:{t:[.040,.380,.080],spin:true,lunge:40,k:1.080}
};
const start=(f,m)=>{f.at={m,q:MOVES[m],ph:0,t:0,hits:0};f.cd=.05;S('swing',f.c.slow)};
function pose(f){
  const q={...IDLE,R:20,al:.150,L:.240,B:.200},c=f.c,s=Math.sin(G.t*3.200+f.i*2);q.u+=s*4;q.w+=s*5;q.hip+=s*.4;
  if(f.mv&&f.ground){const a=Math.sin(f.walk),b=Math.sin(f.walk+Math.PI);q.t=84-a*40;q.s=q.t+22+Math.max(0,Math.cos(f.walk))*46;q.h=84-b*40;q.g=q.h+22+Math.max(0,-Math.cos(f.walk))*46;q.T+=f.mv*f.d*9;q.hip=18.500+Math.abs(Math.cos(f.walk))*1.500;q.U=98+a*30}
  if(!f.ground){q.t=28;q.s=118;q.h=74;q.g=140;q.U=150;q.O=60}
  if(f.block){q.hip=13.500;q.t=28;q.s=124;q.h=58;q.g=150;q.T=-74;q.u=14;q.o=-52;q.w=-92;q.U=40;q.O=-40;q.al=.340}
  if(f.at){const a=f.at,m=a.q,k=clamp(a.t/(m.t[a.ph]*c.slow),0,1);
    if(m.spin){if(a.ph<2){const e=a.ph?k:0,T=-83+360*e;Object.assign(q,{T,N:T-4,u:T+34,o:T+16,w:T+10,U:T+200,O:T+150,t:T+118,s:T+226,h:T+136,g:T+238,R:44,al:.450,B:.420})}}
    else{const e=a.ph===1?k*k*(3-2*k):k;for(const j of['u','o','w','T'])q[j]=a.ph===0?mix(q[j],m[j][0],Math.min(1,k*1.300)):a.ph===1?mix(m[j][0],m[j][1],e):k<.4?m[j][1]:mix(m[j][1],q[j],(k-.4)/.6);if(m.hip)q.hip=m.hip;q.R=a.ph===1?48:28;q.al=a.ph===1?.480:.300;if(a.ph===1){q.t=44;q.s=96;q.h=112;q.g=128}}}
  if(f.cast>0){q.u=-70;q.o=-80;q.w=-90;q.U=-60;q.O=-70}
  if(G.phase==='ko'&&G.won===f.i){q.u=-72;q.o=-84;q.w=-90+Math.sin(G.t*9)*18;q.U=-50+Math.sin(G.t*9)*20;q.O=-80}
  return q;
}
const drive=(f,a,b,L,th,R,al)=>{const A=f.p[a],B=f.p[b],t=rad(th),dx=((A.x+f.d*Math.cos(t)*L-B.x)*R-velx(B)+velx(A))*al*DT/(A.w+B.w),dy=((A.y+Math.sin(t)*L-B.y)*R-vely(B)+vely(A))*al*DT/(A.w+B.w);A.px+=dx*A.w;A.py+=dy*A.w;B.px-=dx*B.w;B.py-=dy*B.w};
const link=(A,B,L)=>{const dx=B.x-A.x,dy=B.y-A.y,d=hyp(dx,dy)||.001,k=(d-L)/d/(A.w+B.w);A.x+=dx*k*A.w;A.y+=dy*k*A.w;B.x-=dx*k*B.w;B.y-=dy*k*B.w};

function think(f,dt){
  const q=inp[f.i],o=foe(f),live=G.phase==='fight',p=f.p;
  for(const k of['hit','pow','u']){if(q[k]&&!f.was[k])f.buf[k]=.170;else f.buf[k]=Math.max(0,(f.buf[k]||0)-dt);f.was[k]=q[k]}
  f.cd-=dt;f.hit-=dt;f.jcd-=dt;f.flash-=dt;f.dizzy-=dt;if(!f.held)f.lost+=dt;
  if(f.down>0){f.down-=dt;f.at=null;f.block=0;if(f.down<=0)f.bal=.340}else f.bal=Math.min(f.dizzy>0?.75:1,f.bal+dt*.850);
  f.ground=!f.dive&&[F1,F2,K1,K2,HI].some(j=>p[j].y+RAD[j]>-1.800)&&f.jcd<.12;if(f.ground&&f.jcd<=0)f.spun=false;
  const can=live&&f.down<=0&&f.bal>.420&&!f.dive&&!o.pull,w=(q.r?1:0)-(q.l?1:0);f.mv=can&&f.cast<=0?(f.dizzy>0?-w:w):0;
  if(!f.at&&f.down<=0&&!f.dive){const s=p[HI].x<o.p[HI].x?1:-1;if(s!==f.d&&Math.abs(p[HI].x-o.p[HI].x)>5)f.d=s}
  if(can&&q.d&&f.ground&&!f.at&&f.cast<=0){f.block+=dt;f.mv=0}else f.block=0;
  if(can&&f.buf.u&&f.ground&&f.jcd<=0&&f.cast<=0){f.buf.u=0;f.jcd=.26;f.ground=false;push(f,f.mv*45-velx(p[HI])*.1,-262*f.c.j-vely(p[HI]));S('jump');dust(p[HI].x,4)}
  if(can&&f.buf.hit&&!f.at&&f.cd<=0&&f.cast<=0&&(f.ground||!f.spun)){f.buf.hit=0;const m=!f.ground?'spin':q.d?'low':f.mv*f.d>0?'stab':f.mv*f.d<0?'upper':'slash';if(m==='spin')f.spun=true;start(f,m)}
  if(can&&f.buf.pow&&f.mp>=100&&!f.at&&f.cast<=0){f.buf.pow=0;f.mp=0;f.cast=.340;S('cast');ring(p[NE].x,p[NE].y,TEAM[f.i][0],22);hud()}
  if(f.cast>0){f.cast-=dt;if(f.cast<=0){if(f.down<=0)POWER[f.c.id](f,o)}}
  if(f.at){const a=f.at;a.t+=dt;if(a.t>=a.q.t[a.ph]*f.c.slow){a.t=0;a.ph++;if(a.ph===1&&a.q.lunge)push(f,f.d*a.q.lunge*(f.ground?1:.4),0);if(a.ph>2){f.at=null;f.cd=.060}}}
  if(f.mv&&f.ground){f.walk+=dt*12.500*f.c.sp;f.hop-=dt;if(f.hop<=0){f.hop=.250;push(f,0,-46);S('step')}}
  if(live)f.mp=Math.min(100,f.mp+dt*2.500);
  if(G.phase==='ko'&&G.won===f.i&&f.ground&&f.jcd<=0&&f.down<=0){f.jcd=.5;push(f,0,-120)}
  /* оружие на полу подбирается само, если встать рядом */
  if(!f.held&&!f.dead&&f.lost>.550&&f.down<=0&&f.bal>.5&&f.ground&&!o.pull&&Math.min(Math.abs(p[GR].x-p[HI].x),Math.abs(p[TI].x-p[HI].x))<13&&p[GR].y>-20){f.held=true;const H=p[H1];for(const j of[GR,TI]){const k=j===TI?f.c.L:0;p[j].x=p[j].px=H.x+f.d*k*.4;p[j].y=p[j].py=H.y-k*.9;p[j].px-=H.x-H.px;p[j].py-=H.y-H.py}S('pick')}
  f.q=pose(f);
}
function body(f){
  const p=f.p,c=f.c,m=f.down>0?0:clamp(f.bal,.15,1),q=f.q;
  if(!f.dead){
    if(m){
      const B=q.B*m,L=q.L*m,A=q.al*m;
      drive(f,HI,NE,17,q.T,f.ground||f.at?22:10,B);drive(f,NE,HE,9,q.N,20,.2*m);
      drive(f,NE,E1,8,q.u,q.R,A);drive(f,E1,H1,8,q.o,q.R,A);drive(f,NE,E2,8,q.U,16,.1*m);drive(f,E2,H2,8,q.O,16,.1*m);
      drive(f,HI,K1,10,q.t,24,L);drive(f,K1,F1,11,q.s,24,L);drive(f,HI,K2,10,q.h,24,L);drive(f,K2,F2,11,q.g,24,L);
      if(f.held)drive(f,GR,TI,c.L,q.w,q.R*1.1,A*.9);
      if(f.ground&&f.jcd<=.1){const e=((-q.hip-p[HI].y)*12-vely(p[HI]))*.300*m;for(const j of[HI,NE,HE])kick(p[j],0,e)}
      const v=(velx(p[HI])+velx(p[NE]))/2;
      if(f.ground&&!(f.at&&f.at.ph===1)){const e=(f.mv*(f.at?60:104)*c.sp-v)*(f.mv?.060:.035)*m;push(f,e,0)}
      else if(!f.ground&&f.mv)push(f,(f.mv*118*c.sp-v)*.012,0);
    }
    if(f.dive){f.dive.t+=DT;const D=f.dive,o=foe(f);if(D.t<.45){const e=(-430*(1-D.t/.45)-vely(p[HI]))*.1;push(f,(clamp((o.p[HI].x-p[HI].x)*3,-260,260)-velx(p[HI]))*.05,e)}else push(f,0,(760-vely(p[HI]))*.08);
      if(D.t>.5&&(p[HI].y>-16||p[F1].y>-4||p[F2].y>-4)||D.t>1.6){f.dive=0;f.bal=.9;land(f)}}
  }
  const n=f.p.length;
  for(let i=f.dead?GR:0;i<n;i++){const a=p[i],vx=(a.x-a.px)*.9988,vy=(a.y-a.py)*.9988+GRAV*DT*DT;a.px=a.x;a.py=a.y;a.x+=clamp(vx,-6,6);a.y+=clamp(vy,-6,6);a.g=0}
  for(let k=0;k<6;k++){
    if(!f.dead)for(const[a,b,L]of BONES)link(p[a],p[b],L);
    if(f.held&&!f.dead)link(p[H1],p[GR],0);link(p[GR],p[TI],c.L);
    if(!f.dead){const a=p[HE],b=p[HI],d=hyp(a.x-b.x,a.y-b.y);if(d<18)link(a,b,18)}
    for(let i=f.dead?GR:0;i<n;i++){const a=p[i],r=RAD[i];if(a.y>-r){a.y=-r;a.g=1}else if(a.y<-205)a.y=-205;const X=ARENA-r;if(a.x>X)a.x=X;else if(a.x<-X)a.x=-X}
  }
  const fr=f.down>0?.05:f.mv?.015:f.at?.05:.260;for(let i=0;i<n;i++){const a=p[i];if(a.g)a.px+=(a.x-a.px)*(i===F1||i===F2?fr:i>=GR?.12:.06)}
}
/* ближайшие точки двух отрезков */
const near=(a,b,c,d)=>{const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-c.x,vy=d.y-c.y,wx=a.x-c.x,wy=a.y-c.y,A=ux*ux+uy*uy||.001,B=ux*vx+uy*vy,E=vx*vx+vy*vy||.001,D=ux*wx+uy*wy,H=vx*wx+vy*wy,Q=A*E-B*B;let s=Q>.001?clamp((B*H-E*D)/Q,0,1):0,t=clamp((B*s+H)/E,0,1);s=clamp((B*t-D)/A,0,1);return{s,t,d:hyp(a.x+ux*s-c.x-vx*t,a.y+uy*s-c.y-vy*t)}};
const blade=f=>f.held?[f.p[GR],f.p[TI]]:[f.p[E1],f.p[H1]];
const disarm=(f,vx,vy)=>{if(!f.held)return;f.held=false;f.lost=0;kick(f.p[GR],vx,vy-90);kick(f.p[TI],vx*1.4,vy-170);S('drop')};
function hurt(V,A,d,o={}){
  if(V.dead||G.phase!=='fight')return;
  d=Math.max(1,Math.round(d));V.hp=Math.max(0,V.hp-d);V.flash=.09;V.mp=Math.min(100,V.mp+d*.8);if(!o.free)A.mp=Math.min(100,A.mp+d*1.1);
  V.bal-=d*.030+(o.trip||0);if(d>5)V.at=null;if(V.bal<.300&&V.down<=0){V.bal=0;V.down=.500+d*.018;V.block=0;V.cast=0;S('fall')}
  G.hype=Math.min(1,G.hype+d*.05);G.shake=Math.min(1,G.shake+d*.045);if(!o.soft)G.stop=Math.max(G.stop,Math.min(.090,.018+d*.004));
  for(let i=0;i<4+d*.8;i++)bits.push({x:o.x,y:o.y,vx:rnd(-90,90)+(o.nx||0)*90,vy:rnd(-170,30),g:1,l:rnd(.4,1),s:rnd(1,3.2)|0,c:V.c.k.chip[Math.random()*3|0]});
  hud();if(V.hp<=0)ko(V,A,o);
}
function touch2(){
  const[a,b]=F;if(a.dead||b.dead)return;
  for(const i of[HE,NE,HI])for(const j of[HE,NE,HI]){const p=a.p[i],q=b.p[j],dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy)||.01,R=i===HE||j===HE?11:10;if(d<R){const k=(R-d)/d*.25;p.x-=dx*k;p.y-=dy*k;q.x+=dx*k;q.y+=dy*k}}
  const u=b.p[HI].x-a.p[HI].x;if(Math.abs(u)>232){const e=(Math.abs(u)-232)*.02*Math.sign(u);for(const p of a.p)p.x+=e;for(const p of b.p)p.x-=e}
  if(G.phase!=='fight')return;
  /* оружие об оружие */
  if(a.held&&b.held&&!(G.clash>0)){const A=blade(a),B=blade(b),n=near(...A,...B);if(n.d<3.600){const va=vat(A,n.s),vb=vat(B,n.t),v=hyp(va[0]-vb[0],va[1]-vb[1]),sa=hyp(...va),sb=hyp(...vb);
    if(v>330&&(a.at?.ph===1||b.at?.ph===1)){G.clash=.220;const x=mix(A[0].x,A[1].x,n.s),y=mix(A[0].y,A[1].y,n.s);sparks(x,y,9);S('clang');G.stop=.050;G.shake=Math.min(1,G.shake+.3);
      for(const[f,v,s,o]of[[a,va,sa,b],[b,vb,sb,a]]){const B2=blade(f);kick(B2[1],-v[0]*1.3,-v[1]*1.3);f.hit=.160;push(f,-f.d*70,-20);if(f.at){f.at=null;f.cd=.160}if(o.block&&o.block<.230){disarm(f,-f.d*110,-60);f.bal=.45;say('Отбил!')}else if(s<260&&!f.block&&(f===a?sb:sa)>720&&Math.random()<.3)disarm(f,-f.d*90,-50)}return}}}
  for(const f of F){const o=foe(f);if(f.hit>0||f.down>0)continue;const act=f.at&&f.at.ph>0&&!(f.at.ph===2&&f.at.t>.08),W=blade(f);let best=null;
    for(const z of ZONES){const n=near(W[0],W[1],o.p[z[0]],o.p[z[1]]),e=(z[4]==='head'?hyp(mix(W[0].x,W[1].x,n.s)-o.p[HE].x,mix(W[0].y,W[1].y,n.s)-o.p[HE].y):n.d)-z[2]-(f.held?1.800:2.600);if(e<0&&(!best||e<best.e))best={e,z,n}}
    if(!best)continue;const{z,n}=best,va=vat(W,n.s),vb=vat([o.p[z[0]],o.p[z[1]]],n.t),dx=va[0]-vb[0],dy=va[1]-vb[1],v=hyp(dx,dy);if(v<(act?130:470))continue;
    f.hit=f.at?.q.spin?.240:.330;const nx=dx/v,ny=dy/v,x=mix(W[0].x,W[1].x,n.s),y=mix(W[0].y,W[1].y,n.s),m=f.at?.q,P=clamp(v,200,800);
    let d=10.500*(f.held?f.c.dmg:.5)*(m?.k||.6)*z[3]*clamp(.5+(v-130)/620,.5,1.250);
    if(o.block&&Math.sign(f.p[HI].x-o.p[HI].x)===o.d&&z[4]!=='leg'||o.block&&m!==MOVES.low&&Math.sign(f.p[HI].x-o.p[HI].x)===o.d){sparks(x,y,6);S('clang');push(o,nx*50,0);push(f,-f.d*80,-20);if(o.block<.230){disarm(f,-f.d*110,-60);f.at=null;f.bal=.45;say('Отбил!')}hurt(o,f,d*.180,{x,y,nx,soft:true});continue}
    kick(W[1],-va[0]*.9,-va[1]*.9);push(o,nx*P*.13+f.d*22,ny*P*.06-22-(m?.up||0)*.55);for(const j of[z[0],z[1]])kick(o.p[j],nx*P*.55,ny*P*.45);
    if(z[4]==='arm'&&v>560&&Math.random()<.2)disarm(o,nx*90,-40);star(x,y,d);S(z[4]==='head'?'bonk':'hit',d);hurt(o,f,d,{x,y,nx,trip:(z[4]==='leg'?.180:z[4]==='head'?.100:0)+(m?.trip||0)});if(G.phase!=='fight')return}
}
const vat=(s,t)=>[mix(velx(s[0]),velx(s[1]),t),mix(vely(s[0]),vely(s[1]),t)];
function ko(V,A,o){
  V.dead=true;V.pull=A.pull=0;disarm(V,rnd(-60,60),-60);const p=V.p,k=V.c.k,B=(a,b,r,r2,c,cd,img)=>parts.push({a:{...p[a]},b:{...p[b]},L:hyp(p[a].x-p[b].x,p[a].y-p[b].y)||6,r,r2,c,cd,img,d:V.d});
  B(HI,NE,4,5,k.t,k.td);B(NE,E1,2.5,2.5,k.a,k.ad);B(E1,H1,2.2,2.4,k.a,k.ad);B(NE,E2,2.5,2.5,k.ad,k.ad);B(E2,H2,2.2,2.4,k.ad,k.ad);B(HI,K1,3,2.7,k.l,k.ld);B(K1,F1,2.6,2.8,k.l,k.ld);B(HI,K2,3,2.7,k.ld,k.ld);B(K2,F2,2.6,2.8,k.ld,k.ld);B(NE,HE,0,0,0,0,V.c.head);
  const H=p[HI];for(const q of parts)for(const e of[q.a,q.b]){e.w=1;const dx=e.x-H.x,dy=e.y-H.y+8,d=hyp(dx,dy)||1;kick(e,dx/d*rnd(40,130)+(o.nx||0)*110+rnd(-40,40),dy/d*rnd(30,90)-rnd(90,210))}
  for(let i=0;i<34;i++)bits.push({x:H.x+rnd(-8,8),y:H.y+rnd(-24,10),vx:rnd(-190,190),vy:rnd(-260,-20),g:1,l:rnd(.7,1.8),s:rnd(1,4)|0,c:k.chip[Math.random()*3|0]});ring(H.x,H.y-8,WHITE,46);
  G.phase='ko';G.pt=0;G.won=A.i;G.slow=.22;G.stop=.13;G.shake=1;G.hype=1;G.wins[A.i]++;S('ko');say(A.hp>=100?'Без царапины!':'Развалился!',1);hud()
}

/* ================= Суперприёмы ================= */
const anyNear=(o,x,y,r)=>!o.dead&&ZONES.some(z=>near({x,y},{x:x+.1,y},o.p[z[0]],o.p[z[1]]).d<r+z[2]);
const land=f=>{const x=f.p[HI].x,o=foe(f);S('boom');G.shake=1;ring(x,-4,C('#ffd84a'),54);for(let i=0;i<26;i++)bits.push({x,y:-3,vx:rnd(-240,240),vy:rnd(-190,-20),g:1,l:rnd(.4,1.1),s:rnd(1,4)|0,c:f.c.k.chip[i%3]});const d=Math.abs(o.p[HI].x-x);if(d<62&&o.p[HI].y>-62){const s=Math.sign(o.p[HI].x-x)||f.d;push(o,s*170*(1.2-d/62),-190);hurt(o,f,18*(1.1-d/110),{x:o.p[HI].x,y:o.p[HI].y,nx:s,trip:.6,free:1})}};
const POWER={
 bun(f){for(let i=0;i<3;i++)fx.push({k:'bun',f,x:f.p[NE].x+f.d*8,y:f.p[NE].y-4,vx:f.d*(105+i*52),vy:-150-i*34,t:-i*.090,r:5,n:0})},
 cod(f){S('wave');fx.push({k:'wave',f,x:f.p[HI].x-f.d*8,vx:f.d*175,t:0})},
 rust(f,o){S('magnet');o.pull=.750;disarm(o,0,-80);fx.push({k:'mag',f,t:0})},
 mush(f){S('puff');fx.push({k:'spore',f,x:f.p[HI].x+f.d*46,y:-24,vx:f.d*26,t:0,tk:0})},
 comet(f){f.dive={t:0};S('jump')},
 thorn(f){S('puff');for(let i=0;i<18;i++){const a=-Math.PI*(i+.5)/18+rnd(-.05,.05);fx.push({k:'pin',f,x:f.p[NE].x,y:f.p[NE].y+4,vx:Math.cos(a)*300,vy:Math.sin(a)*190+34,t:0})}}
};
function powers(dt){
  for(const q of fx){const f=q.f,o=foe(f);q.t+=dt;if(q.t<0)continue;const P=o.p[HI];
    if(q.k==='bun'){q.vy+=480*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.y>-5){q.y=-5;q.vy=-Math.abs(q.vy)*.72-20;if(++q.n>3)q.end=1;S('step')}if(Math.abs(q.x)>ARENA-5){q.vx*=-1;q.x=clamp(q.x,5-ARENA,ARENA-5)}if(anyNear(o,q.x,q.y,5)){q.end=1;const s=Math.sign(q.vx);push(o,s*75,-50);star(q.x,q.y,8);S('hit',8);hurt(o,f,9,{x:q.x,y:q.y,nx:s,trip:.12,free:1})}}
    else if(q.k==='wave'){q.x+=q.vx*dt;if(!q.did&&Math.abs(P.x-q.x)<14&&P.y>-44){q.did=1;push(o,Math.sign(q.vx)*105,-270);S('splash');hurt(o,f,20,{x:P.x,y:P.y,nx:Math.sign(q.vx),trip:.7,free:1})}if(Math.random()<.7)bits.push({x:q.x,y:-rnd(4,26),vx:rnd(-30,30),vy:rnd(-110,-20),g:1,l:.5,s:2,c:C('#d8f4ff')});if(Math.abs(q.x)>ARENA)q.end=1}
    else if(q.k==='mag'){const M=f.p[H1],e=q.t<.75;if(e){for(let i=0;i<13;i++){const p=o.p[i],dx=M.x-p.x,dy=M.y-p.y,d=hyp(dx,dy)||1;if(d>14)kick(p,dx/d*(i<11?24:44),dy/d*(i<11?9:40))}if(Math.random()<.6){const a=rnd(0,6.3),r=rnd(24,60);bits.push({x:M.x+Math.cos(a)*r,y:M.y+Math.sin(a)*r,vx:-Math.cos(a)*r*3,vy:-Math.sin(a)*r*3,l:.3,s:2,c:C('#58e0d0')})}}else{q.end=1;o.pull=0;if(Math.abs(P.x-f.p[HI].x)<66){push(o,f.d*190,-140);S('boom');ring(M.x,M.y,C('#58e0d0'),40);hurt(o,f,17,{x:P.x,y:P.y,nx:f.d,trip:.6,free:1})}}}
    else if(q.k==='spore'){q.x+=q.vx*dt;q.vx*=.985;q.tk-=dt;if(Math.random()<.5)bits.push({x:q.x+rnd(-30,30),y:q.y+rnd(-22,18),vx:rnd(-12,12),vy:rnd(-24,4),l:rnd(.5,1),s:rnd(2,5)|0,c:C(Math.random()<.5?'#b8f06a':'#7fb05a')});if(Math.abs(P.x-q.x)<38&&P.y>-70&&q.tk<=0){q.tk=.36;o.dizzy=1.7;hurt(o,f,3.2,{x:o.p[HE].x,y:o.p[HE].y,soft:1,free:1});S('cough')}if(q.t>2.9)q.end=1}
    else if(q.k==='pin'){q.vy+=190*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.y>-1||Math.abs(q.x)>ARENA||q.t>1.4)q.end=1;else if(anyNear(o,q.x,q.y,1.5)){q.end=1;const s=Math.sign(q.vx);push(o,s*26,-14);S('tick');hurt(o,f,4.6,{x:q.x,y:q.y,nx:s,soft:1,free:1})}}
    if(G.phase!=='fight'&&G.phase!=='ko')break}
  fx=fx.filter(q=>!q.end);if(!fx.some(q=>q.k==='mag'))for(const f of F)f.pull=0;
}
const star=(x,y,d)=>bits.push({k:'star',x,y,vx:0,vy:0,l:.16,L:.16,s:4+d*.5,c:WHITE}),ring=(x,y,c,r)=>bits.push({k:'ring',x,y,vx:0,vy:0,l:.32,L:.32,s:r,c}),dust=(x,n)=>{for(let i=0;i<n;i++)bits.push({x:x+rnd(-7,7),y:-1,vx:rnd(-40,40),vy:rnd(-40,-8),l:rnd(.2,.45),s:2,c:C('#d8cdb8')})},sparks=(x,y,n)=>{for(let i=0;i<n;i++)bits.push({x,y,vx:rnd(-170,170),vy:rnd(-190,50),g:1,l:rnd(.15,.4),s:rnd(1,3)|0,c:i%2?C('#ffe07a'):WHITE});star(x,y,7)};

/* ================= Ход времени ================= */
function round(){F=[spawn(0,-62),spawn(1,62)];fx=[];parts=[];bits=[];for(const f of F)f.q=pose(f);Object.assign(G,{time:60,pt:0,stop:0,slow:1,won:-1,clash:0,shake:0});hud()}
function begin(){G.phase='intro';round();say('Раунд '+G.round,1);S('round')}
function match(){G.wins=[0,0];G.round=1;F=[];begin()}
function tick(){
  const dt=1/60;G.t+=dt;G.pt+=dt/G.slow;G.clash-=dt;G.shake=Math.max(0,G.shake-dt*3);G.hype=Math.max(0,G.hype-dt*.55);
  if(G.phase==='intro'&&G.pt>1.15){G.phase='fight';G.pt=0;say('Бой!',1);S('go')}
  if(G.phase==='fight'){G.time-=dt;if(G.time<=0){G.time=0;const[a,b]=F;G.phase='ko';G.pt=0;S('ko');if(a.hp===b.hp){G.won=-1;say('Ничья!',1)}else{G.won=a.hp>b.hp?0:1;G.wins[G.won]++;foe(F[G.won]).down=9;say('Время!',1)}hud()}}
  if(G.phase==='ko'){if(G.pt>1.1)G.slow=1;if(G.pt>3.300){if(Math.max(...G.wins)>=2){G.phase='over';G.won=G.wins[0]>G.wins[1]?0:1;G.score[G.won]++;if(G.mode!=='test')UI.over()}else{G.round++;begin()}return}}
  for(const f of F)if(!f.dead)think(f,dt);
  for(let i=0;i<SUB;i++){for(const f of F)body(f);touch2();for(const q of parts){for(const e of[q.a,q.b]){const vx=(e.x-e.px)*.999,vy=(e.y-e.py)*.999+GRAV*DT*DT;e.px=e.x;e.py=e.y;e.x+=vx;e.y+=vy}for(let k=0;k<3;k++){link(q.a,q.b,q.L);for(const e of[q.a,q.b]){const r=q.img?5:2.5;if(e.y>-r){e.y=-r;if(!k){e.py=e.y+(e.y-e.py)*.3;e.px+=(e.x-e.px)*.04}}e.x=clamp(e.x,3-ARENA,ARENA-3)}}}}
  if(G.phase!=='pick')powers(dt);
  for(const b of bits){b.l-=dt;if(b.g)b.vy+=520*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.g&&b.y>-1){b.y=-1;b.vy*=-.35;b.vx*=.6}}bits=bits.filter(b=>b.l>0);if(bits.length>420)bits.splice(0,bits.length-420);
  for(const f of F){const r=f.rope,n=f.dead?null:f.p[NE];if(!n)continue;r[0].x=n.x-f.d*2;r[0].y=n.y+1;for(let i=1;i<5;i++){const a=r[i],vx=(a.x-a.px)*.94,vy=(a.y-a.py)*.94;a.px=a.x;a.py=a.y;a.x+=vx-f.d*.05+Math.sin(G.t*7+i)*.05;a.y+=vy+.09}for(let k=0;k<2;k++)for(let i=1;i<5;i++){const a=r[i-1],b=r[i],dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||1;b.x=a.x+dx/d*3.4;b.y=Math.min(-1,a.y+dy/d*3.4)}}
}

/* ================= Картинка ================= */
let cv,g,img,V=null,sky=null,sc=1,vw=0,vh=0,gy=0,api,touch=false,raf=0,prev=0,acc=0;
function fit(){
  const w=innerWidth,h=innerHeight,pads=touch&&G.phase!=='pick'?1:0,need=G.phase==='pick'?$('dlpick').offsetHeight+10:pads?$('dlp0').offsetHeight+16:0,key=[w,h,need,G.land].join();if(key===fit.k)return;fit.k=key;vw=w;vh=h;const dpr=Math.min(3,devicePixelRatio||1),tall=h>w;
  sc=Math.max(1,Math.floor(Math.min(w/(tall?210:290),h/176)*dpr)/dpr);const W=Math.ceil(w/sc),H=Math.ceil(h/sc);
  cv.width=W;cv.height=H;cv.style.width=W*sc+'px';cv.style.height=H*sc+'px';img=g.createImageData(W,H);V={w:W,h:H,b:new Uint32Array(img.data.buffer)};
  gy=H-Math.round(Math.max(26,need/sc,tall&&G.phase!=='pick'?H*.36:0));
  const L=LANDS[G.land];layers(L);sky=pic(W,H);fade(sky,0,gy-20,L.sky);rect(sky,0,gy-20,W,20,L.sky[L.sky.length-1]);L.sun(sky,gy);
}
const strip=(s,top,off)=>{off=((off|0)%s.w+s.w)%s.w;for(let y=Math.max(0,-top);y<s.h&&top+y<V.h;y++){const R=(top+y)*V.w,Q=y*s.w;for(let x=0;x<V.w;x++){const c=s.b[Q+(x+off)%s.w];if(c)V.b[R+x]=c}}};
function paint(f,ox,oy){
  const p=f.p,k=f.c.k,X=j=>p[j].x+ox,Y=j=>p[j].y+oy,w=f.flash>0?WHITE:0,d=f.d,[tc,tcd]=TEAM[f.i];
  const nx=-(p[NE].y-p[HI].y)/17*d,ny=(p[NE].x-p[HI].x)/17*d; /* вперёд от груди */
  const P=[[NE,2.600,E2,2.400,k.ad,k.ad],[E2,2.300,H2,2,k.ad,k.ad],[HI,3.200,K2,2.800,k.ld,k.ld],[K2,2.700,F2,2.400,k.ld,k.ld],[HI,3.200,K1,2.900,k.l,k.ld],[K1,2.800,F1,2.500,k.l,k.ld],[HI,4,NE,5,k.t,k.td]];
  const drawArm=()=>{if(!f.dead||!f.held){const a=Math.atan2(p[TI].y-p[GR].y,p[TI].x-p[GR].x);turnSpr(V,f.c.arm,X(GR),Y(GR),a,1,d,0)}};
  if(f.dead){drawArm();return}
  for(let i=4;i>0;i--){const a=f.rope[i-1],b=f.rope[i];cap(V,a.x+ox,a.y+oy,2.700,b.x+ox,b.y+oy,2.700,INK)}
  for(const[a,r,b,q]of P)cap(V,X(a),Y(a),r+1,X(b),Y(b),q+1,INK);for(const j of[F1,F2])cap(V,X(j)-d,Y(j)-.5,3,X(j)+d*3,Y(j)-.2,2.800,INK);
  for(let i=4;i>0;i--){const a=f.rope[i-1],b=f.rope[i];cap(V,a.x+ox,a.y+oy,1.700,b.x+ox,b.y+oy,1.700,w||(i>2?tcd:tc))}
  P.forEach(([a,r,b,q,c,cd],i)=>{cap(V,X(a),Y(a),r,X(b),Y(b),q,w||c,w||cd);if(i===1)cap(V,X(H2),Y(H2),2.300,X(H2),Y(H2),2.300,w||k.h);if(i===3||i===5){const j=i===3?F2:F1;cap(V,X(j)-d,Y(j)-.5,2,X(j)+d*3,Y(j)-.2,1.800,w||k.f)}
    if(i===6){cap(V,X(HI)+nx*2,Y(HI)+ny*2,2,X(NE)+nx*2.400,Y(NE)+ny*2.400,2.400,w||k.ac);cap(V,X(HI)-nx*3,Y(HI)-ny*3-1,1,X(HI)+nx*3,Y(HI)+ny*3-1,1,w||INK)}});
  cap(V,X(NE)-nx*3,Y(NE)-ny*3-1,1.800,X(NE)+nx*3,Y(NE)+ny*3-1,1.800,w||tc,tcd);
  turnSpr(V,f.c.head,X(HE),Y(HE)+4,Math.atan2(p[HE].y-p[NE].y,p[HE].x-p[NE].x)+Math.PI/2,d,1,w);
  if(f.held)drawArm();
  cap(V,X(NE),Y(NE)+1,3.400,X(E1),Y(E1),3.200,INK);cap(V,X(E1),Y(E1),3.200,X(H1),Y(H1),3.200,INK);cap(V,X(NE),Y(NE)+1,2.500,X(E1),Y(E1),2.300,w||k.a,w||k.ad);cap(V,X(E1),Y(E1),2.200,X(H1),Y(H1),2,w||k.a,w||k.ad);cap(V,X(H1),Y(H1),2.500,X(H1),Y(H1),2.500,w||k.h);
  if(!f.held)drawArm();
  if(f.dizzy>0||f.down>0)for(let i=0;i<3;i++){const a=G.t*6+i*2.100;rect(V,X(HE)+Math.cos(a)*10-1,Y(HE)-12+Math.sin(a)*3,3,1,C('#ffd84a'));rect(V,X(HE)+Math.cos(a)*10,Y(HE)-13+Math.sin(a)*3,1,3,C('#ffd84a'))}
  if(f.mp>=100&&G.phase==='fight'&&(G.t*8|0)%2)for(let i=0;i<3;i++)rect(V,X(HI)+rnd(-11,11),Y(HI)+rnd(-30,18),1,3,tc);
  if(f.block>0&&f.block<.230)cap(V,X(H1)+d*4,Y(H1)-12,1.500,X(H1)+d*4,Y(H1)+6,1.500,WHITE);
  if(f.dive&&f.dive.t>.4)for(let i=1;i<6;i++)cap(V,X(HI)+rnd(-3,3),Y(HI)-12-i*8,7-i,X(HI),Y(HI)-16-i*8,6-i,C(i%2?'#ffd84a':'#ff8a4a'));
}
function draw(){
  const L=LANDS[G.land],a=F[0].p[HI],b=F[1].p[HI],m=Math.max(0,ARENA+16-V.w/2),want=clamp((a.x+b.x)/2,-m,m);G.cam+=(want-G.cam)*.12;if(m===0)G.cam=0;
  const k=G.shake*G.shake*4,ox=Math.round(V.w/2-G.cam+rnd(-k,k)),oy=Math.round(gy+rnd(-k,k)*.7);
  V.b.set(sky.b);strip(L.L[0],oy-LH,G.cam*.25+100);strip(L.L[1],oy-LH,G.cam*.6+60);
  for(let i=0;i<Math.ceil(V.w/17)+2;i++){const n=i+Math.floor((G.cam*.6)/17),h=(n*7919%13+13)%13;if(h%5===4)continue;const up=Math.max(0,Math.sin(G.t*(5+h%4)+n*2))*(1+G.hype*11);stamp(V,FANS[(h+n%5+5)%5],i*17-((G.cam*.6%17+17)%17)-8+h%5,oy-14-h%4-up)}
  for(let y=0;y+oy-7<V.h&&y<V.h;y++){const Y=y+oy-7;if(Y<0)continue;const R=Y*V.w;if(y<7){const c=y===0?L.floor[0]:y<5?L.floor[2]:L.floor[3];for(let x=0;x<V.w;x++)V.b[R+x]=(x-ox&15)<2&&y?L.floor[3]:c}else{const T=y-7<93?y-7:5+(y-12)%88,Q=T*64;for(let x=0;x<V.w;x++)V.b[R+x]=L.tile.b[Q+(x-ox+6400&63)]}}
  for(const s of[-1,1]){const x=s*(ARENA+3)+ox;cap(V,x,oy-46,4,x,oy,4,INK);cap(V,x,oy-46,3,x,oy,3,L.floor[1],L.floor[2]);oval(V,x,oy-50,5,5,INK);oval(V,x,oy-50,4,4,L.glow);dot(V,x-1,oy-52,WHITE)}
  for(const f of F){const p=f.p[HI],r=clamp(12+p.y*.05,5,12);if(!f.dead)for(let x=-r|0;x<=r;x++)for(let y=0;y<3;y++)if((x+y)&1&&Math.abs(x)<r-y*2)dot(V,p.x+ox+x,oy+y,INK)}
  for(const q of fx){if(q.t<0)continue;const x=q.x+ox,y=(q.y||0)+oy;
    if(q.k==='wave'){const s=Math.sign(q.vx);for(let i=0;i<30;i++){const h=(1-(i/30)**1.500)*34+Math.sin(G.t*16+i)*1.500,X=x-s*i+s*8;rect(V,X,oy-h,1,h,C(i<3?'#ffffff':i%6<3?'#58b4e8':'#3d8fd0'));rect(V,X,oy-h,1,3,C('#e6f7ff'))}cap(V,x+s*4,oy-32,3.500,x+s*13,oy-26,2.500,C('#e6f7ff'))}
    else if(q.k==='bun'){oval(V,x,y,6,5.500,INK);oval(V,x,y,5,4.500,C('#e0983e'));oval(V,x-1,y-1,3.500,2.800,C('#f7c878'));oval(V,x,y,1.800,1.600,INK);if((G.t*20|0)%3===0)bits.push({x:q.x,y:q.y-5,vx:0,vy:-30,l:.3,s:2,c:C('#ffffff')})}
    else if(q.k==='pin'){const v=hyp(q.vx,q.vy);line(V,x,y,x-q.vx/v*6,y-q.vy/v*6,C('#f7f2c0'),2);dot(V,x,y,INK)}
    else if(q.k==='mag'){const H=q.f.p[H1];for(let i=0;i<3;i++){const r=((1-(q.t*3+i/3)%1))*60+6;for(let a=0;a<40;a++)dot(V,H.x+ox+Math.cos(a*.157)*r,H.y+oy+Math.sin(a*.157)*r,C('#58e0d0'))}}
    else if(q.k==='spore'){const r=Math.min(1,q.t*3)*(q.t>2.5?(2.9-q.t)*2.5:1);for(let i=0;i<9;i++){const a=i*.7+G.t,X=x+Math.cos(a)*24*r,Y=y+Math.sin(a*1.300)*14*r,R=13*r;for(let u=-R|0;u<=R;u++)for(let w=-R|0;w<=R;w++)if(u*u+w*w<R*R&&(Math.round(X+u)+Math.round(Y+w)&1))dot(V,Math.round(X+u),Math.round(Y+w),C(i%2?'#a8e060':'#7fb05a'))}}}
  const o=G.won===0?[1,0]:[0,1];for(const i of o)paint(F[i],ox,oy);
  for(const q of parts){if(q.img){turnSpr(V,q.img,q.b.x+ox,q.b.y+oy+4,Math.atan2(q.b.y-q.a.y,q.b.x-q.a.x)+Math.PI/2,q.d,1,0);continue}cap(V,q.a.x+ox,q.a.y+oy,q.r+1,q.b.x+ox,q.b.y+oy,q.r2+1,INK);cap(V,q.a.x+ox,q.a.y+oy,q.r,q.b.x+ox,q.b.y+oy,q.r2,q.c,q.cd)}
  for(const b of bits){const x=b.x+ox,y=b.y+oy;if(b.k==='star'){const r=b.s*(1.300-b.l/b.L*.5);for(let i=0;i<8;i++){const q=i%2?r*.5:r,A=i*.785;line(V,x,y,x+Math.cos(A)*q,y+Math.sin(A)*q,i%2?C('#ffd84a'):WHITE,2)}}else if(b.k==='ring'){const r=b.s*(1-b.l/b.L);for(let i=0;i<r*7;i++){const A=i/(r*7)*6.283;rect(V,x+Math.cos(A)*r,y+Math.sin(A)*r*.8,2,2,b.c)}}else rect(V,x-b.s/2,y-b.s/2,b.s,b.s,b.c)}
  g.putImageData(img,0,0);
}
function frame(now){if(G.mode==='off')return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-prev)/1000);prev=now;fit();if(G.mode==='play'){if(G.stop>0)G.stop-=dt;else{acc+=dt*G.slow;while(acc>=1/60){acc-=1/60;tick()}}tune();const s=Math.ceil(G.time);if(s!==frame.s){frame.s=s;$('dlc').textContent=s}UI.mp()}draw()}

/* ================= Звук: всё из генераторов ================= */
let ac,out,nz,mute=false,nt=0,ns=0;
const audio=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}ac.resume().catch(()=>{});if(out)return;const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=9;c.connect(ac.destination);out=ac.createGain();out.gain.value=mute?0:.75;out.connect(c);nz=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nz.getChannelData(0);let v=0;for(let i=0;i<d.length;i++){if(i%5===0)v=Math.random()*2-1;d[i]=v}};
const env=(v,l,t)=>{const e=ac.createGain();e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.0008,t+l);e.connect(out);return e};
const tn=(a,b,l,v,w='square',d=0,at)=>{if(!out||G.mode==='test')return;const t=(at||ac.currentTime)+d,o=ac.createOscillator();o.type=w;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+l);o.connect(env(v,l,t));o.start(t);o.stop(t+l+.02)};
const no=(f,l,v,d=0,at)=>{if(!out||G.mode==='test')return;const t=(at||ac.currentTime)+d,s=ac.createBufferSource(),q=ac.createBiquadFilter();s.buffer=nz;q.type='lowpass';q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(Math.max(60,f*.25),t+l);s.connect(q).connect(env(v,l,t));s.start(t,Math.random()*.7);s.stop(t+l+.02)};
const SND={swing:()=>no(2600,.12,.14),step:()=>no(500,.05,.10),jump:()=>tn(180,420,.13,.09),hit:d=>{no(1800,.13,.45);tn(210,70,.12,.22+d*.01)},bonk:()=>{no(2400,.1,.4);tn(520,150,.16,.24);tn(780,240,.12,.1,'triangle',.02)},clang:()=>{tn(1480,1180,.22,.13);tn(2210,1900,.16,.08);no(6000,.06,.25)},fall:()=>{no(420,.2,.45);tn(110,45,.2,.24,'triangle')},drop:()=>{tn(900,500,.09,.1);tn(700,420,.09,.08,'square',.12)},pick:()=>{tn(440,660,.07,.1);tn(660,990,.08,.1,'square',.07)},cast:()=>{for(let i=0;i<5;i++)tn(260*1.26**i,300*1.26**i,.09,.1,'square',i*.055)},ko:()=>{no(3000,.7,.6);tn(240,38,.8,.35,'sawtooth');for(let i=0;i<5;i++)tn(520-i*70,400-i*70,.1,.09,'square',.2+i*.1)},boom:()=>{no(900,.6,.7);tn(130,32,.5,.4,'triangle')},wave:()=>no(1500,1.1,.4),splash:()=>no(3200,.4,.45),magnet:()=>{for(let i=0;i<7;i++)tn(120+i*26,170+i*30,.12,.12,'sawtooth',i*.1)},puff:()=>no(1200,.35,.35),cough:()=>tn(300,190,.08,.07),tick:()=>{no(4200,.05,.2);tn(900,600,.05,.07)},round:()=>{tn(330,330,.12,.13);tn(440,440,.2,.13,'square',.15)},go:()=>{tn(660,660,.1,.14);tn(880,880,.28,.14,'square',.1)},click:()=>tn(700,900,.05,.08),win:()=>[392,494,587,784].forEach((f,i)=>tn(f,f,.2,.13,'square',i*.12))};
const S=(k,a)=>{if(G.mode==='play')SND[k]?.(a||1)};
/* боевая тема собственного сочинения: бас, барабаны и короткая мелодия */
const BASS=[0,0,7,0,3,0,7,10,-2,-2,5,-2,3,3,5,7],LEAD=[12,,15,,19,,17,15,,14,,10,12,,,,19,,22,,24,,22,19,,17,,15,17,,14,];
const tune=()=>{if(!out||mute||G.phase!=='fight'&&G.phase!=='intro'){nt=0;return}if(nt<ac.currentTime)nt=ac.currentTime+.05;while(nt<ac.currentTime+.12){const f=n=>98*2**(n/12),b=BASS[ns%16];tn(f(b),f(b),.12,.065,'square',0,nt);if(ns%4===0)no(260,.1,.3,0,nt);if(ns%8===4)no(2400,.09,.14,0,nt);if(ns%2)no(7000,.025,.05,0,nt);const m=(ns>>6)%2?LEAD[ns%32]:undefined;if(m!==undefined)tn(f(m+12),f(m+12),.11,.035,'square',0,nt);ns++;nt+=.118}};

/* ================= Интерфейс ================= */
let tt;
const UI={
  hud(){F.forEach((f,i)=>{$('dln'+i).textContent=f.c.n;$('dlh'+i).style.width=f.hp+'%';$('dls'+i).setAttribute('aria-label',f.c.n+', здоровье '+f.hp);$('dlw'+i).innerHTML='<i></i>'.repeat(G.wins[i])+'<i class="no"></i>'.repeat(Math.max(0,2-G.wins[i]))});UI.mp()},
  mp(){F.forEach((f,i)=>{const v=Math.floor(f.mp);if(f.mpv!==v){f.mpv=v;$('dlm'+i).style.width=v+'%';$('dls'+i).classList.toggle('full',v>=100);$('dlp'+i).classList.toggle('full',v>=100)}})},
  say(s,big){const q=$('dlsay');q.textContent=s;q.className=big?'on big':'on';clearTimeout(tt);tt=setTimeout(()=>q.className='',big?1300:700)},
  over(){S('win');const w=CAST[G.pick[G.won]];$('dlet').textContent=w.n+' побеждает!';$('dles').textContent=`Общий счёт: красный ${G.score[0]}, синий ${G.score[1]}`;show('end')},
  pick(){for(const i of[0,1]){const c=CAST[G.pick[i]];$('dlq'+i).innerHTML=`<b>${c.n}</b><span>${c.wn}</span><small><em>${c.pn}.</em> ${c.pd}</small>`;const r=$('dlr'+i);r.textContent=G.ready[i]?'Готов!':'Выбрать';r.setAttribute('aria-pressed',G.ready[i])}$('dlland').textContent='Арена: '+LANDS[G.land].n}
};
const show=m=>{G.mode=m;$('dlstop').hidden=m!=='pause';$('dlend').hidden=m!=='end';for(const q of inp)for(const k in q)q[k]=false;for(const b of document.querySelectorAll('.dlpad .on'))b.classList.remove('on');const b={pause:'dlgo',end:'dlmore'}[m];if(b)$(b).focus({preventScroll:true});else document.activeElement?.blur?.()};
const phase=p=>{const k=p==='pick';$('dlpick').hidden=!k;$('dlt').classList.toggle('off',k);$('dlp0').hidden=$('dlp1').hidden=k||!touch;$('dlsay').className='';fit.k=''};
const choose=()=>{G.phase='pick';G.ready=[false,false];show('play');F=[];round();G.phase='pick';phase('pick');UI.pick();hint()};
const cycle=(i,d)=>{if(G.ready[i])return;G.pick[i]=(G.pick[i]+d+CAST.length)%CAST.length;S('click');F[i]=spawn(i,i?62:-62);F[i].q=pose(F[i]);ring(F[i].p[HI].x,-24,TEAM[i][0],30);UI.pick()};
const ready=i=>{G.ready[i]=!G.ready[i];S(G.ready[i]?'pick':'click');UI.pick();if(G.ready[0]&&G.ready[1])setTimeout(()=>{if(G.phase==='pick'&&G.ready[0]&&G.ready[1]){phase('');match()}},420)};
const hint=()=>{$('dlhint').textContent=touch?'Держите телефон боком: левая половина для красного, правая для синего':'Красный: A D W S, удар F, сила G. Синий: стрелки, удар K, сила L'};
const KEYS={KeyA:[0,'l'],KeyD:[0,'r'],KeyW:[0,'u'],KeyS:[0,'d'],KeyF:[0,'hit'],KeyG:[0,'pow'],ArrowLeft:[1,'l'],ArrowRight:[1,'r'],ArrowUp:[1,'u'],ArrowDown:[1,'d'],KeyK:[1,'hit'],KeyL:[1,'pow'],Numpad1:[1,'hit'],Numpad2:[1,'pow'],Slash:[1,'hit'],Period:[1,'pow']};
let bound=false;
function bind(){
  bound=true;cv=$('dlv');g=cv.getContext('2d');
  for(const i of[0,1]){const pad=$('dlp'+i),on=new Map(),set=(id,b)=>{const a=on.get(id);if(a===b)return;on.delete(id);if(a&&![...on.values()].includes(a)){inp[i][a.dataset.k]=false;a.classList.remove('on')}if(b){on.set(id,b);inp[i][b.dataset.k]=true;b.classList.add('on')}},at=e=>{const b=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.dlpad button');return b&&pad.contains(b)?b:null};
    pad.addEventListener('pointerdown',e=>{e.preventDefault();audio();try{pad.setPointerCapture(e.pointerId)}catch(x){}set(e.pointerId,at(e))});pad.addEventListener('pointermove',e=>{if(on.has(e.pointerId)){const b=at(e);if(b)set(e.pointerId,b)}});for(const n of['pointerup','pointercancel'])pad.addEventListener(n,e=>set(e.pointerId,null));pad.addEventListener('contextmenu',e=>e.preventDefault());
    $('dla'+i).onclick=()=>{audio();cycle(i,-1)};$('dlb'+i).onclick=()=>{audio();cycle(i,1)};$('dlr'+i).onclick=()=>{audio();ready(i)}}
  $('dlland').onclick=()=>{G.land=(G.land+1)%LANDS.length;S('click');UI.pick();fit.k=''};$('dlback').onclick=$('dlquit').onclick=$('dlleave').onclick=close;
  $('dlmenu').onclick=()=>show('pause');$('dlgo').onclick=()=>show('play');$('dlnew').onclick=$('dlswap').onclick=choose;$('dlmore').onclick=()=>{show('play');G.land=(G.land+1)%LANDS.length;match()};
  $('dlsnd').onclick=()=>{mute=!mute;if(out)out.gain.value=mute?0:.75;$('dlsnd').textContent=mute?'Включить звук':'Выключить звук';$('dlsnd').setAttribute('aria-pressed',!mute)};
  addEventListener('keydown',e=>{if(G.mode==='off'||G.mode==='test')return;if(e.code==='Escape'){if(G.phase!=='pick'){if(G.mode==='play')show('pause');else if(G.mode==='pause')show('play')}return}const k=KEYS[e.code];if(!k||G.mode!=='play'||e.ctrlKey||e.metaKey)return;e.preventDefault();if(e.repeat)return;audio();if(G.phase==='pick'){if(k[1]==='l')cycle(k[0],-1);else if(k[1]==='r')cycle(k[0],1);else if(k[1]==='hit')ready(k[0]);return}inp[k[0]][k[1]]=true});
  addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)inp[k[0]][k[1]]=false});addEventListener('blur',()=>{for(const q of inp)for(const k in q)q[k]=false});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&G.phase!=='pick')show('pause')});
}
function close(){show('off');cancelAnimationFrame(raf);ac?.suspend();$('dl').hidden=true;api.back()}
function open(a,saved){
  api=a;touch=a.touch;$('dl').hidden=false;if(!bound)bind();G.score=saved?.score||[0,0];if(saved?.pick){G.pick=saved.pick;G.land=saved.land}else G.land=Math.random()*LANDS.length|0;
  choose();if(saved?.wins){phase('');G.wins=saved.wins;G.round=saved.round;F=[];begin();fit();show('pause')}
  prev=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
}
const save=()=>G.mode==='off'||G.mode==='test'?null:{pick:G.pick,land:G.land,score:G.score,...(G.phase==='pick'||G.phase==='over'?{}:{wins:Math.max(...G.wins)>1?[0,0]:G.wins,round:Math.max(...G.wins)>1?1:G.round})};
return{open,close,save,wake:audio,_:{G,CAST,LANDS,inp,tick,match,show,phase,hurt,choose,get F(){return F},get fx(){return fx},get parts(){return parts}}};
})();
