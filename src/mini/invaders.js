/* Танкоиды: враги сверху стреляют вниз, твой танк ездит по низу, тык меняет направление и стреляет. Хост считает всё. */
const GY=H-56,PSPD=150,WAVES=8;
let es=[],bs=[],pb=[],gt=0,wave=0,wcd=0,eid=1,evs=[],msgs=[],banner=0;
const TYPES={
  gun:{pal:{b:'#8d9aa6',d:'#59636e',l:'#c9d1d9',tr:'#3d4650'},hp:1,pts:100},
  mover:{pal:{b:'#5fbf5a',d:'#357d31',l:'#b4e8ae',tr:'#34463a'},hp:1,pts:150},
  shield:{pal:{b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'},hp:1,sh:2,pts:200},
  barrel:{pal:{b:'#e08a3c',d:'#a8571c',l:'#f8c99a',tr:'#4a3d30'},hp:2,pts:150},
  laser:{pal:{b:'#a07ae0',d:'#6a45a8',l:'#d3bdf6',tr:'#413a50'},hp:2,pts:200},
  diver:{pal:{b:'#e9645a',d:'#a8372f',l:'#f8a79d',tr:'#3d4650'},hp:1,pts:120},
  boss:{pal:{b:'#4a5060',d:'#1c2029',l:'#8a93a8',tr:'#22252c'},hp:12,pts:1500}
};
const shootGap=()=>Math.max(.9,2.3-wave*.14);
function mkEnemy(t,x,y){
  const T=TYPES[t],e={id:eid++,t,x,y,hx:x,hy:y,hp:T.hp,sh:T.sh||0,cd:.8+Math.random()*shootGap(),vx:0,vy:0,ph:0,ls:0,lt:1+Math.random()*2,dir:Math.random()<.5?-1:1,dv:0,rx:x,ry:y,flash:0};
  if(t==='diver')e.dt=2+Math.random()*4;
  if(t==='laser')e.lt=1.5+Math.random()*2.5;
  if(t==='boss'){e.hp=wave>=WAVES?22:14;e.mhp=e.hp}
  return e;
}
function spawnWave(){
  wave++;es=[];bs=[];banner=2;
  const players=mini.roster.length;
  if(wave===4||wave===WAVES){
    es.push(mkEnemy('boss',W/2,110));
    const esc=['gun','mover','shield'];
    for(let i=0;i<4+(wave===WAVES?2:0);i++)es.push(mkEnemy(esc[i%3],60+i*(W-120)/5,200+(i%2)*45));
    return;
  }
  const avail=['gun','mover','shield','barrel','laser','diver'].slice(0,Math.min(6,wave+2));
  const n=Math.min(18,5+Math.round(wave*1.5)+(players>2?2:0));
  const slots=[];for(let r=0;r<5;r++)for(let c=0;c<7;c++)slots.push([48+c*64,84+r*52]);
  for(let i=slots.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[slots[i],slots[j]]=[slots[j],slots[i]]}
  for(let i=0;i<n;i++){
    let t=avail[Math.random()*avail.length|0];
    if(i===0)t=avail[avail.length-1];
    es.push(mkEnemy(t,slots[i][0],slots[i][1]));
  }
}
function boomAt(x,y,k){evs.push({k:'x',x,y,s:k||0});fx(x,y,k||0)}
function fx(x,y,k){
  if(k===2){parts.push({x,y,vx:0,vy:0,r:30,life:.3,max:.3,col:'rgba(255,170,60,.7)',grow:3})}
  burst(x,y,k===2?['#ffb02e','#ff7a2e','#fff3c4']:['#ffd23f','#ff7a2e','#fff3c4','#dfe6ee'],k===2?26:14,50,k===2?240:170);sfx(k===2?'boom':'hit');
}
function hurtPlayer(T){
  if(!T.alive||T.inv>0)return;
  T.lives--;T.inv=2;
  blast(T.x,GY,T,T.lives<=0);evs.push({k:'ph',i:T.i,x:T.x});
  if(T.lives<=0){T.alive=false;msgs.push({t:2.4,s:T.name+' выбыл'})}
}
function firePlayer(T){
  if(T.cd>0||pb.filter(b=>b.o===T.i).length>=4)return;
  T.cd=.2;pb.push({x:T.x,y:GY-20,vy:-560,o:T.i});if(T.mine)sfx('shot');
}
function tap(T){T.dir=-T.dir;firePlayer(T)}
/* когда (с) танк T получит удар, если сменит направление через fl секунд (fl<0 — не менять); 9 — безопасно */
function hitTime(T,fl){
  let x=T.x,d=T.dir,flipped=fl<0;
  for(let t=0;t<1.1;t+=.05){
    if(!flipped&&t>=fl){d=-d;flipped=true}
    x+=d*PSPD*.05;if(x<30){x=30;d=1}else if(x>W-30){x=W-30;d=-1}
    for(const b of bs){
      if(b.r>0)continue;
      const bx=b.x+b.vx*t,by=b.y+b.vy*t,rad=b.k===2?44:17;
      if(Math.abs(bx-x)<rad&&Math.abs(by-GY)<26)return t;
    }
    for(const e of es){
      if(e.t==='laser'){
        const on=e.ls===2?t<e.lt:e.ls===1?(t>=e.lt&&t<e.lt+.5):false;
        if(on&&Math.abs(e.x-x)<20)return t;
      }else if(e.t==='diver'&&e.dv){
        const ey=e.y+(e.vy||150)*t;if(Math.abs(e.x-x)<30&&Math.abs(ey-GY)<30)return t;
      }
    }
  }
  return 9;
}
function botTick(T,dt){
  const lv=mini.bl,B=T.b||(T.b={t:0}),tol=[16,10,6][lv];
  B.t-=dt;if(B.t>0)return;B.t=[.35,.18,.06][lv]*(.8+Math.random()*.4);
  if(Math.random()<[.25,.08,0][lv]){ /* ошибка: зазевался */
    if(Math.random()<.5)tap(T);return}
  const stay=hitTime(T,-1);
  if(stay<9){
    let bt=stay,bf=-1;
    for(const f of[0,.15,.3,.5,.7]){const h=hitTime(T,f);if(h>bt+.01){bt=h;bf=f}}
    if(bf===0){tap(T);return}
    if(bf>0){B.fl=bf;B.fa=0;}
    else if(bt<=stay){} 
  }
  if(B.fl!==undefined){B.fa+=dt;if(B.fa>=B.fl){delete B.fl;tap(T);return}}
  /* прицел: ближайший по оси x враг, стреляем (тык), если после разворота не станет опасно */
  let best=null,bd=1e9;
  for(const e of es){const d=Math.abs(e.x-T.x);if(d<bd){bd=d;best=e}}
  if(best&&bd<tol&&T.cd<=0&&hitTime(T,0)>=9)tap(T);
}
const GAME={key:'invaders',maxP:4,fill:4,overDelay:2200,
  nbLocal:o=>o.mode==='solo'?0:2,
  start(m){
    es=[];bs=[];pb=[];evs=[];msgs=[];wave=0;wcd=1.4;eid=1;gt=0;banner=0;
    const n=mini.roster.length;
    mini.roster.forEach((r,i)=>{r.x=n===1?W/2:70+i*(W-140)/(n-1);r.dir=i%2?-1:1;r.lives=3;r.score=0;r.kills=0;r.cd=0;r.inv=1.5;r.alive=true;r.rx=r.x;r.tx=undefined;r.tread=0});
    takeTap();
  },
  net:{
    tap:m=>{if(mini.isHost()&&mini.state==='play'){const r=mini.roster[m.i];if(r&&r.alive&&r.human&&!r.mine)tap(r)}},
    snap:m=>{
      if(mini.isHost()||mini.state!=='play')return;
      wave=m.w;banner=m.bn;
      m.p.forEach((q,i)=>{const r=mini.roster[i];if(!r)return;r.tx=q[0];r.dir=q[1];r.alive=!!q[2];r.inv=q[3]/10;r.lives=q[4];r.score=q[5];if(r.rx===undefined)r.rx=r.tx});
      const old={};for(const e of es)old[e.id]=e;
      es=m.e.map(q=>{const o=old[q[0]]||{rx:q[2],ry:q[3]};return{id:q[0],t:q[1],x:q[2],y:q[3],hp:q[4],sh:q[5],ls:q[6],dv:q[7],mhp:q[8],rx:o.rx,ry:o.ry,flash:0}});
      bs=m.b.map(q=>({x:q[0],y:q[1],vy:q[2],k:q[3],vx:q[4]||0,r:q[5]||0,t0:performance.now()}));
      pb=m.q.map(q=>({x:q[0],y:q[1],vy:-560,o:q[2],t0:performance.now()}));
      for(const e of m.ev)GAME.evt(e);
    }
  },
  evt(e){if(e.k==='x')fx(e.x,e.y,e.s);else if(e.k==='ph'){const T=mini.roster[e.i];if(T)blast(e.x,GY,T,false)}},
  onFin(m){
    const sc=m.s;sc.forEach((v,i)=>mini.roster[i].score=v);
    const mx=Math.max(...sc),me=sc[mini.my];
    let win,text;
    if(mini.roster.length===1){win=m.cl;text=win?'Все волны пройдены! Очки: '+me:'Волн пройдено: '+(m.w-1)+'. Очки: '+me}
    else{win=me===mx;text=win?'Победа! Очки: '+me:'Победитель: '+mini.roster[sc.indexOf(mx)].name+' ('+mx+'), у тебя '+me}
    mini.finish(win,text,mini.me().kills|0);
  },
  update(dt,state){
    gt+=dt;stepParts(dt);
    for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1)}
    banner=Math.max(0,banner-dt);
    if(state!=='play')return;
    const host=mini.isHost(),me=mini.me();
    const tp=takeTap();
    if(!host){
      for(let k=0;k<tp;k++)if(me.alive)mini.send('tap',{i:mini.my});
      for(const r of mini.roster){if(r.tx!==undefined){r.rx+=(r.tx-r.rx)*Math.min(1,dt*16);r.x=r.rx;r.tread+=r.dir*PSPD*dt}}
      for(const e of es){e.rx+=(e.x-e.rx)*Math.min(1,dt*14);e.ry+=(e.y-e.ry)*Math.min(1,dt*14)}
      return;
    }
    for(let k=0;k<tp;k++)if(me.alive)tap(me);
    for(const T of mini.roster){
      if(!T.alive)continue;
      T.cd-=dt;T.inv=Math.max(0,T.inv-dt);
      if(T.bot)botTick(T,dt);
      T.x+=T.dir*PSPD*dt;T.tread+=T.dir*PSPD*dt;
      if(T.x<30){T.x=30;T.dir=1}else if(T.x>W-30){T.x=W-30;T.dir=-1}
    }
    const aliveP=mini.roster.filter(r=>r.alive);
    for(const e of es){
      e.flash=Math.max(0,e.flash-dt);
      if(e.t==='mover'||e.t==='boss'){const lm=e.t==='boss'?90:36;e.x+=e.dir*(e.t==='boss'?60:55)*dt;if(e.x<lm){e.x=lm;e.dir=1}else if(e.x>W-lm){e.x=W-lm;e.dir=-1}}
      if(e.t==='diver'){
        if(!e.dv){e.dt-=dt;if(e.dt<=0){e.dv=1;e.vy=170+wave*12}}
        else{
          const tg=aliveP.length?aliveP.reduce((a,b)=>Math.abs(b.x-e.x)<Math.abs(a.x-e.x)?b:a):null;
          if(tg)e.x+=clamp(tg.x-e.x,-95*dt,95*dt);
          e.y+=e.vy*dt;e.vy+=40*dt;
          if(e.y>H+20)e.y=-24;
          for(const p of aliveP)if(p.inv<=0&&Math.hypot(p.x-e.x,GY-e.y)<26){hurtPlayer(p);boomAt(e.x,e.y,2);e.hp=0}
        }
        continue;
      }
      if(e.t==='laser'){
        e.lt-=dt;
        if(e.ls===0&&e.lt<=0){e.ls=1;e.lt=1.0}
        else if(e.ls===1&&e.lt<=0){e.ls=2;e.lt=.5;sfx('laser')}
        else if(e.ls===2){
          for(const p of aliveP)if(p.inv<=0&&Math.abs(p.x-e.x)<15)hurtPlayer(p);
          if(e.lt<=0){e.ls=0;e.lt=2.2+Math.random()*1.2}
        }
        continue;
      }
      e.cd-=dt;
      if(e.cd<=0&&aliveP.length){
        e.cd=e.t==='boss'?1.2:shootGap()*(.8+Math.random()*.5);
        if(e.t==='barrel'){
          const tg=aliveP[Math.random()*aliveP.length|0];
          bs.push({x:e.x,y:e.y+14,vy:190,vx:clamp((tg.x+(Math.random()-.5)*50-e.x)/((GY-e.y)/190),-140,140),k:2,r:0});
        }else if(e.t==='boss'){
          for(const a of[-.35,0,.35])bs.push({x:e.x,y:e.y+30,vy:Math.cos(a)*250,vx:Math.sin(a)*250,k:1,r:0});
          if(wave>=WAVES&&Math.random()<.4)bs.push({x:e.x,y:e.y+30,vy:150,vx:(Math.random()-.5)*60,k:2,r:0});
        }else bs.push({x:e.x,y:e.y+16,vy:255+wave*9,vx:0,k:1,r:0});
      }
    }
    for(let i=bs.length-1;i>=0;i--){
      const b=bs[i];b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x<8||b.x>W-8)b.vx=-b.vx;
      if(b.k===2&&b.r>0){b.r+=dt;if(b.r>.35)bs.splice(i,1);continue}
      let kill=false;
      for(const p of aliveP)if(p.inv<=0&&Math.hypot(p.x-b.x,GY-b.y)<(b.k===2?20:15)){hurtPlayer(p);kill=true}
      if(b.k===2&&(kill||b.y>=GY)){
        boomAt(b.x,b.y,2);b.r=.01;b.vy=0;b.vx=0;
        for(const p of aliveP)if(p.inv<=0&&Math.hypot(p.x-b.x,GY-b.y)<46)hurtPlayer(p);
        continue;
      }
      if(kill||b.y>H+10)bs.splice(i,1);
    }
    for(let i=pb.length-1;i>=0;i--){
      const b=pb[i];b.y+=b.vy*dt;
      if(b.y<-10){pb.splice(i,1);continue}
      let used=false;
      for(const e of es){
        if(e.hp<=0)continue;
        const big=e.t==='boss'?30:18;
        if(Math.abs(b.x-e.x)<big&&Math.abs(b.y-e.y)<big-2){
          used=true;e.flash=.12;
          if(e.sh>0)e.sh--;else e.hp--;
          if(e.hp<=0){
            const o=mini.roster[b.o];if(o){o.score+=TYPES[e.t].pts;o.kills++}
            boomAt(e.x,e.y,e.t==='boss'?2:1);
          }else boomAt(b.x,b.y,0);
          break;
        }
      }
      if(!used)for(const q of bs){if(q.k===2&&q.r===0&&Math.hypot(q.x-b.x,q.y-b.y)<14){used=true;q.r=.01;q.vy=0;q.vx=0;boomAt(q.x,q.y,2);break}}
      if(used)pb.splice(i,1);
    }
    es=es.filter(e=>e.hp>0);
    if(!aliveP.length&&wcd<1e8){
      wcd=1e9;const s=mini.roster.map(r=>r.score);
      mini.send('fin',{s,w:wave,cl:false});GAME.onFin({s,w:wave,cl:false});return;
    }
    if(!es.length&&wcd<1e8){
      if(wave>=WAVES){
        const s=mini.roster.map(r=>r.score);wcd=1e9;
        mini.send('fin',{s,w:wave+1,cl:true});GAME.onFin({s,w:wave+1,cl:true});return;
      }
      wcd-=dt;if(wcd<=0){spawnWave();wcd=1.6}
    }
  },
  snap(){
    return{w:wave,bn:banner,
      p:mini.roster.map(r=>[Math.round(r.x),r.dir,r.alive?1:0,Math.round(r.inv*10),r.lives,r.score]),
      e:es.map(e=>[e.id,e.t,Math.round(e.x),Math.round(e.y),e.hp,e.sh,e.ls,e.dv,e.mhp||0]),
      b:bs.map(b=>[Math.round(b.x),Math.round(b.y),Math.round(b.vy),b.k,Math.round(b.vx),b.r?1:0]),
      q:pb.map(b=>[Math.round(b.x),Math.round(b.y),b.o]),ev:(()=>{const e=evs;evs=[];return e})()}
  },
  draw(state){
    g.fillStyle='#1f2a4a';g.fillRect(0,0,W,H+HUD);
    hudBar();
    if(state==='menu')return;
    g.save();g.translate(0,HUD);
    const grd=g.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#1a2140');grd.addColorStop(1,'#34406c');g.fillStyle=grd;g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<50;i++){const x=(i*97.3)%W,y=((i*61.7)+gt*(10+i%5*4))%H;g.fillRect(x,y,2,2)}
    g.fillStyle='#3f7d34';g.fillRect(0,GY+24,W,H-GY-24);g.fillStyle='#5aa04a';g.fillRect(0,GY+24,W,5);
    const now=performance.now(),host=mini.isHost();
    for(const e of es)if(e.t==='laser'&&e.ls>=1){
      if(e.ls===1){g.strokeStyle='rgba(255,70,70,'+(.3+.3*Math.sin(gt*30))+')';g.lineWidth=2;g.setLineDash([8,8]);g.beginPath();g.moveTo(e.x,e.y+16);g.lineTo(e.x,H);g.stroke();g.setLineDash([])}
      else{g.fillStyle='rgba(255,70,70,.35)';g.fillRect(e.x-14,e.y+14,28,H);g.fillStyle='#ff5252';g.fillRect(e.x-6,e.y+14,12,H);g.fillStyle='#fff';g.fillRect(e.x-2,e.y+14,4,H)}
    }
    for(const e of es){
      const T=TYPES[e.t],ex=host?e.x:(e.rx!==undefined?e.rx:e.x),ey=host?e.y:(e.ry!==undefined?e.ry:e.y),big=e.t==='boss';
      let pal=T.pal;if(e.flash>0)pal={b:'#fff',d:'#bbb',l:'#fff',tr:T.pal.tr};
      drawTank(ex,ey,Math.PI/2,pal,{s:big?1.9:1,tread:ex*.2});
      g.save();g.translate(ex,ey);
      if(e.t==='barrel'){circ(0,10,7,'#c58e4c','#7d4f24',2.5)}
      if(e.t==='laser'){circ(0,14,5,e.ls===2?'#ff5252':'#2b1a3a','#fff',1.5)}
      if(e.t==='diver'){g.fillStyle='#ffb02e';g.beginPath();g.moveTo(-8,-18);g.lineTo(0,-30-(Math.random()*6));g.lineTo(8,-18);g.fill()}
      if(e.sh>0){g.strokeStyle='rgba(120,200,255,'+(.4+.2*e.sh)+')';g.lineWidth=3;g.beginPath();g.arc(0,2,26,.15,Math.PI-.15);g.stroke()}
      if(big){const mh=e.mhp||14,w=70;rr(-w/2,-52,w,7,3,'#3a1a1a');rr(-w/2,-52,Math.max(0,w*e.hp/mh),7,3,'#e9645a')}
      else if(T.hp>1&&e.hp>0){for(let k=0;k<e.hp;k++)circ(-6+k*12,-26,3.5,'#ffd23f','#2b3a2f',1.5)}
      g.restore();
    }
    for(const b of bs){
      let y=b.y;if(!host)y+=b.vy*(now-b.t0)/1000;
      if(b.k===2){
        if(b.r){g.globalAlpha=.7;circ(b.x,y,46*Math.min(1,b.r*4),'rgba(255,150,40,.55)');g.globalAlpha=1}
        else{g.save();g.translate(b.x,y);g.rotate(gt*6);rr(-8,-10,16,20,4,'#c58e4c','#7d4f24',2.5);g.fillStyle='#7d4f24';g.fillRect(-8,-3,16,3);g.fillRect(-8,3,16,3);g.restore()}
      }else{g.save();g.translate(b.x,y);g.rotate(Math.atan2(b.vy,b.vx||0));rr(-6,-3.5,12,7,3.5,'#f8a79d','#a8372f',2);g.restore()}
    }
    for(const b of pb){
      let y=b.y;if(!host)y+=b.vy*(now-b.t0)/1000;
      const o=mini.roster[b.o];if(!o)continue;
      g.save();g.translate(b.x,y);g.rotate(-Math.PI/2);g.scale(1.4,1.4);twBullet({o,twn:Math.max(0,(GY-20-y)/9.3)},o.pal.l,o.pal.d);g.restore();
    }
    for(const T of mini.roster.slice().sort((a,b)=>(a.mine?1:0)-(b.mine?1:0))){
      if(!T.alive)continue;
      const x=host?T.x:(T.rx===undefined?T.x:T.rx);
      let al=T.inv>0&&Math.floor(gt*14)%2?.4:1;
      if(!T.mine)al*=.55;
      g.save();if(!T.mine)g.filter='brightness(.72) saturate(.8)';
      drawTank(x,GY,-Math.PI/2,T.pal,{tread:T.tread,alpha:al});
      g.restore();
      if(T.mine){g.fillStyle='#ffd23f';g.beginPath();g.moveTo(x,GY+30);g.lineTo(x-6,GY+39);g.lineTo(x+6,GY+39);g.fill()}
      else{g.font='800 10px '+FONT;g.textAlign='center';g.fillStyle='#fff';g.fillText(T.name,x,GY+36)}
    }
    drawParts();
    g.restore();
    const me=mini.me();
    g.textBaseline='middle';g.fillStyle='#2b3a2f';g.font='800 15px '+FONT;g.textAlign='left';
    g.fillText('Волна '+Math.max(1,wave)+' из '+WAVES,14,16);
    g.textAlign='right';g.fillText('Очки: '+me.score,W-14,16);
    for(let k=0;k<3;k++)heart(22+k*26,38,k<me.lives,'#e9645a');
    if(mini.roster.length>1){g.font='800 11px '+FONT;g.textAlign='right';g.fillStyle='rgba(43,58,47,.8)';
      g.fillText(mini.roster.filter(r=>!r.mine).map(r=>r.name+' '+r.score+(r.alive?'':' ✕')).join('  ·  ').slice(0,50),W-14,38)}
    if(banner>0)bigText(wave===4||wave===WAVES?'Босс!':'Волна '+wave,W/2,HUD+H/2-60,40);
    let y=HUD+H-8;g.textAlign='left';
    for(const m of msgs){g.globalAlpha=Math.min(1,m.t);g.font='800 12px '+FONT;g.fillStyle='#fff';g.fillText(m.s,12,y);y-=16}
    g.globalAlpha=1;
    if(!me.alive)bigText('Ты выбыл',W/2,HUD+H/2+40,28,'#ff8a80');
  }
};
