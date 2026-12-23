/* Кладётся в <head> каждой игры (meta.py). Меню перед запуском подставляет
   var TWSKIN={p:палитра,rb:радуга,bs:форма пули,bt:след} — хранилищ игра не трогает. */
var TWSKIN;
/* Перевод (i18n.js лежит в меню): подключаем к окну игры и переводим строки на лету. twT(s): строка -> на языке игрока. */
try{parent.TWI18N.install(window)}catch(e){}
function twT(s){try{return window.TWI18N?TWI18N.t(s):s}catch(e){return s}}
/* ник из сети: недопустимый превращается в Player+номер (общий модуль nickcheck.js живёт в оболочке) */
function twNick(n,id){try{return parent.TWNICK?parent.TWNICK.safe(n,id):n}catch(e){return n}}
function twSkin(p){
  if(!TWSKIN||!TWSKIN.p)return p;
  var o=Object.assign({},p,TWSKIN.p);
  if(TWSKIN.rb){var h=Math.round(performance.now()/15)%360;o.b='hsl('+h+',78%,62%)';o.d='hsl('+h+',62%,36%)';o.l='hsl('+h+',90%,84%)'}
  return o;
}
function twMine(b){
  if(b.o!==undefined){try{return b.o===player}catch(e){return false}}
  return!!b.mine;
}
function twTrail(t,L){
  var i,k;g.save();
  if(t===1){for(i=1;i<=5;i++){g.globalAlpha=.4*(1-i/6);g.fillStyle='#9aa3ab';g.beginPath();g.arc(-i*L/5,0,2+i*.9,0,7);g.fill()}}
  else if(t===2){for(i=1;i<=6;i++){g.globalAlpha=1-i/7;g.fillStyle=i<2?'#fff3a0':i<4?'#ffb02e':'#e9645a';g.beginPath();g.arc(-i*L/6,0,Math.max(1,4.5-i*.55),0,7);g.fill()}}
  else if(t===3){var h=performance.now()/4;for(i=0;i<7;i++){g.globalAlpha=.85-i*.09;g.fillStyle='hsl('+((h+i*50)%360)+',85%,60%)';g.fillRect(-(i+1)*L/7,-2.5,L/7+.5,5)}}
  else if(t===4){g.fillStyle='#ffe066';for(i=0;i<7;i++){k=Math.random();g.globalAlpha=1-k;g.beginPath();g.arc(-k*L,(Math.random()-.5)*9,1.6,0,7);g.fill()}}
  else if(t===5){g.lineCap='round';g.strokeStyle='rgba(94,200,255,.35)';g.lineWidth=7;g.beginPath();g.moveTo(-L,0);g.lineTo(0,0);g.stroke();
    g.strokeStyle='#d8f6ff';g.lineWidth=2;g.beginPath();g.moveTo(-L,0);g.lineTo(0,0);g.stroke()}
  else if(t===6){g.fillStyle='#f4fbff';g.strokeStyle='#9fd3ee';g.lineWidth=1;for(i=0;i<8;i++){k=Math.random();g.globalAlpha=1-k;g.beginPath();g.arc(-k*L,(Math.random()-.5)*11,1.9,0,7);g.fill();g.stroke()}}
  else if(t===7){g.fillStyle='#ff7aa8';g.font='10px Arial';for(i=1;i<=3;i++){g.globalAlpha=1-i*.2;g.fillText('\u2665',-i*L/3-4,3+(i%2?-2:2))}}
  else if(t===8){g.fillStyle='#bdeeff';g.strokeStyle='#4aa8d8';g.lineWidth=1;for(i=1;i<=4;i++){g.globalAlpha=1-i*.15;twPoly([-3.5,0,0,-3.5,3.5,0,0,3.5],0);g.save();g.translate(-i*L/4,0);twPoly([-3.5,0,0,-3.5,3.5,0,0,3.5],0);g.fill();g.stroke();g.restore()}}
  else if(t===9){g.fillStyle='#7bd85a';for(i=1;i<=5;i++){g.globalAlpha=.7-i*.1;g.beginPath();g.arc(-i*L/5,(i%2?-1.5:1.5),Math.max(1,3.8-i*.5),0,7);g.fill()}}
  else if(t===10){for(i=0;i<9;i++){k=Math.random();g.globalAlpha=1-k;g.fillStyle=i%2?'#fff3a0':'#ffd23f';g.beginPath();g.arc(-k*L,(Math.random()-.5)*9,1.3+i%3*.5,0,7);g.fill()}}
  else if(t===11){g.fillStyle='#2b2f3a';for(i=1;i<=6;i++){g.globalAlpha=.5-i*.07;g.beginPath();g.arc(-i*L/6,0,5.5-i*.6,0,7);g.fill()}}
  else if(t===12){g.lineCap='round';g.setLineDash([5,6]);g.strokeStyle='#2b3a2f';g.lineWidth=4.6;g.beginPath();g.moveTo(-L,0);g.lineTo(-4,0);g.stroke();g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(-L,0);g.lineTo(-4,0);g.stroke()}
  else if(t===13){g.strokeStyle='#ffd23f';g.lineWidth=2.4;g.lineJoin='round';g.beginPath();g.moveTo(0,0);for(i=1;i<=6;i++)g.lineTo(-i*L/6,i%2?-4:4);g.stroke()}
  else if(t===14){g.fillStyle='#ffd23f';g.strokeStyle='#a8761a';g.lineWidth=1;for(i=1;i<=3;i++){g.globalAlpha=1-i*.2;g.save();g.translate(-i*L/3,0);twPoly([0,-5,1,-1,5,0,1,1,0,5,-1,1,-5,0,-1,-1],performance.now()/200);g.fill();g.stroke();g.restore()}}
  else if(t===15){for(i=1;i<=6;i++){g.globalAlpha=1-i/7;g.fillStyle=i%3===0?'#3a1a10':i%2?'#ff5a1f':'#ffb02e';g.beginPath();g.arc(-i*L/6,(i%2?-1.4:1.4),Math.max(1,4.6-i*.55),0,7);g.fill()}}
  else if(t===16){var cc=['#ff4d5a','#ffd23f','#5be07b','#ffffff'];for(i=1;i<=6;i++){g.globalAlpha=1-i/8;g.fillStyle=cc[(i+(performance.now()/120|0))%4];g.beginPath();g.arc(-i*L/6,(i%2?-2.5:2.5),2.4,0,7);g.fill()}}
  else if(t===17){for(i=0;i<7;i++){g.globalAlpha=.9-i*.09;g.fillStyle=i%2?'#ffffff':'#e23a46';g.fillRect(-(i+1)*L/7,-2.8,L/7+.5,5.6)}}
  else if(t===18){g.fillStyle='#3fa05a';for(i=1;i<=5;i++){g.globalAlpha=1-i*.15;g.beginPath();g.moveTo(-i*L/5,-4);g.lineTo(-i*L/5+5,0);g.lineTo(-i*L/5,4);g.closePath();g.fill()}}
  else if(t===19){for(i=0;i<9;i++){k=Math.random();g.globalAlpha=1-k;g.fillStyle=i%2?'#fff3a0':'#ffffff';g.beginPath();g.arc(-k*L,(Math.random()-.5)*11,1+Math.random()*1.4,0,7);g.fill()}}
  g.restore();
}
/* Взрыв своего танка по скину из магазина (TWSKIN.bx). Вызывается из explode/boom игры:
   срабатывает только когда взрыв прямо на танке игрока (или force); true = игра свой взрыв не рисует. */
var TWBX=[null,
  ['#ff5d5d','#ffd23f','#5ec8ff','#7be07b','#c58bff','#ff8fd0'],
  ['#e8fbff','#9fe3ff','#5ec8ff','#ffffff'],
  ['#fff3c4','#ffd23f','#ffb02e'],
  ['#9be34a','#5fbf5a','#2f7d32','#d6ff7a'],
  ['#fff7b0','#ffd23f','#ffffff','#ffe066'],
  ['#ffd23f', '#ff5d5d', '#5ec8ff', '#ffffff'],
  ['#fff3a0', '#ffb02e', '#ff5a1f', '#c0301a'],
  ['#8a8d93', '#b8bbc1', '#ffb02e'],
  ['#ffc2d9', '#ff8fb8', '#ffffff'],
  ['#ff8fb8', '#ff5d7d', '#ffd0e0'],
  ['#e8fbff', '#7be3ff', '#ffffff'],
  ['#7be07b', '#b06bff', '#c4f56a'],
  ['#ffd23f', '#fff3a0', '#ffb02e'],
  ['#ffffff', '#bcd2ff', '#e6dcff'],
  ['#9a7cff', '#3a1f78', '#1a1030'],
  ['#ffffff','#e23a46','#ffd23f','#ffffff'],
  ['#e23a46','#ffd23f','#ffffff','#2f8f4a'],
  ['#ffffff','#cfeaff','#9fd3ee'],
  ['#2f8f4a','#3fb85a','#ffd23f','#175a2c']];
function twNearTw(x,y){
  if(typeof tanks==='undefined'||!Array.isArray(tanks))return null;
  for(var j=0;j<tanks.length;j++){var q=tanks[j];if(q&&q!==player&&q.tw&&q.tw.bx&&Math.abs(q.x-x)<=3&&Math.abs(q.y-y)<=3)return q.tw}
  return null;
}
/* sk — скин другого игрока (взрыв его танка рисуется как у него); без sk и force берётся свой или тот, чей танк стоит на месте взрыва */
function twBoom(x,y,force,vk,sk){
  var C=sk||TWSKIN||{},remote=!!sk,i;
  if(!force&&!sk){
    if(typeof player!=='undefined'&&player&&Math.abs(player.x-x)<=3&&Math.abs(player.y-y)<=3){}
    else{var f=twNearTw(x,y);if(!f)return false;C=f;remote=true}
  }
  var k=C.bx|0,c=TWBX[k];
  if(!c||typeof parts==='undefined')return false;
  vk=vk||1;
  function P(a,v,r,l,col,gr){v*=vk*1.7;r*=1.35;l*=1.3;parts.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:r,life:l,max:l,col:col,grow:(gr||0)*1.2})}
  function R(){return Math.random()}
  /* небольшая вспышка и немного дыма; взрыв широкий, но не плотный */
  P(0,0,34,.3,'#fff7c2',3);
  for(i=0;i<20;i++)P(i/20*Math.PI*2,300,2.5,.35,'rgba(255,255,255,.85)');
  for(i=0;i<4;i++)P(R()*7,20+R()*50,9+R()*5,.9,'#7a7a7a',1);
  if(k===1){for(i=0;i<44;i++)P(R()*7,90+R()*330,2.5+R()*3.5,.6+R()*.6,c[i%c.length])}
  else if(k===2){
    for(i=0;i<32;i++)P(R()*7,70+R()*300,2.5+R()*4,.55+R()*.6,c[i%c.length]);
    for(i=0;i<5;i++)P(R()*7,20+R()*80,10+R()*5,.9,'rgba(200,240,255,.7)',.9)}
  else if(k===3){
    for(i=0;i<30;i++)P(i/30*Math.PI*2,340,4.5,.6,c[i%c.length]);
    for(i=0;i<16;i++)P(i/16*Math.PI*2+.1,200,3.5,.55,'#fff3c4')}
  else if(k===4){
    for(i=0;i<8;i++)P(R()*7,25+R()*100,10+R()*7,1.1,c[i%2?1:2],1);
    for(i=0;i<22;i++)P(R()*7,80+R()*230,2.5+R()*3.5,.75,c[i%c.length])}
  else if(k===5){
    for(i=0;i<30;i++)P(i*2.399,50+i*11,3+(i%3),.95,c[i%c.length])}
  else if(k===6){
    for(i=0;i<28;i++)P(i/28*Math.PI*2,320,3.5,.75,c[i%c.length]);
    for(i=0;i<18;i++)P(i/18*Math.PI*2+.15,190,3,.7,c[(i+1)%c.length]);
    for(i=0;i<10;i++)P(R()*7,40+R()*70,2.5,.5,'#ffffff')}
  else if(k===7){
    for(i=0;i<6;i++)P(R()*7,15+R()*50,16+R()*8,.7,c[i%c.length],1.4);
    for(i=0;i<22;i++)P(R()*7,70+R()*240,3+R()*4,.6,c[i%c.length])}
  else if(k===8){
    for(i=0;i<12;i++)P(R()*7,20+R()*90,12+R()*8,1.3,c[i%2],1.3);
    for(i=0;i<8;i++)P(R()*7,70+R()*150,2.5,.6,c[2])}
  else if(k===9){
    for(i=0;i<32;i++)P(R()*7,60+R()*250,3+R()*3,1.1+R()*.4,c[i%c.length])}
  else if(k===10){
    for(i=0;i<36;i++){var t=i/36*Math.PI*2,hx=16*Math.pow(Math.sin(t),3),hy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));
      P(Math.atan2(hy,hx),Math.hypot(hx,hy)*13,4.5,.8,c[i%c.length])}}
  else if(k===11){
    for(i=0;i<8;i++)for(var j=0;j<6;j++)P(i/8*Math.PI*2+(j%2?.1:-.1),70+j*55,2.5+(j%2),.4,c[(i+j)%c.length])}
  else if(k===12){
    for(i=0;i<8;i++)P(R()*7,20+R()*80,11+R()*7,1.1,c[i%c.length],1.2);
    for(i=0;i<22;i++)P(R()*7,70+R()*230,3+R()*3.5,.8,c[i%c.length])}
  else if(k===13){
    for(i=0;i<6;i++)P(R()*7,20+R()*60,13+R()*6,.7,'rgba(255,230,120,.7)',1.3);
    for(i=0;i<40;i++)P(R()*7,90+R()*300,2+R()*2.5,.8+R()*.5,c[i%c.length])}
  else if(k===14){
    for(i=0;i<9;i++)P(R()*7,25+R()*100,13+R()*8,1.3,'rgba(255,255,255,.6)',1.3);
    for(i=0;i<14;i++)P(R()*7,60+R()*180,3+R()*3,1,c[i%c.length])}
  else if(k===15){
    P(0,0,18,.9,'#1a1030',1.8);
    for(i=0;i<30;i++){var q=i/30*Math.PI*2;parts.push({x:x+Math.cos(q)*80,y:y+Math.sin(q)*80,vx:-Math.cos(q)*110*vk,vy:-Math.sin(q)*110*vk,r:3+R()*3,life:.7,max:.7,col:c[i%c.length],grow:0})}
    for(i=0;i<12;i++)P(i/12*Math.PI*2,220,3,.55,c[0])}
  else if(k===16){
    for(i=0;i<32;i++)P(i/32*Math.PI*2,i%2?330:230,3.6,.8,i%2?'#ffffff':'#e23a46');
    for(i=0;i<14;i++)P(R()*7,60+R()*190,3,.9,'#ffd23f');
    for(i=0;i<10;i++)P(R()*7,30+R()*90,2.2,1,'#ffffff')}
  else if(k===17){
    for(i=0;i<12;i++)P(i/12*Math.PI*2+R()*.2,120+R()*180,7+R()*3,1.1,c[i%c.length]);
    for(i=0;i<18;i++)P(R()*7,60+R()*220,2,.9,'#fff3a0')}
  else if(k===18){
    for(i=0;i<40;i++){var qa=i*.55,qr=i*2.6;P(qa,40+qr*2.2,2.6+R()*2.4,.9+R()*.5,c[i%c.length]);parts[parts.length-1].vx+=-Math.sin(qa)*90;parts[parts.length-1].vy+=Math.cos(qa)*90}
    for(i=0;i<4;i++)P(R()*7,15+R()*40,12,.8,'rgba(255,255,255,.55)',1.2)}
  else if(k===19){
    for(i=0;i<34;i++){var wd=1-i/34,ang=-Math.PI/2+(i%2?1:-1)*(.15+wd*.9*R());P(ang,120+R()*170,3.2,.9,c[i%3])}
    for(i=0;i<8;i++)P(-Math.PI/2+(R()-.5)*.5,260+R()*120,4,1,'#ffd23f');
    for(i=0;i<10;i++)P(R()*7,30+R()*60,2.4,.7,'#ffffff')}
  if(!remote&&typeof shake!=='undefined')shake=Math.max(shake,12);
  return true;
}
function twPoly(pts,a){
  var c=Math.cos(a),s=Math.sin(a);
  g.beginPath();
  for(var i=0;i<pts.length;i+=2){var x=pts[i]*c-pts[i+1]*s,y=pts[i]*s+pts[i+1]*c;i?g.lineTo(x,y):g.moveTo(x,y)}
  g.closePath();
}
/* Рисует пулю в системе координат пули (уже сдвинуто и повёрнуто по полёту). */
function twBullet(b,l,d){
  var m=twMine(b),C=m?(TWSKIN||{}):((b.o&&typeof b.o==='object'&&b.o.tw)||{}),s=C.bs|0,t=C.bt|0;
  /* у чужой пули форма, след и цвет стрелявшего (его скин пришёл по сети в tank.tw) */
  if(m&&C.p){var P=twSkin({});l=P.l;d=P.d}
  else if(!m&&C.p){var P2=twSkinT(b.o,{});if(P2.l){l=P2.l;d=P2.d}}
  b.twn=(b.twn||0)+1;
  if(t)twTrail(t,Math.min(46,b.twn*5));
  if(!s){rr(-6,-3.5,12,7,3.5,l,d,2);return}
  var spin=b.twn*.25,i,st=[];
  if(s===1){g.beginPath();g.arc(0,0,5,0,7)}
  else if(s===2){for(i=0;i<10;i++){var r=i%2?3:7.5,a=i*Math.PI/5;st.push(Math.cos(a)*r,Math.sin(a)*r)}twPoly(st,spin)}
  else if(s===3){twPoly([-7,-3,3,-3,9,0,3,3,-7,3,-10,6,-9,0,-10,-6],0)}
  else if(s===4){twPoly([-9,-1.5,2,-1.5,2,-4.5,9,0,2,4.5,2,1.5,-9,1.5],0)}
  else if(s===5){twPoly([-4.5,-4.5,4.5,-4.5,4.5,4.5,-4.5,4.5],spin)}
  else if(s===6)twPoly([10,0,-0.5,3.0,-3.2,4.5,-6.3,4.0,-8.3,1.6,-8.3,-1.6,-6.3,-4.0,-3.2,-4.5,-0.5,-3.0],0);
  else if(s===7)twPoly([-1.7,-0.0,-2.6,-0.3,-3.9,-1.9,-3.5,-4.3,-1.4,-5.4,1.1,-4.3,3.3,-1.9,5.0,-0.3,5.8,-0.0,5.0,0.3,3.3,1.9,1.1,4.3,-1.4,5.4,-3.5,4.3,-3.9,1.9,-2.6,0.3],0);
  else if(s===8)twPoly([-9,3,-1,-1,-4,-1,9,-5,1,1,4,1],0);
  else if(s===9)twPoly([-9,0,0,-4.5,9,0,0,4.5],0);
  else if(s===10)twPoly([-2,-7,2,-7,2,-2,7,-2,7,2,2,2,2,7,-2,7,-2,2,-7,2,-7,-2,-2,-2],spin);
  else if(s===11){g.lineWidth=4.6;g.strokeStyle=d;g.beginPath();g.arc(0,0,5.2,0,7);g.stroke();g.lineWidth=2.2;g.strokeStyle=l;g.beginPath();g.arc(0,0,5.2,0,7);g.stroke();return}
  else if(s===12)twPoly([-3.4,4.9,-2.1,5.6,-0.5,6.0,1.0,5.9,2.5,5.4,3.9,4.6,4.9,3.4,5.6,2.1,6.0,0.5,5.9,-1.0,5.4,-2.5,4.6,-3.9,3.4,-4.9,2.1,-5.6,0.5,-6.0,-1.0,-5.9,-2.5,-5.4,-3.5,-4.9,-1.7,-4.9,-0.1,-4.3,1.2,-3.2,2.1,-1.7,2.4,0.0,2.1,1.7,1.2,3.2,-0.1,4.3,-1.7,4.9],0);
  else if(s===13)twPoly([10,0,-7,-6,-7,6],0);
  else if(s===14)twPoly([5.3,-1.5,7.4,-1.2,7.4,1.2,5.3,1.5,4.8,2.7,6.1,4.4,4.4,6.1,2.7,4.8,1.5,5.3,1.2,7.4,-1.2,7.4,-1.5,5.3,-2.7,4.8,-4.4,6.1,-6.1,4.4,-4.8,2.7,-5.3,1.5,-7.4,1.2,-7.4,-1.2,-5.3,-1.5,-4.8,-2.7,-6.1,-4.4,-4.4,-6.1,-2.7,-4.8,-1.5,-5.3,-1.2,-7.4,1.2,-7.4,1.5,-5.3,2.7,-4.8,4.4,-6.1,6.1,-4.4,4.8,-2.7],spin);
  else if(s===15)twPoly([0,-8,2,-2,8,0,2,2,0,8,-2,2,-8,0,-2,-2],spin);
  else if(s===16)twPoly([10,0,5,-3,7,-3,1,-6,3,-6,-5,-9,-5,-2,-9,-2,-9,2,-5,2,-5,9,3,6,1,6,7,3,5,3],0);
  else if(s===17){for(i=0;i<12;i++){var r=i%2?2.5:8,a=i*Math.PI/6;st.push(Math.cos(a)*r,Math.sin(a)*r)}twPoly(st,spin)}
  else if(s===18)twPoly([-10,-5,-5,-1.5,5,-1.5,10,-5,10,5,5,1.5,-5,1.5,-10,5],0);
  else if(s===19){for(i=0;i<16;i++){var r2=i%2?3.5:9,a2=i*Math.PI/8;st.push(Math.cos(a2)*r2,Math.sin(a2)*r2)}twPoly(st,spin*.5)}
  g.fillStyle=l;g.strokeStyle=d;g.lineWidth=2;g.lineJoin='round';g.fill();g.stroke();
}
/* Под экран: ширина поля подбирается под пропорции окна (не шире карты и 1280),
   на широком экране справа полоса TWP под мини-карту, чтобы она не закрывала игру. */
var TWP=0;
/* Высота поля (без полосы HUD 54): на низком окне поле крупнее, масштаб не меньше 0,8,
   чтобы мелкий текст читался (800x450: 494 вместо 640). От ~606 px по высоте окна - как раньше, 640. */
function twVH(){
  var h=innerHeight-12;
  if(!(h>0))return 640;
  return Math.max(460,Math.min(640,Math.round(h/0.8)-54));
}
function twView(ww){
  var w=innerWidth-12,h=innerHeight-12,H=twVH()+54;
  if(!(w>0&&h>0))return 480;
  var a=w/h;TWP=a>=1.05?130:0;
  return Math.max(480,Math.min(Math.round(a*H-TWP),ww,1280));
}
function twPanel(){
  if(!TWP)return;
  g.save();g.setTransform(S,0,0,S,0,0);
  g.fillStyle='#f6e9c2';g.fillRect(VW,0,TWP,H);
  g.fillStyle='#b79b5c';g.fillRect(VW,0,4,H);
  g.fillStyle='#2b3a2f';g.font='800 14px Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillText('Карта',VW+TWP/2+2,HUD/2);
  g.restore();
}
/* В меню верхняя полоса без пустых плашек (очки/место появляются в матче) */
function twBlankHUD(){
  g.fillStyle='#f6e9c2';g.fillRect(0,0,VW,HUD);
  g.fillStyle='#b79b5c';g.fillRect(0,HUD-4,VW,4);
}
/* Онлайн: танк человека из сети слушается его нажатий (их присылает меню), а не клавиатуры хоста. */
function twHold(t){if(window.TWNH&&t&&t!==player)return!!(t.net&&TWNH[t.net.id]);return holdNow()}
/* Скин любого танка: свой из TWSKIN, у других людей в сети из t.tw. */
function twSkinT(t,p){
  if(t===player)return twSkin(p);
  var s=t&&t.tw;if(!s||!s.p)return p;
  var o=Object.assign({},p,s.p);
  if(s.rb){var h=Math.round(performance.now()/15)%360;o.b='hsl('+h+',78%,62%)';o.d='hsl('+h+',62%,36%)';o.l='hsl('+h+',90%,84%)'}
  return o;
}
function twHasSkin(t){return t===player?!!(TWSKIN&&TWSKIN.p):!!(t&&t.tw&&t.tw.p)}

/* ---------- надписи, зависящие от того, кто смотрит ----------
   Хост не должен рассылать готовый текст вроде «Победа!»: гость увидит текст хоста. Вместо этого игра пишет
   twRel(вид, значение, «если это про меня», «иначе»): это объект, который сам превращается в строку у каждого
   игрока по его собственному танку (команда, роль или конкретный танк). Он спокойно ходит по снимкам
   (game_tail.js восстанавливает его у гостя), годится в winMsg, banner(txt,..), roundMsg, ttl.textContent и fillText.
     twRel('team',w,'Победа!','Поражение')   — w: команда победителя; мой танк player.team===w -> первый текст
     twRel('role','fox','Ты лис','Лис нашёл тебя')   — по player.role
     twRel('tank',i,'Ты','Игрок')           — i: индекс танка в tanks (мой ли это танк)
   Тексты могут быть вложенными twRel. twTeamWin(w) — готовое «Победа!/Поражение/Ничья». */
function twRes(r){
  var me=null;try{me=player}catch(e){}
  var a=false,v=r.v;
  if(r.k==='team')a=!!me&&me.team===v;
  else if(r.k==='role')a=!!me&&me.role===v;
  else if(r.k==='tank'){try{a=!!me&&tanks[v]===me}catch(e){}}
  else if(r.k==='id')a=!!me&&(me.id===v||(me.net&&me.net.id===v));
  var t=a?r.a:r.o;
  return t==null?'':twT(String(t));
}
function twRel(k,v,a,o){
  var r={tw$:1,k:k,v:v,a:a,o:o};
  Object.defineProperty(r,'toString',{value:function(){return twRes(this)}});
  Object.defineProperty(r,'valueOf',{value:function(){return twRes(this)}});
  Object.defineProperty(r,'length',{get:function(){return twRes(this).length}});
  Object.defineProperty(r,'toUpperCase',{value:function(){return twRes(this).toUpperCase()}});
  Object.defineProperty(r,'toLowerCase',{value:function(){return twRes(this).toLowerCase()}});
  return r;
}
function twTeamWin(w,win,lose,draw){
  if(w===2||w===-1)return draw===undefined?'Ничья':draw;
  return twRel('team',w,win===undefined?'Победа!':win,lose===undefined?'Поражение':lose);
}

/* ---------- CrazyGames (работает только в их сборке, где в окне меню есть TWCG) ---------- */
(function(){
  var P;try{P=parent;if(!P.TWCG)return}catch(e){return}
  function muted(){try{return!!P.TWMUTE}catch(e){return false}}
  /* Escape закрывает у них полноэкранный режим: игре он не нужен */
  addEventListener('keydown',function(e){if(e.code==='Escape')e.stopImmediatePropagation()},true);
  /* настройка «выключить звук» от платформы и реклама важнее кнопки звука в игре */
  var A=window.AudioContext||window.webkitAudioContext,all=[],cut=false;
  if(A){
    var W=function(o){
      var c=o===undefined?new A():new A(o);all.push(c);
      var res=c.resume;
      c.resume=function(){return muted()?Promise.resolve():res.call(c)};
      if(muted())try{c.suspend()}catch(e){}
      return c;
    };
    W.prototype=A.prototype;window.AudioContext=W;window.webkitAudioContext=W;
  }
  function apply(){
    var m=muted();
    if(m){cut=true;all.forEach(function(c){if(c.state==='running')try{c.suspend()}catch(e){}})}
    else if(cut){cut=false;all.forEach(function(c){if(c.state!=='running'&&c.state!=='closed')try{c.resume()}catch(e){}})}
  }
  setInterval(apply,150);
  /* iOS: после сворачивания или звонка звук возвращается только из нажатия */
  function wake(){if(!muted())all.forEach(function(c){if(c.state==='suspended'||c.state==='interrupted')try{c.resume()}catch(e){}})}
  addEventListener('touchend',wake,true);addEventListener('click',wake,true);
  /* подсказки клавиатуры: по типу устройства из SDK, а не по сенсорному экрану (.kh со своим display:block - статистика, она остаётся) */
  try{
    var cl=P.document.documentElement.classList,h=document.documentElement;
    ['cg-desktop','cg-tablet','cg-mobile'].forEach(function(k){if(cl.contains(k))h.classList.add(k)});
    var st=document.createElement('style');
    st.textContent='html.cg-mobile .kh,html.cg-tablet .kh{display:none}@media (pointer:coarse){html.cg-desktop .kh:not([hidden]){display:block}}';
    (document.head||h).appendChild(st);
  }catch(e){}
  /* идёт ли матч: сообщаем меню, оно вызывает gameplayStart/gameplayStop; end - матч закончился (экран итогов) */
  var last=null;
  setInterval(function(){
    var st;try{st=(0,eval)('state')}catch(e){return}
    var on=typeof st==='string'&&st!=='menu'&&st!=='over'&&st!=='end'&&st!=='dead'&&st!=='win';
    if(on!==last){
      var end=last===true&&(st==='over'||st==='end'||st==='win');
      last=on;try{P.postMessage({tw:'cgplay',on:on,end:end},'*')}catch(e){}
    }
  },300);
})();

/* Управление: «одна кнопка» (как раньше) или «стрелки / джойстик» (выбирается в меню игры). Общий модуль для всех игр с танком. */
(function(){
  var W=window,keys={},fireReq=false,jx=0,jy=0,jid=null,mode='stick';
  try{mode=localStorage.getItem('twctl')==='one'?'one':'stick'}catch(e){}
  var coarse=false;try{coarse=matchMedia('(pointer:coarse)').matches}catch(e){}
  function wrap(a){return((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI}
  var C=W.TWCTL={used:0,
    mode:function(){return mode},
    /* какие клавиши держат «газ» в режиме одной кнопки */
    hk:function(){return mode==='stick'?['Space','Enter','KeyF']:['Space','Enter','KeyF','KeyW','ArrowUp']},
    vec:function(){
      if(mode!=='stick')return null;
      var kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);
      if(kx||ky){var m=Math.hypot(kx,ky);return[kx/m,ky/m]}
      return(jx||jy)?[jx,jy]:null;
    },
    takeFire:function(){var f=fireReq;fireReq=false;return mode==='stick'&&f},
    /* вместо holdNow(): base - ответ старой одной кнопки; nf=1: выстрел забирает сама игра */
    hold:function(t,dt,base,nf){
      var isP=false;try{isP=typeof player!=='undefined'&&t===player}catch(e){}
      if(!isP||mode!=='stick')return base;
      var v=C.vec(),fire=nf?false:C.takeFire();
      if(!v&&!fire)return base;
      var hold=true;
      if(v){
        var err=wrap(Math.atan2(v[1],v[0])-t.a);
        t.dir=err<0?-1:1;
        t.a+=(err<0?-1:1)*Math.min(Math.abs(err),5*dt);
        hold=Math.abs(err)<0.7;t.prev=true;
      }
      if(fire){t.prev=false;hold=true}
      return hold;
    }
  };
  addEventListener('keydown',function(e){
    keys[e.code]=1;
    if(mode==='stick'&&!e.repeat&&(e.code==='Space'||e.code==='Enter'||e.code==='KeyF'))fireReq=true;
  });
  addEventListener('keyup',function(e){delete keys[e.code]});
  addEventListener('blur',function(){keys={};jx=jy=0});
  function mk(tag,css,html){var e=document.createElement(tag);e.style.cssText=css;if(html)e.innerHTML=html;return e}
  function init(){
    var base='position:fixed;z-index:60;touch-action:none;user-select:none;-webkit-user-select:none;display:none;';
    var joy=mk('div',base+'left:18px;bottom:18px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.35)');
    var knob=mk('i','position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:rgba(255,255,255,.45);pointer-events:none');
    joy.appendChild(knob);
    var fb=mk('div',base+'right:18px;bottom:18px;width:84px;height:84px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.35);font-size:34px;line-height:80px;text-align:center','&#128165;');
    var tg=mk('button',base+'left:10px;bottom:10px;font:800 14px system-ui,sans-serif;color:#fff;background:rgba(43,58,47,.85);border:0;border-radius:10px;padding:8px 12px;cursor:pointer;touch-action:manipulation');
    function upd(e){
      var r=joy.getBoundingClientRect(),mx=r.width/2,dx=e.clientX-(r.left+mx),dy=e.clientY-(r.top+mx),m=Math.hypot(dx,dy)||1,k=Math.min(1,mx*.7/m);
      knob.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
      if(m>mx*.25){jx=dx/m;jy=dy/m}else{jx=0;jy=0}
    }
    function end(e){if(e.pointerId!==jid)return;jid=null;jx=jy=0;knob.style.transform=''}
    joy.addEventListener('pointerdown',function(e){e.stopPropagation();e.preventDefault();jid=e.pointerId;try{joy.setPointerCapture(jid)}catch(_){}upd(e)});
    joy.addEventListener('pointermove',function(e){if(e.pointerId===jid)upd(e)});
    joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
    fb.addEventListener('pointerdown',function(e){e.stopPropagation();e.preventDefault();fireReq=true});
    tg.addEventListener('click',function(e){
      e.stopPropagation();mode=mode==='stick'?'one':'stick';
      try{localStorage.setItem('twctl',mode)}catch(_){}
      label();
    });
    function label(){tg.textContent=mode==='stick'?(window.twT?twT('🕹 Управление: стрелки / джойстик'):'🕹'):(window.twT?twT('☝ Управление: одна кнопка'):'☝')}
    label();
    document.body.appendChild(joy);document.body.appendChild(fb);document.body.appendChild(tg);
    var lastMode='',lastMenu='';
    setInterval(function(){
      if(!C.used)return;
      var m=document.getElementById('menu'),inMenu=!!m&&getComputedStyle(m).display!=='none';
      tg.style.display=inMenu?'block':'none';
      var show=!inMenu&&coarse&&mode==='stick';
      joy.style.display=fb.style.display=show?'block':'none';
      if(!show&&jid!==null){jid=null;jx=jy=0;knob.style.transform=''}
      var key=mode+inMenu;if(key!==lastMode){lastMode=key;label()}
    },200);
  }
  if(document.body)init();else addEventListener('DOMContentLoaded',init);
})();
