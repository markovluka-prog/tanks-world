/* Онлайн внутри игры (кладётся в конец <body>, работает, только если меню подставило TWON).
   Хост (первый в комнате) считает игру целиком, люди занимают танки ботов, остальные танки остаются ботами.
   Остальные игроки не считают ничего: получают снимки состояния 10 раз в секунду, плавно двигают
   танки между снимками, рисуют игру своим draw() со своей камерой и шлют хосту только «зажато / нет». */
(function(){
  if(!window.TWON||!parent.TWNET)return;
  var N=parent.TWNET,G=TWON.g,VARS=window.TWV||[],CONSTS=window.TWC||[];
  var BOTN=['Миша','Катя','Дима','Лиза','Артём','Соня','Гоша','Ваня','Маша','Петя'];
  /* свой «тип» в игре, который выбирает каждый сам (остальное выбирает хост) */
  var TYPES={ctf:{v:'selCls',sel:'[data-cls]',ap:function(t,v){var c=CLASSES[v];if(c){t.cls=c;t.maxhp=t.hp=c.hp}}}};
  var TY=TYPES[G];
  var get=function(n){try{return(0,eval)(n)}catch(e){return undefined}};
  var SET={};
  var set=function(n,v){try{(SET[n]||(SET[n]=new Function('v',n+'=v')))(v)}catch(e){}};
  window.TWNH={};
  var me=N.me(),wasHost=N.host(),snapT=0,inT=0,lastH=null,sent={},fullT=0,started=false,lastState='menu',ended=false,lastIds='',cStarted=false;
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
    if(v.$n!==undefined)return v.$n*Infinity;
    var o={};for(var k in v)o[k]=dec(v[k]);return o;
  }
  var SKIP=/^(TWSKIN|TWP|player|AC|master|soundOn|mTimer|mStep|last|touchHold|touchT|keyThrow|decor|parts|lastSnd|seenPos|stats|cam|lastCount|hintT|sel[A-Z]\w*|botLv|S|VW)$/;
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

  /* ---------- хост ---------- */
  function hostSkin(){return TWSKIN?{p:TWSKIN.p||null,rb:!!TWSKIN.rb}:null}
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
      c.sort(function(a,b){
        var ka=(a.team===pl.team?0:2)+(a.role===pl.role?0:1),kb=(b.team===pl.team?0:2)+(b.role===pl.role?0:1);
        return ka-kb||T.indexOf(a)-T.indexOf(b);
      });
      var t=c[0];if(!t)return;
      t.net={id:id};t.twn=p.name;t.tw=p.skin||null;t.prev=false;
      if(TY&&p.ty)try{TY.ap(t,p.ty)}catch(e){}
    });
    var bi=0;
    T.forEach(function(t){if(t!==pl&&!t.net&&!t.twn)t.twn=BOTN[bi++%BOTN.length];else if(t!==pl&&!t.net)bi++});
  }
  function goMsg(){
    var sel={};
    VARS.forEach(function(k){if(/^sel[A-Z]/.test(k)||k==='botLv')sel[k]=get(k)});
    return{sel:sel,n:get('N'),f:STARTF};
  }
  function hostTick(){
    var st=get('state');
    if(st!=='menu'&&(lastState==='menu'||!started)){started=true;ended=false;sent={};N.send('go',goMsg())}
    var ids=N.players().map(function(p){return p.id}).join();
    if(st!=='menu'&&ids!==lastIds){sent={};N.send('go',goMsg())}
    lastIds=ids;
    if(st==='menu'&&lastState!=='menu')N.send('stop',{});
    lastState=st;
    if(st==='menu')return;
    assign();
    var now=performance.now();
    if(now-snapT>95){
      var full=now-fullT>2500;if(full)fullT=now;
      snapT=now;var s=snapshot(full);if(s)N.send('snap',{v:s,f:full?1:0});
    }
  }

  /* ---------- остальные ---------- */
  var gotSnap=false;
  function applySnap(v){
    if(v.tanks){
      var T=get('tanks');if(!Array.isArray(T)){T=[];set('tanks',T)}
      var raw=v.tanks;
      for(var i=0;i<raw.length;i++)if(!T[i]||typeof T[i]!=='object')T[i]={};
      T.length=raw.length;
      for(i=0;i<raw.length;i++){
        var t=T[i],ox=t.x,oy=t.y,oa=t.a,ota=t.ta,had=t._tx!==undefined;
        for(var k in t)if(!(k in raw[i])&&k[0]!=='_')delete t[k];
        Object.assign(t,dec(raw[i]));
        t._tx=t.x;t._ty=t.y;t._ta=t.a;t._tta=t.ta;
        if(had&&Math.hypot(t.x-ox,t.y-oy)<160){t.x=ox;t.y=oy;t.a=oa;t.ta=ota}
      }
    }
    for(var n in v){
      if(n==='tanks')continue;
      var d=dec(v[n]);
      if(CONSTS.indexOf(n)>=0){
        var c=get(n);
        if(Array.isArray(c)&&Array.isArray(d)){c.length=0;Array.prototype.push.apply(c,d)}
        else if(c&&typeof c==='object'&&d&&typeof d==='object')Object.assign(c,d);
      }else set(n,d);
    }
    var mine=(get('tanks')||[]).find(function(t){return t.net&&t.net.id===me});
    if(mine)set('player',mine);
    gotSnap=true;
  }
  var wrapA=function(a,b){var d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
  function clientTick(dt){
    if(get('state')==='menu'||!gotSnap)return;
    set('time',(get('time')||0)+dt);
    var k=1-Math.exp(-14*dt);
    (get('tanks')||[]).forEach(function(t){
      if(t._tx===undefined)return;
      t.x+=(t._tx-t.x)*k;t.y+=(t._ty-t.y)*k;
      if(typeof t.a==='number')t.a+=wrapA(t.a,t._ta)*k;
      if(typeof t.ta==='number'&&typeof t._tta==='number')t.ta+=wrapA(t.ta,t._tta)*k;
    });
    VARS.concat(CONSTS).forEach(function(n){
      if(n==='tanks'||SKIP.test(n))return;
      var a=get(n);
      if(Array.isArray(a))a.forEach(function(b){if(b&&typeof b==='object'&&typeof b.vx==='number'&&typeof b.vy==='number'&&typeof b.x==='number'){b.x+=b.vx*dt;b.y+=b.vy*dt}});
    });
    var b=get('ball');if(b&&typeof b.vx==='number'){b.x+=b.vx*dt;b.y+=b.vy*dt}
    var pl=get('player');
    if(pl){
      var cam=get('cam');
      if(cam&&typeof cam==='object'){
        var kk=1-Math.exp(-8*dt);
        cam.x+=(clamp(pl.x-VW/2,0,WW-VW)-cam.x)*kk;cam.y+=(clamp(pl.y-VH/2,0,WH-VH)-cam.y)*kk;
      }else if(typeof cam==='number')set('cam',cam+(pl.y-H*.68-cam)*Math.min(1,dt*7));
    }
    var now=performance.now(),h=!!holdNow();
    if(h!==lastH||now-inT>300){lastH=h;inT=now;N.send('in',{id:me,h:h})}
  }
  function startLocal(m){
    for(var k in m.sel)set(k,m.sel[k]);
    if(TY){var my=N.myType();if(my)set(TY.v,my)}
    if(m.n!==undefined&&m.n!==null)set('N',m.n);
    gotSnap=false;ended=false;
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
    box.innerHTML=(N.code()?'Комната <b>'+N.code()+'</b> · ':'')+(host?'Ты хост: выбери карту, режим и ботов и начинай':'Ждём, пока хост начнёт игру…')+
      '<div style="font-weight:700;font-size:13px;margin-top:6px;opacity:.85">Игроки: '+P.map(function(p){return(p.host?'👑 ':'')+esc(p.name)}).join(', ')+'</div>';
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  /* ---------- имена над танками ---------- */
  var labels=[];
  if(G!=='murder'&&G!=='bridge'&&typeof drawTank==='function'){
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
    oU(dt);hostTick();
  };
  if(oS){
    var wS=function(){
      if(N.host()){var s=snapshot(true);if(s)N.send('snap',{v:s,f:1});N.send('end',{})}
      return oS.apply(this,arguments);
    };
    if(typeof showResults==='function')showResults=wS;else results=wS;
  }
  N.bind({
    go:function(m){if(!N.host()&&!cStarted){cStarted=true;startLocal(m)}},
    snap:function(m){if(!N.host()&&get('state')!=='menu')applySnap(m.v)},
    end:function(){if(!N.host())endLocal()},
    stop:function(){if(!N.host()&&cStarted){cStarted=false;ended=true;set('state','menu');showMenu()}},
    'in':function(m){
      if(!N.host())return;
      TWNH[m.id]=!!m.h;
      if(m.d){var t=(get('tanks')||[]).find(function(t){return t.net&&t.net.id===m.id});if(t){if(typeof ability==='function')ability(m.ab|0,t);else if(typeof toggleDis==='function')toggleDis(t)}}
    },
    players:function(){if(!cStarted&&get('state')==='menu')wait(true);else paint()}
  });
  if(TY){
    var cards=document.querySelectorAll(TY.sel);
    cards.forEach(function(b){b.addEventListener('click',function(){setTimeout(function(){N.setType(get(TY.v))},0)})});
    N.setType(get(TY.v));
  }
  window.twAskDis=function(i){if(N.host())return false;N.send('in',{id:me,h:!!lastH,d:1,ab:i|0});return true};
  wait(true);
})();
