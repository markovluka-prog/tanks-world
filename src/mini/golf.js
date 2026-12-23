/* Рикошет-гольф: прицел крутится — тык; сила качается — тык; пуля летит и отскакивает.
   Тык во время полёта останавливает пулю (стоит TAP_COST рикошетов), следующий выстрел с этого места. */
const TAP_COST=2;              /* цена остановки пули тыком (в рикошетах) */
const BX0=40,BY0=40,BX1=W-40,BY1=H-40,BR=4,SPD=560,TR=17,DMAX=1900,DMIN=260,CAP=14,HOLE_T=75;
const TS=40;
function genLevel(seed,h){
  const rnd=rngOf((seed*131+h*7919+17)>>>0);
  let best=null;
  for(let att=0;att<120;att++){
    const L={walls:[],S:null,T:null,par:0};
    L.S={x:76+rnd()*(W-152),y:76+rnd()*(H-152)};
    do{L.T={x:64+rnd()*(W-128),y:64+rnd()*(H-128)}}while(Math.hypot(L.T.x-L.S.x,L.T.y-L.S.y)<230);
    const n=Math.min(2+h+(rnd()*3|0),9);
    for(let k=0;k<n*4&&L.walls.length<n;k++){
      const w=36+rnd()*(50+Math.min(h,6)*12),hh=36+rnd()*(50+Math.min(h,6)*12);
      const x=48+rnd()*(W-96-w),y=48+rnd()*(H-96-hh),o={x,y,w,h:hh};
      const near=(p,m)=>p.x>x-m&&p.x<x+w+m&&p.y>y-m&&p.y<y+hh+m;
      if(near(L.S,44)||near(L.T,44))continue;
      if(L.walls.some(q=>x<q.x+q.w+34&&x+w>q.x-34&&y<q.y+q.h+34&&y+hh>q.y-34))continue;
      L.walls.push(o);
    }
    const sol=solve(L,rnd);
    if(!sol)continue;
    L.par=sol.b;best=L;
    if(sol.b>=Math.min(1+(h>>1),4)&&sol.b<=7)return L;
  }
  if(best)return best;
  return{walls:[],S:{x:W/2,y:H-100},T:{x:W/2,y:120},par:0};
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
  if(hit){b.n++;b.bounced=true}
  return null;
}
function simShot(L,x,y,a,pw){
  const b={x,y,dx:Math.cos(a),dy:Math.sin(a),d:0,n:0},D=DMIN+(DMAX-DMIN)*pw;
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
  bul={x:tp.x,y:tp.y,dx:Math.cos(aim),dy:Math.sin(aim),d:0,n:0,D:d,twn:0};trail=[{x:tp.x,y:tp.y}];st='fly';sfx('shot');takeTap();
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
        const bn=bul.n;res=stepB(L,bul,s);bul.twn++;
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
    g.fillStyle='#a9d27f';g.fillRect(0,0,W,H+HUD);
    hudBar();
    if(state==='menu'||!L){return}
    g.save();g.translate(0,HUD);
    for(let r=0;r<16;r++)for(let c=0;c<12;c++){g.fillStyle=(r+c)&1?'#cfe3a4':'#c6dc9a';g.fillRect(c*TS,r*TS,TS,TS)}
    /* кусты по краю */
    for(let r=0;r<16;r++)for(let c=0;c<12;c++)if(r===0||c===0||r===15||c===11){
      const x=c*TS,y=r*TS;rr(x+1,y+1,TS-2,TS-2,11,'#6fb853','#3f7d34',3);circ(x+13,y+13,5,'#9bd47a');circ(x+27,y+27,4,'#58a043')}
    for(const w of L.walls){
      rr(w.x+3,w.y+5,w.w,w.h,7,'rgba(0,0,0,.16)');
      rr(w.x,w.y,w.w,w.h,7,'#c9ced6','#59636e',3);
      g.strokeStyle='rgba(89,99,110,.45)';g.lineWidth=2;
      for(let x=w.x+20;x<w.x+w.w-6;x+=20){g.beginPath();g.moveTo(x,w.y+4);g.lineTo(x,w.y+w.h-4);g.stroke()}
    }
    /* мишень */
    {const T=L.T,p=1+Math.sin(gt*4)*.05;
      circ(T.x,T.y,TR*1.25*p,'#fff','#a8372f',4);circ(T.x,T.y,TR*.78*p,'#e9645a');circ(T.x,T.y,TR*.35,'#fff','#a8372f',2)}
    /* след пули */
    if(bul&&trail.length){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.setLineDash([5,5]);g.beginPath();g.moveTo(trail[0].x,trail[0].y);for(const q of trail)g.lineTo(q.x,q.y);g.lineTo(bul.x,bul.y);g.stroke();g.setLineDash([])}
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
    mini.roster.forEach((r,i)=>{if(r.mine)return;const y=52+i*14,v=sc(r)[hole],t=total(r);
      g.fillStyle='rgba(43,58,47,.8)';g.fillText(r.name+': '+(v!=null?'✓ ':'')+t,W-48,y)});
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
