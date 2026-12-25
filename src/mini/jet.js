/* Реактивный танк (горизонтальный экран): держишь — вверх, отпустил — вниз. Уровень генерируется по зерну кусками,
   каждый кусок проверяется на проходимость (reach), так что невозможных мест нет. Играем, пока не останется один. */
const CW=40,R=12,ANCH=170,TOOTH=18,BKT=5,NB=Math.ceil(H/BKT)+1,UP=-820,GRAV=640,VMAX=270,THEME=3200;
let cols=[],obs=[],obsFrom=0,gx=0,rw=null,lastT=[],gt=0,tt=0,cd=0,solo=false,msgs=[],endT=-1,jetBest=0,stT=0,reach=null,vxv=0,noGen=false,stars=0,amb=[];
const V0=240,V1=400,ACC=5;
const spdAt=t=>Math.min(V1,V0+t*ACC);
const camAt=t=>{const tc=(V1-V0)/ACC;return t<tc?V0*t+ACC/2*t*t:V0*tc+ACC/2*tc*tc+V1*(t-tc)};
const tOf=d=>{const tc=(V1-V0)/ACC,dc=V0*tc+ACC/2*tc*tc;return d<=dc?(-V0+Math.sqrt(V0*V0+2*ACC*d))/ACC:tc+(d-dc)/V1};
const OPEN={c:0,f:H,sc:false,sf:false};
function pushCol(c,f,sc,sf){cols[gx++]={c,f,sc,sf}}
const opens=n=>{for(let i=0;i<n;i++)pushCol(0,H,false,false)};
/* ---- куски уровня ---- */
function chunk(t,d,rnd,x0){
  if(t==='rest'){opens(8+(rnd()*5|0))}
  else if(t==='open'){
    const n=10+(rnd()*6|0),a=[];for(let i=0;i<n;i++)a.push({c:0,f:H,sc:false,sf:false});
    const pc=2+(rnd()*(2+d*2)|0);
    for(let k=0;k<pc;k++){const w=2+(rnd()*3|0),p=1+(rnd()*(n-w-2)|0),top=rnd()<.5;for(let i=p;i<p+w;i++){if(top){a[i].c=28;a[i].sc=true}else{a[i].f=H-28;a[i].sf=true}}}
    a.forEach(q=>pushCol(q.c,q.f,q.sc,q.sf));
  }else if(t==='tunnel'||t==='zigzag'){
    const zz=t==='zigzag',n=(zz?14:12)+(rnd()*8|0),gap=zz?Math.max(100,124-d*20-rnd()*8):Math.max(96,140-d*44-rnd()*14);
    let cen=H/2+(rnd()-.5)*90;const ramp=12;
    for(let i=0;i<n+ramp*2;i++){
      let k=1;if(i<ramp)k=(i+1)/(ramp+1);else if(i>=n+ramp)k=(n+ramp*2-i)/(ramp+1);
      if(!zz)cen=clamp(cen+(rnd()-.5)*26,gap/2+24,H-gap/2-24);
      else if(i>=ramp&&(i-ramp)%2===0&&i<n+ramp)cen=clamp(H/2+(((i-ramp)/2)%2?1:-1)*(26+d*8),gap/2+24,H-gap/2-24);
      let gp=gap;
      if(!zz&&i>=ramp+3&&i<n+ramp-3&&(i-ramp)%7===5)gp=gap+80;
      pushCol(lerp(0,cen-gp/2,k),lerp(H,cen+gp/2,k),k>.3,k>.3);
    }
  }else if(t==='rhythm'){
    const n=18+(rnd()*8|0),A=.5+.05*d+.02*rnd();
    opens(5);
    for(let i=0;i<n;i++){const m=i%6;
      if(m<2)pushCol(H*A,H,true,false);else if(m===2||m===5)pushCol(0,H,false,false);else pushCol(0,H*(1-A),false,true)}
    opens(5);
  }else if(t==='dive'||t==='climb'){
    const n=10+(rnd()*5|0),band=108+rnd()*18-d*12,dv=t==='dive',rc=Math.ceil((H-band)/15);
    opens(4);
    for(let i=0;i<rc;i++){const v=lerp(0,H-band,(i+1)/rc);dv?pushCol(v,H,true,false):pushCol(0,H-v,false,true)}
    for(let i=0;i<n;i++)dv?pushCol(H-band,H,true,false):pushCol(0,band,false,true);
    for(let i=rc-1;i>=0;i--){const v=lerp(0,H-band,(i+1)/rc);dv?pushCol(v,H,true,false):pushCol(0,H-v,false,true)}
    opens(4);
  }else if(t==='saws'||t==='lasers'||t==='pistons'){
    const n=18+(rnd()*6|0);opens(n);
    const k=2+(rnd()*(2+d*2)|0),step=(n*CW-280)/k;
    for(let i=0;i<k;i++){
      const x=x0+170+i*step;
      if(t==='saws'){
        const vert=rnd()<.75,per=1.5+rnd()*1.1;
        obs.push(vert?{k:'saw',x1:x-40,x2:x+40,cx:x,cy:H/2+(rnd()-.5)*40,ox:0,oy:70+rnd()*34,w:2*Math.PI/per,ph:rnd()*6.28,r:21}
                     :{k:'saw',x1:x-100,x2:x+100,cx:x,cy:80+rnd()*(H-160),ox:90,oy:0,w:2*Math.PI/per,ph:rnd()*6.28,r:21});
      }else if(t==='lasers'){
        obs.push({k:'laser',x1:x-70,x2:x+70,y:60+rnd()*(H-120),on:1.1,per:2.3+rnd()*.6,ph:rnd()*3});
      }else{
        const top=i%2===0;
        obs.push({k:'pis',x1:x-18,x2:x+18,x:x-18,w:36,top,mn:30,mx:H*.62-d*20,per:1.8+rnd()*1,ph:rnd()*6.28});
      }
    }
  }else if(t==='blocks'){
    const n=18+(rnd()*6|0);opens(n);
    const k=3+(rnd()*2|0);
    for(let i=0;i<k;i++){
      const x=x0+150+i*((n*CW-230)/k),gap=134+rnd()*24-d*28,top=rnd()<.5,hh=(H-gap)*(.45+rnd()*.4);
      obs.push({k:'blk',x1:x,x2:x+50,x,y:top?0:H-hh,w:50,h:hh});
      if(rnd()<.55)obs.push({k:'slow',x1:x+90,x2:x+200,x:x+90,y:top?H-hh-86:hh-20+rnd()*16,w:110,h:86});
    }
  }else if(t==='wind'){
    const n=16+(rnd()*5|0);opens(n);
    const up=rnd()<.5;
    obs.push({k:'wind',x1:x0+150,x2:x0+n*CW-150,x:x0+150,w:n*CW-300,y:0,h:H,dir:up?-1:1});
  }
}
const EXTREME=['dive','climb','rhythm','zigzag','pistons'];
function genChunk(){
  const d=Math.min(1,.3+gx*CW/5000),rnd=rw;
  const pool=['open','tunnel','rhythm','saws','blocks','dive','climb','zigzag','lasers','pistons','wind','rest'];
  for(let att=0;att<9;att++){
    let t;
    do{t=pool[rnd()*pool.length|0]}while(lastT.slice(-2).includes(t)||(EXTREME.includes(t)&&EXTREME.includes(lastT[lastT.length-1]))||(gx<12&&t!=='open'&&t!=='rest'));
    if(gx===0)t='rest';
    if(att===8)t='rest';
    const g0=gx,o0=obs.length,rb=reach.slice(),v0=vxv;
    chunk(t,d,rnd,gx*CW);
    if(verify(gx*CW)){lastT.push(t);decorate(g0,o0,t,rnd);return}
    cols.length=g0;gx=g0;obs.length=o0;reach=rb;vxv=v0;
  }
}
/* ---- проверка проходимости: какие высоты ещё достижимы (шаг по x = 10 px, не быстрее 5 px по y за шаг) ---- */
function safeAt(y,x,t){
  if(y<R+1||y>H-R-1)return false;
  const c=cols[Math.floor(x/CW)]||OPEN;
  if(y<c.c+R+(c.sc?16:3)||y>c.f-R-(c.sf?16:3))return false;
  for(let i=obsFrom;i<obs.length;i++){
    const o=obs[i];if(o.x2<x-60||o.x1>x+60)continue;
    if(o.k==='saw'){const[sx,sy]=sawPos(o,t);if(Math.hypot(x-sx,y-sy)<o.r+R-1)return false}
    else if(o.k==='laser'){if(x>o.x1-4&&x<o.x2+4&&Math.abs(y-o.y)<R+6&&(laserOn(o,t)||laserOn(o,t+.25)||laserOn(o,t-.25)))return false}
    else if(o.k==='slow'){if(x>o.x-R-4&&x<o.x+o.w+R+4&&y>o.y-R-4&&y<o.y+o.h+R+4)return false}
    else if(o.k==='blk'){if(x>o.x-R-3&&x<o.x+o.w+R+3&&y>o.y-R-3&&y<o.y+o.h+R+3)return false}
    else if(o.k==='pis'){const L=pisLen(o,t),L2=Math.max(pisLen(o,t+.2),pisLen(o,t-.2),L);if(x>o.x-R-3&&x<o.x+o.w+R+3&&(o.top?y<L2+R+4:y>H-L2-R-4))return false}
  }
  return true;
}
function verify(xEnd){
  let x=vxv,cur=reach;
  while(x<xEnd){
    x+=10;const t=tOf(x-ANCH);
    const nx=new Uint8Array(NB);let any=false;
    for(let b=0;b<NB;b++){
      if(!(cur[b]||(b>0&&cur[b-1])||(b<NB-1&&cur[b+1])))continue;
      if(safeAt(b*BKT,x,t)){nx[b]=1;any=true}
    }
    if(!any){return false}
    cur=nx;
    cols[Math.floor(x/CW)]&&0;
    const ci=Math.floor(x/CW);reachAt[ci]=nx;
  }
  vxv=x;reach=cur;return true;
}
let reachAt={};
/* звёзды по безопасному пути и редкий щит */
function decorate(g0,o0,t,rnd){
  let py=null;
  for(let i=g0+2;i<gx-2;i+=3){
    const r=reachAt[i];if(!r)continue;
    if(i-g0>1&&rnd()<.35)continue;
    let best=-1,bd=1e9;const want=py===null?H/2:py;
    for(let b=0;b<NB;b++)if(r[b]){const d=Math.abs(b*BKT-want);if(d<bd){bd=d;best=b}}
    if(best<0)continue;
    py=best*BKT;obs.push({k:'star',x1:i*CW+20-10,x2:i*CW+30,x:i*CW+20,y:py,got:false});
  }
  /* бонусы (щит/турбо) убраны */
  for(const k in reachAt)delete reachAt[k];
}
function ensure(x){
  if(!reach){reach=new Uint8Array(NB);for(let b=0;b<NB;b++)if(Math.abs(b*BKT-H/2)<=40)reach[b]=1;vxv=ANCH-10}
  while(gx*CW<x+1100)genChunk();
  while(obsFrom<obs.length&&obs[obsFrom].x2<camAt(tt)-500&&!noGen)obsFrom++;
}
function colAt(x){const i=Math.floor(x/CW);ensure(x);return cols[Math.max(0,i)]||OPEN}
function sawPos(o,t){const s=Math.sin(t*o.w+o.ph);return[o.cx+o.ox*s,o.cy+o.oy*s]}
const laserOn=(o,t)=>((t+o.ph)%o.per+o.per)%o.per<o.on;
const pisLen=(o,t)=>o.mn+(o.mx-o.mn)*(.5+.5*Math.sin(t*2*Math.PI/o.per+o.ph));
/* столкновения игроков: каждый клиент толкает только свои танки (свой и ботов хоста) */
function bump(a){
  for(const b of mini.roster){
    if(b===a||!b.alive||b.left)continue;
    const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy),m=R*2+1;
    if(d>=m)continue;
    const nx=d>.01?dx/d:0,ny=d>.01?dy/d:(a.i<b.i?-1:1),ov=m-d;
    a.y+=ny*ov*.25;a.x+=nx*ov*.2;a.vy=clamp(a.vy+ny*110,-VMAX,VMAX);
    if(!a.bumpT||gt-a.bumpT>.25){a.bumpT=gt;sfx('tick');burst((a.x+b.x)/2,(a.y+b.y)/2,['#fff','#ffd23f'],5,20,90)}
  }
}
/* шаг танка; возвращает причину смерти или '' */
function stepTank(q,hold,dt,t,real){
  q.vy+=(hold?UP:GRAV)*dt;
  const sp=spdAt(t),cam=camAt(t);
  let f=q.slow?.35:1;if(q.sup)f=Math.min(f,.6);
  if(q.x<cam+ANCH&&f===1&&!q.blk)f=1.22;
  q.x+=sp*f*dt;
  q.slow=false;q.sup=false;q.blk=false;
  /* ветер */
  for(let i=obsFrom;i<obs.length;i++){const o=obs[i];if(o.k==='wind'&&q.x>o.x1&&q.x<o.x2)q.vy+=o.dir*1150*dt}
  q.vy=clamp(q.vy,-VMAX,VMAX);q.y+=q.vy*dt;
  if(!noGen)ensure(q.x+500);
  let bad='';
  const i0=Math.floor((q.x-R)/CW),i1=Math.floor((q.x+R)/CW);
  for(let i=Math.max(0,i0);i<=i1;i++){
    const c=cols[i];if(!c)continue;
    if(q.y-R<c.c){if(c.sc)bad='spike';q.y=c.c+R;if(q.vy<0)q.vy=0}
    if(q.y+R>c.f){if(c.sf)bad='spike';q.y=c.f-R;if(q.vy>0)q.vy=0}
  }
  if(q.y<R){q.y=R;if(q.vy<0)q.vy=0}else if(q.y>H-R){q.y=H-R;if(q.vy>0)q.vy=0;q.sup=true}
  for(let i=obsFrom;i<obs.length;i++){
    const o=obs[i];
    if(o.x2<q.x-60||o.x1>q.x+60)continue;
    if(o.k==='saw'){const[sx,sy]=sawPos(o,t);if(Math.hypot(q.x-sx,q.y-sy)<o.r+R-4)bad='saw'}
    else if(o.k==='laser'){if(laserOn(o,t)&&q.x>o.x1&&q.x<o.x2&&Math.abs(q.y-o.y)<R+2)bad='laser'}
    else if(o.k==='pis'){const L=pisLen(o,t);if(q.x>o.x-R+3&&q.x<o.x+o.w+R-3&&(o.top?q.y-R<L-3:q.y+R>H-L+3))bad='piston'}
    else if(o.k==='slow'){if(q.x>o.x-R&&q.x<o.x+o.w+R&&q.y>o.y-R&&q.y<o.y+o.h+R)q.slow=true}
    else if(o.k==='blk'){
      const nx=clamp(q.x,o.x,o.x+o.w),ny=clamp(q.y,o.y,o.y+o.h),dx=q.x-nx,dy=q.y-ny,d=Math.hypot(dx,dy);
      if(d<R){
        if(d>0){q.x+=dx/d*(R-d);q.y+=dy/d*(R-d);if(Math.abs(dx)>Math.abs(dy))q.blk=true;else{if(dy<0){q.sup=true;if(q.vy>0)q.vy=0}else if(q.vy<0)q.vy=0}}
        else{q.y=o.y-R;q.vy=0}
      }
    }else if(real&&(o.k==='star'||o.k==='shield')&&!o.got&&Math.hypot(q.x-o.x,q.y-o.y)<R+11){q.pick=(q.pick||[]);q.pick.push(o)}
  }
  if(bad&&q.inv>0&&real)bad='';
  if(!bad&&q.x+R<cam)bad='crush';
  return bad;
}
/* бот: пробует несколько планов (держать / отпустить / смена) и выбирает безопасный */
const PLANS=(()=>{const a=[[1,9,9],[0,9,9]];for(const p of[0,1])for(const s1 of[.07,.14,.22,.35])for(const g of[.08,.16,.26,9])a.push([p,s1,g]);return a})();
function botHold(r,t){
  const lv=mini.bl,T=[.7,.95,1.2][lv];
  let bs=-1e9,bh=false;noGen=true;
  for(const[p,s1,g]of PLANS){
    const c={x:r.x,y:r.y,vy:r.vy,slow:r.slow,sup:r.sup,blk:r.blk};
    let ok=true,tm=0,bad=0;
    while(tm<T){
      const h=tm<s1?!!p:tm<s1+g?!p:!!p;
      if(stepTank(c,h,1/30,t+tm,false)){ok=false;break}
      if(c.blk)bad+=1;
      tm+=1/30;
    }
    let mid=0;for(const dx of[60,150,260]){const col=cols[Math.floor((c.x+dx)/CW)]||OPEN;mid+=(col.c+col.f)/2}mid/=3;
    let near=0;for(const o of mini.roster)if(o!==r&&o.alive&&Math.abs(o.x-c.x)<40&&Math.abs(o.y-c.y)<34)near+=1;
    const s=(ok?1000:tm*100)-bad*40-near*60-Math.abs(c.y-mid-((r.i%4)-1.5)*34)*.35;
    if(s>bs){bs=s;bh=!!p}
  }
  noGen=false;return bh;
}
const alive=()=>mini.roster.filter(r=>r.alive&&!r.left);
function kill(r,why){
  if(!r.alive)return;
  r.alive=false;r.dtm=tt;r.why=why;
  blast(r.x,r.y,r,true);
  msgs.push({t:2.2,s:r.name+' вылетел'});
}
function hit(r,why){ /* щит спасает от шипов, пил и лазеров, но не от края экрана */
  if(why&&why!=='crush'&&r.sh){r.sh=false;r.inv=1.1;burst(r.x,r.y,['#9bd0f7','#fff'],14,40,150);sfx('bonus');return''}
  return why;
}
function collect(r){
  if(!r.pick)return;
  for(const o of r.pick){if(o.got)continue;o.got=true;
    if(o.k==='star'){if(r.mine)stars++;burst(o.x,o.y,['#ffd23f','#fff'],8,30,100);sfx('gift')}
    else if(o.b){r.bo=4;r.inv=Math.max(r.inv||0,4);burst(o.x,o.y,['#ffb02e','#ff5d2e','#fff'],18,40,200);sfx('bonus');if(r.mine)msgs.push({t:1.6,s:'Турбо! Неуязвим 4 с'})}
    else{r.sh=true;burst(o.x,o.y,['#9bd0f7','#fff'],12,30,120);sfx('bonus')}}
  r.pick=null;
}
const THEMES=[
  {n:'ночь',t:'#3a4170',b:'#1d2038',w:'#5b6285',s:'#7e8aa8',star:'rgba(255,255,255,.5)',far:'rgba(20,22,40,.55)'},
  {n:'лёд',t:'#2d6f95',b:'#0f2a40',w:'#6e9cc0',s:'#a8cbe3',star:'rgba(220,245,255,.6)',far:'rgba(150,200,230,.22)'},
  {n:'лава',t:'#6a2323',b:'#220a0a',w:'#6b4034',s:'#98604a',star:'rgba(255,160,60,.45)',far:'rgba(40,10,10,.55)'},
  {n:'неон',t:'#2a1460',b:'#0a0620',w:'#44298a',s:'#6a48c0',star:'rgba(255,100,220,.5)',far:'rgba(80,40,160,.3)'},
  {n:'лес',t:'#245a44',b:'#0c2a22',w:'#355f45',s:'#5a8a62',star:'rgba(200,255,200,.4)',far:'rgba(10,40,30,.55)'}];
function hex(c){return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]}
function mix(a,b,k){if(a[0]==='r')return b;const A=hex(a),B=hex(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join()+')'}
function themeAt(x){const i=Math.floor(x/THEME),k=clamp((x-i*THEME)/THEME,0,1),a=THEMES[i%5],b=THEMES[(i+1)%5],f=clamp((k-.88)/.12,0,1);return{a,b,f,idx:i%5}}
/*LVJS*/
const GAME={key:'jet',maxP:4,get fill(){return mini.opt&&mini.opt.bots==='1'&&mini.opt.lvl!=='m'?4:0},playLabel:'Играть',overDelay:2200,menuAnim:false,
  nbLocal:o=>o.bots==='1'&&o.lvl!=='m'?3:0,
  start(m){
    LV.on=false;
    if(LVDATA){lvStart(m);return}
    cols=[];obs=[];obsFrom=0;gx=0;lastT=[];rw=rngOf(m.seed>>>0);gt=0;tt=0;cd=2.6;msgs=[];endT=-1;stT=0;stars=0;reach=null;reachAt={};noGen=false;
    solo=mini.roster.length===1;
    try{jetBest=+localStorage.getItem('twjet_best')||0}catch(e){}
    ensure(2000);
    mini.roster.forEach((r,i)=>{r.x=ANCH;r.y=H/2+(i-(mini.roster.length-1)/2)*30;r.vy=0;r.alive=true;r.hold=false;r.rx=r.x;r.ry=r.y;r.bt=0;r.slow=false;r.dtm=0;r.dist=0;r.sh=false;r.inv=0;r.pick=null});
    amb=[];for(let i=0;i<40;i++)amb.push({x:Math.random()*W,y:Math.random()*H,v:20+Math.random()*50});
    takeTap();
  },
  net:{
    st:m=>{if(mini.state!=='play')return;for(const[i,x,y,vy,h,sh,pi]of m.a){const r=mini.roster[i];if(r&&!r.mine&&!(r.bot&&mini.isHost())&&r.alive){r.tx=x;r.ty=y;r.vy=vy;r.hold=!!h;r.sh=!!sh;if(pi!==undefined)r.pi=pi;if(LV.on&&r.x===undefined)r.x=x}}},
    dead:m=>{if(mini.state!=='play')return;const r=mini.roster[m.i];if(r&&!r.mine&&r.alive){r.x=m.x;r.y=m.y;r.dtm=m.t;kill(r,m.w)}},
  },
  onFin(m){
    if(LV.on){
      LV.pl=LV.pl||[];if(LV.pl.indexOf(m.w)<0)LV.pl.push(m.w);
      if(LV.over)return;
      const mine=m.w===mini.my,me=mini.me();
      if(!mine&&me&&me.alive&&!LV.q.dead)return; /* гонка продолжается, пока ты жив */
      LV.over=1;
      const pos=LV.pl.indexOf(mini.my)+1,win=pos===1;
      const txt=win?'Победа! Ты первым доехал до финиша':pos>0?'Ты финишировал №'+pos+'. Победитель: '+mini.nameOf(LV.pl[0]):'Победитель: '+mini.nameOf(LV.pl[0]);
      mini.finish(win,txt,win?mini.roster.length-1:0);return}
    mini.finish(m.w===mini.my,m.w===mini.my?'Победа! Ты остался один':'Победитель: '+mini.nameOf(m.w),m.w===mini.my?mini.roster.length-1:mini.roster.filter(r=>r.dtm<mini.me().dtm).length)},
  update(dt,state){
    if(LV.on)return lvUpdate(dt,state);
    gt+=dt;stepParts(dt);
    for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1)}
    if(state!=='play')return;
    if(cd>0){cd-=dt;takeTap();return}
    tt+=dt;
    const host=mini.isHost();
    for(const r of mini.roster){
      if(!r.alive||r.left)continue;
      r.inv=Math.max(0,(r.inv||0)-dt);r.bo=Math.max(0,(r.bo||0)-dt);
      if(r.mine){
        r.hold=holdNow();
        takeTap();
        const why=hit(r,stepTank(r,r.hold,dt,tt,true));bump(r);collect(r);
        if(why){kill(r,why);mini.send('dead',{i:r.i,x:r.x,y:r.y,t:tt,w:why})}
      }else if(r.bot&&host){
        r.bt-=dt;if(r.bt<=0){r.bt=[.2,.11,.05][mini.bl]*(.8+Math.random()*.4);r.hold=botHold(r,tt);if(mini.bl===0&&Math.random()<.04)r.hold=!r.hold}
        const why=hit(r,stepTank(r,r.hold,dt,tt,true));bump(r);collect(r);
        if(why){kill(r,why);mini.send('dead',{i:r.i,x:r.x,y:r.y,t:tt,w:why})}
      }else{
        r.tx=(r.tx===undefined?r.x:r.tx)+spdAt(tt)*dt;
        r.x+=(r.tx-r.x)*Math.min(1,dt*10);r.y+=((r.ty===undefined?r.y:r.ty)-r.y)*Math.min(1,dt*12);
      }
      if(r.hold&&r.alive&&Math.random()<.6)parts.push({x:r.x-16,y:r.y+5,vx:-90-Math.random()*40,vy:50+Math.random()*60,r:2.4,life:.28,max:.28,col:Math.random()<.5?'#ffd23f':'#ff7a2e',grow:0});
      r.dist=Math.max(r.dist,r.x-ANCH);
    }
    stT-=dt;
    if(mini.net&&stT<=0){
      stT=1/15;const a=[];
      for(const r of mini.roster)if(r.alive&&((r.mine)||(r.bot&&host)))a.push([r.i,Math.round(r.x),Math.round(r.y),Math.round(r.vy),r.hold?1:0,r.sh?1:0]);
      if(a.length)mini.send('st',{a});
    }
    if(host){
      const al=alive();
      const over=solo?al.length===0:al.length<=1;
      if(over&&endT<0)endT=solo?1.3:1.6;
      if(endT>=0){
        endT-=dt;
        if(endT<=0){
          endT=1e9;
          if(solo){
            const m=Math.round(mini.me().dist/20)+stars*5;
            let nb='';try{if(m>jetBest){localStorage.setItem('twjet_best',m);nb=' Рекорд!'}}catch(e){}
            mini.finish(m>=300,'Очки: '+m+' (звёзд: '+stars+').'+nb,Math.min(stars,5));
          }else{
            const w=al.length?al[0].i:mini.roster.slice().sort((a,b)=>b.dtm-a.dtm)[0].i;
            mini.send('fin',{w});GAME.onFin({w});
          }
        }
      }
    }
  },
  draw(state){
    if(LV.on)return lvDraw(state);
    const cam=camAt(Math.max(0,tt));
    const th=themeAt(cam+W/2),A=th.a,B=th.b,f=th.f;
    g.fillStyle='#1d2038';g.fillRect(0,0,W,H+HUD);
    hudBar();
    g.save();g.translate(0,HUD);
    g.beginPath();g.rect(0,0,W,H);g.clip();
    if(state==='menu'||!cols.length){g.fillStyle='#262b44';g.fillRect(0,0,W,H);g.restore();return}
    const grd=g.createLinearGradient(0,0,0,H);grd.addColorStop(0,mix(A.t,B.t,f));grd.addColorStop(1,mix(A.b,B.b,f));g.fillStyle=grd;g.fillRect(0,0,W,H);
    const T=th.idx;
    /* дальний план своей темы */
    g.fillStyle=A.star;for(let i=0;i<50;i++){const x=((i*173.3-cam*.12)%W+W)%W,y=(i*97.7)%H;g.fillRect(x,y,2,2)}
    g.fillStyle=A.far;
    for(let i=0;i<9;i++){
      const x=((i*150-cam*.3)%(W+200)+(W+200))%(W+200)-100,h=60+((i*53)%60);
      if(T===0||T===2){g.beginPath();g.moveTo(x-70,H);g.lineTo(x,H-h);g.lineTo(x+70,H);g.fill()}
      else if(T===1){g.beginPath();g.moveTo(x-30,0);g.lineTo(x,h*.8);g.lineTo(x+30,0);g.fill()}
      else if(T===3){g.fillRect(x-4,0,8,H);g.fillRect(0,(i*61+gt*20)%H,W,2)}
      else{g.beginPath();g.moveTo(x-30,H);g.lineTo(x,H-h*1.4);g.lineTo(x+30,H);g.fill();g.fillRect(x-4,H-12,8,12)}
    }
    /* летящие частицы темы */
    for(const a of amb){
      a.x-=(a.v+(T===2?-20:0))*.016;a.y+=(T===1?a.v:T===2?-a.v:0)*.016*(.6+Math.sin(gt+a.v)*.3);
      if(a.x<0)a.x+=W;if(a.y>H)a.y=0;if(a.y<0)a.y=H;
      g.fillStyle=T===2?'rgba(255,150,50,.7)':T===1?'rgba(255,255,255,.7)':'rgba(255,255,255,.18)';g.fillRect(a.x,a.y,T===1?3:2,T===1?3:2);
    }
    ensure(cam+W+400);
    g.translate(-cam,0);
    const i0=Math.max(0,Math.floor(cam/CW)-1),i1=Math.floor((cam+W)/CW)+1;
    for(let i=i0;i<=i1;i++){
      const c=cols[i];if(!c)continue;const x=i*CW,tc=themeAt(x),wc=mix(tc.a.w,tc.b.w,tc.f),sc=mix(tc.a.s,tc.b.s,tc.f);
      if(c.c>0){
        g.fillStyle=c.sc?wc:sc;g.fillRect(x,0,CW+1,c.c-(c.sc?TOOTH:0));
        if(c.sc){g.fillStyle='#e9645a';for(let k=0;k<2;k++){g.beginPath();g.moveTo(x+k*20,c.c-TOOTH);g.lineTo(x+k*20+20,c.c-TOOTH);g.lineTo(x+k*20+10,c.c);g.fill()}}
      }
      if(c.f<H){
        g.fillStyle=c.sf?wc:sc;g.fillRect(x,c.f+(c.sf?TOOTH:0),CW+1,H-c.f);
        if(c.sf){g.fillStyle='#e9645a';for(let k=0;k<2;k++){g.beginPath();g.moveTo(x+k*20,c.f+TOOTH);g.lineTo(x+k*20+20,c.f+TOOTH);g.lineTo(x+k*20+10,c.f);g.fill()}}
      }
    }
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(cam,0,W,4);g.fillRect(cam,H-4,W,4);
    const t=tt;
    for(let oi=obsFrom;oi<obs.length;oi++){
      const o=obs[oi];
      if(o.x2<cam-60)continue;if(o.x1>cam+W+60)break;
      if(o.k==='wind'){
        g.fillStyle=o.dir<0?'rgba(120,220,255,.12)':'rgba(255,170,120,.12)';g.fillRect(o.x,0,o.w,H);
        g.strokeStyle=o.dir<0?'rgba(190,240,255,.55)':'rgba(255,200,160,.55)';g.lineWidth=3;g.lineCap='round';
        for(let k=0;k<9;k++){const ax=o.x+20+((k*89)%(o.w-40)),ay=((gt*140*(-o.dir)+k*79)%H+H)%H;g.beginPath();g.moveTo(ax,ay);g.lineTo(ax,ay+o.dir*22);g.stroke()}
      }
      else if(o.k==='saw'){
        const[sx,sy]=sawPos(o,t);
        g.save();g.translate(sx,sy);g.rotate(t*9);
        g.fillStyle='#cfd5de';g.strokeStyle='#59636e';g.lineWidth=3;
        g.beginPath();for(let k=0;k<16;k++){const a=k*Math.PI/8,r=k%2?o.r-5:o.r+3;k?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.stroke();
        circ(0,0,5,'#59636e');g.restore();
      }else if(o.k==='laser'){
        const on=laserOn(o,t),left=o.per-((t+o.ph)%o.per);
        rr(o.x1-10,o.y-9,14,18,4,'#59636e','#2b3a2f',2);rr(o.x2-4,o.y-9,14,18,4,'#59636e','#2b3a2f',2);
        if(on){g.fillStyle='rgba(255,70,70,.35)';g.fillRect(o.x1,o.y-8,o.x2-o.x1,16);g.fillStyle='#ff5252';g.fillRect(o.x1,o.y-3,o.x2-o.x1,6);g.fillStyle='#fff';g.fillRect(o.x1,o.y-1,o.x2-o.x1,2)}
        else if(left<.45){g.fillStyle='rgba(255,70,70,.3)';g.fillRect(o.x1,o.y-1,o.x2-o.x1,2)}
      }else if(o.k==='pis'){
        const L=pisLen(o,t),y0=o.top?0:H-L;
        g.fillStyle='rgba(30,30,40,.5)';g.fillRect(o.x+o.w/2-3,o.top?0:H-o.mx,6,o.mx);
        rr(o.x,y0,o.w,L,5,'#9aa3b8','#4a5068',3);
        g.fillStyle='#e9645a';g.beginPath();if(o.top){g.moveTo(o.x,L);g.lineTo(o.x+o.w,L);g.lineTo(o.x+o.w/2,L+14)}else{g.moveTo(o.x,H-L);g.lineTo(o.x+o.w,H-L);g.lineTo(o.x+o.w/2,H-L-14)}g.fill();
      }else if(o.k==='blk'){
        rr(o.x,o.y,o.w,o.h,6,'#a3a9b8','#4a5068',3);
        g.strokeStyle='rgba(74,80,104,.5)';g.lineWidth=2;for(let y=o.y+28;y<o.y+o.h-8;y+=28){g.beginPath();g.moveTo(o.x+4,y);g.lineTo(o.x+o.w-4,y);g.stroke()}
      }else if(o.k==='slow'){
        rr(o.x,o.y,o.w,o.h,16,'rgba(240,170,40,.5)','#c98a1a',3);
        for(let k=0;k<6;k++)circ(o.x+14+((k*37)%(o.w-28)),o.y+14+((k*53)%(o.h-28)),4+k%3,'rgba(255,220,120,.6)');
      }else if(o.k==='star'&&!o.got){
        g.fillStyle='#ffd23f';g.strokeStyle='#a8761a';g.lineWidth=2;starPath(o.x,o.y+Math.sin(gt*4+o.x)*2,10,4.5,5,gt*1.5);g.fill();g.stroke();
      }else if(o.k==='shield'&&!o.got){
        const yy=o.y+Math.sin(gt*3)*3;if(o.b){circ(o.x,yy,14,'rgba(255,150,46,.45)','#ff7a2e',3)}else circ(o.x,yy,13,'rgba(155,208,247,.35)','#9bd0f7',3);g.fillStyle='#fff';g.font='800 14px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillText(o.b?'⚡':'◎',o.x,yy+1);
      }
    }
    const lst=mini.roster.slice().sort((a,b)=>(a.mine?1:0)-(b.mine?1:0));
    for(const r of lst){
      if(!r.alive)continue;
      const a=clamp(r.vy/600,-.45,.45);
      if(r.hold){const fl=6+Math.random()*7;g.fillStyle='#ffd23f';g.beginPath();g.moveTo(r.x-14,r.y+3);g.lineTo(r.x-14-fl-8,r.y+7);g.lineTo(r.x-14,r.y+11);g.fill();g.fillStyle='#ff7a2e';g.beginPath();g.moveTo(r.x-14,r.y+5);g.lineTo(r.x-14-fl,r.y+7);g.lineTo(r.x-14,r.y+9);g.fill()}
      drawTank(r.x,r.y,a,r.pal,{s:.66,alpha:(r.inv>0&&Math.floor(gt*14)%2)?.4:(r.mine?1:.88),tread:r.x*.3});
      if(r.bo>0){for(let k=0;k<3;k++){g.fillStyle=['#fff3c4','#ffb02e','#ff5d2e'][k];g.beginPath();g.ellipse(r.x-18-k*7,r.y,12-k*2+Math.sin(gt*30+k)*2,6-k,0,0,7);g.fill()}g.strokeStyle='rgba(255,170,46,.9)';g.lineWidth=3;g.beginPath();g.arc(r.x,r.y,20,0,7);g.stroke()}
      if(r.sh){g.strokeStyle='rgba(155,208,247,.9)';g.lineWidth=3;g.beginPath();g.arc(r.x,r.y,19,0,7);g.stroke()}
      if(!r.mine){g.font='800 10px '+FONT;g.textAlign='center';g.fillStyle='#fff';g.fillText(r.name,r.x,r.y-20)}
    }
    drawParts();
    g.restore();
    const me=mini.me();
    g.textBaseline='middle';g.fillStyle='#2b3a2f';g.font='800 15px '+FONT;g.textAlign='left';
    g.fillText('Дистанция: '+Math.round(me.dist/20)+' м   ★ '+stars,14,18);
    g.textAlign='right';
    if(!solo)g.fillText('Живых: '+alive().length+' из '+mini.roster.length,W-14,18);else g.fillText('Рекорд: '+jetBest,W-14,18);
    g.font='800 12px '+FONT;g.textAlign='left';g.fillStyle='rgba(43,58,47,.75)';
    g.fillText(me.alive?'Держи: вверх, отпусти: вниз':'Ты вылетел, смотришь матч',14,40);
    let y=H+HUD-12;g.textAlign='right';
    for(const m of msgs){g.globalAlpha=Math.min(1,m.t);g.fillStyle='#fff';g.font='800 12px '+FONT;g.fillText(m.s,W-12,y);y-=16}
    g.globalAlpha=1;
    if(cd>0)bigText(cd>.9?Math.ceil(cd-.6)+'':'Лети!',W/2,HUD+H/2-30,56);
  }
};
