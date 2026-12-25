/* ===== Режим «Уровни»: ручные уровни из levels.json (вставляется в jet.js) ===== */
const LVDATA=/*LVJSON*/null;
const CEL=52,LR=21,LOY=96,LVX=175,LANC=170,CORR=4,PAD=3,LEN=(36+PAD)*CEL,LIVES0=5;
const LV={on:false};
const lvY=c=>LOY+c*CEL,lvX=c=>(c+PAD)*CEL;
function lvSegD(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy,t=l?clamp(((px-x1)*dx+(py-y1)*dy)/l,0,1):0;return Math.hypot(px-x1-dx*t,py-y1-dy*t)}
function lvInPoly(p,x,y){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c}return c}
function lvPolyHit(p,x,y,r){if(lvInPoly(p,x,y))return true;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(lvSegD(x,y,a[0],a[1],b[0],b[1])<r)return true}return false}
/* зоны: зеркало сверху вниз / обмен середины и краёв */
function lvZoneIt(it,Z){
  if(it.zone===undefined||!Z[it.zone])return it;
  const mode=Z[it.zone],mir=mode==='mirror_top_bottom',o=JSON.parse(JSON.stringify(it));
  const mp=v=>{if(mir)return CORR-v;const r=clamp(Math.floor(v),0,3);return[1,0,3,2][r]+(v-r)};
  if(o.points)o.points=o.points.map(p=>[p[0],mp(p[1])]);
  else if(o.y!==undefined){
    if((o.type==='block'||o.type==='x_column')&&mir)o.y=CORR-(o.y+o.h);
    else if(o.type==='spike'&&o.dir==='left')o.y=mir?CORR-1-o.y:Math.floor(mp(o.y+.5));
    else if(o.type==='platform'&&!mir){/* перегородка — линия, при обмене остаётся посередине */}
    else o.y=mp(o.y);
  }
  if(o.ay!==undefined)o.ay=mp(o.ay);
  if(mir&&o.dir==='up')o.dir='down';else if(mir&&o.dir==='down')o.dir='up';
  return o;
}
/* время опасностей привязано к пути, а не к часам: встреча с каждой пилой одинакова на любой скорости */
const SPR=640,LVB=150,lvVT=q=>Math.max(0,(q.x-CEL*.5)/LVB);
const lvR=()=>LV.rnd?LV.rnd():Math.random();
const lvPick=a=>a[lvR()*a.length|0];
/* собираем часть уровня в пиксельную геометрию */
function lvBuild(n,pi){
  const D=LVDATA.levels[n-1],P=D.parts?D.parts[pi]:D,Z=(P.zones||[]).map(z=>lvR()<.5?z.mode:null);
  const L={n,pi,solids:[],polys:[],spikes:[],ents:[],pads:[],tars:[],tun:null,boss:!!D.boss,fin:!!P.finish,np:D.parts?D.parts.length:1};
  const tri=(x,y,dir)=>{ /* шип 1 клетка шириной */
    const h=.55;
    if(dir==='left')return[[lvX(x),lvY(y+.5)],[lvX(x+h),lvY(y)],[lvX(x+h),lvY(y+1)]];
    if(dir==='up')return[[lvX(x),lvY(y)],[lvX(x+1),lvY(y)],[lvX(x+.5),lvY(y-h)]];
    return[[lvX(x),lvY(y)],[lvX(x+1),lvY(y)],[lvX(x+.5),lvY(y+h)]];
  };
  const spike=(x,y,dir)=>L.spikes.push({p:tri(x,y,dir)});
  const rect=(x,y,w,h)=>L.solids.push({x:lvX(x),y:lvY(y),w:w*CEL,h:h*CEL});
  for(const raw of P.items){
    const o=lvZoneIt(raw,Z),t=o.type;
    if(t==='platform')rect(o.x,o.y-.07,o.w,.14);
    else if(t==='block')rect(o.x,o.y,o.w,o.h);
    else if(t==='spike'){if(o.random&&o.random.present&&lvR()<.5)continue;spike(o.x,o.y,o.dir)}
    else if(t==='x_column'){
      if(o.random.spikeCell){spike(o.x,o.y+lvPick(o.random.spikeCell),'left')}
      else{
        /* соседние колонны: проход сдвигается не дальше, чем успеет танк (зависит от скорости) */
        const K=LV.sp>=190?1:LV.sp>=170?2:3;let c=o.random.freeCell;
        if(L.lastFree!==undefined){const near=c.filter(v=>Math.abs(v-L.lastFree)<=K);if(near.length)c=near}
        const f=lvPick(c);L.lastFree=f;
        for(let i=0;i<o.h;i++)if(i!==f)spike(o.x,o.y+i,'left')}}
    else if(t==='corridors'){
      const open=lvPick(o.random.openLane);
      for(let k=1;k<o.lanes;k++)rect(o.x,k-.05,o.w,.1);
      for(let l=0;l<o.lanes;l++)if(l!==open)spike(o.x+o.w-1,l,'left');
    }
    else if(t==='peg'){if(o.dir==='down')rect(o.x-.12,0,.24,o.y);else rect(o.x-.12,o.y,.24,CORR-o.y)}
    else if(t==='ramp')L.polys.push(o.points.map(p=>[lvX(p[0]),lvY(p[1])]));
    else if(t==='trampoline')L.ents.push({k:'tr',x:lvX(o.x),y:lvY(o.y),dir:o.dir,sq:0});
    else if(t==='arrows')L.ents.push({k:'arr',x:lvX(o.x),y:lvY(o.y),w:o.w*CEL});
    else if(t==='laser_cross'){const d=(o.random?lvPick(o.random.direction)==='cw':true)?1:-1,cx=lvX(o.x);L.ents.push({k:'lc',x:cx,y:lvY(o.y),r:o.r*CEL,d,a0:(o.ph===undefined?45:o.ph)*Math.PI/180-d*1.25*(cx-CEL*.5)/LVB})}
    else if(t==='laser_vertical')L.ents.push({k:'lv',x:lvX(o.x),safe:lvPick(o.random.safeCell)});
    else if(t==='laser_horizontal')L.ents.push({k:'lh',x:lvX(o.x),y:lvY(o.y),w:o.w*CEL,ph:0});
    else if(t==='turret'||t==='hanging_turret')L.ents.push({k:'tu',x:lvX(o.x),y:lvY(o.y),dir:o.dir||'down',cd:1+lvR()*1.5});
    else if(t==='shuriken')L.ents.push({k:'sh',x:lvX(o.x),y:lvY(o.y),r:o.r*CEL,miss:o.missingPoint?0:-1,a0:0});
    else if(t==='bouncing_ball')L.ents.push({k:'bb',x:lvX(o.x),y0:o.y,r:o.r*CEL*.5,ph:0});
    else if(t==='bomb')L.ents.push({k:'bo',x:lvX(o.x),y:lvY(o.y),f:-1,ex:0});
    else if(t==='swing_ball'){const ax=lvX(o.ax),ay=lvY(o.ay),bx=lvX(o.x),by=lvY(o.y);L.ents.push({k:'sw',ax,ay,len:Math.hypot(bx-ax,by-ay),a:Math.atan2(bx-ax,by-ay),r:o.r*CEL*.5})}
    else if(t==='shoot_point')L.tars.push({x:lvX(o.x),y:lvY(o.y),got:false});
    else if(t==='boss_laser')L.ents.push({k:'bl',x:lvX(o.x),y:lvY(o.y),w:o.w*CEL});
    else if(t==='boss_target')L.pads.push({x:lvX(o.x),y:lvY(o.y),hot:false});
  }
  if(D.hiddenTunnel){
    const h=D.hiddenTunnel;
    if(h.from.part===pi+1)L.tun={x:lvX(h.x),w:h.width*CEL,k:'floor'};
    else if(h.to.part===pi+1)L.tun={x:lvX(h.x),w:h.width*CEL,k:'ceil'};
  }
  return L;
}
function lvLoad(n,pi,keepY){
  LV.rnd=rngOf(LV.net?(LV.seed+n*31+pi*7)>>>0:(Math.random()*1e9)|0);
  LV.L=lvBuild(n,pi);LV.n=n;LV.pi=pi;LV.t=0;LV.bul=[];LV.fly=[];LV.ex=[];
  const lane=LV.net?mini.my%4:1;
  LV.q={x:CEL*.5,y:keepY!==undefined?keepY:lvY(lane+.5),vy:0,hold:false,dead:false};
  LV.cd=pi===0?(LV.net?2.8:LV.mar&&LV.cnt>0?0:1.6):.9;LV.done=-1;LV.dead=-1;LV.gate=pi===0&&LV.cd>1;LV.stT=0;
  mini.roster.forEach((r,i)=>{if(!r.mine){r.x=CEL*.5;r.y=lvY(i%4+.5);r.tx=undefined;r.ty=undefined;r.pi=pi;r.vy=0;if(r.bot&&!r.left){r.q={x:r.x,y:r.y,vy:0,hold:false,dead:false};r.alive=true;r.b=null}}});
  if(LV.L.boss){if(pi===0){LV.bhp=LV.bmax=Math.max(3,(LVDATA.levels[n-1].parts||[]).reduce((a,p)=>a+p.items.filter(i=>i.type==='shoot_point').length,0));LV.bdead=false}LV.bt=2.2}
  LV.msg=pi===0?'Уровень '+n:'Часть '+(pi+1);LV.msgT=1.3;
  if(LV.noBotMsg&&pi===0){LV.msg='Уровень '+n+': без ботов';LV.noBotMsg=false}
}
function lvStart(m){
  LV.on=true;LV.pl=[];LV.myFin=0;LV.over=0;mini.roster.forEach(r=>r.fin=0);LV.lives=LIVES0;LV.bhp=undefined;LV.seed=(m.seed>>>0)||1;
  const df=clamp((+(m.opt&&m.opt.df)||40)/100,0,1);LV.df=df;LV.sp=150+df*65;LV.hs=.75+df*.6;
  let un=1;try{un=Math.min(10,(+localStorage.getItem('twjetlv')||0)+1)}catch(e){}
  const sl=m.opt&&m.opt.lvl;
  const humans=mini.roster.filter(r=>!r.bot).length;
  LV.mar=sl==='m'&&humans===1;LV.cnt=0;
  if(LV.mar){mini.roster.forEach(r=>{if(r.bot){r.alive=false;r.left=true}})}
  const n=LV.mar?1+((Math.random()*10)|0):sl&&sl!=='c'&&sl!=='m'?(+sl||1):(LV.net?1:un);
  LV.un=un;LV.noBotMsg=false;
  const D=LVDATA.levels[n-1];
  mini.roster.forEach(r=>{if(LV.mar)return;r.alive=true;r.pi=0;r.q=null;if(r.bot&&(D.parts||D.boss)){r.alive=false;r.left=true;LV.noBotMsg=true}});
  if(LV.mar)mini.roster.forEach(r=>{if(!r.bot){r.alive=true;r.pi=0;r.q=null}});
  LV.net=mini.roster.filter(r=>!r.left).length>1;
  lvLoad(n,0);takeTap();
}
function lvDie(why){
  const q=LV.q;if(q.dead)return;
  q.dead=true;blast(q.x,q.y,mini.player,true);LV.msg=why;LV.msgT=1.2;
  if(LV.net){const me=mini.me();me.alive=false;me.dtm=LV.t;mini.send('dead',{i:mini.my,x:q.x,y:q.y,t:LV.t,w:why});LV.msg=why+' Смотри гонку';LV.msgT=2.5;if(LV.pl&&LV.pl.length&&!LV.over)GAME.onFin({w:LV.pl[0]})}
  else{LV.lives--;LV.dead=1.2}
}
function lvPlan(r,lv){
  const q0=r.q,T=[1.8,2.6,3][lv],N=Math.round(T*60),save=LV.q,st=LV.t;
  const trs=LV.L.ents.filter(e=>e.k==='tr'),sqs=trs.map(e=>e.sq);
  let best=false,bs=-1e9;LV.plan=1;LV.L.ents.forEach(e=>{if(e.k==='bo')e.pf=undefined});
  for(let a=0;a<2;a++)for(let k=0;k<=Math.round(T*10);k+=2){
    LV.L.ents.forEach(e=>{if(e.k==='bo')e.pf=undefined});
    const q={x:q0.x,y:q0.y,vy:q0.vy,hold:false,dead:false};LV.q=q;let ok=true,i=0,tt=st;
    for(;i<N;i++){q.hold=i<k*3?!!a:!a;tt+=1/60;LV.t=tt;const w=lvStep(1/60);if(w||LV.nextPart){LV.nextPart=0;ok=false;break}}
    const s=(ok?1000+q.x:q.x*.5+i*10)-Math.abs(q.y-lvY(2))*.01;
    if(s>bs){bs=s;best=k*3>0?!!a:!a}
  }
  LV.L.ents.forEach(e=>{if(e.k==='bo')e.pf=undefined});trs.forEach((e,i)=>e.sq=sqs[i]);LV.plan=0;LV.q=save;LV.t=st;return best;
}
function lvBot(r,dt){
  const q=r.q,B=r.b||(r.b={t:0,h:false}),lv=r.bl!==undefined?r.bl:mini.bl;
  B.t-=dt;LV.self=r;LV.mq=LV.q;
  if(B.t<=0){B.t=[.16,.1,.05][lv]*(.8+Math.random()*.4);B.h=lvPlan(r,lv);if(lv===0&&Math.random()<.05)B.h=!B.h}
  q.hold=B.h;
  const save=LV.q;LV.q=q;let why='';
  for(let s=0;s<2&&!why;s++){why=lvStep(dt/2);if(LV.nextPart){LV.nextPart=0;why='Туннель'}}
  LV.q=save;LV.self=null;LV.mq=null;
  if(!why)for(const b of LV.bul)if(Math.hypot(q.x-b.x,q.y-b.y)<LR*.7+6){why='Пуля!';break}
  r.x=q.x;r.y=q.y;r.vy=q.vy;
  if(why){r.alive=false;r.dtm=LV.t;mini.send('dead',{i:r.i,x:q.x,y:q.y,t:LV.t,w:why});blast(q.x,q.y,r,true)}
  else if(q.x>=LEN-4&&!r.fin){r.fin=1;mini.send('fin',{w:r.i});GAME.onFin({w:r.i})}
}
function lvSend(dt){
  if(!LV.net||!mini.net)return;
  LV.stT-=dt;if(LV.stT>0)return;LV.stT=1/15;
  const q=LV.q;
  const a=[];if(!q.dead)a.push([mini.my,Math.round(q.x),Math.round(q.y),Math.round(q.vy),q.hold?1:0,0,LV.pi]);
  if(mini.isHost())for(const r of mini.roster)if(r.bot&&r.alive&&!r.left&&r.q)a.push([r.i,Math.round(r.q.x),Math.round(r.q.y),Math.round(r.q.vy),r.q.hold?1:0,0,0]);
  if(a.length)mini.send('st',{a});
}
function lvEntSeg(e,t){ /* лазеры как отрезки */
  const s=[];
  if(e.k==='lc'){const a=e.a0+e.d*1.25*t;for(let i=0;i<4;i++){const b=a+i*Math.PI/2;s.push([e.x,e.y,e.x+Math.cos(b)*e.r,e.y+Math.sin(b)*e.r])}}
  else if(e.k==='sh'){const a=e.a0+2.6*t;for(let i=0;i<4;i++){if(i===e.miss)continue;const b=a+i*Math.PI/2;s.push([e.x,e.y,e.x+Math.cos(b)*e.r,e.y+Math.sin(b)*e.r])}}
  else if(e.k==='lh'){if(((t+e.ph)%2.2)>1.2)s.push([e.x,e.y,e.x+e.w,e.y])}
  else if(e.k==='bl'){const c=t%3.6;if(c>1.6)s.push([e.x,e.y,e.x+e.w,e.y])}
  return s;
}
function lvBallPos(e,t){const per=2.4,u=((t+e.ph)%per)/per,tri=u<.5?u*2:2-u*2,lo=e.r/CEL,hi=CORR-e.r/CEL;return lvY(lo+(hi-lo)*tri)}
function lvStep(dt){
  const q=LV.q,L=LV.L;
  /* ветер/стрелки */
  let sf=1;for(const e of L.ents)if(e.k==='arr'&&q.x>e.x-LR&&q.x<e.x+e.w&&Math.abs(q.y-e.y)<CEL*.9)sf=1.9;q.fast=sf>1;
  q.vy+=(q.hold?UP:GRAV)*dt;if(q.vl&&Math.abs(q.vy)<=VMAX)q.vl=0;const vm=q.vl||VMAX;q.vy=clamp(q.vy,-vm,vm);
  q.x+=LV.sp*sf*dt;q.y+=q.vy*dt;
  /* потолок/пол */
  const tun=L.tun;
  const inTun=tun&&q.x>tun.x+LR*.2&&q.x<tun.x+tun.w-LR*.2;
  if(q.y<lvY(0)+LR&&!(inTun&&tun.k==='ceil')){q.y=lvY(0)+LR;if(q.vy<0)q.vy=0}
  if(q.y>lvY(CORR)-LR&&!(inTun&&tun.k==='floor')){q.y=lvY(CORR)-LR;if(q.vy>0)q.vy=0}
  if(inTun&&tun.k==='floor'&&q.y>lvY(CORR)+LR){LV.nextPart=1;return''}
  /* твёрдые тела */
  for(const s of L.solids){
    if(Math.abs(s.x+s.w/2-q.x)>s.w/2+LR+4)continue;
    const cx=clamp(q.x,s.x,s.x+s.w),cy=clamp(q.y,s.y,s.y+s.h);let dx=q.x-cx,dy=q.y-cy,d=Math.hypot(dx,dy);
    if(d>=LR)continue;
    if(d<.001){dx=0;dy=-1;d=1}
    const nx=dx/d,ny=dy/d;q.x=cx+nx*LR;q.y=cy+ny*LR;
    if(ny*q.vy<0)q.vy=0;
  }
  for(const p of L.polys){
    let bd=1e9,bx=0,by=0;
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,u=clamp(((q.x-a[0])*dx+(q.y-a[1])*dy)/l,0,1),cx=a[0]+dx*u,cy=a[1]+dy*u,d=Math.hypot(q.x-cx,q.y-cy);if(d<bd){bd=d;bx=cx;by=cy}}
    const ins=lvInPoly(p,q.x,q.y);
    if(!ins&&bd>=LR)continue;
    let nx=(q.x-bx)/(bd||1),ny=(q.y-by)/(bd||1);if(ins){nx=-nx;ny=-ny}
    q.x=bx+nx*LR;q.y=by+ny*LR;
    if(ny*q.vy<0)q.vy=0;
  }
  /* шипы */
  for(const s of L.spikes){const p=s.p;if(Math.abs(p[0][0]-q.x)>CEL+LR)continue;if(lvPolyHit(p,q.x,q.y,LR*.62))return'Шип!'}
  /* динамика */
  const t=lvVT(q);
  for(const e of L.ents){
    if(Math.abs((e.x||e.ax||0)-q.x)>CEL*7)continue;
    if(e.k==='tr'){
      const x0=e.x,x1=e.x+CEL,y0=e.dir==='up'?e.y-CEL*.3:e.y,y1=e.dir==='up'?e.y:e.y+CEL*.3;
      const key=e.x+','+e.y,sc=q.sc||(q.sc={});
      if(q.x+LR>x0&&q.x-LR<x1&&q.y+LR>y0&&q.y-LR<y1&&!(sc[key]>LV.t-.3)){sc[key]=LV.t;q.vl=SPR;q.vy=e.dir==='up'?-SPR:SPR;e.sq=.25;if(!LV.plan)sfx('bonus')}
    }else if(e.k==='lv'){
      if(Math.abs(q.x-e.x)<LR*.5+3){const c=Math.floor((q.y-lvY(0))/CEL);if(c!==e.safe)return'Лазер!'}
    }else if(e.k==='bb'){
      if(Math.hypot(q.x-e.x,q.y-lvBallPos(e,t))<LR*.7+e.r)return'Шар!'
    }else if(e.k==='sw'){
      const a=e.a*Math.cos(t*1.9),bx=e.ax+Math.sin(a)*e.len,by=e.ay+Math.cos(a)*e.len;
      if(Math.hypot(q.x-bx,q.y-by)<LR*.7+e.r)return'Шар!';
    }else if(e.k==='bo'){
      const bd=Math.hypot(q.x-e.x,q.y-e.y);
      if(LV.plan){ /* прикидка бота: взрыв через .55 с после того, как подошли */
        if(e.pf===undefined){if(bd<CEL*1.5)e.pf=LV.t}
        else{const u=LV.t-e.pf;if(u>.55&&u<.83&&bd<CEL*1.7)return'Бомба!'}
      }else{
        if(e.f<0&&bd<CEL*1.5){e.f=.55}
        if(e.ex>0&&bd<CEL*1.7)return'Бомба!';
      }
    }else{
      for(const s of lvEntSeg(e,t))if(lvSegD(q.x,q.y,s[0],s[1],s[2],s[3])<LR*.55+3)return'Лазер!';
    }
  }
  for(const b of LV.bul)if(Math.hypot(q.x-b.x,q.y-b.y)<LR*.7+6)return b.boss?'Попал босс!':'Пуля!';
  return'';
}
function lvBossPos(){const cam=LV.cam;return{x:cam+W-110,y:lvY(CORR/2)+Math.sin(LV.t*1.1)*CEL*.9}}
function lvUpdate(dt,state){
  gt+=dt;stepParts(dt);
  const L=LV.L,q=LV.q;
  if(LV.msgT>0)LV.msgT-=dt;
  if(state!=='play'){return}
  for(const r of mini.roster)if(!r.mine&&r.alive&&r.tx!==undefined){r.x+=(r.tx-r.x)*Math.min(1,dt*12);r.y+=(r.ty-r.y)*Math.min(1,dt*12)}
  if(LV.cd>0){LV.cd-=dt;takeTap();LV.cam=Math.max(0,q.x-LANC);return}
  q.hold=holdNow();takeTap();
  if(LV.net&&mini.isHost())for(const r of mini.roster)if(r.bot&&r.alive&&!r.left&&!r.fin&&r.q)lvBot(r,dt);
  for(const e of L.ents){if(e.k==='tr')e.sq=Math.max(0,e.sq-dt);if(e.k==='bo'&&e.f>0){e.f-=dt;if(e.f<=0){e.f=-2;e.ex=.28;boomAtLv(e.x,e.y)}}if(e.k==='bo'&&e.ex>0)e.ex-=dt}
  if(LV.net){lvSend(dt);if(!mini.roster.some(r=>r.alive&&!r.left)&&!LV.over){LV.over=1;mini.finish(false,'Все вылетели, финиш никто не достиг',0);return}}
  if(q.dead&&LV.net){
    let lx=0;for(const r of mini.roster)if(r.alive&&!r.mine&&r.pi===LV.pi)lx=Math.max(lx,r.x);
    LV.cam=Math.max(0,Math.min((lx||q.x)-LANC,LEN-W+60));return;
  }
  if(q.dead){
    LV.dead-=dt;
    if(LV.dead<=0){
      if(LV.lives<=0){let b=LV.n;if(LV.mar){let bb=0;try{bb=+localStorage.getItem('twjetmar')||0;if(LV.cnt>bb){bb=LV.cnt;localStorage.setItem('twjetmar',bb)}}catch(e){}mini.finish(LV.cnt>=10,'Марафон: пройдено уровней: '+LV.cnt+'. Рекорд: '+bb,Math.min(3,LV.cnt>>2))}else mini.finish(false,'Жизни кончились на уровне '+LV.n,0);LV.dead=1e9;return}
      lvLoad(LV.n,0);
    }
    return;
  }
  if(LV.done>=0){
    LV.done-=dt;
    if(LV.done<=0){
      LV.done=-1;
      if(LV.mar){LV.cnt++;lvLoad(1+((Math.random()*10)|0),0)}
      else if(LV.n>=10){mini.finish(true,'Все 10 уровней пройдены!'+(LV.lives?' Жизней осталось: '+LV.lives:''),3);LV.done=1e9}
      else{lvLoad(LV.n+1,0)}
    }
    return;
  }
  const sub=2,h=dt/sub;
  for(let s=0;s<sub&&!q.dead&&LV.done<0;s++){
    LV.t+=h;
    const why=lvStep(h);
    if(LV.nextPart){LV.nextPart=0;lvLoad(LV.n,Math.min(L.np-1,LV.pi+1),lvY(0)+LR+2);LV.q.vy=q.vy;return}
    if(why){lvDie(why);break}
    if(q.x>=LEN-4&&LV.mar&&L.fin){ /* марафон: без финиша, сразу следующий уровень */
      LV.cnt++;const vy=q.vy,yy=q.y;lvLoad(1+((Math.random()*10)|0),0,yy);LV.q.vy=vy;LV.cd=0;LV.gate=false;return}
    if(q.x>=LEN-4){ /* конец части */
      if(!L.fin&&LV.pi+1<L.np){lvLoad(LV.n,LV.pi+1,q.y);return}
      if(LV.net){if(!LV.myFin){LV.myFin=1;mini.send('fin',{w:mini.my});GAME.onFin({w:mini.my})}return}
      LV.done=1.6;LV.msg=LV.n>=10?'Босс побеждён!':'Уровень пройден!';LV.msgT=1.6;sfx('bonus');
      burst(q.x,q.y,['#ffd23f','#fff','#5be07b'],26,60,240);
      if(!LV.mar)try{const c=+localStorage.getItem('twjetlv')||0;if(LV.n>c)localStorage.setItem('twjetlv',LV.n)}catch(e){}
    }
  }
  const cam=Math.max(0,Math.min(q.x-LANC,LEN-W+60));LV.cam=cam;
  /* цели босса: звёзды летят в босса */
  for(const tg of L.tars)if(!tg.got&&Math.hypot(q.x-tg.x,q.y-tg.y)<LR+16){
    tg.got=true;sfx('gift');burst(tg.x,tg.y,['#ffd23f','#fff'],10,40,140);
    if(L.boss)LV.fly.push({x:tg.x,y:tg.y,t:0});else stars++;
  }
  const B=lvBossPos();
  for(let i=LV.fly.length-1;i>=0;i--){
    const f=LV.fly[i];f.t+=dt;
    const k=Math.min(1,f.t/.7),tx=B.x,ty=B.y;f.x+=(tx-f.x)*Math.min(1,dt*(4+k*8));f.y+=(ty-f.y)*Math.min(1,dt*(4+k*8));
    parts.push({x:f.x,y:f.y,vx:0,vy:0,r:3,life:.2,max:.2,col:'#ffd23f',grow:0});
    if(Math.hypot(f.x-tx,f.y-ty)<26||f.t>1.6){
      LV.fly.splice(i,1);LV.bhp=Math.max(0,(LV.bhp||0)-1);LV.bflash=.25;sfx('hit');burst(B.x,B.y,['#ffd23f','#ff7a2e','#fff'],12,40,160);
      if(LV.bhp<=0&&!LV.bdead){LV.bdead=true;burst(B.x,B.y,['#ff7a2e','#ffd23f','#fff','#e23a46'],60,60,320);sfx('boom');LV.msg='Босс подбит!';LV.msgT=1.6}
    }
  }
  LV.bflash=Math.max(0,(LV.bflash||0)-dt);
  /* красные точки: стоишь на них — босс бьёт точно */
  let onPad=false;
  for(const p of L.pads)if(p.shot>0)p.shot-=dt;
  LV.onPad=onPad;
  /* босс стреляет */
  if(L.boss&&!LV.bdead){
    LV.bt-=dt;
    if(LV.bt<=0){
      LV.bt=1.25-.5*LV.df;
      const cand=L.pads.filter(p=>p.x>q.x-CEL*.9&&p.x<cam+W-80).sort((a,b)=>(a.last||0)-(b.last||0));
      let tx,ty;
      if(cand.length){const p=cand[0];p.last=LV.t;tx=p.x;ty=p.y;p.shot=.5}
      else{tx=q.x+LV.sp*.6;ty=clamp(q.y+(Math.random()<.5?-1:1)*(CEL*1.2+Math.random()*CEL*.6),lvY(.3),lvY(CORR-.3))}
      const a=Math.atan2(ty-B.y,tx-(B.x-30)),sp=300+100*LV.df;
      LV.bul.push({x:B.x-30,y:B.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,boss:true,life:4});sfx('shot');
      burst(B.x-30,B.y,['#ffd23f','#ff7a2e'],6,30,100);
    }
  }
  /* турели */
  for(const e of L.ents)if(e.k==='tu'&&Math.abs(e.x-q.x)<CEL*9&&e.x>cam-40){
    e.cd-=dt;
    if(e.cd<=0){e.cd=2.9-1.4*LV.df;const a=Math.atan2(q.y-e.y,q.x+LV.sp*.4-e.x),sp=200+90*LV.df;LV.bul.push({x:e.x,y:e.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:3.2});sfx('shot')}
  }
  for(let i=LV.bul.length-1;i>=0;i--){
    const b=LV.bul[i];
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.life<=0||b.x<cam-40||b.y<lvY(0)-10||b.y>lvY(CORR)+10)LV.bul.splice(i,1);
  }
}
function boomAtLv(x,y){burst(x,y,['#ffb02e','#ff5d2e','#fff3c4'],22,60,260);sfx('boom')}
/* фон меняется по ходу уровня: темы плавно перетекают друг в друга */
function lvTheme(x){
  const P=CEL*14,u=x+LV.n*P*.7,i=Math.floor(u/P),k=clamp((u-i*P)/P,0,1),f=clamp((k-.75)/.25,0,1),A=THEMES[i%5],B=THEMES[(i+1)%5];
  return{t:mix(A.t,B.t,f),b:mix(A.b,B.b,f),w:mix(A.w,B.w,f),s:mix(A.s,B.s,f),idx:i%5,A,f};
}
function lvFar(th,cam){
  const A=th.A,T=th.idx;
  g.fillStyle=A.star;for(let i=0;i<50;i++){const x=((i*173.3-cam*.1)%W+W)%W,y=(i*97.7)%H;g.fillRect(x,y,2,2)}
  g.fillStyle=A.far;
  for(let i=0;i<9;i++){
    const x=((i*150-cam*.3)%(W+200)+(W+200))%(W+200)-100,h=60+((i*53)%60);
    if(T===0||T===2){g.beginPath();g.moveTo(x-70,H);g.lineTo(x,H-h);g.lineTo(x+70,H);g.fill()}
    else if(T===1){g.beginPath();g.moveTo(x-30,0);g.lineTo(x,h*.8);g.lineTo(x+30,0);g.fill()}
    else if(T===3){g.fillRect(x-4,0,8,H);g.fillRect(0,(i*61+gt*20)%H,W,2)}
    else{g.beginPath();g.moveTo(x-30,H);g.lineTo(x,H-h*1.4);g.lineTo(x+30,H);g.fill();g.fillRect(x-4,H-12,8,12)}
  }
}
function lvDraw(state){
  const L=LV.L,q=LV.q,cam=LV.cam||0,th=lvTheme((LV.cam||0)+W/2);
  g.fillStyle='#1d2038';g.fillRect(0,0,W,H+HUD);
  hudBar();
  g.fillStyle='#2b3a2f';g.font='800 15px '+FONT;g.textAlign='left';g.textBaseline='middle';
  g.fillText(LV.mar?'Марафон: '+LV.cnt+'  ·  уровень '+LV.n:'Уровень '+LV.n+' из 10'+(L.np>1?'  ·  часть '+(LV.pi+1)+'/'+L.np:''),14,18);
  g.textAlign='right';g.fillText(LV.net?'Живых: '+mini.roster.filter(r=>r.alive&&!r.left).length+' из '+mini.roster.length:'Жизни: '+'♥'.repeat(Math.max(0,LV.lives)),W-14,18);
  g.font='800 12px '+FONT;g.fillStyle='rgba(43,58,47,.75)';g.textAlign='left';
  g.fillText('Держи: вверх, отпусти: вниз'+(L.boss?'   ·   красные точки: босс бьёт по ним, не стой':''),14,40);
  if(L.boss){const x0=W-170,w=150;rr(x0,30,w,12,5,'#d6c8a0','#8a7340',2);rr(x0,30,Math.max(4,w*Math.max(0,LV.bhp||0)/(LV.bmax||11)),12,5,'#e9645a','#2b3a2f',2);g.textAlign='right';g.fillText('Босс',x0-6,37)}
  g.save();g.translate(0,HUD);g.beginPath();g.rect(0,0,W,H);g.clip();
  const grd=g.createLinearGradient(0,0,0,H);grd.addColorStop(0,th.t);grd.addColorStop(1,th.b);g.fillStyle=grd;g.fillRect(0,0,W,H);
  lvFar(th,cam);
  g.translate(-cam+(shake?(Math.random()-.5)*shake:0),0);
  /* стены вокруг коридора */
  g.fillStyle=th.w;g.fillRect(cam,0,W,lvY(0));g.fillRect(cam,lvY(CORR),W,H-lvY(CORR));
  g.fillStyle=th.s;g.fillRect(cam,lvY(0)-5,W,5);g.fillRect(cam,lvY(CORR),W,5);
  g.fillStyle='rgba(255,255,255,.04)';g.fillRect(cam,lvY(0),W,CORR*CEL);
  /* скрытый туннель: тусклый шип */
  if(L.tun){const t=L.tun,x=t.x+t.w/2,y=t.k==='floor'?lvY(CORR):lvY(0),s=t.k==='floor'?-1:1;g.globalAlpha=.3;g.fillStyle='#e9645a';g.beginPath();g.moveTo(x-CEL*.45,y);g.lineTo(x+CEL*.45,y);g.lineTo(x,y+s*CEL*.5);g.fill();g.globalAlpha=1;
    g.fillStyle=t.k==='floor'?th.t:th.t;g.globalAlpha=0;g.globalAlpha=1}
  /* старт и финиш */
  if(!LV.mar){g.fillStyle='rgba(95,224,123,.25)';g.fillRect(LEN-CEL,lvY(0),CEL,CORR*CEL);
  g.fillStyle='#fff';for(let i=0;i<CORR*2;i++){g.fillRect(LEN-CEL+((i%2)?CEL/2:0),lvY(0)+i*CEL/2,CEL/2,CEL/2)}}
  /* красные точки */
  for(const p of L.pads){
    const pl=.5+.5*Math.sin(gt*5);
    g.fillStyle='rgba(255,60,60,'+((p.shot>0)?.55:.22)+')';g.beginPath();g.arc(p.x,p.y,CEL*.7,0,7);g.fill();
    circ(p.x,p.y,CEL*.28+pl*3,'#e23a46','#fff',3);circ(p.x,p.y,CEL*.1,'#fff');
  }
  for(const s of L.solids){rr(s.x+2,s.y+3,s.w,s.h,4,'rgba(0,0,0,.2)');rr(s.x,s.y,s.w,s.h,4,th.s,'#0c0e1a',2)}
  for(const p of L.polys){g.fillStyle=th.s;g.strokeStyle='#0c0e1a';g.lineWidth=2;g.beginPath();p.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.closePath();g.fill();g.stroke()}
  g.fillStyle='#e9645a';g.strokeStyle='#7a2018';g.lineWidth=1.5;
  for(const s of L.spikes){if(s.p[0][0]<cam-CEL||s.p[0][0]>cam+W+CEL)continue;g.beginPath();s.p.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.closePath();g.fill();g.stroke()}
  for(const tg of L.tars)if(!tg.got){const b=Math.sin(gt*4+tg.x)*2;g.strokeStyle='#ffd23f';g.lineWidth=3;g.beginPath();g.arc(tg.x,tg.y+b,13,0,7);g.stroke();g.fillStyle='#ffd23f';starPath(tg.x,tg.y+b,8,3.6,5,gt);g.fill()}
  const t=lvVT(LV.q.dead&&LV.net?{x:cam+LANC}:LV.q);
  for(const e of L.ents){
    if(e.k==='tr'){const sq=e.sq>0?.5:1,up=e.dir==='up';g.fillStyle='#5be07b';g.strokeStyle='#1f7a3a';g.lineWidth=2;const h=CEL*.3*sq,y=up?e.y-h:e.y;g.fillRect(e.x+3,y,CEL-6,h);g.strokeRect(e.x+3,y,CEL-6,h);g.fillStyle='#fff';g.fillRect(e.x+3,up?y:y+h-4,CEL-6,4)}
    else if(e.k==='arr'){g.strokeStyle='rgba(255,230,120,'+(.45+.3*Math.sin(gt*6))+')';g.lineWidth=3.5;g.lineCap='round';g.fillStyle='rgba(255,230,120,.08)';g.fillRect(e.x,e.y-CEL*.9,e.w,CEL*1.8);const off=(gt*60)%22;for(let x=e.x+4+off-22;x<e.x+e.w-8;x+=22){if(x<e.x)continue;for(const dy of[-.35,.1,.55]){const y=e.y+dy*CEL;g.beginPath();g.moveTo(x,y-7);g.lineTo(x+7,y);g.lineTo(x,y+7);g.stroke()}}}
    else if(e.k==='lc'||e.k==='sh'||e.k==='lh'||e.k==='bl'){
      const segs=lvEntSeg(e,t);
      if(e.k==='lh'&&!segs.length&&((t+e.ph)%2.2)>.9){g.strokeStyle='rgba(255,80,80,.35)';g.lineWidth=2;g.beginPath();g.moveTo(e.x,e.y);g.lineTo(e.x+e.w,e.y);g.stroke()}
      if(e.k==='bl'&&!segs.length&&(t%3.6)>.8){g.strokeStyle='rgba(255,80,80,.4)';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();g.moveTo(e.x,e.y);g.lineTo(e.x+e.w,e.y);g.stroke();g.setLineDash([])}
      for(const s of segs){
        if(e.k==='sh'){g.strokeStyle='#cfd5de';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3]);g.stroke();g.strokeStyle='#59636e';g.lineWidth=3;g.stroke()}
        else{g.strokeStyle='rgba(255,60,60,.35)';g.lineWidth=12;g.lineCap='round';g.beginPath();g.moveTo(s[0],s[1]);g.lineTo(s[2],s[3]);g.stroke();g.strokeStyle='#ff5d5d';g.lineWidth=5;g.stroke();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke()}
      }
      if(e.k==='lc'||e.k==='sh')circ(e.x,e.y,e.k==='sh'?9:8,'#59636e','#cfd5de',3);
      if(e.k==='lh'||e.k==='bl'){circ(e.x,e.y,7,'#59636e','#cfd5de',2);circ(e.x+e.w,e.y,7,'#59636e','#cfd5de',2)}
    }else if(e.k==='lv'){
      for(let c=0;c<CORR;c++){const y0=lvY(c)+2,y1=lvY(c+1)-2;g.strokeStyle=c===e.safe?'rgba(255,100,100,.25)':'#ff5d5d';g.lineWidth=c===e.safe?3:6;g.beginPath();g.moveTo(e.x,y0);g.lineTo(e.x,y1);g.stroke()}
      circ(e.x,lvY(0),6,'#59636e');circ(e.x,lvY(CORR),6,'#59636e');
    }else if(e.k==='tu'){
      const up=e.dir==='up';g.save();g.translate(e.x,e.y);rr(-14,up?-10:-4,28,14,4,'#8d9aa6','#2b3a2f',2);
      const a=Math.atan2(q.y-e.y,q.x-e.x);g.rotate(a);rr(0,-4,24,8,3,'#c9d1d9','#2b3a2f',2);g.restore();
    }else if(e.k==='bb'){circ(e.x,lvBallPos(e,t),e.r,'#e08a3c','#7a3d0c',3);circ(e.x-e.r*.3,lvBallPos(e,t)-e.r*.3,e.r*.3,'#ffd9a8')}
    else if(e.k==='sw'){const a=e.a*Math.cos(t*1.9),bx=e.ax+Math.sin(a)*e.len,by=e.ay+Math.cos(a)*e.len;g.strokeStyle='#cfd5de';g.lineWidth=3;g.beginPath();g.moveTo(e.ax,e.ay);g.lineTo(bx,by);g.stroke();circ(e.ax,e.ay,5,'#59636e');circ(bx,by,e.r,'#7a7f8f','#2b3a2f',3);circ(bx,by,e.r*.4,'#e9645a')}
    else if(e.k==='bo'){
      if(e.ex>0){g.fillStyle='rgba(255,170,60,.65)';g.beginPath();g.arc(e.x,e.y,CEL*1.7,0,7);g.fill()}
      else if(e.f!==-2){const fl=e.f>0&&Math.floor(gt*14)%2;circ(e.x,e.y,13,fl?'#e9645a':'#2b3a2f','#0c0e1a',2);g.strokeStyle='#ffd23f';g.lineWidth=2;g.beginPath();g.moveTo(e.x+5,e.y-11);g.lineTo(e.x+10,e.y-18);g.stroke()}
    }
  }
  for(const b of LV.bul){circ(b.x,b.y,b.boss?8:6,b.boss?'#ffd23f':'#e23a46','#fff3c4',2)}
  /* босс: большой танк, летит задом (ствол смотрит назад на игрока) */
  if(L.boss&&!LV.bdead){
    const B=lvBossPos();
    drawTank(B.x,B.y,Math.PI,{b:'#4a5060',d:'#1c2029',l:'#8a93a8',tr:'#22252c'},{s:3.1,alpha:LV.bflash>0&&Math.floor(gt*30)%2?.5:1,tread:-gt*40});
    if(LV.onPad){g.strokeStyle='rgba(255,60,60,.8)';g.lineWidth=2;g.setLineDash([6,6]);g.beginPath();g.moveTo(B.x-40,B.y);g.lineTo(q.x,q.y);g.stroke();g.setLineDash([])}
  }
  for(const f of LV.fly){g.fillStyle='#ffd23f';starPath(f.x,f.y,9,4,5,gt*6);g.fill()}
  /* ворота старта */
  if(LV.pi===0){
    const open=LV.cd>0?clamp(LV.cd/.7,0,1):0,gx=CEL*1.0;
    for(let l=0;l<CORR;l++){
      const y0=lvY(l)+2,h=(CEL-4)*Math.max(.12,open);
      g.fillStyle='#2b3140';g.fillRect(gx-4,y0,8,h);g.fillStyle='#ffd23f';for(let k=0;k<h;k+=10)g.fillRect(gx-4,y0+k,8,5);
    }
    g.fillStyle='#59636e';g.fillRect(gx-7,lvY(0)-6,14,6);g.fillRect(gx-7,lvY(CORR),14,6);
  }
  /* соперники */
  for(const r of mini.roster){
    if(r.mine||!r.alive||r.left||r.pi!==LV.pi||r.x===undefined)continue;
    const a=clamp((r.vy||0)/520,-.5,.5);
    g.save();g.filter='brightness(.72) saturate(.8)';drawTank(r.x,r.y,a,r.pal||palOf(r),{s:LR*.056,alpha:.55,tread:r.x*.3});g.restore();
    g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3;g.font='800 11px '+FONT;g.textAlign='center';g.textBaseline='middle';g.strokeText(r.name,r.x,r.y-LR-9);g.fillText(r.name,r.x,r.y-LR-9);
  }
  /* танк */
  if(!q.dead){const a=clamp(q.vy/520,-.5,.5);drawTank(q.x,q.y,a,mini.player.pal,{s:LR*.056,tread:q.x*.3});if(q.hold&&Math.random()<.6)parts.push({x:q.x-14,y:q.y+5,vx:-90-Math.random()*40,vy:50+Math.random()*60,r:2.4,life:.28,max:.28,col:Math.random()<.5?'#ffd23f':'#ff7a2e',grow:0})}
  drawParts();
  g.restore();
  if(LV.cd>0)bigText(LV.cd>.3?'Готовься':'Вперёд!',W/2,HUD+H/2,36);
  else if(LV.msgT>0)bigText(LV.msg,W/2,HUD+60,LV.msg.length>16?24:32);
}
