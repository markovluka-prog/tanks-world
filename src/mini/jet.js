/* Реактивный танк: держишь — летишь вверх, отпустил — падаешь. Уровень генерируется по зерну кусками без повторов подряд.
   Каждый клиент считает свой танк сам и шлёт позицию; боты считает хост. Играем, пока не останется один. */
const CW=40,R=13,ANCH=150,TOOTH=22;
let cols=[],obs=[],gx=0,rw=null,lastT=[],gt=0,tt=0,elapsed=0,cd=0,solo=false,msgs=[],endT=-1,jetBest=0,sentDead=false,stT=0;
const spdAt=t=>Math.min(330,210+t*3);
const camAt=t=>t<40?210*t+1.5*t*t:210*40+1.5*1600+330*(t-40);
function pushCol(c,f,sc,sf){cols[gx++]={c,f,sc,sf}}
function genChunk(){
  const d=Math.min(1,gx*CW/9000),rnd=rw;
  const pool=['open','tunnel','rhythm','saws','blocks','dive','climb','zigzag','lasers','rest'];
  let t;
  do{t=pool[rnd()*pool.length|0]}while(lastT.slice(-2).includes(t)||(gx<10&&t!=='open'&&t!=='rest'));
  if(gx===0)t='rest';
  lastT.push(t);
  const x0=gx*CW;
  if(t==='rest'){const n=8+(rnd()*5|0);for(let i=0;i<n;i++)pushCol(0,H,false,false)}
  else if(t==='open'){
    const n=10+(rnd()*6|0),a=[];for(let i=0;i<n;i++)a.push({c:0,f:H,sc:false,sf:false});
    const pc=1+(rnd()*(1+d*2)|0);
    for(let k=0;k<pc;k++){const w=2+(rnd()*3|0),p=1+(rnd()*(n-w-2)|0),top=rnd()<.5;for(let i=p;i<p+w;i++){if(top){a[i].c=34;a[i].sc=true}else{a[i].f=H-34;a[i].sf=true}}}
    a.forEach(q=>pushCol(q.c,q.f,q.sc,q.sf));
  }else if(t==='tunnel'||t==='zigzag'){
    const zz=t==='zigzag',n=(zz?14:12)+(rnd()*8|0),gap=Math.max(zz?170:150,(zz?215:250)-d*80-rnd()*30);
    let cen=180+rnd()*280;
    const ramp=5;
    for(let i=0;i<n+ramp*2;i++){
      let k=1;if(i<ramp)k=(i+1)/(ramp+1);else if(i>=n+ramp)k=(n+ramp*2-i)/(ramp+1);
      if(!zz)cen=clamp(cen+(rnd()-.5)*50,gap/2+30,H-gap/2-30);
      else if(i>=ramp&&(i-ramp)%2===0&&i<n+ramp)cen=clamp(H/2+(((i-ramp)/2)%2?1:-1)*(55+d*30),gap/2+30,H-gap/2-30);
      let gp=gap;
      if(!zz&&i>=ramp+3&&i<n+ramp-3&&(i-ramp)%7===5)gp=gap+110; /* карманы: можно перевести дух */
      const c=lerp(0,cen-gp/2,k),f=lerp(H,cen+gp/2,k);
      pushCol(c,f,k>.3,k>.3);
    }
  }else if(t==='rhythm'){
    const n=18+(rnd()*8|0),A=.5+.08*d+.03*rnd();
    for(let i=0;i<4;i++)pushCol(0,H,false,false);
    for(let i=0;i<n;i++){const m=i%6;
      if(m<2)pushCol(H*A,H,true,false);else if(m===2||m===5)pushCol(0,H,false,false);else pushCol(0,H*(1-A),false,true)}
    for(let i=0;i<4;i++)pushCol(0,H,false,false);
  }else if(t==='dive'||t==='climb'){
    const n=10+(rnd()*5|0),band=170+rnd()*30-d*20,dv=t==='dive';
    for(let i=0;i<3;i++)pushCol(0,H,false,false);
    for(let i=0;i<4;i++){const k=(i+1)/4,v=lerp(0,H-band,k);dv?pushCol(v,H,true,false):pushCol(0,H-v,false,true)}
    for(let i=0;i<n;i++)dv?pushCol(H-band,H,true,false):pushCol(0,band,false,true);
    for(let i=3;i>=0;i--){const k=(i+1)/4,v=lerp(0,H-band,k);dv?pushCol(v,H,true,false):pushCol(0,H-v,false,true)}
    for(let i=0;i<3;i++)pushCol(0,H,false,false);
  }else if(t==='saws'||t==='lasers'){
    const n=16+(rnd()*6|0);for(let i=0;i<n;i++)pushCol(0,H,false,false);
    const k=2+(rnd()*(2+d*2)|0);
    for(let i=0;i<k;i++){
      const x=x0+160+i*((n*CW-260)/k);
      if(t==='saws'){
        const vert=rnd()<.75,per=1.5+rnd()*1.1;
        obs.push(vert?{k:'saw',x1:x-40,x2:x+40,cx:x,cy:H/2+(rnd()-.5)*60,ox:0,oy:120+rnd()*50,w:2*Math.PI/per,ph:rnd()*6.28,r:24}
                     :{k:'saw',x1:x-100,x2:x+100,cx:x,cy:120+rnd()*(H-240),ox:90,oy:0,w:2*Math.PI/per,ph:rnd()*6.28,r:24});
      }else{
        const y=90+rnd()*(H-180);
        obs.push({k:'laser',x1:x-70,x2:x+70,y,on:1.1,per:2.3+rnd()*.6,ph:rnd()*3});
      }
    }
  }else if(t==='blocks'){
    const n=18+(rnd()*6|0);for(let i=0;i<n;i++)pushCol(0,H,false,false);
    const k=3+(rnd()*2|0);
    for(let i=0;i<k;i++){
      const x=x0+140+i*((n*CW-220)/k),gap=200+rnd()*50-d*40,top=rnd()<.5,hh=(H-gap)*(.4+rnd()*.4);
      obs.push({k:'blk',x1:x,x2:x+54,x,y:top?0:H-hh,w:54,h:hh});
      if(rnd()<.55)obs.push({k:'slow',x1:x+90,x2:x+210,x:x+90,y:top?H-hh-110:hh-30+rnd()*20,w:120,h:110});
    }
  }
}
function ensure(x){while(gx*CW<x+900)genChunk();while(obs.length&&obs[0].x2<camAt(tt)-400&&false)obs.shift()}
function colAt(x){const i=Math.floor(x/CW);ensure(x);return cols[Math.max(0,i)]||{c:0,f:H,sc:false,sf:false}}
function sawPos(o,t){const s=Math.sin(t*o.w+o.ph);return[o.cx+o.ox*s,o.cy+o.oy*s]}
const laserOn=(o,t)=>((t+o.ph)%o.per)<o.on;
/* шаг танка; возвращает причину смерти или '' */
function stepTank(q,hold,dt,t){
  q.vy+=(hold?-1000:780)*dt;q.vy=clamp(q.vy,-340,340);
  const sp=spdAt(t),cam=camAt(t);
  let f=q.slow?.35:1;if(q.sup)f=Math.min(f,.6);
  if(q.x<cam+ANCH&&f===1&&!q.blk)f=1.22;
  q.x+=sp*f*dt;q.y+=q.vy*dt;
  q.slow=false;q.sup=false;q.blk=false;
  ensure(q.x+400);
  const i0=Math.floor((q.x-R)/CW),i1=Math.floor((q.x+R)/CW);
  for(let i=Math.max(0,i0);i<=i1;i++){
    const c=cols[i];if(!c)continue;
    if(q.y-R<c.c){if(c.sc&&q.y-R<c.c-8)return'spike';q.y=c.c+R;if(q.vy<0)q.vy=0}
    if(q.y+R>c.f){if(c.sf&&q.y+R>c.f+8)return'spike';q.y=c.f-R;if(q.vy>0)q.vy=0}
  }
  if(q.y<R){q.y=R;if(q.vy<0)q.vy=0}else if(q.y>H-R){q.y=H-R;if(q.vy>0)q.vy=0;q.sup=true}
  for(const o of obs){
    if(o.x2<q.x-60||o.x1>q.x+60)continue;
    if(o.k==='saw'){const[sx,sy]=sawPos(o,t);if(Math.hypot(q.x-sx,q.y-sy)<o.r+R-5)return'saw'}
    else if(o.k==='laser'){if(laserOn(o,t)&&q.x>o.x1&&q.x<o.x2&&Math.abs(q.y-o.y)<R+3)return'laser'}
    else if(o.k==='slow'){if(q.x>o.x-R&&q.x<o.x+o.w+R&&q.y>o.y-R&&q.y<o.y+o.h+R)q.slow=true}
    else if(o.k==='blk'){
      const nx=clamp(q.x,o.x,o.x+o.w),ny=clamp(q.y,o.y,o.y+o.h),dx=q.x-nx,dy=q.y-ny,d=Math.hypot(dx,dy);
      if(d<R){
        if(d>0){q.x+=dx/d*(R-d);q.y+=dy/d*(R-d);if(Math.abs(dx)>Math.abs(dy))q.blk=true;else{if(dy<0){q.sup=true;if(q.vy>0)q.vy=0}else if(q.vy<0)q.vy=0}}
        else{q.y=o.y-R;q.vy=0}
      }
    }
  }
  if(q.x+R<cam)return'crush';
  return'';
}
/* бот: пробует несколько планов (держать / отпустить / смена через 0.2 и 0.4 с) и выбирает безопасный */
const PLANS=(()=>{const a=[[1,9,9,9],[0,9,9,9]];for(const p of[0,1])for(const s1 of[.07,.14,.22,.35])for(const g of[.08,.16,.26,9])a.push([p,s1,g,9]);return a})();
function botHold(r,t){
  const lv=mini.bl,T=[.7,.95,1.2][lv];
  let bs=-1e9,bh=false;
  for(const[p,s1,g,_]of PLANS){
    const c={x:r.x,y:r.y,vy:r.vy,slow:r.slow,sup:r.sup,blk:r.blk};
    let ok=true,tm=0,bad=0;
    while(tm<T){
      const h=tm<s1?!!p:tm<s1+g?!p:!!p;
      if(stepTank(c,h,1/30,t+tm)){ok=false;break}
      if(c.blk)bad+=1;
      tm+=1/30;
    }
    let mid=0;for(const dx of[60,150,260]){const col=colAt(c.x+dx);mid+=(col.c+col.f)/2}mid/=3;
    const s=(ok?1000:tm*100)-bad*40-Math.abs(c.y-mid)*.35;
    if(s>bs){bs=s;bh=!!p}
  }
  return bh;
}
const alive=()=>mini.roster.filter(r=>r.alive&&!r.left);
function kill(r,why){
  if(!r.alive)return;
  r.alive=false;r.dtm=tt;r.why=why;
  blast(r.x,r.y,r,true);
  msgs.push({t:2.2,s:r.name+' вылетел'});
  if(r.mine)sentDead=true;
}
const GAME={key:'jet',maxP:4,fill:4,overDelay:2200,
  nbLocal:o=>o.mode==='solo'?0:3,
  start(m){
    cols=[];obs=[];gx=0;lastT=[];rw=rngOf(m.seed>>>0);gt=0;tt=0;cd=2.6;msgs=[];endT=-1;sentDead=false;stT=0;
    solo=mini.roster.length===1;
    try{jetBest=+localStorage.getItem('twjet_best')||0}catch(e){}
    ensure(2000);
    mini.roster.forEach((r,i)=>{r.x=ANCH;r.y=H/2+(i-(mini.roster.length-1)/2)*38;r.vy=0;r.alive=true;r.hold=false;r.rx=r.x;r.ry=r.y;r.bt=0;r.slow=false;r.dtm=0;r.dist=0});
    takeTap();
  },
  net:{
    st:m=>{if(mini.state!=='play')return;for(const[i,x,y,vy,h]of m.a){const r=mini.roster[i];if(r&&!r.mine&&!(r.bot&&mini.isHost())&&r.alive){r.tx=x;r.ty=y;r.vy=vy;r.hold=!!h}}},
    dead:m=>{if(mini.state!=='play')return;const r=mini.roster[m.i];if(r&&!r.mine&&r.alive){r.x=m.x;r.y=m.y;r.dtm=m.t;kill(r,m.w)}},
  },
  onFin(m){mini.finish(m.w===mini.my,m.w===mini.my?'Победа! Ты остался один':'Победитель: '+mini.nameOf(m.w),m.w===mini.my?mini.roster.length-1:mini.roster.filter(r=>r.dtm<mini.me().dtm).length)},
  update(dt,state){
    gt+=dt;stepParts(dt);
    for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1)}
    if(state!=='play')return;
    if(cd>0){cd-=dt;mini.roster.forEach(r=>{if(r.mine)r.ry=r.y});takeTap();return}
    tt+=dt;
    const host=mini.isHost();
    for(const r of mini.roster){
      if(!r.alive||r.left)continue;
      if(r.mine){
        r.hold=holdNow();
        const why=stepTank(r,r.hold,dt,tt);
        if(why){kill(r,why);mini.send('dead',{i:r.i,x:r.x,y:r.y,t:tt,w:why})}
      }else if(r.bot&&host){
        r.bt-=dt;if(r.bt<=0){r.bt=[.2,.11,.05][mini.bl]*(.8+Math.random()*.4);r.hold=botHold(r,tt);if(mini.bl===0&&Math.random()<.04)r.hold=!r.hold}
        const why=stepTank(r,r.hold,dt,tt);
        if(why){kill(r,why);mini.send('dead',{i:r.i,x:r.x,y:r.y,t:tt,w:why})}
      }else{
        /* чужой танк: плавно к последней позиции, между пакетами летит по своей скорости */
        r.tx=(r.tx===undefined?r.x:r.tx)+spdAt(tt)*dt;
        r.x+=(r.tx-r.x)*Math.min(1,dt*10);r.y+=((r.ty===undefined?r.y:r.ty)-r.y)*Math.min(1,dt*12);
        if(r.hold&&Math.random()<.5)parts.push({x:r.x-14,y:r.y+4,vx:-80,vy:60,r:2.5,life:.25,max:.25,col:'#ffb02e',grow:0});
      }
      if(r.hold&&r.alive&&Math.random()<.6)parts.push({x:r.x-16,y:r.y+5,vx:-90-Math.random()*40,vy:50+Math.random()*60,r:2.4,life:.28,max:.28,col:Math.random()<.5?'#ffd23f':'#ff7a2e',grow:0});
      r.dist=Math.max(r.dist,r.x-ANCH);
    }
    stT-=dt;
    if(mini.net&&stT<=0){
      stT=1/15;const a=[];
      for(const r of mini.roster)if(r.alive&&((r.mine)||(r.bot&&host)))a.push([r.i,Math.round(r.x),Math.round(r.y),Math.round(r.vy),r.hold?1:0]);
      if(a.length)mini.send('st',{a});
    }
    /* конец матча решает хост (или одиночная игра) */
    if(host){
      const al=alive();
      const over=solo?al.length===0:al.length<=1;
      if(over&&endT<0)endT=solo?1.3:1.6;
      if(endT>=0){
        endT-=dt;
        if(endT<=0){
          endT=1e9;
          if(solo){
            const m=Math.round(mini.me().dist/20);
            let nb='';try{if(m>jetBest){localStorage.setItem('twjet_best',m);nb=' Рекорд!'}}catch(e){}
            mini.finish(m>=250,'Дистанция: '+m+' м.'+nb,0);
          }else{
            const w=al.length?al[0].i:mini.roster.slice().sort((a,b)=>b.dtm-a.dtm)[0].i;
            mini.send('fin',{w});GAME.onFin({w});
          }
        }
      }
    }
  },
  draw(state){
    const cam=state==='menu'?camAt(gt*.8):camAt(Math.max(0,tt));
    g.fillStyle='#262b44';g.fillRect(0,0,W,H+HUD);
    hudBar();
    if(state==='menu'&&cols.length===0){ // заставка меню
      cols=[];obs=[];gx=0;lastT=[];rw=rngOf(7);ensure(3000);
    }
    g.save();g.translate(0,HUD);
    g.beginPath();g.rect(0,0,W,H);g.clip();
    const grd=g.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#3a4170');grd.addColorStop(1,'#1d2038');g.fillStyle=grd;g.fillRect(0,0,W,H);
    /* дальний план */
    g.fillStyle='rgba(255,255,255,.5)';
    for(let i=0;i<40;i++){const x=((i*173.3-cam*.15)%W+W)%W,y=(i*97.7)%H;g.fillRect(x,y,2,2)}
    g.fillStyle='rgba(20,22,40,.55)';
    for(let i=0;i<8;i++){const x=((i*190-cam*.35)%(W+160)+(W+160))%(W+160)-80,h=90+((i*53)%70);g.beginPath();g.moveTo(x-70,H);g.lineTo(x,H-h);g.lineTo(x+70,H);g.fill()}
    ensure(cam+W+400);
    g.translate(-cam,0);
    const i0=Math.max(0,Math.floor(cam/CW)-1),i1=Math.floor((cam+W)/CW)+1;
    for(let i=i0;i<=i1;i++){
      const c=cols[i];if(!c)continue;const x=i*CW;
      if(c.c>0){
        g.fillStyle=c.sc?'#5b6285':'#7e8aa8';g.fillRect(x,0,CW+1,c.c-(c.sc?TOOTH:0));
        if(c.sc){g.fillStyle='#e9645a';for(let k=0;k<2;k++){g.beginPath();g.moveTo(x+k*20,c.c-TOOTH);g.lineTo(x+k*20+20,c.c-TOOTH);g.lineTo(x+k*20+10,c.c);g.fill()}}
      }
      if(c.f<H){
        g.fillStyle=c.sf?'#5b6285':'#7e8aa8';g.fillRect(x,c.f+(c.sf?TOOTH:0),CW+1,H-c.f);
        if(c.sf){g.fillStyle='#e9645a';for(let k=0;k<2;k++){g.beginPath();g.moveTo(x+k*20,c.f+TOOTH);g.lineTo(x+k*20+20,c.f+TOOTH);g.lineTo(x+k*20+10,c.f);g.fill()}}
      }
    }
    g.fillStyle='#14172b';g.fillRect(cam,0,W,5);g.fillRect(cam,H-5,W,5);
    const t=state==='menu'?gt*.8:tt;
    for(const o of obs){
      if(o.x2<cam-60||o.x1>cam+W+60)continue;
      if(o.k==='saw'){
        const[sx,sy]=sawPos(o,t);
        g.save();g.translate(sx,sy);g.rotate(t*9);
        g.fillStyle='#cfd5de';g.strokeStyle='#59636e';g.lineWidth=3;
        g.beginPath();for(let k=0;k<16;k++){const a=k*Math.PI/8,r=k%2?o.r-6:o.r+3;k?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.stroke();
        circ(0,0,6,'#59636e');g.restore();
      }else if(o.k==='laser'){
        const on=laserOn(o,t),left=o.per-((t+o.ph)%o.per);
        rr(o.x1-10,o.y-9,14,18,4,'#59636e','#2b3a2f',2);rr(o.x2-4,o.y-9,14,18,4,'#59636e','#2b3a2f',2);
        if(on){g.fillStyle='rgba(255,70,70,.35)';g.fillRect(o.x1,o.y-8,o.x2-o.x1,16);g.fillStyle='#ff5252';g.fillRect(o.x1,o.y-3,o.x2-o.x1,6);g.fillStyle='#fff';g.fillRect(o.x1,o.y-1,o.x2-o.x1,2)}
        else if(left<.45){g.fillStyle='rgba(255,70,70,.3)';g.fillRect(o.x1,o.y-1,o.x2-o.x1,2)}
      }else if(o.k==='blk'){
        rr(o.x,o.y,o.w,o.h,6,'#a3a9b8','#4a5068',3);
        g.strokeStyle='rgba(74,80,104,.5)';g.lineWidth=2;for(let y=o.y+30;y<o.y+o.h-8;y+=30){g.beginPath();g.moveTo(o.x+4,y);g.lineTo(o.x+o.w-4,y);g.stroke()}
      }else if(o.k==='slow'){
        rr(o.x,o.y,o.w,o.h,16,'rgba(240,170,40,.5)','#c98a1a',3);
        g.fillStyle='rgba(255,220,120,.6)';for(let k=0;k<6;k++)circ(o.x+14+((k*37)%(o.w-28)),o.y+14+((k*53)%(o.h-28)),4+k%3,'rgba(255,220,120,.6)');
      }
    }
    /* танки */
    const lst=mini.roster.slice().sort((a,b)=>(a.mine?1:0)-(b.mine?1:0));
    if(state!=='menu')for(const r of lst){
      if(!r.alive)continue;
      const a=clamp(r.vy/700,-.45,.45);
      if(r.hold){const f=6+Math.random()*7;g.fillStyle='#ffd23f';g.beginPath();g.moveTo(r.x-14,r.y+3);g.lineTo(r.x-14-f-8,r.y+7);g.lineTo(r.x-14,r.y+11);g.fill();g.fillStyle='#ff7a2e';g.beginPath();g.moveTo(r.x-14,r.y+5);g.lineTo(r.x-14-f,r.y+7);g.lineTo(r.x-14,r.y+9);g.fill()}
      drawTank(r.x,r.y,a,r.pal,{s:.72,alpha:r.mine?1:.88,tread:r.x*.3});
      if(!r.mine){g.font='800 10px '+FONT;g.textAlign='center';g.fillStyle='#fff';g.fillText(r.name,r.x,r.y-22)}
    }
    drawParts();
    g.restore();
    if(state==='menu')return;
    /* панель */
    const me=mini.me();
    g.fillStyle='#2b3a2f';g.font='800 15px '+FONT;g.textAlign='left';g.textBaseline='middle';
    g.fillText('Дистанция: '+Math.round(me.dist/20)+' м',14,18);
    g.textAlign='right';
    if(!solo)g.fillText('Живых: '+alive().length+' из '+mini.roster.length,W-14,18);else g.fillText('Рекорд: '+jetBest+' м',W-14,18);
    g.font='800 12px '+FONT;g.textAlign='left';g.fillStyle='rgba(43,58,47,.75)';
    g.fillText(me.alive?'Держи: вверх, отпусти: вниз':'Ты вылетел, смотришь матч',14,40);
    let y=H+HUD-14;g.textAlign='right';
    for(const m of msgs){g.globalAlpha=Math.min(1,m.t);g.fillStyle='#fff';g.font='800 12px '+FONT;g.fillText(m.s,W-12,y);y-=16}
    g.globalAlpha=1;
    if(cd>0)bigText(cd>.9?Math.ceil(cd-.6)+'':'Лети!',W/2,HUD+H/2-40,64);
  }
};
