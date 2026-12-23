/* Ёлочный забег: лабиринт из ёлок на скорость. Танки гонятся и стреляют, подарки убирают секунды. Эксклюзив. */
const TS=56,PR=15,GIFT_BONUS=3,COIN_BONUS=.4,SIZES=[[7,9,2],[9,13,4],[11,17,6]];
let MW=0,MH=0,sol=null,gifts=[],foes=[],eb=[],pl=null,cam={x:0,y:0},gt=0,cd=0,etime=0,lvl=1,got=0,fin=null,hitMsg=0,bestEl=document.getElementById('best'),mmap=null,trees=null,coins=[],coinGot=0;
const ONE=()=>true; /* управление только тыком */
const isSol=(tx,ty)=>tx<0||ty<0||tx>=MW||ty>=MH||sol[ty*MW+tx]===1;
function genMaze(cw,ch,rnd){
  MW=2*cw+1;MH=2*ch+1;sol=new Uint8Array(MW*MH).fill(1);
  const st=[[0,ch-1]];sol[(2*(ch-1)+1)*MW+1]=0;
  const seen=new Uint8Array(cw*ch);seen[(ch-1)*cw]=1;
  while(st.length){
    const[cx,cy]=st[st.length-1],nb=[];
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx>=0&&ny>=0&&nx<cw&&ny<ch&&!seen[ny*cw+nx])nb.push([nx,ny,dx,dy])}
    if(!nb.length){st.pop();continue}
    const[nx,ny,dx,dy]=nb[rnd()*nb.length|0];
    seen[ny*cw+nx]=1;sol[(2*ny+1)*MW+2*nx+1]=0;sol[(2*cy+1+dy)*MW+2*cx+1+dx]=0;st.push([nx,ny]);
  }
  /* петли: часть стен между коридорами убираем, чтобы не было только тупиков */
  let loops=Math.floor(cw*ch*.14);
  for(let k=0;k<loops*8&&loops>0;k++){
    const x=1+(rnd()*(MW-2)|0),y=1+(rnd()*(MH-2)|0);
    if(!sol[y*MW+x])continue;
    const h=!sol[y*MW+x-1]&&!sol[y*MW+x+1]&&sol[(y-1)*MW+x]&&sol[(y+1)*MW+x],v=!sol[(y-1)*MW+x]&&!sol[(y+1)*MW+x]&&sol[y*MW+x-1]&&sol[y*MW+x+1];
    if(h||v){sol[y*MW+x]=0;loops--}
  }
}
function bfs(sx,sy){
  const d=new Int16Array(MW*MH).fill(-1),q=[sy*MW+sx];d[q[0]]=0;
  for(let h=0;h<q.length;h++){
    const i=q[h],x=i%MW,y=(i-x)/MW;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(isSol(nx,ny))continue;const j=ny*MW+nx;if(d[j]<0){d[j]=d[i]+1;q.push(j)}}
  }
  return d;
}
function pathStep(from,to){ /* первая клетка пути from -> to */
  const d=bfs(to[0],to[1]);let x=from[0],y=from[1],best=null,bd=d[y*MW+x];
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(isSol(nx,ny))continue;const v=d[ny*MW+nx];if(v>=0&&v<bd){bd=v;best=[nx,ny]}}
  return{next:best,dist:d[y*MW+x]};
}
const tileOf=v=>Math.floor(v/TS);
const cen=t=>t*TS+TS/2;
function los(x1,y1,x2,y2){
  const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/10);
  for(let i=1;i<n;i++){const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n;if(isSol(tileOf(x),tileOf(y)))return false}
  return true;
}
/* окружность против клеток-ёлок */
function moveCirc(o,dx,dy,r){
  for(const ax of[0,1]){
    if(ax===0)o.x+=dx;else o.y+=dy;
    const tx0=tileOf(o.x-r),tx1=tileOf(o.x+r),ty0=tileOf(o.y-r),ty1=tileOf(o.y+r);
    for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
      if(!isSol(tx,ty))continue;
      const nx=clamp(o.x,tx*TS+6,tx*TS+TS-6),ny=clamp(o.y,ty*TS+6,ty*TS+TS-6),ddx=o.x-nx,ddy=o.y-ny,d=Math.hypot(ddx,ddy);
      if(d<r){if(d>0){o.x+=ddx/d*(r-d);o.y+=ddy/d*(r-d)}else{o.x+=(ax===0?-Math.sign(dx||1):0)*r;o.y+=(ax===1?-Math.sign(dy||1):0)*r}}
    }
  }
}
function bestKey(){return'twxmas_best'+lvl}
function bestVal(){try{return+localStorage.getItem(bestKey())||0}catch(e){return 0}}
function updBest(){
  lvl=+(mini.opt.lv||1);const b=bestVal();
  bestEl.hidden=!b;if(b)bestEl.textContent='Лучшее время: '+b.toFixed(1)+' с';
}
function buildMini(){
  mmap=document.createElement('canvas');mmap.width=MW*3;mmap.height=MH*3;
  const m=mmap.getContext('2d');m.fillStyle='rgba(246,233,194,.85)';m.fillRect(0,0,mmap.width,mmap.height);
  m.fillStyle='#2f8f4a';for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(sol[y*MW+x])m.fillRect(x*3,y*3,3,3);
}
const GAME={key:'xmas',maxP:1,fill:1,overDelay:2400,
  nbLocal:()=>0,menuAnim:false,
  onOpt(){updBest()},onMenu(){updBest()},
  start(m){
    lvl=+(m.opt.lv||1);const[cw,ch,nf]=SIZES[lvl],rnd=rngOf(m.seed>>>0);
    genMaze(cw,ch,rnd);
    const sx=1,sy=MH-2;
    const d=bfs(sx,sy);
    let far=0,fx=1,fy=1;
    for(let y=1;y<MH;y+=2)for(let x=1;x<MW;x+=2)if(d[y*MW+x]>far&&!sol[y*MW+x]){far=d[y*MW+x];fx=x;fy=y}
    fin={x:fx,y:fy};
    pl={x:cen(sx),y:cen(sy),a:-Math.PI/2,dir:1,lives:3,inv:0,prev:false,tread:0,pal:null};
    pl.pal=mini.player.pal;
    gifts=[];coins=[];coinGot=0;foes=[];eb=[];got=0;etime=0;cd=1.6;hitMsg=0;
    const cells=[];for(let y=1;y<MH;y+=2)for(let x=1;x<MW;x+=2)if(d[y*MW+x]>=0)cells.push([x,y,d[y*MW+x]]);
    const pick=f=>{const c=cells.filter(f);return c[rnd()*c.length|0]};
    const ng=[7,10,13][lvl];
    for(let i=0;i<ng;i++){const c=pick(q=>q[2]>4&&!(q[0]===fx&&q[1]===fy)&&!gifts.some(g2=>g2.tx===q[0]&&g2.ty===q[1]));if(c)gifts.push({tx:c[0],ty:c[1],x:cen(c[0]),y:cen(c[1]),ph:rnd()*6})}
    for(let y=1;y<MH-1;y++)for(let x=1;x<MW-1;x++){
      if(d[y*MW+x]<2||sol[y*MW+x]||(x===fx&&y===fy)||rnd()>.75)continue;
      coins.push({x:cen(x),y:cen(y),ph:rnd()*6});
    }
    for(let i=0;i<nf;i++){
      const c=pick(q=>q[2]>14&&!foes.some(f=>Math.hypot(f.tx-q[0],f.ty-q[1])<6));
      if(!c)continue;
      foes.push({x:cen(c[0]),y:cen(c[1]),tx:c[0],ty:c[1],a:0,ta:0,mode:'patrol',goal:null,cd:1.5+rnd()*1.5,rep:0,mem:0,tread:0,sp:[62,72,82][lvl],csp:[88,100,112][lvl],id:i});
    }
    cam.x=pl.x-W/2;cam.y=pl.y-H/2;
    buildMini();
    /* деревья: рисуем с лёгким разбросом, огоньки */
    trees=new Float32Array(MW*MH);for(let i=0;i<trees.length;i++)trees[i]=Math.random();
    takeTap();
  },
  update(dt,state){
    gt+=dt;stepParts(dt);
    if(state!=='play'||!pl)return;
    hitMsg=Math.max(0,hitMsg-dt);
    if(cd>0){cd-=dt;takeTap();return}
    etime+=dt;pl.inv=Math.max(0,pl.inv-dt);
    /* управление */
    const v=window.TWCTL&&TWCTL.vec?TWCTL.vec():null;let mx=0,my=0;
    if(ONE()){
      const h=holdNow();takeTap();
      if(h&&!pl.prev)pl.dir=-pl.dir;pl.prev=h;
      if(h){mx=Math.cos(pl.a);my=Math.sin(pl.a)}else pl.a+=pl.dir*3.2*dt;
    }else{
      takeTap();
      if(v){mx=v[0];my=v[1];pl.a+=angDiff(Math.atan2(my,mx),pl.a)*Math.min(1,dt*14)}
    }
    const sp=150;
    if(mx||my){moveCirc(pl,mx*sp*dt,my*sp*dt,PR);pl.tread+=sp*dt}
    /* подарки и финиш */
    for(let i=coins.length-1;i>=0;i--){const q=coins[i];if(Math.hypot(q.x-pl.x,q.y-pl.y)<PR+12){coins.splice(i,1);coinGot++;etime=Math.max(0,etime-COIN_BONUS);sfx('tick');burst(q.x,q.y,['#ffd23f','#fff3c4'],5,20,90)}}
    for(let i=gifts.length-1;i>=0;i--){const q=gifts[i];if(Math.hypot(q.x-pl.x,q.y-pl.y)<PR+14){gifts.splice(i,1);got++;etime=Math.max(0,etime-GIFT_BONUS);sfx('gift');burst(q.x,q.y,['#ffd23f','#e23a46','#fff','#5be07b'],18,40,170);hitMsg=0;GAME.pop={t:1,s:'−'+GIFT_BONUS+' с'}}}
    if(GAME.pop){GAME.pop.t-=dt;if(GAME.pop.t<=0)GAME.pop=null}
    if(Math.hypot(cen(fin.x)-pl.x,cen(fin.y)-pl.y)<TS*.5){
      const best=bestVal();let nb='';
      if(!best||etime<best){try{localStorage.setItem(bestKey(),etime.toFixed(2))}catch(e){}nb=' Рекорд!'}
      burst(pl.x,pl.y,['#ffd23f','#e23a46','#fff','#5be07b'],40,60,300);
      mini.finish(true,'Финиш! Время: '+etime.toFixed(1)+' с.'+nb,Math.min(got,5));
      return;
    }
    /* танки-преследователи */
    for(const f of foes){
      f.cd-=dt;f.rep-=dt;f.mem-=dt;
      const dd=Math.hypot(pl.x-f.x,pl.y-f.y),see=dd<330&&los(f.x,f.y,pl.x,pl.y);
      if(see)f.mem=2.2;
      f.mode=f.mem>0?'chase':'patrol';
      const ft=[tileOf(f.x),tileOf(f.y)];
      let goal;
      if(f.mode==='chase')goal=[tileOf(pl.x),tileOf(pl.y)];
      else{
        if(!f.goal||(ft[0]===f.goal[0]&&ft[1]===f.goal[1])){
          for(let k=0;k<30;k++){const x=1+(Math.random()*(MW-2)|0),y=1+(Math.random()*(MH-2)|0);if(!isSol(x,y)&&Math.hypot(x-ft[0],y-ft[1])>6){f.goal=[x,y];break}}
        }
        goal=f.goal||ft;
      }
      if(f.rep<=0){f.rep=.25;const r=pathStep(ft,goal);f.next=r.next}
      if(f.next){
        const tx=cen(f.next[0]),ty=cen(f.next[1]),d=Math.hypot(tx-f.x,ty-f.y);
        if(d>1){const s=(f.mode==='chase'?f.csp:f.sp)*dt;f.ta=Math.atan2(ty-f.y,tx-f.x);const k=Math.min(1,s/d);f.x+=(tx-f.x)*k;f.y+=(ty-f.y)*k;f.tread+=s}
      }
      f.a+=angDiff(f.ta,f.a)*Math.min(1,dt*8);
      /* башня на игрока, стрельба при видимости */
      if(see&&f.cd<=0&&dd<300&&cd<=0){
        f.cd=[2.4,1.9,1.5][lvl]*(.85+Math.random()*.4);
        const lead=dd/230,tx=pl.x+(mx*sp)*lead*.5,ty=pl.y+(my*sp)*lead*.5,a=Math.atan2(ty-f.y,tx-f.x);
        eb.push({x:f.x+Math.cos(a)*26,y:f.y+Math.sin(a)*26,vx:Math.cos(a)*230,vy:Math.sin(a)*230,life:2.4});sfx('shot');
      }
      if(pl.inv<=0&&Math.hypot(pl.x-f.x,pl.y-f.y)<PR+16)hurt(f);
    }
    for(let i=eb.length-1;i>=0;i--){
      const b=eb[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
      if(b.life<=0||isSol(tileOf(b.x),tileOf(b.y))){burst(b.x,b.y,['#e23a46','#ffd23f','#fff'],5,20,80);eb.splice(i,1);continue}
      if(pl.inv<=0&&Math.hypot(pl.x-b.x,pl.y-b.y)<PR+5){eb.splice(i,1);hurt(null)}
    }
    cam.x+=(clamp(pl.x-W/2,0,MW*TS-W)-cam.x)*Math.min(1,dt*8);cam.y+=(clamp(pl.y-H/2,0,MH*TS-H)-cam.y)*Math.min(1,dt*8);
    function hurt(f){
      pl.lives--;pl.inv=1.6;hitMsg=1;sfx('hit');burst(pl.x,pl.y,['#e23a46','#fff'],12,40,160);shake=Math.max(shake,6);
      if(f){const a=Math.atan2(pl.y-f.y,pl.x-f.x);moveCirc(pl,Math.cos(a)*34,Math.sin(a)*34,PR)}
      if(pl.lives<=0){blast(pl.x,pl.y,mini.player,true);mini.finish(false,'Танки поймали тебя. Подарков: '+got,Math.min(got,3))}
    }
  },
  draw(state){
    g.fillStyle='#dcecf7';g.fillRect(0,0,W,H+HUD);
    hudBar();
    if(state==='menu'||!pl)return;
    g.save();g.translate(0,HUD);g.beginPath();g.rect(0,0,W,H);g.clip();
    g.translate(-Math.round(cam.x),-Math.round(cam.y));
    const x0=Math.max(0,tileOf(cam.x)),x1=Math.min(MW-1,tileOf(cam.x+W)),y0=Math.max(0,tileOf(cam.y)),y1=Math.min(MH-1,tileOf(cam.y+H));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      if(!sol[y*MW+x]){g.fillStyle=(x+y)&1?'#f3f9fd':'#e8f2fa';g.fillRect(x*TS,y*TS,TS,TS)}
    }
    /* финиш */
    {const fx=cen(fin.x),fy=cen(fin.y),p=1+Math.sin(gt*5)*.08;
      for(let k=0;k<8;k++){g.fillStyle=k%2?'#fff':'#e23a46';g.beginPath();g.arc(fx,fy,TS*.46,k*Math.PI/4,(k+1)*Math.PI/4);g.lineTo(fx,fy);g.fill()}
      g.strokeStyle='#8a1118';g.lineWidth=3;g.beginPath();g.arc(fx,fy,TS*.46,0,7);g.stroke();
      g.fillStyle='#ffd23f';g.strokeStyle='#a8761a';g.lineWidth=2.5;starPath(fx,fy,17*p,7.5*p,5,gt);g.fill();g.stroke()}
    for(const q of coins){
      const k=Math.abs(Math.cos(gt*3+q.ph)),y=q.y+Math.sin(gt*3+q.ph)*2;
      g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.ellipse(q.x,q.y+9,6,2.5,0,0,7);g.fill();
      g.fillStyle='#ffd23f';g.strokeStyle='#a8761a';g.lineWidth=2;g.beginPath();g.ellipse(q.x,y,Math.max(1.5,7*k),7,0,0,7);g.fill();g.stroke();
      if(k>.45){g.fillStyle='#fff3c4';g.beginPath();g.ellipse(q.x,y,Math.max(1,3.5*k),3.5,0,0,7);g.fill()}
    }
    for(const q of gifts){
      const b=Math.sin(gt*4+q.ph)*3;
      g.fillStyle='rgba(0,0,0,.14)';g.beginPath();g.ellipse(q.x,q.y+14,12,5,0,0,7);g.fill();
      rr(q.x-11,q.y-9+b,22,19,3,['#e23a46','#3b7fd9','#2f8f4a'][(q.tx+q.ty)%3],'#2b3a2f',2);
      g.fillStyle='#ffd23f';g.fillRect(q.x-2,q.y-9+b,4,19);g.fillRect(q.x-11,q.y-1+b,22,4);
      g.beginPath();g.arc(q.x-4,q.y-11+b,4,0,7);g.arc(q.x+4,q.y-11+b,4,0,7);g.strokeStyle='#ffd23f';g.lineWidth=2.5;g.stroke();
    }
    for(const b of eb){circ(b.x,b.y,5.5,'#e23a46','#fff3c4',2);circ(b.x-1.5,b.y-1.5,1.6,'#fff')}
    for(const f of foes){
      drawTank(f.x,f.y,f.a,{b:'#c02a2a',d:'#7a1313',l:'#ffb3b3',tr:'#f1f1f1'},{tread:f.tread});
      g.save();g.translate(f.x,f.y);g.fillStyle='#e23a46';g.beginPath();g.moveTo(-9,-3);g.lineTo(0,-20);g.lineTo(9,-3);g.closePath();g.fill();circ(0,-20,3.6,'#fff');rr(-10,-5,20,4,2,'#fff');
      if(f.mode==='chase'){g.font='800 14px '+FONT;g.textAlign='center';g.fillStyle='#e23a46';g.fillText('!',0,-30)}
      g.restore();
    }
    {const al=pl.inv>0&&Math.floor(gt*14)%2?.4:1;drawTank(pl.x,pl.y,pl.a,pl.pal,{tread:pl.tread,alpha:al})}
    /* ёлки поверх (чтобы прятаться за ними) */
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      if(!sol[y*MW+x])continue;
      const r=trees[y*MW+x],px=x*TS+TS/2+(r-.5)*6,py=y*TS+TS-6;
      g.fillStyle='rgba(0,0,0,.14)';g.beginPath();g.ellipse(px+4,py+2,19,6,0,0,7);g.fill();
      g.fillStyle='#6b4423';g.fillRect(px-4,py-8,8,10);
      for(let k=0;k<3;k++){
        const w=26-k*6,yy=py-8-k*13;
        g.fillStyle=k%2?'#2a7d44':'#2f8f4a';g.beginPath();g.moveTo(px,yy-22);g.lineTo(px+w,yy);g.lineTo(px-w,yy);g.closePath();g.fill();
        g.strokeStyle='#175a2c';g.lineWidth=2;g.stroke();
        g.fillStyle='#fff';g.beginPath();g.moveTo(px,yy-22);g.lineTo(px+7,yy-14);g.lineTo(px-7,yy-14);g.closePath();g.fill();
      }
      const on=Math.floor(gt*2+r*9)%3;
      const cs=['#e23a46','#ffd23f','#4fb3ff'];
      for(let k=0;k<3;k++)circ(px-9+k*9+(k===1?0:0),py-18-k*7+(k%2?6:0),2.6,k===on?cs[k]:'rgba(255,255,255,.55)');
      if(r>.82){g.fillStyle='#ffd23f';starPath(px,py-62,6,2.6,5,0);g.fill()}
    }
    drawParts();
    g.restore();
    /* панель */
    g.textBaseline='middle';g.fillStyle='#2b3a2f';g.font='800 20px '+FONT;g.textAlign='left';
    g.fillText(etime.toFixed(1)+' с',14,18);
    if(GAME.pop){g.fillStyle='#2f8f4a';g.font='800 15px '+FONT;g.fillText(GAME.pop.s,96,18)}
    g.fillStyle='#2b3a2f';g.font='800 14px '+FONT;g.textAlign='right';g.fillText('Подарки: '+got+' из '+(got+gifts.length)+'',W-14,18);g.font='800 13px '+FONT;g.textAlign='left';g.fillText('Монеты: '+coinGot,64,18);g.textAlign='right';
    for(let k=0;k<3;k++)heart(24+k*26,40,k<pl.lives,'#e23a46');
    g.textAlign='right';g.font='800 12px '+FONT;g.fillStyle='rgba(43,58,47,.75)';
    g.fillText('Держи: вперёд, отпусти: поворот',W-14,40);
    /* мини-карта */
    if(mmap){
      const mw=mmap.width,mh=mmap.height,ox=W-mw-8,oy=HUD+8;
      g.globalAlpha=.9;g.drawImage(mmap,ox,oy);g.globalAlpha=1;
      g.strokeStyle='#8a7340';g.lineWidth=1.5;g.strokeRect(ox,oy,mw,mh);
      g.fillStyle='#ffd23f';g.fillRect(ox+fin.x*3-1,oy+fin.y*3-1,5,5);
      g.fillStyle='#2b6aa6';g.fillRect(ox+pl.x/TS*3-2,oy+pl.y/TS*3-2,5,5);
    }
    if(hitMsg>0.6){g.fillStyle='rgba(233,100,90,'+(hitMsg-.6)*.8+')';g.fillRect(0,HUD,W,H)}
    if(cd>0)bigText(cd>.6?'Готовься':'Вперёд!',W/2,HUD+H/2,44);
  }
};
updBest();
