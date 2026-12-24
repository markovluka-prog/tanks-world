/* Танки на льду: держишь — тяга, отпускаешь — крутишься (каждое новое нажатие меняет сторону поворота). Хост считает физику. */
const C0=12,R0=16,TL=40,TRAD=17,MATCH=90;
let hp=null,wt=null,wtm=null,tanks=[],picks=[],gt=0,tl=MATCH,events=[],msgs=[],cd=0,spawnT=0,pwT=0,snapN=0,finT=-1,seedR=null,over=false;
const idxOf=(x,y)=>{const c=Math.floor(x/TL),r=Math.floor(y/TL);return(c<0||r<0||c>=C0||r>=R0)?-1:r*C0+c};
const isBank=(c,r)=>c===0||r===0||c===C0-1||r===R0-1;
function waterAt(x,y){const i=idxOf(x,y);if(i<0)return false;return wt[i]>0}
const PU=['turbo','heavy','raft','dbl'];
function genArena(seed){
  const rnd=rngOf(seed>>>0);hp=new Float32Array(C0*R0).fill(100);wt=new Uint8Array(C0*R0);wtm=new Float32Array(C0*R0);
  const spawns=[[2,2],[9,2],[2,13],[9,13]];
  const n=4+(rnd()*3|0);
  for(let k=0;k<n;k++){
    const c=2+(rnd()*(C0-4)|0),r=3+(rnd()*(R0-6)|0);
    if(spawns.some(s=>Math.abs(s[0]-c)<3&&Math.abs(s[1]-r)<3))continue;
    wt[r*C0+c]=1;if(rnd()<.6&&c<C0-3)wt[r*C0+c+1]=1;if(rnd()<.4&&r<R0-4)wt[(r+1)*C0+c]=1;
  }
  for(const s of spawns)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)wt[(s[1]+dy)*C0+s[0]+dx]=0;
  return spawns;
}
function freeSpot(avoid){
  for(let k=0;k<60;k++){
    const c=2+(Math.random()*(C0-4)|0),r=2+(Math.random()*(R0-4)|0),x=c*TL+TL/2,y=r*TL+TL/2;
    if(wt[r*C0+c]||hp[r*C0+c]<60)continue;
    let ok=true;
    for(const t of tanks)if(t.alive&&Math.hypot(t.x-x,t.y-y)<(avoid||130))ok=false;
    if(ok||k>50)return{x,y};
  }
  return{x:W/2,y:H/2};
}
function spawnTank(T,pos){
  T.x=pos.x;T.y=pos.y;T.vx=T.vy=0;T.a=Math.atan2(H/2-T.y,W/2-T.x);T.alive=true;T.inv=1.6;T.dir=1;T.prev=false;T.hold=false;T.fx={};T.last=-1;T.lastT=0;T.rs=0;
  if(T.rx===undefined){T.rx=T.x;T.ry=T.y;T.ra=T.a}
}
function say(s){msgs.push({t:2.4,s})}
function splash(x,y){for(let i=0;i<22;i++){const a=Math.random()*7,v=40+Math.random()*150;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2.5+Math.random()*3,life:.6,max:.6,col:i%3?'#bfe6ff':'#ffffff',grow:0})}sfx('splash')}
function drown(T,why){
  if(T.fx.raft){T.fx.raft=0;const p=freeSpot(0);T.x=p.x;T.y=p.y;T.vx=T.vy=0;T.inv=1.2;events.push({k:'raft',x:T.x,y:T.y});return}
  T.alive=false;T.rs=2.2;
  const by=T.last>=0&&gt-T.lastT<3.2?T.last:-1;
  events.push({k:'d',i:T.i,x:T.x,y:T.y,b:by});
  splash(T.x,T.y);blast(T.x,T.y,T,true,true);
  if(by>=0&&by!==T.i){const a=tanks[by];const pt=a.fx.dbl?6:3;a.score+=pt;a.kos++;say(a.name+' столкнул '+T.name+' в воду');}
  else{T.score=Math.max(0,T.score-1);say(T.name+' провалился')}
}
function botCtl(T,dt){
  const lv=T.bl!==undefined?T.bl:mini.bl,B=T.b||(T.b={t:0,tx:0,ty:0,pulse:0,mis:0});
  B.t-=dt;
  if(B.pulse>0){B.pulse-=dt;return true}
  const ti=idxOf(T.x,T.y),weak=ti>=0&&hp[ti]<70;
  if(B.t<=0||(weak&&lv>0&&B.t>.12)){
    B.t=[.55,.2,.04][lv]*(.8+Math.random()*.4);
    /* цель: бонус/звезда, либо соперник (особенно у края воды), иначе центр */
    let best=null,bs=-1e9;
    for(const p of picks){
      const d=Math.hypot(p.x-T.x,p.y-T.y);
      let s=(p.t==='star'?(lv>1?250:170):p.t==='raft'?150:210)-d*(lv>1?.45:.3);
      for(const E of tanks)if(E!==T&&E.alive&&Math.hypot(E.x-p.x,E.y-p.y)<d-30)s-=45;
      if(s>bs){bs=s;best={x:p.x,y:p.y}}
    }
    for(const E of tanks){
      if(E===T||!E.alive||E.inv>0)continue;
      const d=Math.hypot(E.x-T.x,E.y-T.y);
      let edge=0;for(const[dx,dy]of[[56,0],[-56,0],[0,56],[0,-56]])if(waterAt(E.x+dx,E.y+dy)||idxOf(E.x+dx,E.y+dy)<0||E.x+dx<TL+8||E.x+dx>W-TL-8||E.y+dy<TL+8||E.y+dy>H-TL-8)edge+=1;
      const sp=Math.hypot(E.vx,E.vy);
      let s=70+edge*(lv>1?110:75)-d*.3+(lv>0?35:0)+(lv>1?45:0)+(E.fx.dbl>0?30:0)-(E.fx.heavy>0?90:0)-(lv>1?25:0)+(T.fx.heavy>0?60:0);
      if(E.last===T.i&&gt-E.lastT<2)s+=40;
      if(s>bs&&(lv>0||d<150)){bs=s;const k=lv>1?Math.min(.55,d/520):0;best={x:E.x+E.vx*k,y:E.y+E.vy*k}}
    }
    if(!best||bs<-60)best={x:W/2+(Math.random()-.5)*160,y:H/2+(Math.random()-.5)*200};
    /* стоять на трескающемся льду нельзя: уходим на целый лёд */
    if(weak&&lv>0&&bs<250){const p=freeSpot(0);best={x:(p.x+T.x)/2,y:(p.y+T.y)/2}}
    B.tx=best.x;B.ty=best.y;
    B.mis=lv===0&&Math.random()<.3?1:0;
  }
  const want=Math.atan2(B.ty-T.y,B.tx-T.x);
  let err=angDiff(want,T.a);
  const spd=Math.hypot(T.vx,T.vy),stop=spd/1.45*.9;
  const px=T.x+(spd>1?T.vx/spd:Math.cos(T.a))*stop,py=T.y+(spd>1?T.vy/spd:Math.sin(T.a))*stop;
  const bad=(x,y)=>waterAt(x,y)||x<TL+TRAD||x>W-TL-TRAD||y<TL+TRAD||y>H-TL-TRAD;
  const danger=!B.mis&&(bad(px,py)||bad((px+T.x)/2,(py+T.y)/2));
  if(danger&&spd>60){
    const back=Math.atan2(-T.vy,-T.vx);err=angDiff(back,T.a);
    if(Math.abs(err)<.55&&spd>110)return true;
  }
  if(Math.abs(err)<.3&&!danger)return true;
  if(err*T.dir<0&&B.pulse<=0){B.pulse=.07;return true}
  return false;
}
const GAME={key:'ice',maxP:4,fill:4,overDelay:2200,
  nbLocal:()=>3,
  start(m){
    const sp=genArena(m.seed);gt=0;tl=MATCH;events=[];msgs=[];picks=[];cd=2.2;spawnT=1;pwT=6;finT=-1;over=false;
    tanks=mini.roster;
    tanks.forEach((r,i)=>{r.score=0;r.kos=0;r.rx=undefined;r.pal=palOf(r);const s=sp[i%4];spawnTank(r,{x:s[0]*TL+TL/2,y:s[1]*TL+TL/2});r.a=Math.atan2(H/2-r.y,W/2-r.x);r.ra=r.a;r.rx=r.x;r.ry=r.y;r.tread=0;r.rs=0});
    takeTap();
  },
  net:{
    in:m=>{if(mini.isHost()&&mini.state==='play'){const r=mini.roster[m.i];if(r&&!r.mine&&r.human)r.hold=!!m.h}},
    snap:m=>{
      if(mini.isHost()||mini.state!=='play')return;
      tl=m.tl;
      for(let i=0;i<m.k.length;i++){const q=m.k[i],r=tanks[i];if(!r)continue;r.tx=q[0];r.ty=q[1];r.ta=q[2]/100;r.hold=!!q[3];r.alive=!!q[4];r.inv=q[5]/10;r.fx={turbo:q[6]&1,heavy:q[6]&2,raft:q[6]&4,dbl:q[6]&8};r.score=m.sc[i];if(r.rx===undefined){r.rx=r.tx;r.ry=r.ty;r.ra=r.ta}}
      if(m.t&&wt){for(let i=0;i<m.t.length;i++){const v=m.t.charCodeAt(i)-48;wt[i]=v>=5?2:v===4?1:0;hp[i]=v>=5?0:v===4?0:[100,66,34][v]||100}}
      picks=m.p.map(a=>({t:a[0],x:a[1],y:a[2]}));
      for(const e of m.ev)GAME.evt(e);
    }
  },
  evt(e){
    if(e.k==='d'){const T=tanks[e.i];if(!T)return;splash(e.x,e.y);blast(e.x,e.y,T,true,true);
      if(e.b>=0&&e.b!==e.i)say(tanks[e.b].name+' столкнул '+T.name+' в воду');else say(T.name+' провалился')}
    else if(e.k==='pk'){burst(e.x,e.y,['#ffd23f','#fff'],10,30,120);sfx('bonus')}
    else if(e.k==='raft'){splash(e.x,e.y)}
  },
  onFin(m){
    const sc=m.s,mx=Math.max(...sc),me=sc[mini.my];
    sc.forEach((v,i)=>{tanks[i].score=v});
    const win=me===mx;const w=tanks[sc.indexOf(mx)].name;
    mini.finish(win,win?'Победа! Очков: '+me:'Победитель: '+w+' ('+mx+'), у тебя '+me,sc.filter(v=>v<me).length);
  },
  update(dt,state){
    gt+=dt;stepParts(dt);
    for(let i=msgs.length-1;i>=0;i--){msgs[i].t-=dt;if(msgs[i].t<=0)msgs.splice(i,1)}
    if(state!=='play'||!tanks.length)return;
    const host=mini.isHost(),me=mini.me();
    /* свой ввод */
    const h=holdNow();takeTap();
    if(cd>0){cd-=dt;if(host){for(const r of tanks)if(r.mine)r.hold=false}}
    if(!host){
      if(me.hold!==undefined&&h!==me.myh){me.myh=h;mini.send('in',{i:mini.my,h:h?1:0})}
      for(const r of tanks){
        if(r.tx===undefined)continue;
        const k=Math.min(1,dt*14);r.rx+=(r.tx-r.rx)*k;r.ry+=(r.ty-r.ry)*k;r.ra+=angDiff(r.ta,r.ra)*k;
        r.x=r.rx;r.y=r.ry;r.a=r.ra;r.tread+=Math.hypot(r.vx||0,r.vy||0)*dt*.5;
      }
      return;
    }
    /* ---- хост ---- */
    if(cd>0){me.hold=false;return}
    tl-=dt;
    for(const T of tanks){
      T.inv=Math.max(0,T.inv-dt);
      for(const k in T.fx)if(typeof T.fx[k]==='number'&&k!=='raft'){T.fx[k]-=dt;if(T.fx[k]<=0)T.fx[k]=0}
      if(!T.alive){T.rs-=dt;if(T.rs<=0&&!T.left){spawnTank(T,freeSpot())}continue}
      if(T.mine)T.hold=h;
      else if(T.bot)T.hold=botCtl(T,dt);
      const edge=T.hold&&!T.prev;T.prev=T.hold;
      if(edge)T.dir=-T.dir;
      const turbo=T.fx.turbo>0,maxV=turbo?430:330;
      if(T.hold){const ac=(turbo?680:520)*(T.bot?[1,1.1,1.35][T.bl!==undefined?T.bl:mini.bl]:1);T.vx+=Math.cos(T.a)*ac*dt;T.vy+=Math.sin(T.a)*ac*dt;if(Math.random()<dt*14)parts.push({x:T.x-Math.cos(T.a)*18,y:T.y-Math.sin(T.a)*18,vx:-Math.cos(T.a)*40,vy:-Math.sin(T.a)*40,r:2.5,life:.3,max:.3,col:'rgba(255,255,255,.8)',grow:0})}
      else T.a+=T.dir*2.7*dt;
      const f=Math.exp(-1.45*dt);T.vx*=f;T.vy*=f;
      const sp=Math.hypot(T.vx,T.vy);if(sp>maxV){T.vx*=maxV/sp;T.vy*=maxV/sp}
      T.x+=T.vx*dt;T.y+=T.vy*dt;T.tread+=sp*dt*.5;
      const lo=TL+TRAD,hx=W-TL-TRAD,ly=TL+TRAD,hy=H-TL-TRAD;
      if(T.x<lo){T.x=lo;T.vx=Math.abs(T.vx)*.6}else if(T.x>hx){T.x=hx;T.vx=-Math.abs(T.vx)*.6}
      if(T.y<ly){T.y=ly;T.vy=Math.abs(T.vy)*.6}else if(T.y>hy){T.y=hy;T.vy=-Math.abs(T.vy)*.6}
      /* лёд под танком */
      const ti=idxOf(T.x,T.y);
      if(ti>=0){
        if(wt[ti]>0&&T.inv<=0)drown(T);
        else if(wt[ti]===0){hp[ti]-=(26+sp*.06)*(T.fx.heavy>0?1.6:1)*dt;if(hp[ti]<=0){hp[ti]=0;wt[ti]=2;wtm[ti]=7;events.push({k:'cr'});sfx('tick');burst((ti%C0)*TL+TL/2,Math.floor(ti/C0)*TL+TL/2,['#e8f6ff','#bfe6ff'],10,30,100);if(T.alive&&T.inv<=0)drown(T)}}
      }
    }
    for(let i=0;i<hp.length;i++){
      if(wt[i]===2){wtm[i]-=dt;if(wtm[i]<=0){wt[i]=0;hp[i]=100}}
      else if(wt[i]===0&&hp[i]<100){const c=i%C0,r=Math.floor(i/C0),x=c*TL+TL/2,y=r*TL+TL/2;let occ=false;for(const T of tanks)if(T.alive&&Math.abs(T.x-x)<TL/2&&Math.abs(T.y-y)<TL/2)occ=true;if(!occ)hp[i]=Math.min(100,hp[i]+9*dt)}
    }
    /* столкновения */
    for(let a=0;a<tanks.length;a++)for(let b=a+1;b<tanks.length;b++){
      const A=tanks[a],B=tanks[b];if(!A.alive||!B.alive)continue;
      const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy);
      if(d<TRAD*2&&d>0){
        const nx=dx/d,ny=dy/d,ma=A.fx.heavy>0?2.6:1,mb=B.fx.heavy>0?2.6:1;
        const ov=TRAD*2-d;A.x-=nx*ov*mb/(ma+mb);A.y-=ny*ov*mb/(ma+mb);B.x+=nx*ov*ma/(ma+mb);B.y+=ny*ov*ma/(ma+mb);
        const rv=(B.vx-A.vx)*nx+(B.vy-A.vy)*ny;
        if(rv<0){
          const j=-(1+.95)*rv/(1/ma+1/mb)*1.12;
          A.vx-=j*nx/ma;A.vy-=j*ny/ma;B.vx+=j*nx/mb;B.vy+=j*ny/mb;
          if(-rv>60){A.last=b;A.lastT=gt;B.last=a;B.lastT=gt;sfx('hit');burst((A.x+B.x)/2,(A.y+B.y)/2,['#fff','#bfe6ff'],6,30,110);shake=Math.max(shake,3)}
        }
      }
    }
    /* подарки */
    spawnT-=dt;pwT-=dt;
    const nst=picks.filter(p=>p.t==='star').length,npw=picks.length-nst;
    if(spawnT<=0&&nst<3){spawnT=2.2;const p=freeSpot(60);picks.push({t:'star',x:p.x,y:p.y})}
    if(pwT<=0&&npw<2){pwT=7;const p=freeSpot(60);picks.push({t:PU[Math.random()*PU.length|0],x:p.x,y:p.y})}
    for(let i=picks.length-1;i>=0;i--){
      const p=picks[i];
      for(const T of tanks){
        if(!T.alive||Math.hypot(T.x-p.x,T.y-p.y)>TRAD+12)continue;
        picks.splice(i,1);
        if(p.t==='star'){T.score+=T.fx.dbl>0?2:1}
        else if(p.t==='turbo')T.fx.turbo=7;else if(p.t==='heavy')T.fx.heavy=8;else if(p.t==='raft')T.fx.raft=1;else T.fx.dbl=9;
        events.push({k:'pk',x:p.x,y:p.y});burst(p.x,p.y,['#ffd23f','#fff'],10,30,120);sfx('bonus');
        break;
      }
    }
    /* рассылка */
    if(mini.net){
      snapN++;
    }
    if(tl<=0&&finT<0){finT=1;const s=tanks.map(r=>r.score);mini.send('fin',{s});GAME.onFin({s})}
  },
  snap(){
    const ev=events;events=[];
    let t='';for(let i=0;i<hp.length;i++)t+=String.fromCharCode(48+(wt[i]===2?5:wt[i]===1?4:hp[i]>66?0:hp[i]>33?1:2));
    return{tl:Math.round(tl*10)/10,
      k:tanks.map(r=>[Math.round(r.x),Math.round(r.y),Math.round(r.a*100),r.hold?1:0,r.alive?1:0,Math.round((r.inv||0)*10),(r.fx.turbo>0?1:0)|(r.fx.heavy>0?2:0)|(r.fx.raft?4:0)|(r.fx.dbl>0?8:0)]),
      sc:tanks.map(r=>r.score),t,p:picks.map(p=>[p.t,Math.round(p.x),Math.round(p.y)]),ev}
  },
  draw(state){
    g.fillStyle='#bfe3f2';g.fillRect(0,0,W,H+HUD);
    hudBar();
    if(state==='menu'||!hp)return;
    g.save();g.translate(0,HUD);
    for(let r=0;r<R0;r++)for(let c=0;c<C0;c++){
      const x=c*TL,y=r*TL,i=r*C0+c;
      if(isBank(c,r)){g.fillStyle='#f2f8fc';g.fillRect(x,y,TL,TL);rr(x+2,y+2,TL-4,TL-4,12,'#ffffff','#a9c6d9',3);continue}
      if(wt[i]>0){
        g.fillStyle=wt[i]===1?'#2f76b8':'#3a86c8';g.fillRect(x,y,TL,TL);
        g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=2;const o=Math.sin(gt*2+c+r)*4;
        g.beginPath();g.moveTo(x+6,y+14+o);g.quadraticCurveTo(x+14,y+8+o,x+22,y+14+o);g.moveTo(x+14,y+30-o);g.quadraticCurveTo(x+24,y+24-o,x+34,y+30-o);g.stroke();
        if(wt[i]===2&&wtm[i]<1.6&&Math.floor(gt*8)%2){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x,y,TL,TL)}
      }else{
        g.fillStyle=(r+c)&1?'#dff3fb':'#d3ecf7';g.fillRect(x,y,TL,TL);
        g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();g.moveTo(x+6,y+8);g.lineTo(x+16,y+4);g.moveTo(x+28,y+34);g.lineTo(x+36,y+30);g.stroke();
        const h=hp[i];
        if(h<100){g.strokeStyle='rgba(60,100,140,'+(.35+(100-h)/160).toFixed(2)+')';g.lineWidth=2;g.beginPath();g.moveTo(x+4,y+20);g.lineTo(x+16,y+16);g.lineTo(x+22,y+26);if(h<66){g.lineTo(x+36,y+22);g.moveTo(x+16,y+16);g.lineTo(x+13,y+4)}if(h<33){g.moveTo(x+22,y+26);g.lineTo(x+26,y+38);g.moveTo(x+30,y+23);g.lineTo(x+34,y+10)}g.stroke()}
      }
    }
    /* подарки */
    for(const p of picks){
      const b=Math.sin(gt*5+p.x)*2;
      if(p.t==='star'){g.fillStyle='#ffd23f';g.strokeStyle='#a8761a';g.lineWidth=2.5;starPath(p.x,p.y+b,12,5,5,gt);g.fill();g.stroke()}
      else{
        const col={turbo:'#ff7a2e',heavy:'#6b717b',raft:'#e9645a',dbl:'#7a5aa8'}[p.t];
        circ(p.x,p.y+b,14,col,'#2b3a2f',3);g.fillStyle='#fff';g.font='800 13px '+FONT;g.textAlign='center';g.textBaseline='middle';
        g.fillText({turbo:'⚡',heavy:'■',raft:'◎',dbl:'x2'}[p.t],p.x,p.y+b+1);
      }
    }
    for(const T of tanks){
      if(!T.alive)continue;
      g.globalAlpha=T.inv>0&&Math.floor(gt*14)%2?.45:1;
      drawTank(T.x,T.y,T.a,T.pal,{tread:T.tread,alpha:g.globalAlpha,s:T.fx.heavy>0?1.12:1});
      g.globalAlpha=1;
      if(T.fx.heavy>0){g.strokeStyle='#6b717b';g.lineWidth=3;g.beginPath();g.arc(T.x,T.y,24,0,7);g.stroke()}
      if(T.fx.raft){g.strokeStyle='#e9645a';g.lineWidth=4;g.setLineDash([6,5]);g.beginPath();g.arc(T.x,T.y,26,gt,gt+6.28);g.stroke();g.setLineDash([])}
      if(T.fx.turbo>0){g.fillStyle='#ff7a2e';g.font='800 12px '+FONT;g.textAlign='center';g.fillText('⚡',T.x,T.y-26)}
      if(!T.mine){g.font='800 10px '+FONT;g.textAlign='center';g.fillStyle='#2b3a2f';g.fillText(T.name,T.x,T.y-26)}
      else{g.fillStyle='#ffd23f';g.beginPath();g.moveTo(T.x,T.y-28);g.lineTo(T.x-6,T.y-37);g.lineTo(T.x+6,T.y-37);g.fill()}
    }
    drawParts();
    g.restore();
    /* панель */
    g.textBaseline='middle';
    g.fillStyle='#2b3a2f';g.font='800 18px '+FONT;g.textAlign='center';
    g.fillText(Math.max(0,Math.ceil(tl))+' c',W/2,14);
    const n=tanks.length,w=W/n;
    tanks.forEach((r,i)=>{
      const x=i*w+8;rr(x,30,12,12,3,r.pal.b,r.pal.d,2);
      g.font='800 12px '+FONT;g.textAlign='left';g.fillStyle='#2b3a2f';
      let nm=r.mine?'Ты':r.name;if(nm.length>8)nm=nm.slice(0,8);
      g.fillText(nm+': '+r.score,x+17,37);
    });
    let y=HUD+H-18;g.textAlign='center';
    for(const m of msgs.slice(-3)){g.globalAlpha=Math.min(1,m.t);g.font='800 13px '+FONT;g.lineWidth=3;g.strokeStyle='#2b3a2f';g.strokeText(m.s,W/2,y);g.fillStyle='#fff';g.fillText(m.s,W/2,y);y-=18}
    g.globalAlpha=1;
    if(cd>0)bigText(cd>.9?Math.ceil(cd-.6)+'':'Поехали!',W/2,HUD+H/2,64);
  }
};
