/* Онлайн: Supabase Realtime (каналы broadcast + presence), без своих таблиц.
   tw-lobby  — кто сейчас в сети (для друзей и приглашений);
   tw-r-КОД  — комната: игроки (presence) и сообщения игры (go / snap / end / in).
   Хост — тот, кто раньше всех зашёл в комнату. В меню игры, под выбором ботов: позвать друга (там же быстрая игра и комната по коду) или случайного игрока.
   Список друзей — в окне аккаунта. */
(function(){
  var KEY='sb_publishable_yX0EWf3P33twsEOIH3gtfQ_eLynPpj-';
  var WS='wss://cxhpcmgtvuhxhqhjryth.supabase.co/realtime/v1/websocket?apikey='+KEY+'&vsn=1.0.0';
  var MAX={ctf:6,hide:6,king:6,escort:6,points:6,bridge:4,last:8,race:4,defense:4,fox:4,murder:4,dodge:8,barrelball:6,hats:8,crusher:8,arms:8,duel:2,pong:2,tankfight:8,invaders:4,ice:4,jet:4,golf:4};
  var ws=null,ref=0,hb=null,openQ=[],ch={},room=null,handlers={},myTy=null,myTm=null,allowG=null,selG=null,retry=0;
  var lobby={},invites={},declined={},curG=null,invited={}; /* кого уже позвали в эту комнату */
  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function me(){return window.TW&&TW.me?TW.me():null}

  /* ---------- сокет ---------- */
  function connect(){
    if(ws&&(ws.readyState===0||ws.readyState===1))return;
    try{ws=new WebSocket(WS)}catch(e){return}
    ws.onopen=function(){
      retry=0;
      clearInterval(hb);hb=setInterval(function(){raw('phoenix','heartbeat',{})},25000);
      Object.keys(ch).forEach(function(t){ch[t].joined=false;ch[t].pres={};joinNow(t)});
      var q=openQ;openQ=[];q.forEach(function(m){ws.send(m)});
    };
    ws.onmessage=function(e){
      var d;try{d=JSON.parse(e.data)}catch(x){return}
      var c=ch[d.topic];if(!c)return;
      if(d.event==='phx_reply'&&d.ref===c.jref){
        if(d.payload&&d.payload.status==='ok'){c.joined=true;if(c.meta)track(d.topic)}
        return;
      }
      if(d.event==='presence_state'){addPres(c,d.payload);c.onPres&&c.onPres()}
      else if(d.event==='presence_diff'){addPres(c,d.payload.joins||{});
        Object.keys(d.payload.leaves||{}).forEach(function(k){
          var refs=(d.payload.leaves[k].metas||[]).map(function(m){return m.phx_ref});
          if(c.pres[k]&&refs.indexOf(c.pres[k].phx_ref)>=0)delete c.pres[k];
        });
        c.onPres&&c.onPres()}
      else if(d.event==='broadcast'&&d.payload)c.onMsg&&c.onMsg(d.payload.event,d.payload.payload||{});
    };
    ws.onclose=function(){
      clearInterval(hb);ws=null;
      if(Object.keys(ch).length)setTimeout(connect,Math.min(8000,500*Math.pow(2,retry++)));
    };
  }
  function addPres(c,p){
    Object.keys(p).forEach(function(k){var m=(p[k].metas||[]);if(m.length)c.pres[k]=m[m.length-1]});
  }
  function raw(topic,event,payload){
    var m=JSON.stringify({topic:topic,event:event,payload:payload,ref:String(++ref)});
    if(ws&&ws.readyState===1)ws.send(m);else{openQ.push(m);connect()}
    return String(ref);
  }
  function joinNow(t){
    var c=ch[t];
    c.jref=raw(t,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:c.key,enabled:true},private:false}});
  }
  function join(name,key,meta,onMsg,onPres){
    var t='realtime:'+name;
    ch[t]={key:key,meta:meta,onMsg:onMsg,onPres:onPres,pres:{},joined:false};
    if(ws&&ws.readyState===1)joinNow(t);else connect();
    return t;
  }
  function track(t){var c=ch[t];if(c&&c.joined)raw(t,'presence',{type:'presence',event:'track',payload:c.meta})}
  function leaveCh(t){if(!ch[t])return;if(ch[t].joined)raw(t,'phx_leave',{});delete ch[t]}
  function bcast(t,ev,p){if(ch[t]&&ch[t].joined)raw(t,'broadcast',{type:'broadcast',event:ev,payload:p})}

  /* ---------- лобби: кто в сети ---------- */
  var lobbyT=null,lobbyFor=null;
  /* чужие ники: недопустимый ник от другого клиента заменяется на Player+номер */
  function sn(n,id){return window.TWNICK?TWNICK.safe(n,id):String(n==null?'':n)}
  function lobbyMeta(){var m=me();return{n:m.name,g:room?room.g:'',r:room?room.code:''}}
  /* приложение CrazyGames без сети (скачанная игра): онлайна нет, к серверу не подключаемся */
  function offline(){return!!(window.TWCG&&TWCG.offline)}
  function syncLobby(){
    if(offline())return;
    var m=me();
    if(!m){if(lobbyT){leaveCh(lobbyT);lobbyT=null;lobbyFor=null}return}
    if(lobbyFor!==m.id){
      if(lobbyT)leaveCh(lobbyT);
      lobbyFor=m.id;
      lobbyT=join('tw-lobby',m.id,lobbyMeta(),onLobbyMsg,function(){lobby=ch[lobbyT]?ch[lobbyT].pres:{};refresh()});
    }
  }
  function relobby(){if(lobbyT&&ch[lobbyT]){ch[lobbyT].meta=lobbyMeta();track(lobbyT)}}
  function onLobbyMsg(ev,p){
    var m=me();if(!m||p.to!==m.id)return;
    p.fn=sn(p.fn,p.from);
    if(ev==='inv'){
      invites[p.from]=p;
      TW.modal('<h2>Приглашение</h2><p><b>'+esc(p.fn)+'</b> зовёт тебя играть в «'+esc(TW.gname(p.g))+'».</p>'+
        '<p>Карту, режим и ботов выбирает '+esc(p.fn)+'. Игра откроется, даже если у тебя она ещё закрыта.</p>'+
        '<div class="tw-row"><button class="tw-btn pri" data-a="n-acc" data-id="'+esc(p.from)+'">Играть</button><button class="tw-btn" data-a="n-dec" data-id="'+esc(p.from)+'">Не сейчас</button></div>');
    }else if(ev==='invno'){declined[p.from]=1;TW.toast(esc(p.fn)+' отклоняет приглашение')}
    else if(ev==='invok')TW.toast(esc(p.fn)+' принимает приглашение');
  }

  /* ---------- комната ---------- */
  function players(){
    if(!room)return[];
    var c=ch[room.t],m=me(),P=[];
    var pres=c?c.pres:{};
    Object.keys(pres).forEach(function(k){var x=pres[k];P.push({id:k,name:sn(x.n,k),skin:x.s,ty:x.ty,tm:x.tm,j:x.j})});
    if(m&&!pres[m.id])P.push({id:m.id,name:m.name,skin:m.skin,ty:myTy,tm:myTm,j:room.j});
    P.sort(function(a,b){return(a.j-b.j)||(a.id<b.id?-1:1)});
    if(P[0])P[0].host=true;
    return P;
  }
  function roomMeta(){var m=me();return{n:m.name,s:m.skin,ty:myTy,tm:myTm,j:room.j,g:room.g}}
  function enterRoom(g,code,cb){
    leaveRoom(true);
    var m=me();if(!m)return;
    room={g:g,code:code,j:Date.now(),t:null};
    room.t=join('tw-r-'+code,m.id,roomMeta(),function(ev,p){var h=handlers[ev];if(h)try{h(p)}catch(e){console.error(e)}},
      function(){if(handlers.players)try{handlers.players()}catch(e){}updCnt();cb&&cb();cb=null});
    relobby();
  }
  function leaveRoom(quiet){
    if(!room)return;
    leaveCh(room.t);room=null;handlers={};allowG=null;invited={};myTm=null;relobby();updCnt();
  }
  function openGame(g){
    allowG=g;handlers={};remember(g);
    if(window.twOpen)twOpen(g);
  }
  function code4(){var A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';var r=new Uint32Array(5);crypto.getRandomValues(r);for(var i=0;i<5;i++)s+=A[r[i]%A.length];return s}
  function quick(g,n){
    n=n||1;
    enterRoom(g,'Q'+g.toUpperCase()+(n>1?n:''),null);
    var t=room.t;
    setTimeout(function(){
      if(!room||room.t!==t)return;
      var P=players(),m=me(),i=P.findIndex(function(p){return p.id===m.id});
      if(i>=(MAX[g]||4)&&n<6){quick(g,n+1);return}
      TW.closeModal();openGame(g);
    },1300);
  }
  function create(g){enterRoom(g,code4(),null);TW.closeModal();openGame(g)}
  function joinCode(code){
    code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!code)return;
    var m=me();if(!m)return;
    leaveRoom(true);
    var t=join('tw-r-'+code,'peek-'+m.id,null,null,null),c=ch[t];
    setTimeout(function(){
      var g=null;Object.keys(c.pres).forEach(function(k){if(c.pres[k].g)g=c.pres[k].g});
      leaveCh(t);
      if(!g){TW.toast('Комната '+esc(code)+' не найдена');return}
      TW.closeModal();enterRoom(g,code,function(){openGame(g)});
    },1300);
  }
  function invite(id,g){
    var m=me();if(!m||!lobbyT)return;
    if(!room||room.g!==g)create(g);
    bcast(lobbyT,'inv',{to:id,from:m.id,fn:m.name,g:g,code:room.code});
    invited[id]=1;
    TW.toast('Приглашение отправлено');
  }
  /* позвать из окна: оно остаётся открытым, чтобы звать следующих */
  function inviteMore(ids){
    var g=selG;
    ids.forEach(function(id){invite(id,g)});
    showInvite(g);
  }

  /* случайный игрок: любой, кто в сети и сейчас не играет; отказавшихся спрашиваем в последнюю очередь */
  function random(g){
    var m=me();if(!m){TW.login();return}
    var free=Object.keys(lobby).filter(function(k){return k!==m.id&&!lobby[k].g});
    if(!free.length){TW.toast('Сейчас нет свободных игроков в сети');return}
    var fresh=free.filter(function(k){return!declined[k]});
    if(fresh.length)free=fresh;
    var id=free[Math.floor(Math.random()*free.length)];
    TW.toast('Ждём ответа: '+esc(sn(lobby[id].n,id)));
    invite(id,g);
  }

  /* ---------- «Позвать друга» и друзья в аккаунте ---------- */
  function status(id){var p=lobby[id];return p?(p.g?'играет: '+esc(TW.gname(p.g)):'в сети'):'не в сети'}
  function line(id,n,btns){
    return'<div class="tw-q'+(lobby[id]?' ok':'')+'"><span><b>'+esc(n)+'</b> <span class="pr">'+status(id)+'</span></span><span class="rw">'+btns+'</span></div>';
  }
  function fname(f){return sn(lobby[f.id]?lobby[f.id].n:f.n,f.id)}
  function inviteList(){
    var fr=TW.friends();
    if(!fr.length)return'<p>Друзей пока нет. Добавь их в настройках аккаунта.</p><div class="tw-row"><button class="tw-btn" data-a="n-acc-open">Настройки аккаунта</button></div>';
    var rest=fr.filter(function(f){return lobby[f.id]&&!invited[f.id]});
    return fr.map(function(f){return line(f.id,fname(f),!lobby[f.id]?'':invited[f.id]?'<button class="tw-btn" data-a="n-inv" data-id="'+esc(f.id)+'">Позвать ещё раз</button>':'<button class="tw-btn blue" data-a="n-inv" data-id="'+esc(f.id)+'">Позвать</button>')}).join('')+
      (rest.length>1?'<div class="tw-row"><button class="tw-btn pri" data-a="n-all">Позвать всех в сети</button></div>':'');
  }
  function friendsHtml(){
    var m=me();if(!m)return'';
    var fr=TW.friends(),fid={};fr.forEach(function(f){fid[f.id]=1});
    var others=Object.keys(lobby).filter(function(k){return k!==m.id&&!fid[k]});
    return(fr.length?fr.map(function(f){return line(f.id,fname(f),'<button class="tw-btn" data-a="n-unf" data-id="'+esc(f.id)+'" title="Убрать из друзей">&#10005;</button>')}).join(''):'<p>Пока никого. Добавь из списка ниже.</p>')+
      '<p>Сейчас в сети</p>'+
      (others.length?others.map(function(k){return line(k,sn(lobby[k].n,k),'<button class="tw-btn pri" data-a="n-add" data-id="'+esc(k)+'">В друзья</button>')}).join(''):'<p>Новых игроков нет.</p>');
  }
  function refresh(){
    var a=$('tw-fr'),b=$('tw-inv');
    if(a)a.innerHTML=friendsHtml();
    if(b)b.innerHTML=inviteList();
  }
  function showInvite(g){
    if(!me()){TW.login();return}
    selG=g;
    TW.modal('<h2>'+esc(TW.gname(g))+': позвать друга</h2><div class="tw-qs" id="tw-inv">'+inviteList()+'</div>'+
      '<p>Можно позвать несколько друзей: всего в этой игре до '+(MAX[g]||4)+' игроков. Свободные места в матче займут боты. Карту, режим и ботов выбирает хост.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="n-quick">Быстрая игра</button><button class="tw-btn blue" data-a="n-new">Своя комната</button>'+
      '<input class="tw-in" id="tw-code" placeholder="Код комнаты" maxlength="8" style="width:150px;text-transform:uppercase"><button class="tw-btn" data-a="n-code">Войти</button></div>');
  }
  /* кнопки в меню игры (iframe), сразу под выбором ботов */
  var picks=null; /* что было выбрано в меню: комната открывает игру заново */
  function menuButtons(f){
    var g=f.contentWindow&&curG,d=f.contentDocument;
    if(!g||!MAX[g]||!d||offline())return;
    var lv=d.querySelector('#menu [data-lvl],#menu [data-net]');if(!lv)return;
    if(picks&&picks.g===g&&room){
      picks.sel.forEach(function(s){var b=d.querySelector(s);if(b)b.click()});
    }
    picks=null;
    var row=d.createElement('div');row.className='row';row.id='tw-play';
    [['Позвать друга',showInvite],['Случайный игрок',random]].forEach(function(x){
      var b=d.createElement('button');b.type='button';b.className='chip';b.textContent=x[0];
      b.addEventListener('click',function(){
        if(!me()){TW.login();return}
        x[1](g);
      });
      row.appendChild(b);
    });
    var after=lv.closest('.row')||lv.parentNode;
    after.parentNode.insertBefore(row,after.nextSibling);
    var cn=d.createElement('div');cn.id='tw-cnt';cn.style.cssText='font:800 13px Arial;color:#2b3a2f;margin:2px 0 6px;text-align:center';
    row.parentNode.insertBefore(cn,row.nextSibling);
    updCnt();
  }
  /* «Игроков: N из M» под кнопками онлайна */
  function updCnt(){
    var f=$('fr'),d=f&&f.contentDocument,el=d&&d.getElementById('tw-cnt');
    if(!el||!curG)return;
    el.textContent='Игроков: '+(room&&room.g===curG?players().length:1)+' из '+(MAX[curG]||4);
  }
  function remember(g){
    var f=$('fr'),d=f&&f.contentDocument;if(!d||curG!==g)return;
    picks={g:g,sel:Array.prototype.map.call(d.querySelectorAll('#menu .chip.on'),function(b){
      return'#menu .chip'+Array.prototype.filter.call(b.attributes,function(a){return a.name.indexOf('data-')===0}).map(function(a){return'['+a.name+'="'+a.value+'"]'}).join('');
    })};
  }
  document.addEventListener('load',function(e){if(e.target.id==='fr')menuButtons(e.target)},true);
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-a^="n-"]');if(!b)return;
    var a=b.dataset.a,id=b.dataset.id;
    if(a==='n-acc-open')TW.account();
    else if(a==='n-quick')quick(selG);
    else if(a==='n-new')create(selG);
    else if(a==='n-code')joinCode($('tw-code').value);
    else if(a==='n-inv')inviteMore([id]);
    else if(a==='n-all')inviteMore(TW.friends().map(function(f){return f.id}).filter(function(k){return lobby[k]&&!invited[k]}).slice(0,(MAX[selG]||4)-1));
    else if(a==='n-add'){var p=lobby[id];if(p){TW.addFriend(id,sn(p.n,id));refresh()}}
    else if(a==='n-unf'){TW.delFriend(id);refresh()}
    else if(a==='n-acc'){var v=invites[id];delete invites[id];if(v){bcast(lobbyT,'invok',{to:v.from,fn:me().name});TW.closeModal();enterRoom(v.g,v.code,function(){openGame(v.g)})}}
    else if(a==='n-dec'){var w=invites[id];delete invites[id];TW.closeModal();var m=me();if(w&&m)bcast(lobbyT,'invno',{to:w.from,from:m.id,fn:m.name})}
  });
  document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&e.target.id==='tw-code')joinCode(e.target.value)});

  /* ---------- для игры (iframe) и меню ---------- */
  window.TWNET={
    me:function(){var m=me();return m?m.id:''},
    name:function(){var m=me();return m?m.name:''},
    host:function(){var P=players(),m=me();return!room||!P.length||!m||P[0].id===m.id},
    players:players,
    code:function(){return room?room.code:''},
    game:function(){return room?room.g:''},
    joinCode:joinCode,
    create:create,
    send:function(ev,p){if(room)bcast(room.t,ev,p)},
    bind:function(h){handlers=h||{}},
    myType:function(){return myTy},
    max:function(g){return MAX[g]||4},
    myTeam:function(){return myTm},
    setTeam:function(v){if(v===myTm)return;myTm=v;if(room&&ch[room.t]){ch[room.t].meta=roomMeta();track(room.t)}},
    setType:function(v){if(v===myTy||!room)return;myTy=v;if(ch[room.t]){ch[room.t].meta=roomMeta();track(room.t)}},
    active:function(g){return!!room&&room.g===g},
    allow:function(g){return allowG===g},
    leave:function(){leaveRoom()},
    opened:function(g){curG=g},
    friendsHtml:friendsHtml,
    /* кто сейчас в сети: id -> {n, g (игра)} */
    who:function(){return lobby}
  };
  setInterval(syncLobby,2000);setTimeout(syncLobby,300);
})();
