/* Онлайн внутри игры (кладётся в конец <body>, работает, только если меню подставило TWON).
   Игра крутится у каждого игрока. Каждый сам считает свой танк и свои пули и 10 раз в секунду рассылает
   их координаты. Хост (первый в комнате) вдобавок главный по ботам и общему состоянию: здоровье, счёт,
   бонусы, ящики, конец матча — всё это он рассылает снимками, а остальные поправляют по ним свой расчёт.
   Люди занимают танки ботов, свободные места остаются ботами. */
(function(){
  if(!window.TWON||!parent.TWNET)return;
  var N=parent.TWNET,G=TWON.g,VARS=window.TWV||[],CONSTS=window.TWC||[];
  var BOTN=['Миша','Катя','Дима','Лиза','Артём','Соня','Гоша','Ваня','Маша','Петя','Саша','Оля','Вова','Нина','Лёша','Таня'];
  /* свой «тип» в игре, который выбирает каждый сам (остальное выбирает хост) */
  var TYPES={ctf:{v:'selCls',sel:'[data-cls]',ap:function(t,v){var c=CLASSES[v];if(c){t.cls=c;t.maxhp=t.hp=c.hp}}},dodge:{v:'selStart',sel:'[data-start]',ap:function(){}}};
  var TY=TYPES[G];
  /* командные игры: гость выбирает команду в комнате (0 синие, 1 красные), хост учитывает при раздаче танков; сам хост играет за синих */
  var TEAMG={ctf:1,king:1,escort:1,points:1,barrelball:1};
  var get=function(n){try{return(0,eval)(n)}catch(e){return undefined}};
  var SET={};
  var set=function(n,v){try{(SET[n]||(SET[n]=new Function('v',n+'=v')))(v)}catch(e){}};
  window.TWNH={};
  var me=N.me(),wasHost=N.host(),snapT=0,inT=0,lastH=null,PEER={},wpSeq=0,sent={},fullT=0,started=false,lastState='menu',ended=false,lastIds='',cStarted=false;
  var STARTF=typeof startMatch==='function'?'startMatch':'start';

  /* ---------- кодирование состояния ---------- */
  var TK=new Map();
  function enc(v,d,top){
    if(v===null||v===undefined)return v===null?null:undefined;
    var ty=typeof v;
    if(ty==='function'||ty==='symbol')return undefined;
    if(ty==='number')return isFinite(v)?Math.round(v*100)/100:(v!==v?0:{$n:v>0?1:-1});
    if(ty!=='object')return v;
    if(!top&&TK.has(v))return{$t:TK.get(v)};
    if(d>7||v instanceof Map||v instanceof Set||ArrayBuffer.isView(v)||v.nodeType||(window.CanvasGradient&&v instanceof CanvasGradient))return undefined;
    if(Array.isArray(v)){var a=new Array(v.length);for(var i=0;i<v.length;i++){var r=enc(v[i],d+1);a[i]=r===undefined?null:r}return a}
    var o={};
    for(var k in v){if(k==='_tx'||k==='_ty'||k==='_ta')continue;var q=enc(v[k],d+1);if(q!==undefined)o[k]=q}
    return o;
  }
  function dec(v){
    if(v===null||typeof v!=='object')return v;
    if(Array.isArray(v))return v.map(dec);
    if(v.$t!==undefined){var T=get('tanks');return T?T[v.$t]:null}
    if(v['tw$']&&window.twRel)return twRel(v.k,dec(v.v),dec(v.a),dec(v.o));
    if(v.$n!==undefined)return v.$n*Infinity;
    var o={};for(var k in v)o[k]=dec(v[k]);return o;
  }
  var SKIP=/^(TWSKIN|TWP|player|AC|master|soundOn|mTimer|mStep|last|touchHold|touchT|keyThrow|decor|parts|lastSnd|seenPos|stats|cam|keyThrow|bullets|balls|knives|lastCount|hintT|sel[A-Z]\w*|botLv|S|VW)$/;
  function snapshot(full){
    var T=get('tanks')||[];TK=new Map();T.forEach(function(t,i){TK.set(t,i)});
    var out={},n=0;
    VARS.concat(CONSTS).forEach(function(k){
      if(SKIP.test(k))return;
      var v=get(k),e=k==='tanks'?(v||[]).map(function(t){return enc(t,0,true)}):enc(v,0,true);
      if(e===undefined)return;
      var s=JSON.stringify(e);
      if(!full&&sent[k]===s)return;
      sent[k]=s;out[k]=e;n++;
    });
    return n?out:null;
  }

  /* ---------- свои координаты и пули ---------- */
  var SHOTS=['bullets','balls','knives'],MOVE=['x','y','a','ta','vx','vy','dir','tread'];
  var OWN=MOVE.concat(['prev','cd','ammo','ammoT','recoil','lastPress','holdT','minedThis','rolling','mv','fwd','sneak']);   /* это у своего танка снимок хоста не трогает */
  var outQ=[],goneQ=[],LIVE={},uid=0,seenId={},myWp=null;
  function gap(){var n=N.players().length;return n<=2?48:n<=4?64:88}
  var r2=function(v){return Math.round(v*100)/100};
  function resetNet(){outQ=[];goneQ=[];LIVE={};seenId={};PEER={};myWp=null;cache={}}
  /* пуля «моя»: гость отвечает за выстрелы своего танка, хост — за свои, ботов и турелей */
  function mine(b){
    var o=b.o;
    if(N.host())return!(o&&o.net&&fresh(o.net.id));
    return!!o&&o===get('player');
  }
  function fresh(id){var p=PEER[id];return!!p&&performance.now()-p.at<1000}
  /* после шага игры: новые свои пули — в очередь на отправку, чужие местные выстрелы убираем (придут по сети) */
  function sortShots(){
    var T=get('tanks')||[];
    SHOTS.forEach(function(n){
      var a=get(n);if(!Array.isArray(a))return;
      for(var i=a.length-1;i>=0;i--){
        var b=a[i];if(b._id)continue;
        if(!mine(b)){a.splice(i,1);continue}
        b._id=me+':'+(++uid);
        TK=new Map();T.forEach(function(t,k){TK.set(t,k)});
        outQ.push({n:n,id:b._id,b:enc(b,0,true),o:T.indexOf(b.o),at:performance.now()});
        LIVE[b._id]=b;
      }
    });
    var alive=new Set();
    SHOTS.forEach(function(n){var a=get(n);if(Array.isArray(a))a.forEach(function(b){if(b._id)alive.add(b)})});
    Object.keys(LIVE).forEach(function(id){
      var b=LIVE[id];if(alive.has(b))return;
      delete LIVE[id];
      goneQ.push({id:id,x:r2(b.x),y:r2(b.y),e:b.life===undefined||b.life>.03?1:0});
    });
  }
  function takeGone(){var q=goneQ;goneQ=[];return q}
  function fx(x,y,big){
    try{if(typeof explode==='function')explode(x,y,!!big);else if(typeof boom==='function')boom(x,y,{b:'#ffb02e',d:'#ff7a2e',l:'#fff3c4'})}catch(e){}
  }
  function addGone(list){
    (list||[]).forEach(function(s){
      SHOTS.forEach(function(n){
        var a=get(n);if(!Array.isArray(a))return;
        for(var i=a.length-1;i>=0;i--)if(a[i]._id===s.id){a.splice(i,1);if(s.e)fx(s.x,s.y,false)}
      });
    });
  }
  function takeShots(){
    var now=performance.now(),q=outQ.map(function(s){var b=Object.assign({},s.b);delete b.o;return{n:s.n,id:s.id,b:b,o:s.o,age:r2((now-s.at)/1000)}});
    outQ=[];return q;
  }
  function addShots(list){
    var T=get('tanks')||[];
    (list||[]).forEach(function(s){
      if(seenId[s.id]||SHOTS.indexOf(s.n)<0)return;seenId[s.id]=1;
      var a=get(s.n);if(!Array.isArray(a))return;
      var b=dec(s.b),age=Math.min(.25,s.age||0);
      b.o=T[s.o]||null;b._id=s.id;
      b.x+=b.vx*age;b.y+=b.vy*age;
      a.push(b);
    });
  }
  /* плавно ведём чужой танк туда, где он сейчас должен быть по последним присланным координатам */
  function follow(t,dt){
    if(t._tx===undefined)return;
    var age=Math.min(.2,(performance.now()-t._at)/1000),k=1-Math.exp(-20*dt);
    var x=t._tx+(t._vx||0)*age,y=t._ty+(t._vy||0)*age;
    if(Math.hypot(x-t._x,y-t._y)>110){t._x=x;t._y=y}
    t._x+=(x-t._x)*k;t._y+=(y-t._y)*k;t.x=t._x;t.y=t._y;
    if(typeof t._ta==='number'){t._a+=wrapA(t._a,t._ta)*k;t.a=t._a}
    if(typeof t._tta==='number'){t._aa+=wrapA(t._aa,t._tta)*k;t.ta=t._aa}
  }
  function target(t,s){
    if(t._tx===undefined){t._x=s.x;t._y=s.y;t._a=s.a;t._aa=s.ta}
    t._tx=s.x;t._ty=s.y;t._ta=s.a;t._tta=s.ta;t._vx=s.vx;t._vy=s.vy;t._at=performance.now();
  }
  function sendMine(){
    var pl=get('player'),now=performance.now(),h=!!holdNow();
    if(!pl||!(pl.net&&pl.net.id===me))return;
    if(h===lastH&&now-inT<gap())return;
    lastH=h;inT=now;
    var p={};MOVE.forEach(function(k){if(typeof pl[k]==='number')p[k]=r2(pl[k])});
    if(typeof pl.sneak==='boolean')p.sneak=pl.sneak?1:0;   /* «красться» нужно хосту: по нему охрана замечает танк */
    N.send('in',{id:me,h:h,p:p,w:myWp,s:takeShots(),x:takeGone()});
  }

  /* ---------- хост ---------- */
  function hostSkin(){return TWSKIN?{p:TWSKIN.p||null,rb:!!TWSKIN.rb,bs:TWSKIN.bs|0,bt:TWSKIN.bt|0,bx:TWSKIN.bx|0}:null}
  function assign(){
    var T=get('tanks')||[],P=N.players(),pl=get('player'),ids={};
    if(!pl)return;
    pl.twn=N.name();pl.tw=hostSkin();
    P.forEach(function(p){if(p.id!==me)ids[p.id]=p});
    T.forEach(function(t){if(t.net&&!ids[t.net.id]){delete t.net;t.twn=null}});
    Object.keys(ids).forEach(function(id){
      var p=ids[id];
      if(T.some(function(t){return t.net&&t.net.id===id}))return;
      var c=T.filter(function(t){return t!==pl&&!t.net&&t.kind!=='player'&&t.alive!==false&&!t.out});
      var want=TEAMG[G]&&(p.tm===0||p.tm===1)?p.tm:pl.team;   /* команда, которую человек выбрал в комнате */
      c.sort(function(a,b){
        var ka=(a.team===want?0:2)+(a.role===pl.role?0:1),kb=(b.team===want?0:2)+(b.role===pl.role?0:1);
        return ka-kb||T.indexOf(a)-T.indexOf(b);
      });
      var t=c[0];if(!t)return;
      t.net={id:id};t.wp=++wpSeq;t.twn=twNick(p.name,p.id);t.tw=p.skin||null;t.prev=false;
      if(TY&&p.ty)try{TY.ap(t,p.ty)}catch(e){}
    });
    botNames(T,pl,P);
  }
  /* имена ботов не совпадают с именами людей в комнате и друг с другом: при совпадении бот берёт свободное имя */
  var nk=function(s){return String(s==null?'':s).trim().toLowerCase()};
  function botNames(T,pl,P){
    var used={},bots=[],i;
    P.forEach(function(p){used[nk(p.name)]=1});used[nk(N.name())]=1;
    T.forEach(function(t){if(t.net||t===pl)used[nk(t.twn)]=1});
    T.forEach(function(t){
      if(t===pl||t.net)return;
      var cur=t.twn||(typeof t.name==='string'&&t.name!=='Ты'?t.name:'');
      if(cur&&!used[nk(cur)]){used[nk(cur)]=1;if(!t.twn)t.twn=cur}
      else bots.push(t);
    });
    bots.forEach(function(t){
      var n=null;
      for(i=0;i<BOTN.length&&!n;i++)if(!used[nk(BOTN[i])])n=BOTN[i];
      for(i=2;!n;i++)for(var j=0;j<BOTN.length&&!n;j++)if(!used[nk(BOTN[j]+' '+i)])n=BOTN[j]+' '+i;
      used[nk(n)]=1;t.twn=n;
      if(typeof t.name==='string'&&t.name!=='Ты')t.name=n;
    });
  }
  function goMsg(){
    var sel={};
    VARS.forEach(function(k){if(/^sel[A-Z]/.test(k)||k==='botLv')sel[k]=get(k)});
    return{sel:sel,n:get('N'),f:STARTF};
  }
  function hostStep(dt){
    var T=get('tanks')||[],before=[];
    T.forEach(function(t){
      if(!t.net)return;
      var p=PEER[t.net.id];
      /* координаты берём, только если игрок уже знает о последнем нашем переносе (возрождение, взрыв) */
      if(p&&fresh(t.net.id)&&p.w===(t.wp|0)){
        var age=Math.min(.2,(performance.now()-p.at)/1000);
        for(var k in p.p)t[k]=p.p[k];
        if(p.p.vx!==undefined){t.x+=p.p.vx*age;t.y+=p.p.vy*age}
      }
      before.push([t,t.x,t.y,t.alive,t.out]);
    });
    oU(dt);
    before.forEach(function(b){
      var t=b[0];
      if(Math.hypot(t.x-b[1],t.y-b[2])>40||t.alive!==b[3]||t.out!==b[4])t.wp=(t.wp|0)+1;
    });
    sortShots();
  }
  function hostTick(){
    var st=get('state');
    if(st!=='menu'&&(lastState==='menu'||!started)){started=true;ended=false;sent={};resetNet();N.send('go',goMsg())}
    var ids=N.players().map(function(p){return p.id}).join();
    if(st!=='menu'&&ids!==lastIds){sent={};N.send('go',goMsg())}
    lastIds=ids;
    if(st==='menu'&&lastState!=='menu')N.send('stop',{});
    lastState=st;
    if(st==='menu')return;
    assign();
    var now=performance.now();
    if(now-snapT>gap()){
      var full=now-fullT>2500;if(full)fullT=now;
      var s=snapshot(full),q=takeShots(),gq=takeGone();snapT=now;if(s||q.length||gq.length)N.send('snap',{v:s||{},f:full?1:0,s:q,x:gq});
    }
  }

  /* ---------- остальные ---------- */
  var gotSnap=false,cache={},simulating=false;
  /* как Object.assign, но поле только с геттером (например name у танка) не роняет разбор снимка */
  function safeAssign(t,o){for(var k in o){try{t[k]=o[k]}catch(e){}}}
  function applyTanks(raw){
    var T=get('tanks');if(!Array.isArray(T)){T=[];set('tanks',T)}
    for(var i=0;i<raw.length;i++)if(!T[i]||typeof T[i]!=='object')T[i]={};
    T.length=raw.length;
    for(i=0;i<raw.length;i++){
      var t=T[i],r=raw[i],my=r.net&&r.net.id===me,keep={};
      var wasAlive=t.alive!==false&&t.x!==undefined,hp0=t.hp;
      var warp=my&&(myWp!==(r.wp|0)||t.x===undefined);
      if(my&&!warp)OWN.forEach(function(k){if(k in t)keep[k]=t[k]});
      if(my&&t._dk&&performance.now()<t._dk)keep.dis=t.dis;   /* своё превращение хост подтвердит чуть позже */
      if(!my&&t.x!==undefined)MOVE.forEach(function(k){if(k in t)keep[k]=t[k]});
      for(var k in t)if(!(k in r)&&k[0]!=='_')delete t[k];
      safeAssign(t,dec(r));safeAssign(t,keep);
      if(wasAlive&&gotSnap){
        if(t.alive===false)fx(t.x,t.y,true);
        else if(typeof hp0==='number'&&typeof t.hp==='number'&&t.hp<hp0)fx(t.x,t.y,false);
      }
      if(my){myWp=r.wp|0;delete t._tx}
      else if(!(t._direct&&performance.now()-t._direct<400))target(t,r);
    }
  }
  /* общее состояние берём у хоста: между снимками своя игра могла разойтись с ним, поэтому
     накладываем всё известное заново, а не только изменившееся */
  function applySnap(v){
    Object.assign(cache,v);
    if(cache.tanks)applyTanks(cache.tanks);
    for(var n in cache){
      if(n==='tanks')continue;
      if(n==='time'&&Math.abs((get('time')||0)-cache[n])<.12)continue;
      var d=dec(cache[n]);
      if(CONSTS.indexOf(n)>=0){
        var c=get(n);
        if(Array.isArray(c)&&Array.isArray(d)){c.length=0;Array.prototype.push.apply(c,d)}
        else if(c&&typeof c==='object'&&d&&typeof d==='object')Object.assign(c,d);
      }else set(n,d);
    }
    var mineT=(get('tanks')||[]).find(function(t){return t.net&&t.net.id===me});
    if(mineT)set('player',mineT);
    gotSnap=true;
  }
  var wrapA=function(a,b){var d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
  /* гость крутит ту же игру, что и хост; чужие танки после шага ставим по присланным координатам */
  function clientTick(dt){
    var st=get('state');
    if(st==='menu'||!gotSnap)return;
    var menu=document.getElementById('menu'),pl=get('player');
    simulating=true;
    try{oU(dt)}catch(e){console.error(e)}
    simulating=false;
    /* матч заканчивает только хост */
    if(get('state')==='menu'){set('state',st);if(menu)menu.hidden=true}
    if(pl)set('player',pl);
    (get('tanks')||[]).forEach(function(t){if(t!==pl)follow(t,dt)});
    sortShots();
    sendMine();
  }
  function startLocal(m){
    for(var k in m.sel)set(k,m.sel[k]);
    if(TY){var my=N.myType();if(my)set(TY.v,my)}
    if(m.n!==undefined&&m.n!==null)set('N',m.n);
    gotSnap=false;ended=false;resetNet();
    try{var f=get(m.f||STARTF);f(m.n)}catch(e){console.error(e)}
    var menu=document.getElementById('menu');if(menu)menu.hidden=true;
    wait(false);
  }
  function endLocal(){
    if(ended)return;ended=true;cStarted=false;
    var pl=get('player');
    if(!pl||!(pl.net&&pl.net.id===me)){set('state','menu');showMenu();return}
    var w=get('winner');
    if(pl.team===1&&(w===0||w===1))set('winner',1-w);
    if(G==='hats'||G==='arms'||G==='crusher'){var won=get('champ')===pl.id;set('winner',won?0:1);set('winMsg',won?'Победа!':'Матч окончен');var s2=get('stats');if(s2)s2.place=won?1:G==='crusher'?(pl.place||2):2}
    if(G==='race')set('resultPlace',pl.place||4);
    if(G==='last'){var pp=pl.alive?1:pl.place,st=get('stats');set('winner',pl.alive?0:1);if(st)st.place=pp;set('winMsg',pl.alive?'Победа! Ты последний':'Ты выбыл: '+pp+' место')}
    set('state','menu');
    try{oS()}catch(e){console.error(e)}
    showMenu();
  }
  function showMenu(){var menu=document.getElementById('menu');if(menu)menu.hidden=false;wait(true)}

  /* ---------- меню у гостя: только свой тип, остальное выбирает хост ---------- */
  var box=null;
  function wait(on){
    if(!box){
      box=document.createElement('div');
      box.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-tm]');if(!b)return;var v=b.getAttribute('data-tm');N.setTeam(v==='null'?null:+v);paint()});
      box.style.cssText='margin-top:10px;padding:10px 12px;border:3px dashed #b79b5c;border-radius:14px;background:#fffaf0;font:800 15px Arial;color:#2b3a2f;text-align:center';
      var card=document.querySelector('#menu .card')||document.getElementById('menu');
      if(card)card.appendChild(box);
    }
    paint();
    var card=document.querySelector('#menu .card');if(!card)return;
    if(N.host()){Array.prototype.forEach.call(card.children,function(c){c.style.display=''});return}
    var keep=TY?card.querySelector(TY.sel):null,row=keep?keep.closest('.row'):null;
    Array.prototype.forEach.call(card.children,function(c){
      var ok=c===box||c.classList.contains('title')||c.id==='sub'||c.id==='ttl'||c===row||(row&&c===row.previousElementSibling&&c.classList.contains('lbl'));
      c.style.display=ok?'':'none';
    });
  }
  function paint(){
    if(!box)return;
    var P=N.players(),host=N.host();
    var tm=N.myTeam(),tc=function(p){return TEAMG[G]?(p.host||p.tm===0?'🔵 ':p.tm===1?'🔴 ':''):''};
    box.innerHTML=(N.code()?'Комната <b>'+N.code()+'</b> · ':'')+(host?'Ты хост: выбери карту, режим и ботов и начинай':'Ждём, пока хост начнёт игру…')+
      '<div style="font-weight:800;font-size:14px;margin-top:6px">Игроков: '+P.length+' из '+N.max(G)+'</div>'+
      '<div style="font-weight:700;font-size:13px;margin-top:4px;opacity:.85">'+P.map(function(p){return(p.host?'👑 ':'')+tc(p)+esc(twNick(p.name,p.id))}).join(', ')+'</div>'+
      (TEAMG[G]&&!host?'<div style="margin-top:10px;font-size:13px;line-height:1.3">Твоя команда:</div><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px">'+
        [[0,'Синие'],[1,'Красные'],[null,'Любая']].map(function(x){return'<button type="button" data-tm="'+x[0]+'" style="margin:0 3px;padding:6px 12px;border-radius:12px;border:3px solid '+(tm===x[0]||(x[0]===null&&tm==null)?'#2b3a2f':'#b79b5c')+';background:'+(x[0]===1?'#f8a79d':x[0]===0?'#9bd0f7':'#f6e9c2')+';font:800 13px Arial;color:#2b3a2f">'+x[1]+'</button>'}).join('')+'</div>':'');
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  /* ---------- имена над танками ---------- */
  var labels=[];
  if(G!=='murder'&&G!=='bridge'&&G!=='hide'&&G!=='fox'&&typeof drawTank==='function'){
    var oT=drawTank;
    drawTank=function(t){
      if(t&&t.twn&&t!==get('player')&&(get('tanks')||[]).indexOf(t)>=0)labels.push([t,g.getTransform()]);
      return oT.apply(this,arguments);
    };
  }
  var oD=draw;
  draw=function(){
    labels=[];oD.apply(this,arguments);
    g.save();
    labels.forEach(function(l){
      var t=l[0];g.setTransform(l[1]);
      g.font='800 12px Arial';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=3.5;
      g.strokeStyle='rgba(255,255,255,.9)';g.strokeText(t.twn,t.x,t.y-31);
      g.fillStyle=t.net||t.kind==='player'?'#2b6aa6':'#2b3a2f';g.fillText(t.twn,t.x,t.y-31);
    });
    g.restore();
  };

  /* ---------- склейка ---------- */
  var oU=update,oS=typeof showResults==='function'?showResults:(typeof results==='function'?results:null);
  update=function(dt){
    var h=N.host();
    if(h!==wasHost){
      wasHost=h;
      if(h){set('state','menu');started=false;lastState='menu';showMenu();(window.banner||function(){})('Хост вышел, теперь ты хост');
}
    }
    if(!h)return clientTick(dt);
    hostStep(dt);hostTick();
  };
  if(oS){
    var wS=function(){
      if(simulating)return;
      if(N.host()){var s=snapshot(true);if(s)N.send('snap',{v:s,f:1});N.send('end',{})}
      return oS.apply(this,arguments);
    };
    if(typeof showResults==='function')showResults=wS;else results=wS;
  }
  N.bind({
    go:function(m){if(!N.host()&&!cStarted){cStarted=true;startLocal(m)}},
    snap:function(m){if(!N.host()&&get('state')!=='menu'){applySnap(m.v);addShots(m.s);addGone(m.x)}},
    end:function(){if(!N.host())endLocal()},
    stop:function(){if(!N.host()&&cStarted){cStarted=false;ended=true;set('state','menu');showMenu()}},
    'in':function(m){
      if(m.id===me)return;
      TWNH[m.id]=!!m.h;
      if(!N.host()){
        /* другой гость: берём его танк и пули напрямую, не дожидаясь снимка хоста */
        var o=(get('tanks')||[]).find(function(t){return t.net&&t.net.id===m.id});
        if(o&&m.p&&m.w===(o.wp|0)){target(o,m.p);o._direct=performance.now()}
        if(get('state')!=='menu'){addShots(m.s);addGone(m.x)}
        return;
      }
      if(m.p)PEER[m.id]={p:m.p,w:m.w,at:performance.now()};
      if(get('state')!=='menu'){addShots(m.s);addGone(m.x)}
      if(m.d){var t=(get('tanks')||[]).find(function(t){return t.net&&t.net.id===m.id});if(t){if((m.ab|0)===0&&m.want!==undefined&&!!t.dis===!!m.want)return;if(typeof ability==='function')ability(m.ab|0,t);else if(typeof toggleDis==='function')toggleDis(t)}}
    },
    players:function(){if(!cStarted&&get('state')==='menu')wait(true);else paint()}
  });
  if(TY){
    var cards=document.querySelectorAll(TY.sel);
    cards.forEach(function(b){b.addEventListener('click',function(){setTimeout(function(){N.setType(get(TY.v))},0)})});
    N.setType(get(TY.v));
  }
  /* кнопка «бочкой» у гостя: сразу показываем результат у себя и шлём хосту, каким должно стать состояние
   (а не «переключи»), поэтому быстрые повторные тапы и задержка сети ничего не путают */
  window.twAskDis=function(i){
    if(N.host())return false;
    if(!simulating){
      var pl=get('player'),m={id:me,h:!!lastH,d:1,ab:i|0};
      if((i|0)===0&&pl&&(G==='hide'||G==='fox')){var want=!pl.dis;m.want=want?1:0;pl.dis=want;pl._dk=performance.now()+800}
      N.send('in',m);
    }
    return true;
  };
  wait(true);
})();
