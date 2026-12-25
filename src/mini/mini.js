/* Общий каркас мини-игр (xmas, invaders, ice, jet, golf): холст, ввод одной кнопкой, меню, онлайн-комната, боты, результат.
   Игра задаёт объект GAME (см. конец файла каждой игры) и вызывает mini.run(). Собирает src/minigen.py. */
const W=window.MINI_W||480,H=window.MINI_H||640,HUD=54;
const cv=document.getElementById('c'),g=cv.getContext('2d'),menu=document.getElementById('menu'),stage=document.getElementById('stage'),resEl=document.getElementById('res');
const FONT='"Nunito","Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>{let d=a-b;return Math.atan2(Math.sin(d),Math.cos(d))};
function rngOf(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function fit(){const k=Math.min((stage.clientWidth-12)/W,(stage.clientHeight-12)/(H+HUD));if(k>0){cv.style.width=Math.floor(W*k)+'px';cv.style.height=Math.floor((H+HUD)*k)+'px'}}
addEventListener('resize',fit);
function rr(x,y,w,h,r,fill,stroke,lw=2){
  g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
}
function circ(x,y,r,fill,stroke,lw=2){
  g.beginPath();g.arc(x,y,r,0,7);
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
}
function bigText(txt,x,y,size=34,fill='#ffd23f',al='center'){
  g.font='800 '+size+'px '+FONT;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=size/4.2;g.strokeStyle='#2b3a2f';g.strokeText(txt,x,y);
  g.fillStyle=fill;g.fillText(txt,x,y);
}
function heart(x,y,on,col,s=1){
  g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(0,5);g.bezierCurveTo(-13,-3,-7,-12,0,-5);g.bezierCurveTo(7,-12,13,-3,0,5);g.closePath();
  g.fillStyle=on?col:'#d6c8a0';g.fill();g.strokeStyle=on?'#2b3a2f':'#b79b5c';g.lineWidth=2;g.stroke();g.restore();
}
function hudBar(){g.fillStyle='#f6e9c2';g.fillRect(0,0,W,HUD);g.fillStyle='#b79b5c';g.fillRect(0,HUD-4,W,4)}
function starPath(cx,cy,r1,r2,n,rot=0){g.beginPath();for(let i=0;i<n*2;i++){const r=i%2?r2:r1,a=rot+i*Math.PI/n-Math.PI/2;i?g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r):g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.closePath()}

/* ---------- звук ---------- */
let AC=null,master=null,soundOn=true;
try{soundOn=localStorage.getItem('tanksnd')!=='0'}catch(e){}
function audioInit(){
  if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.5;master.connect(AC.destination)}catch(e){AC=null}
}
function tone(f0,f1,dur,type,v,t0=0){
  const t=AC.currentTime+t0,o=AC.createOscillator(),g2=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g2.gain.setValueAtTime(v,t);g2.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g2);g2.connect(master);o.start(t);o.stop(t+dur+.02);
}
function noise(dur,v,fc,t0=0){
  const t=AC.currentTime+t0,n=Math.floor(AC.sampleRate*dur),buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  const s=AC.createBufferSource();s.buffer=buf;
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=fc;
  const g2=AC.createGain();g2.gain.value=v;
  s.connect(f);f.connect(g2);g2.connect(master);s.start(t);
}
const sfxLast={};
function sfx(name){
  if(!AC||!soundOn)return;
  const now=AC.currentTime;
  if(sfxLast[name]&&now-sfxLast[name]<.05)return;
  sfxLast[name]=now;
  switch(name){
    case 'shot':tone(520,200,.1,'square',.07);break;
    case 'bounce':tone(500,260,.07,'square',.07);break;
    case 'boom':noise(.4,.35,900);tone(120,40,.35,'sine',.28);break;
    case 'hit':tone(200,90,.18,'sawtooth',.12);break;
    case 'bonus':[660,880,1175].forEach((f,i)=>tone(f,f,.1,'triangle',.13,i*.06));break;
    case 'gift':[880,1175,1568].forEach((f,i)=>tone(f,f,.09,'triangle',.12,i*.05));break;
    case 'tick':tone(1000,1000,.05,'square',.07);break;
    case 'jet':tone(180,260,.06,'sawtooth',.03);break;
    case 'splash':noise(.3,.25,700);tone(300,90,.25,'sine',.15);break;
    case 'laser':tone(900,300,.3,'sawtooth',.08);break;
    case 'win':[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,.22,'triangle',.18,i*.12));break;
    case 'lose':[392,330,262,196].forEach((f,i)=>tone(f,f,.28,'triangle',.18,i*.16));break;
  }
}

/* ---------- ввод: одна кнопка ---------- */
const KEYS=['Space','Enter','KeyW','ArrowUp'];
const down=new Set(),ptrs=new Set();
let tapQ=0;
addEventListener('keydown',e=>{
  if(e.code==='Escape')parent.postMessage('home','*');
  if(KEYS.includes(e.code)){if(mini.state==='play')e.preventDefault();if(!down.has(e.code))tapQ++}
  down.add(e.code);audioInit();
});
addEventListener('keyup',e=>down.delete(e.code));
addEventListener('blur',()=>{down.clear();ptrs.clear()});
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.btn,.chip'))return;ptrs.add(e.pointerId);tapQ++;audioInit()});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>ptrs.delete(e.pointerId));
stage.addEventListener('contextmenu',e=>e.preventDefault());
const holdNow=()=>ptrs.size>0||KEYS.some(k=>down.has(k));
const takeTap=()=>{const n=tapQ;tapQ=0;return n};

/* ---------- частицы и взрывы (формат twBoom из game_head.js) ---------- */
let parts=[],shake=0;
function burst(x,y,cols,n,v0=40,v1=170){for(let i=0;i<n;i++){const a=Math.random()*7,v=v0+Math.random()*(v1-v0),l=.25+Math.random()*.4;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2+Math.random()*4,life:l,max:l,col:cols[i%cols.length],grow:0})}}
function stepParts(dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt;if(p.life<=0)parts.splice(i,1)}shake=Math.max(0,shake-dt*30)}
function drawParts(){for(const p of parts){const k=Math.max(0,p.life/p.max);g.globalAlpha=Math.min(1,k*1.6);circ(p.x,p.y,p.r*(.4+.6*k)+(1-k)*(p.grow||0)*12,p.col)}g.globalAlpha=1}
/* взрыв танка игрока r: свой взрыв из магазина, у других людей — тот, что пришёл по сети */
function blast(x,y,r,big,only){
  const cols=r&&r.pal?[r.pal.b,r.pal.l,'#ffd23f','#ff7a2e','#fff3c4']:['#ffb02e','#ff7a2e','#fff3c4','#ffd23f'];
  let done=false;
  try{if(r&&r.mine)done=twBoom(x,y,1,1,null);else if(r&&r.tw&&r.tw.bx)done=twBoom(x,y,1,1,r.tw)}catch(e){}
  if(only&&!done)return;
  if(!done){burst(x,y,cols,big?44:22,60,big?300:200);parts.push({x,y,vx:0,vy:0,r:big?26:14,life:.3,max:.3,col:'#fff7c2',grow:2})}
  shake=Math.max(shake,big?10:5);sfx('boom');
}

/* ---------- танки ---------- */
const BASE=[
  {b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'},{b:'#e9645a',d:'#a8372f',l:'#f8a79d',tr:'#3d4650'},
  {b:'#5fbf5a',d:'#357d31',l:'#b4e8ae',tr:'#34463a'},{b:'#f3c33a',d:'#a8761a',l:'#ffe9a8',tr:'#4a4230'},
  {b:'#a07ae0',d:'#6a45a8',l:'#d3bdf6',tr:'#413a50'},{b:'#f08a3a',d:'#a8530f',l:'#fcc796',tr:'#4a3d30'},
  {b:'#3fb5a8',d:'#1f7d73',l:'#9be3da',tr:'#2f4442'},{b:'#e87fb0',d:'#a8467a',l:'#f8b9d6',tr:'#4a3442'}];
const BOT_NAMES=['Тоша','Рокет','Барни','Ёжик','Лиса','Макс','Грей','Бублик'];
function rainbow(p){const h=Math.round(performance.now()/15)%360;return Object.assign({},p,{b:'hsl('+h+',78%,62%)',d:'hsl('+h+',62%,36%)',l:'hsl('+h+',90%,84%)'})}
function palOf(r){
  const NR=BASE.filter((c,k)=>k!==1),base=NR[r.i%NR.length]; /* красного нет: он у врагов */
  if(r.mine)return twSkin(base);
  const s=r.tw;if(s&&s.p)return s.rb?rainbow(Object.assign({},base,s.p)):Object.assign({},base,s.p);
  return base;
}
function drawTank(x,y,a,pal,o={}){
  const sc=o.s||1,tread=o.tread||0,rec=(o.rec||0)*4;
  g.save();g.translate(x,y);if(sc!==1)g.scale(sc,sc);
  g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(3,5,22,18,a,0,7);g.fill();
  g.globalAlpha=o.alpha===undefined?1:o.alpha;
  g.rotate(a);
  for(const sy of[-18,9]){
    rr(-20,sy,40,9,4,pal.tr,'#22282e');
    g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1.6;g.beginPath();
    const off=((tread%8)+8)%8;
    for(let k=0;k<6;k++){const xx=-20+((k*8+off)%40);g.moveTo(xx,sy+1.5);g.lineTo(xx,sy+7.5)}
    g.stroke();
  }
  rr(-17,-11,34,22,6,pal.b,pal.d,2.5);
  rr(-13,-8,26,5,2.5,'rgba(255,255,255,.3)');
  rr(2-rec,-3.5,25,7,2.5,pal.b,pal.d,2.5);
  rr(22-rec,-4.5,5,9,2,pal.d);
  circ(-2,0,10,pal.b,pal.d,2.5);circ(-2,0,5,pal.l,pal.d,1.5);
  g.restore();g.globalAlpha=1;
}
/* пуля игрока r (форма и след из магазина); вызывать внутри g.translate(x,y)+rotate */
function drawBullet(b,r,pal){
  b.o=r;
  twBullet(b,pal.l,pal.d);
}

/* ---------- онлайн и меню ---------- */
const N=window.TWNETX||(window.TWON&&window.parent&&parent.TWNET?parent.TWNET:null);
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const mini={
  state:'menu',net:false,my:0,roster:[],player:null,bl:1,opt:{},G:null,seed:1,
  isHost(){return!this.net||this.hostId===N.me()},
  send(e,p){if(this.net)try{N.send(e,p||{})}catch(x){}},
  me(){return this.roster[this.my]},
  nameOf(i){const r=this.roster[i];return r?r.name:''},
  /* итог матча: w=1 победа; k число побед над соперниками (даёт монеты) */
  finish(win,text,kills){
    if(this.state!=='play')return;
    this.state='over';
    resEl.hidden=false;resEl.style.color=win?'#2b6aa6':'#a8372f';resEl.textContent=text;
    sfx(win?'win':'lose');
    try{parent.postMessage({tw:'res',w:win?1:0,k:kills|0},'*')}catch(e){}
    const wait=this.G.overDelay||1800;
    setTimeout(()=>{if(this.state==='over'){this.state='menu';menu.hidden=false;this.lobby();if(this.G.onMenu)this.G.onMenu()}},wait);
  },
  start(cfg){
    const ids=cfg.ids||[];
    this.net=!!cfg.net;this.bl=cfg.bl;this.opt=cfg.opt||{};this.seed=cfg.seed;this.hostId=ids[0]||'';
    const R=[];
    if(this.net){
      const P=N.players();
      ids.forEach(id=>{const p=P.find(q=>q.id===id);R.push({i:R.length,id,name:p?p.name:'Игрок',human:true,bot:false,mine:id===N.me(),tw:p&&p.skin&&p.skin.p!==undefined?p.skin:null,alive:true})});
      this.my=R.findIndex(r=>r.mine);
    }else{
      const nm=N&&N.name&&N.name();
      R.push({i:0,id:'me',name:nm||'Ты',human:true,bot:false,mine:true,tw:null,alive:true});this.my=0;
    }
    for(let k=0;k<(cfg.nb|0);k++)R.push({i:R.length,id:'bot'+k,name:BOT_NAMES[k%BOT_NAMES.length],human:false,bot:true,mine:false,tw:null,alive:true,bl:cfg.bl});
    R.forEach(r=>{r.pal=null});
    this.roster=R;this.player=R[this.my];
    window.player=this.player;
    this.state='play';menu.hidden=true;resEl.hidden=true;parts.length=0;shake=0;tapQ=0;
    for(const r of R)r.pal=palOf(r);
    this.G.start(this);
  },
  /* ---- меню ---- */
  lobby(){
    if(this.state==='play')return;
    const G=this.G,goB=document.getElementById('go'),stEl=document.getElementById('st'),botsEl=document.getElementById('bots'),hLoc=document.getElementById('hLoc');
    const room=N&&N.active(G.key);
    stEl.hidden=!room;
    if(!room){botsEl.hidden=!!G.noBots;goB.disabled=false;goB.textContent=G.playLabel||'Играть с ботами';if(hLoc)hLoc.hidden=false;this.optsVis(true);return}
    if(hLoc)hLoc.hidden=true;
    const Pl=N.players(),host=N.host();
    botsEl.hidden=!host||!!G.noBots;this.optsVis(host);
    stEl.innerHTML='Комната <b>'+esc(N.code())+'</b>. В комнате: '+Pl.map(p=>esc(p.name)).join(', ')+(Pl.length<2?'<br>Ждём второго игрока: позови друга или дай ему код.':'')+(G.noBots?'':'<br>Свободные места займут боты.');
    goB.disabled=!host||Pl.length<2;
    goB.textContent=!host?'Ждём, пока хост начнёт':Pl.length<2?'Ждём соперника':(resEl.hidden?'Начать матч':'Реванш');
  },
  optsVis(on){document.querySelectorAll('#menu [data-opts]').forEach(e=>e.hidden=!on)},
  go(){
    const G=this.G;resEl.hidden=true;audioInit();
    if(N&&N.active(G.key)){
      if(!N.host()||N.players().length<2)return;
      const ids=N.players().map(p=>p.id).slice(0,G.maxP),nb=Math.max(0,(G.fill||ids.length)-ids.length);
      const cfg={ids,nb,bl:this.bl,opt:this.opt,seed:(Math.random()*1e9)|0,net:true};
      N.send('go',cfg);this.start(cfg);
    }else this.start({net:false,nb:G.nbLocal?G.nbLocal(this.opt):3,bl:this.bl,opt:this.opt,seed:(Math.random()*1e9)|0});
  },
  run(){
    const G=this.G=GAME;
    const botsEl=document.getElementById('bots');
    botsEl.querySelectorAll('[data-bl]').forEach(b=>b.addEventListener('click',()=>{botsEl.querySelectorAll('[data-bl]').forEach(x=>x.classList.toggle('on',x===b));this.bl=+b.dataset.bl}));
    document.querySelectorAll('#menu [data-opt]').forEach(b=>b.addEventListener('click',()=>{
      document.querySelectorAll('#menu [data-opt="'+b.dataset.opt+'"]').forEach(x=>x.classList.toggle('on',x===b));
      this.opt[b.dataset.opt]=b.dataset.v;
      if(G.onOpt)G.onOpt(this.opt);
    }));
    document.querySelectorAll('#menu [data-opt].on').forEach(b=>{this.opt[b.dataset.opt]=b.dataset.v});
    document.querySelectorAll('#menu [data-range]').forEach(r=>{
      const set=()=>{this.opt[r.dataset.range]=r.value;const v=r.nextElementSibling;if(v&&v.classList.contains('rv'))v.textContent=r.value+'%';if(G.onOpt)G.onOpt(this.opt)};
      r.addEventListener('input',set);set()});
    document.getElementById('go').addEventListener('click',()=>this.go());
    const H2={
      players:()=>{this.lobby();if(this.net&&this.state==='play'){
        const P=N.players();
        for(const r of this.roster)if(r.human&&r.alive!==false&&!P.some(p=>p.id===r.id)){r.left=true;if(G.onLeave)G.onLeave(r)}
        if(!P.some(p=>p.id===this.hostId)&&G.noHostEnd!==true){this.finish(false,'Хост вышел из комнаты')}
      }},
      go:cfg=>{if(this.state!=='play'){this.start(Object.assign({},cfg,{net:true}))}},
      fin:m=>{if(this.net&&this.state==='play'&&G.onFin)G.onFin(m)}
    };
    Object.assign(H2,G.net||{});
    if(N)N.bind(H2);
    setInterval(()=>this.lobby(),1000);this.lobby();
    if(typeof twSkin==='undefined')window.twSkin=p=>p;
    let last=0,snapT=0;
    this.tick=dt=>{
      if(this.state!=='menu'||G.menuAnim){
        G.update(dt,this.state);
        if(this.net&&this.state==='play'&&this.isHost()&&G.snap){snapT-=dt;if(snapT<=0){snapT=1/15;this.send('snap',G.snap())}}
      }
    };
    const loop=ts=>{
      const dt=Math.min(.033,(ts-last)/1000||0);last=ts;
      this.tick(dt);
      g.setTransform(2,0,0,2,0,0);
      if(shake>0){g.save();g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)}
      G.draw(this.state);
      if(shake>0)g.restore();
      requestAnimationFrame(loop);
    };
    fit();requestAnimationFrame(loop);
  }
};
