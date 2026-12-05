/* Кладётся в <head> каждой игры (meta.py). Меню перед запуском подставляет
   var TWSKIN={p:палитра,rb:радуга,bs:форма пули,bt:след} — хранилищ игра не трогает. */
var TWSKIN;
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
  g.restore();
}
function twPoly(pts,a){
  var c=Math.cos(a),s=Math.sin(a);
  g.beginPath();
  for(var i=0;i<pts.length;i+=2){var x=pts[i]*c-pts[i+1]*s,y=pts[i]*s+pts[i+1]*c;i?g.lineTo(x,y):g.moveTo(x,y)}
  g.closePath();
}
/* Рисует пулю в системе координат пули (уже сдвинуто и повёрнуто по полёту). */
function twBullet(b,l,d){
  var C=TWSKIN||{},m=twMine(b),s=m?C.bs|0:0,t=m?C.bt|0:0;
  if(m&&C.p){var P=twSkin({});l=P.l;d=P.d}
  b.twn=(b.twn||0)+1;
  if(t)twTrail(t,Math.min(46,b.twn*5));
  if(!s){rr(-6,-3.5,12,7,3.5,l,d,2);return}
  var spin=b.twn*.25,i,st=[];
  if(s===1){g.beginPath();g.arc(0,0,5,0,7)}
  else if(s===2){for(i=0;i<10;i++){var r=i%2?3:7.5,a=i*Math.PI/5;st.push(Math.cos(a)*r,Math.sin(a)*r)}twPoly(st,spin)}
  else if(s===3){twPoly([-7,-3,3,-3,9,0,3,3,-7,3,-10,6,-9,0,-10,-6],0)}
  else if(s===4){twPoly([-9,-1.5,2,-1.5,2,-4.5,9,0,2,4.5,2,1.5,-9,1.5],0)}
  else if(s===5){twPoly([-4.5,-4.5,4.5,-4.5,4.5,4.5,-4.5,4.5],spin)}
  g.fillStyle=l;g.strokeStyle=d;g.lineWidth=2;g.lineJoin='round';g.fill();g.stroke();
}
/* Под экран: ширина поля подбирается под пропорции окна (не шире карты и 1280),
   на широком экране справа полоса TWP под мини-карту, чтобы она не закрывала игру. */
var TWP=0;
function twView(ww){
  var w=innerWidth-12,h=innerHeight-12,H=694;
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
