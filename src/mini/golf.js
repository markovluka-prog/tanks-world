/* Рикошет-гольф: прицел крутится — тык; сила качается — тык; пуля летит и отскакивает.
   Тык во время полёта останавливает пулю (стоит TAP_COST рикошетов), следующий выстрел с этого места. */
const TAP_COST=2;              /* цена остановки пули тыком (в рикошетах) */
const BX0=40,BY0=40,BX1=W-40,BY1=H-40,BR=4,SPD=560,TR=17,DMAX=1900,DMIN=260,CAP=14,HOLE_T=75;
const TS=40;
/* ---- генерация карт: разные «шаблоны» (прямоугольники, бамперы, диагонали, коридор, кольцо, порталы, смесь) ---- */
const KINDS=['bumpers','diag','corridor','ring','portals','mix','rects'];
const THEMES=[
  {a:'#cfe3a4',b:'#c6dc9a',bg:'#a9d27f',bush:'#6fb853',bs:'#3f7d34',txt:'rgba(43,58,47,.8)'},
  {a:'#efe0b0',b:'#e6d29a',bg:'#d9c07a',bush:'#c9a45a',bs:'#8a6a2a',txt:'rgba(70,50,20,.85)'},
  {a:'#eef6fb',b:'#dcebf5',bg:'#bcd6e8',bush:'#ffffff',bs:'#a9c6d9',txt:'rgba(43,70,90,.85)'},
  {a:'#33425f',b:'#2d3a55',bg:'#1f2a44',bush:'#2f6a4a',bs:'#15382a',txt:'rgba(255,255,255,.85)'}];
function kindOf(seed,h){
  const rnd=rngOf((seed*7+3)>>>0),o=KINDS.slice();
  for(let i=o.length-1;i>0;i--){const j=rnd()*(i+1)|0;[o[i],o[j]]=[o[j],o[i]]}
  const first=['rects','bumpers'];
  if(h===0)return first[rnd()*2|0];
  return o[(h-1)%o.length];
}
function ptRect(p,w){return Math.hypot(p.x-clamp(p.x,w.x,w.x+w.w),p.y-clamp(p.y,w.y,w.y+w.h))}
function ptSeg(px,py,s){const dx=s.x2-s.x1,dy=s.y2-s.y1,t=clamp(((px-s.x1)*dx+(py-s.y1)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(px-s.x1-dx*t,py-s.y1-dy*t)}
function clearOf(L,p,m){
  for(const w of L.walls)if(ptRect(p,w)<m)return false;
  for(const c of L.circ)if(Math.hypot(p.x-c.x,p.y-c.y)<c.r+m)return false;
  for(const q of L.segs)if(ptSeg(p.x,p.y,q)<m)return false;
  for(const q of L.portals)for(const e of[[q[0],q[1]],[q[2],q[3]]])if(Math.hypot(p.x-e[0],p.y-e[1])<m+8)return false;
  return true;
}
function genLevel(seed,h){
  const rnd=rngOf((seed*131+h*7919+17)>>>0),kind=kindOf(seed,h),theme=((seed>>>3)+h)%4;
  let best=null;
  for(let att=0;att<70;att++){
    const L={walls:[],circ:[],segs:[],portals:[],S:null,T:null,par:0,theme,kind};
    const hh=Math.min(h,6),rect=(x,y,w,hh2)=>L.walls.push({x,y,w,h:hh2});
    const rg=(a,b)=>a+rnd()*(b-a);
    const free=(p,m)=>clearOf(L,p,m)&&p.x>BX0+14&&p.x<BX1-14&&p.y>BY0+14&&p.y<BY1-14;
    let S=null,T=null;
    if(kind==='corridor'){
      const k=2+(h>=3?1:0),gw=96-hh*4,flip=rnd()<.5;
      for(let i=0;i<k;i++){
        const y=BY0+(BY1-BY0)*(i+1)/(k+1)-11,left=(i%2===0)!==flip;
        left?rect(BX0,y,BX1-BX0-gw,22):rect(BX0+gw,y,BX1-BX0-gw,22);
      }
      S={x:rg(80,W-80),y:BY1-50-rnd()*20};T={x:rg(80,W-80),y:BY0+50+rnd()*20};
      if(rnd()<.5){const t=S;S=T;T=t}
      for(let i=0;i<hh/2+1&&i<3;i++)L.circ.push({x:rg(90,W-90),y:rg(150,H-150),r:14+rnd()*8});
    }else if(kind==='ring'){
      const cx=rg(190,W-190),cy=rg(230,H-230),sz=70+rnd()*14,t=20,gap=64-hh*3,side=rnd()*4|0;
      const sides=[[cx-sz,cy-sz,2*sz,t],[cx-sz,cy+sz-t,2*sz,t],[cx-sz,cy-sz,t,2*sz],[cx+sz-t,cy-sz,t,2*sz]];
      sides.forEach((s2,i)=>{
        if(i!==side){rect(...s2);return}
        if(i<2){rect(s2[0],s2[1],sz-gap/2,t);rect(cx+gap/2,s2[1],sz-gap/2,t)}
        else{rect(s2[0],s2[1],t,sz-gap/2);rect(s2[0],cy+gap/2,t,sz-gap/2)}
      });
      T={x:cx+(rnd()-.5)*40,y:cy+(rnd()-.5)*40};
      for(let k=0;k<30&&!S;k++){const p={x:rg(70,W-70),y:rg(70,H-70)};if(Math.abs(p.x-cx)>sz+50||Math.abs(p.y-cy)>sz+50)S=p}
      for(let i=0;i<1+(hh>>1);i++)L.circ.push({x:rg(70,W-70),y:rg(100,H-100),r:15+rnd()*8});
    }else if(kind==='portals'){
      const wx=W/2+(rnd()-.5)*90,wh=H*.55;
      rect(wx-11,(H-wh)/2,22,wh);
      const l=rnd()<.5;
      S={x:l?rg(70,wx-50):rg(wx+50,W-70),y:rg(80,H-80)};T={x:l?rg(wx+50,W-70):rg(70,wx-50),y:rg(80,H-80)};
      L.portals.push([S.x+(rnd()-.5)*160,rg(90,H-90),T.x+(rnd()-.5)*160,rg(90,H-90)]);
      L.portals[0][0]=clamp(L.portals[0][0],70,W-70);L.portals[0][2]=clamp(L.portals[0][2],70,W-70);
      if(rnd()<.5)rect(rg(60,W-160),rg(120,H-200),60+rnd()*40,26);
      if(hh>2)L.circ.push({x:rg(100,W-100),y:rg(120,H-120),r:18});
    }else{
      if(kind==='rects'||kind==='mix'){
        const n=kind==='mix'?1+(rnd()*2|0):Math.min(2+h+(rnd()*3|0),9);
        for(let k=0;k<n*4&&L.walls.length<n;k++){
          const w=36+rnd()*(50+hh*12),h2=36+rnd()*(50+hh*12),x=48+rnd()*(W-96-w),y=48+rnd()*(H-96-h2);
          if(L.walls.some(q=>x<q.x+q.w+34&&x+w>q.x-34&&y<q.y+q.h+34&&y+h2>q.y-34))continue;
          rect(x,y,w,h2);
        }
      }
      if(kind==='bumpers'||kind==='mix'){
        const n=kind==='mix'?3:4+Math.min(h,4)+(rnd()*3|0);
        for(let k=0;k<n*5&&L.circ.length<n;k++){
          const r=15+rnd()*11,c={x:rg(70,W-70),y:rg(70,H-70),r};
          if(L.circ.some(q=>Math.hypot(q.x-c.x,q.y-c.y)<q.r+r+44))continue;
          if(L.walls.some(q=>ptRect(c,q)<r+34))continue;
          L.circ.push(c);
        }
      }
      if(kind==='diag'||kind==='mix'){
        const n=kind==='mix'?2:3+(hh>>1)+(rnd()*2|0);
        for(let k=0;k<n*5&&L.segs.length<n;k++){
          const cx=rg(90,W-90),cy=rg(90,H-90),len=(80+rnd()*80)/2,a=(rnd()<.5?rg(.3,1.2):rg(1.9,2.8)),dx=Math.cos(a)*len,dy=Math.sin(a)*len;
          const q={x1:cx-dx,y1:cy-dy,x2:cx+dx,y2:cy+dy};
          if(q.x1<BX0+20||q.x2<BX0+20||q.x1>BX1-20||q.x2>BX1-20||q.y1<BY0+20||q.y2<BY0+20||q.y1>BY1-20||q.y2>BY1-20)continue;
          if(L.segs.some(o=>ptSeg(cx,cy,o)<60||ptSeg((o.x1+o.x2)/2,(o.y1+o.y2)/2,q)<60))continue;
          if(L.walls.some(o=>ptRect({x:cx,y:cy},o)<len+30))continue;
          L.segs.push(q);
        }
        if(kind==='diag'&&hh>1)rect(rg(70,W-150),rg(100,H-160),50+rnd()*30,30);
      }
      if(kind==='mix'&&rnd()<.6)L.portals.push([rg(80,W-80),rg(80,H-80),rg(80,W-80),rg(80,H-80)]);
    }
    /* старт и мишень */
    const _pre=L.circ.length;
    if(!S||!free(S,40))S=null;
    for(let k=0;k<40&&!S;k++){const p={x:rg(76,W-76),y:rg(76,H-76)};if(free(p,40))S=p}
    if(!T||!free(T,40)||Math.hypot(T.x-S.x,T.y-S.y)<200)T=null;
    for(let k=0;k<60&&!T;k++){const p={x:rg(64,W-64),y:rg(64,H-64)};if(free(p,40)&&Math.hypot(p.x-S.x,p.y-S.y)>=230)T=p}
    if(!S||!T)continue;
    L.S=S;L.T=T;
    if(kind==='bumpers'||kind==='mix')for(let k=1;k<=2;k++){const f=k/3+(rnd()-.5)*.1,c={x:S.x+(T.x-S.x)*f+(rnd()-.5)*14,y:S.y+(T.y-S.y)*f+(rnd()-.5)*14,r:16+rnd()*8};if(clearOf(L,c,c.r+6)&&Math.hypot(c.x-S.x,c.y-S.y)>c.r+34&&Math.hypot(c.x-T.x,c.y-T.y)>c.r+34)L.circ.push(c)}
    const sol=solve(L,rnd);
    if(!sol)continue;
    L.par=sol.b;if(!best||sol.b>best.par)best=L;
    if(sol.b>=(kind==='bumpers'?1:Math.min(1+(h>>1),4))&&sol.b<=7)return L;
  }
  if(best)return best;
  return{walls:[],circ:[],segs:[],portals:[],S:{x:W/2,y:H-100},T:{x:W/2,y:120},par:0,theme,kind:'rects'};
}
/* шаг пули на ds пикселей; возвращает 'hit' при попадании в мишень */
function stepB(L,b,ds){
  b.x+=b.dx*ds;b.y+=b.dy*ds;b.d+=ds;
  if(Math.hypot(b.x-L.T.x,b.y-L.T.y)<TR+BR-1)return 'hit';
  let hit=false;
  if(b.x<BX0+BR){b.x=BX0+BR;b.dx=Math.abs(b.dx);hit=true}else if(b.x>BX1-BR){b.x=BX1-BR;b.dx=-Math.abs(b.dx);hit=true}
  if(b.y<BY0+BR){b.y=BY0+BR;b.dy=Math.abs(b.dy);hit=true}else if(b.y>BY1-BR){b.y=BY1-BR;b.dy=-Math.abs(b.dy);hit=true}
  for(const w of L.walls){
    if(b.x>w.x-BR&&b.x<w.x+w.w+BR&&b.y>w.y-BR&&b.y<w.y+w.h+BR){
      const px=b.x-b.dx*ds,py=b.y-b.dy*ds;
      if(px<=w.x-BR||px>=w.x+w.w+BR){b.dx=-b.dx;b.x=px}else{b.dy=-b.dy;b.y=py}
      hit=true;break;
    }
  }
  for(const c of L.circ){
    const dx=b.x-c.x,dy=b.y-c.y,d=Math.hypot(dx,dy);
    if(d<c.r+BR&&d>0){
      const nx=dx/d,ny=dy/d,dot=b.dx*nx+b.dy*ny;
      if(dot<0){b.dx-=2*dot*nx;b.dy-=2*dot*ny;hit=true}
      b.x=c.x+nx*(c.r+BR);b.y=c.y+ny*(c.r+BR);
    }
  }
  for(const q of L.segs){
    const ex=q.x2-q.x1,ey=q.y2-q.y1,t=clamp(((b.x-q.x1)*ex+(b.y-q.y1)*ey)/(ex*ex+ey*ey),0,1),cx=q.x1+ex*t,cy=q.y1+ey*t;
    const dx=b.x-cx,dy=b.y-cy,d=Math.hypot(dx,dy);
    if(d<BR+3){
      let nx,ny;if(d>0){nx=dx/d;ny=dy/d}else{const l=Math.hypot(ex,ey);nx=-ey/l;ny=ex/l}
      const dot=b.dx*nx+b.dy*ny;
      if(dot<0){b.dx-=2*dot*nx;b.dy-=2*dot*ny;hit=true}
      b.x=cx+nx*(BR+3.2);b.y=cy+ny*(BR+3.2);
    }
  }
  for(const p of L.portals){
    if(b.d-(b.pd===undefined?-99:b.pd)<30)continue;
    for(let e=0;e<2;e++){
      const ax=p[e*2],ay=p[e*2+1];
      if(Math.hypot(b.x-ax,b.y-ay)<13){const ox=p[2-e*2],oy=p[3-e*2];b.x=ox+b.dx*20;b.y=oy+b.dy*20;b.pd=b.d;b.tp=true;break}
    }
  }
  if(hit){b.n++;b.bounced=true}
  return null;
}
function simShot(L,x,y,a,pw){
  const b={x,y,dx:Math.cos(a),dy:Math.sin(a),d:0,n:0,pd:-99},D=DMIN+(DMAX-DMIN)*pw;
  while(b.d<D){if(stepB(L,b,2)==='hit')return{hit:true,n:b.n,x:b.x,y:b.y}}
  return{hit:false,n:b.n,x:b.x,y:b.y};
}
function solve(L,rnd){
  let bn=null;
  for(let i=0;i<260;i++){
    const r=simShot(L,L.S.x,L.S.y,rnd()*6.2832,1);
    if(r.hit&&(bn===null||r.n<bn))bn=r.n;
  }
  return bn===null?null:{b:bn};
}
/* бот: ищет выстрел с наименьшим числом рикошетов */
function botPlan(L,x,y,lv){
  const tries=[60,240,700][lv],err=[.07,.025,.004][lv];
  let best=null;
  for(let i=0;i<tries;i++){
    const a=Math.random()*6.2832,pw=.3+Math.random()*.7,r=simShot(L,x,y,a,pw);
    if(r.hit&&(!best||r.n<best.n))best={a,pw,n:r.n,hit:true,x:r.x,y:r.y};
  }
  if(!best){ /* не нашёл попадание: подползает ближе к мишени */
    let bd=1e9;
    for(let i=0;i<40;i++){const a=Math.random()*6.2832,pw=.3+Math.random()*.7,r=simShot(L,x,y,a,pw),d=Math.hypot(r.x-L.T.x,r.y-L.T.y)+r.n*30;if(d<bd){bd=d;best={a,pw,n:r.n,hit:false,x:r.x,y:r.y}}}
  }
  const a=best.a+(Math.random()-.5)*2*err,r=simShot(L,x,y,a,best.pw);
  return{a,pw:best.pw,hit:r.hit,n:r.n,x:r.x,y:r.y};
}
function botHole(L,lv){
  let x=L.S.x,y=L.S.y,sc=0,shots=0;
  for(;shots<7;shots++){
    const p=botPlan(L,x,y,lv);sc+=p.n;
    if(p.hit)return{sc:Math.min(CAP,sc),shots:shots+1};
    sc+=1;x=p.x;y=p.y;
  }
  return{sc:Math.min(CAP,sc),shots};
}

let L=null,H0=0,HN=5,hole=0,st='aim',aim=0,pw=0,pwT=0,shotAng=0,bul=null,trail=[],tp={x:0,y:0},sht=0,tapCnt=0,missCnt=0,bounces=0,holeT=0,gt=0,msg='',msgT=0,nextT=-1;
let doneAt={};
const sc=r=>r.sc||(r.sc=[]);
const total=r=>sc(r).reduce((s,v)=>s+(v==null?0:v),0);

function beginHole(h){
  hole=h;L=genLevel(mini.seed,h);st='aim';aim=Math.random()*6.28;pwT=0;bul=null;trail=[];
  tp={x:L.S.x,y:L.S.y};tapCnt=0;missCnt=0;bounces=0;holeT=0;nextT=-1;msg='';msgT=0;doneAt={};takeTap();
  for(const r of mini.roster)if(sc(r)[h]===undefined)sc(r)[h]=null;
  if(mini.isHost())for(const r of mini.roster)if(r.bot&&!r.left){const b=botHole(L,mini.bl);doneAt[r.i]={t:b.shots*([4.5,3.2,2.2][mini.bl])+Math.random()*2,s:b.sc}}
}
function setScore(i,h,s,fromNet){
  const r=mini.roster[i];if(!r)return;
  if(sc(r)[h]==null)sc(r)[h]=s;
}
function myDone(){
  const s=Math.min(CAP,bounces+TAP_COST*tapCnt+missCnt);
  setScore(mini.my,hole,s);mini.send('hole',{h:hole,i:mini.my,s});
  st='done';msg='Попал! Рикошетов: '+s;msgT=2;sfx('bonus');
  burst(L.T.x,L.T.y,['#ffd23f','#fff','#e9645a'],26,60,240);
}
function allDone(){return mini.roster.every(r=>r.left||sc(r)[hole]!=null)}
function advance(){
  if(hole+1>=HN){
    const tot=mini.roster.map(total),mn=Math.min(...tot),me=tot[mini.my];
    const win=me===mn,beaten=tot.filter(t=>t>me).length;
    const wn=mini.roster[tot.indexOf(mn)].name;
    mini.finish(win,win?'Победа! Рикошетов всего: '+me:'Победитель: '+wn+' ('+mn+'), у тебя '+me,beaten);
  }else beginHole(hole+1);
}

function fire(){
  shotAng=aim;const d=DMIN+(DMAX-DMIN)*pw;
  bul={x:tp.x,y:tp.y,dx:Math.cos(aim),dy:Math.sin(aim),d:0,n:0,D:d,twn:0,pd:-99};trail=[{x:tp.x,y:tp.y}];st='fly';sfx('shot');takeTap();
  bul.o=mini.player;
}
function stopBullet(){
  tp={x:bul.x,y:bul.y};bounces+=bul.n;tapCnt++;bul=null;st='aim';pwT=0;takeTap();sfx('tick');
  burst(tp.x,tp.y,['#fff','#ffd23f'],8,30,90);
}

const GAME={key:'golf',maxP:4,fill:4,
  nbLocal:o=>o.mode==='solo'?0:3,
  start(m){HN=+m.opt.holes||5;this.reset();beginHole(0)},
  reset(){gt=0},
  net:{
    hole:m=>{if(mini.state!=='play')return;setScore(m.i,m.h,m.s,false)},
    next:m=>{if(mini.state!=='play'||m.h<hole)return;if(m.sc)m.sc.forEach((a,i)=>{const r=mini.roster[i];if(r)a.forEach((v,h)=>{if(v!=null&&sc(r)[h]==null)sc(r)[h]=v})});advance()}
  },
  onLeave(r){},
  update(dt,state){
    gt+=dt;stepParts(dt);
    if(state!=='play')return;
    msgT-=dt;holeT+=dt;
    if(st==='aim'){
      aim+=dt*2.3;const t=takeTap();
      if(t){st='power';pwT=0;takeTap();shotAng=aim}
    }else if(st==='power'){
      pwT+=dt;const ph=(pwT/1.5)%2;pw=ph<1?ph:2-ph;
      if(takeTap()){pw=Math.max(.12,pw);fire()}
    }else if(st==='fly'){
      let ds=SPD*dt,res=null;
      while(ds>0&&!res){
        const s=Math.min(2,ds);ds-=s;
        const bn=bul.n;bul.tp=false;res=stepB(L,bul,s);bul.twn++;if(bul.tp){sfx('tick');trail.push({x:bul.x,y:bul.y,br:1})}
        if(bul.n>bn){sfx('bounce');burst(bul.x,bul.y,['#dfe6ee'],3,20,60);trail.push({x:bul.x,y:bul.y})}
        if(bul.d>=bul.D&&!res){res='end';break}
      }
      if(res==='hit'){bounces+=bul.n;bul=null;myDone()}
      else if(res==='end'){tp={x:bul.x,y:bul.y};bounces+=bul.n;missCnt++;bul=null;st='aim';msg='Не дотянул: +1';msgT=1.2;takeTap()}
      else if(takeTap())stopBullet();
    }else takeTap();
    /* боты и конец лунки считает хост (или одиночная игра) */
    if(mini.isHost()){
      for(const r of mini.roster)if(r.bot&&!r.left){const d=doneAt[r.i];if(d&&holeT>=d.t&&sc(r)[hole]==null){setScore(r.i,hole,d.s);mini.send('hole',{h:hole,i:r.i,s:d.s})}}
      if(holeT>HOLE_T)for(const r of mini.roster)if(!r.left&&sc(r)[hole]==null){const s=CAP;setScore(r.i,hole,s);mini.send('hole',{h:hole,i:r.i,s})}
      if(nextT<0&&allDone())nextT=1.3;
      if(nextT>=0){nextT-=dt;if(nextT<=0){nextT=-1;mini.send('next',{h:hole+1,sc:mini.roster.map(r=>sc(r))});advance()}}
    }
  },
  draw(state){
    const TH=THEMES[L?L.theme:0];g.fillStyle=TH.bg;g.fillRect(0,0,W,H+HUD);
    hudBar();
    if(state==='menu'||!L){return}
    g.save();g.translate(0,HUD);
    for(let r=0;r<16;r++)for(let c=0;c<12;c++){g.fillStyle=(r+c)&1?TH.a:TH.b;g.fillRect(c*TS,r*TS,TS,TS)}
    /* кусты по краю */
    for(let r=0;r<16;r++)for(let c=0;c<12;c++)if(r===0||c===0||r===15||c===11){
      const x=c*TS,y=r*TS;rr(x+1,y+1,TS-2,TS-2,11,TH.bush,TH.bs,3);circ(x+13,y+13,5,'#9bd47a');circ(x+27,y+27,4,'#58a043')}
    for(const w of L.walls){
      rr(w.x+3,w.y+5,w.w,w.h,7,'rgba(0,0,0,.16)');
      rr(w.x,w.y,w.w,w.h,7,'#c9ced6','#59636e',3);
      g.strokeStyle='rgba(89,99,110,.45)';g.lineWidth=2;
      for(let x=w.x+20;x<w.x+w.w-6;x+=20){g.beginPath();g.moveTo(x,w.y+4);g.lineTo(x,w.y+w.h-4);g.stroke()}
    }
    for(const q of L.segs){
      g.lineCap='round';g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=12;g.beginPath();g.moveTo(q.x1+3,q.y1+5);g.lineTo(q.x2+3,q.y2+5);g.stroke();
      g.strokeStyle='#59636e';g.lineWidth=12;g.beginPath();g.moveTo(q.x1,q.y1);g.lineTo(q.x2,q.y2);g.stroke();
      g.strokeStyle='#c9ced6';g.lineWidth=7;g.beginPath();g.moveTo(q.x1,q.y1);g.lineTo(q.x2,q.y2);g.stroke();
    }
    for(const c of L.circ){
      circ(c.x+3,c.y+5,c.r,'rgba(0,0,0,.16)');circ(c.x,c.y,c.r,'#f2b84b','#8a5a14',3);circ(c.x,c.y,c.r*.55,'#ffe08a');circ(c.x-c.r*.25,c.y-c.r*.25,c.r*.18,'#fff');
    }
    for(const p of L.portals){
      g.strokeStyle='rgba(155,120,255,.35)';g.lineWidth=2;g.setLineDash([3,6]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.stroke();g.setLineDash([]);
      for(let e=0;e<2;e++){
        const x=p[e*2],y=p[e*2+1],col=e?'#ff9a3c':'#6aa8ff';
        circ(x,y,15,col,'#2b3a2f',3);
        g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(x,y,9,gt*4+e*3,gt*4+e*3+4.2);g.stroke();
        g.beginPath();g.arc(x,y,4,-gt*5,-gt*5+3.5);g.stroke();
      }
    }
    /* мишень */
    {const T=L.T,p=1+Math.sin(gt*4)*.05;
      circ(T.x,T.y,TR*1.25*p,'#fff','#a8372f',4);circ(T.x,T.y,TR*.78*p,'#e9645a');circ(T.x,T.y,TR*.35,'#fff','#a8372f',2)}
    /* след пули */
    if(bul&&trail.length){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.setLineDash([5,5]);g.beginPath();for(let k=0;k<trail.length;k++){const q=trail[k];(k===0||q.br)?g.moveTo(q.x,q.y):g.lineTo(q.x,q.y)}g.lineTo(bul.x,bul.y);g.stroke();g.setLineDash([])}
    /* танк-туррель */
    const pal=mini.player.pal;
    const ta=st==='fly'&&bul?shotAng:(st==='aim'||st==='power'?aim:shotAng);
    drawTank(tp.x,tp.y,ta,pal,{});
    if(st==='aim'||st==='power'){
      const a=st==='power'?shotAng:aim;
      g.save();g.translate(tp.x,tp.y);g.rotate(a);
      g.strokeStyle='#ffd23f';g.lineWidth=4;g.lineCap='round';g.setLineDash([10,7]);g.beginPath();g.moveTo(34,0);g.lineTo(96,0);g.stroke();g.setLineDash([]);
      g.fillStyle='#ffd23f';g.strokeStyle='#2b3a2f';g.lineWidth=2;g.beginPath();g.moveTo(112,0);g.lineTo(94,-9);g.lineTo(94,9);g.closePath();g.fill();g.stroke();
      g.restore();
    }
    if(st==='power'){
      g.lineWidth=7;g.lineCap='round';g.strokeStyle='rgba(43,58,47,.35)';g.beginPath();g.arc(tp.x,tp.y,40,0,7);g.stroke();
      g.strokeStyle=pw<.5?'#7be07b':pw<.8?'#ffd23f':'#ff5d5d';g.beginPath();g.arc(tp.x,tp.y,40,-Math.PI/2,-Math.PI/2+Math.PI*2*pw);g.stroke();
    }
    if(bul){g.save();g.translate(bul.x,bul.y);g.rotate(Math.atan2(bul.dy,bul.dx));twBullet(bul,pal.l,pal.d);g.restore()}
    drawParts();
    /* соперники: строчки с результатами */
    g.font='800 11px '+FONT;g.textAlign='right';g.textBaseline='middle';
    mini.roster.forEach((r,i)=>{const y=52+i*14,v=sc(r)[hole],t=total(r);
      g.fillStyle=r.mine?'#ffd23f':TH.txt;g.fillText((r.mine?'Ты':r.name)+': '+(v!=null?'✓ ':'')+t,W-48,y)});
    g.restore();
    /* верхняя панель */
    g.fillStyle='#2b3a2f';g.font='800 15px '+FONT;g.textAlign='left';g.textBaseline='middle';
    g.fillText('Лунка '+(hole+1)+' из '+HN,14,16);
    g.textAlign='right';g.fillText('Рикошетов: '+(bounces+(bul?bul.n:0)+TAP_COST*tapCnt+missCnt),W-14,16);
    g.font='800 12px '+FONT;g.textAlign='left';g.fillStyle='rgba(43,58,47,.75)';
    g.fillText('Пар: '+L.par+'  ·  всего: '+total(mini.player),14,38);
    if(st==='power'){const x0=W/2-10,w=150;rr(x0,30,w,14,6,'#d6c8a0','#8a7340',2);rr(x0,30,Math.max(6,w*pw),14,6,pw<.5?'#7be07b':pw<.8?'#ffd23f':'#ff5d5d','#2b3a2f',2)}
    else{g.textAlign='right';g.fillText(st==='aim'?'Тык: остановить прицел':st==='fly'?'Тык: остановить пулю (+'+TAP_COST+')':st==='done'?'Ждём остальных…':'',W-14,38)}
    if(msgT>0)bigText(msg,W/2,HUD+H/2,msg.length>16?22:30);
  }
};
