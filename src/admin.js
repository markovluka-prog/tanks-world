(function(){
  /* Админка, новости и личные сообщения. Сервер: supabase/admin.sql (функции me_sync, admin_*).
     Админ — аккаунт с app_metadata.dev (в account.js это S.dev). Не работает в версии CrazyGames. */
  if(window.TWCG||!window.TW||!TW.rpc)return;
  var $=function(id){return document.getElementById(id)},esc=TW.esc;
  var tt=null,D={news:[],inbox:[],unlock:false},first=true,timer=null,PL=[],cur=null,tab='players',q='',started=false;
  var SEEN='tw_news_seen';
  var seenId=function(){try{return+localStorage.getItem(SEEN)||0}catch(e){return 0}};
  var setSeen=function(n){try{localStorage.setItem(SEEN,String(n))}catch(e){}};

  var css=document.createElement('style');
  css.textContent=
   '#tw-news{position:relative;font-size:20px;padding:4px 10px}'+
   '#tw-news .dot{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#e9645a;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;padding:0 4px}'+
   '.adm-tabs{display:flex;gap:8px;margin:4px 0 10px}.adm-tabs .tw-btn.on{background:#4f9fe0;color:#fff;border-color:#2b6aa6;box-shadow:0 4px 0 #1d4a78}'+
   '.adm-list{display:flex;flex-direction:column;gap:6px;max-height:48vh;overflow:auto;padding:2px}'+
   '.adm-p{display:flex;align-items:center;gap:10px;background:#fffaf0;border:2px solid #d9c48e;border-radius:12px;padding:8px 12px;cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%}'+
   '.adm-p:hover{border-color:#4f9fe0;background:#f2f8ff}.adm-p b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
   '.adm-p small{opacity:.7}.adm-on{width:10px;height:10px;border-radius:50%;background:#bbb;flex:none}.adm-on.y{background:#4cc35a;box-shadow:0 0 0 3px rgba(76,195,90,.25)}'+
   '.adm-tag{font-size:12px;font-weight:800;border-radius:8px;padding:2px 7px;color:#fff;background:#8a7340}.adm-tag.r{background:#d24a3f}.adm-tag.g{background:#3fa34d}'+
   '.adm-card{background:#fffaf0;border:2px solid #d9c48e;border-radius:14px;padding:10px 12px;margin:8px 0}.adm-card h3{margin:0 0 8px;font-size:15px}'+
   '.adm-card input,.adm-card textarea,.adm-card select,.adm-search{font:inherit;font-size:15px;border:2px solid #c9b57c;border-radius:10px;padding:7px 10px;background:#fff;color:#2b3a2f;box-sizing:border-box;max-width:100%}'+
   '.adm-card textarea{width:100%;min-height:64px;resize:vertical}.adm-search{width:100%;margin-bottom:8px}'+
   '.adm-card input[type=number]{width:110px}.tw-btn.red{background:#e9645a;border-color:#a8372f;box-shadow:0 4px 0 #7e251f;color:#fff}.tw-btn.green{background:#5fbf5a;border-color:#357d31;box-shadow:0 4px 0 #245a22;color:#fff}'+
   '.adm-grid{max-height:34vh;overflow:auto;padding:2px;grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}.adm-pk{cursor:pointer;position:relative}.adm-pk:hover{border-color:#4f9fe0}.adm-pk.eq{border-color:#4f9fe0;background:#e8f3ff}.adm-pk.eq:after{content:"\\2714";position:absolute;top:4px;right:8px;color:#2b6aa6;font-weight:800}.adm-pk .n{font-size:13px}.adm-pk small{opacity:.75}'+
   '.adm-msg{border-radius:14px;padding:10px 12px;margin:8px 0;background:#fffaf0;border:2px solid #d9c48e}.adm-msg.new{background:#eaf5ff;border-color:#4f9fe0}'+
   '.adm-msg h4{margin:0 0 4px;font-size:15px}.adm-msg .t{font-size:12px;opacity:.6;margin-top:4px}.adm-msg p{margin:0;white-space:pre-wrap;word-break:break-word}'+
   '.adm-h{display:flex;align-items:center;gap:8px;margin:12px 0 2px;font-size:17px;font-weight:800}.adm-stat{display:flex;gap:8px;margin:6px 0}.adm-stat div{flex:1;background:#fff;border:2px solid #d9c48e;border-radius:10px;padding:6px;text-align:center;font-size:12px}.adm-stat b{display:block;font-size:18px}';
  document.head.appendChild(css);

  /* «в сети» только по живому присутствию в лобби (как у игроков в игре); время из базы бывает старым или от входа админа */
  function live(uid){var w=window.TWNET&&TWNET.who?TWNET.who():{},x=w[uid];return x?(x.g?'играет: '+esc(TW.gname(x.g)):'в сети'):''}
  function ago(t){var s=(Date.now()-new Date(t))/1e3;if(s<180)return'только что';if(s<3600)return Math.round(s/60)+' мин назад';if(s<86400)return Math.round(s/3600)+' ч назад';return Math.round(s/86400)+' дн назад'}
  function when(t){var d=new Date(t);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+', '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}
  function isAdmin(){var S=TW.S();return!!(S&&S.dev)}

  /* ---------- кнопка-колокольчик ---------- */
  function bell(){
    var b=$('tw-news');
    if(!TW.S()){if(b)b.remove();return}
    if(!b){
      b=document.createElement('button');b.id='tw-news';b.className='tw-btn';b.title='Новости и сообщения';
      b.onclick=function(){openInbox()};
      var anchor=$('tw-coins');anchor.parentNode.insertBefore(b,anchor);
    }
    var n=unread();
    b.innerHTML='&#128276;'+(n?'<span class="dot">'+n+'</span>':'');
    var a=$('tw-adm');
    if(isAdmin()&&!a){a=document.createElement('button');a.id='tw-adm';a.className='tw-btn';a.innerHTML='&#128737; Админ';a.onclick=function(){openAdmin()};b.parentNode.insertBefore(a,b)}
    else if(!isAdmin()&&a)a.remove();
  }
  function unread(){
    var s=seenId();
    return D.inbox.filter(function(m){return!m.read}).length+D.news.filter(function(n){return n.id>s}).length;
  }

  /* ---------- связь с сервером ---------- */
  function sync(){
    var S=TW.S();if(!S)return;
    TW.rpc('me_sync',{p_name:S.name||'',p_coins:S.coins|0,p_games:S.games|0,p_wins:S.wins|0}).then(function(r){
      if(!TW.S())return;
      if(r.banned){banned(r.reason);return}
      var S=TW.S(),gifts=[];
      (r.grants||[]).forEach(function(g){
        if(g.kind==='coins')S.coins=Math.max(0,S.coins+g.val);else TW.own(g.kind,g.val);
        gifts.push(g);
      });
      var ua=!!r.ug,us=!!r.us;   /* все игры / весь магазин */
      if(ua!==!!S.ua){S.ua=ua?1:0;gifts.push({})}
      if(us&&!S.us){S.us=1;TW.allOwned();gifts.push({})}
      else if(!us&&S.us){S.us=0}
      if(gifts.length){TW.commit();TW.refresh()}
      var oldIds={};D.inbox.forEach(function(m){oldIds[m.id]=1});
      var fresh=(r.inbox||[]).some(function(m){return!m.read&&!oldIds[m.id]});
      D.news=r.news||[];D.inbox=r.inbox||[];D.unlock=ua;window.TWDAILY=r.daily||{};
      bell();
      var need=unread()>0;
      if(need&&$('tw-m').hidden&&(first||fresh))openInbox();
      else if(fresh)TW.toast('&#128276; Новое сообщение');
      first=false;
    }).catch(function(){});
  }
  function banned(reason){
    clearInterval(timer);timer=null;started=false;
    TW.logout();
    TW.modal('<h2>Аккаунт заблокирован</h2><div class="adm-msg"><p>'+(reason?'Причина: '+esc(reason):'Администратор заблокировал этот аккаунт.')+'</p></div>');
  }

  /* ---------- окно игрока: сообщения и новости ---------- */
  function openInbox(){
    var s=seenId(),mine=D.inbox,nw=D.news;
    var h='<h2>&#128276; Сообщения</h2>';
    h+=mine.length?mine.map(function(m){return'<div class="adm-msg'+(m.read?'':' new')+'"><h4>От администрации</h4><p>'+esc(m.body)+'</p><div class="t">'+when(m.at)+'</div></div>'}).join(''):'<p style="opacity:.7">Личных сообщений пока нет.</p>';
    h+='<div class="adm-h">&#128240; Новости</div>';
    h+=nw.length?nw.map(function(n){return'<div class="adm-msg'+(n.id>s?' new':'')+'"><h4>'+esc(n.title)+'</h4>'+(n.body?'<p>'+esc(n.body)+'</p>':'')+'<div class="t">'+when(n.at)+'</div></div>'}).join(''):'<p style="opacity:.7">Новостей пока нет.</p>';
    h+='<div class="tw-row" style="margin-top:10px"><button class="tw-btn pri" data-a="close">Понятно</button></div>';
    TW.modal(h);
    if(nw.length)setSeen(nw[0].id);
    if(mine.some(function(m){return!m.read})){
      TW.rpc('inbox_read').catch(function(){});
      D.inbox=mine.map(function(m){m.read=true;return m});
    }
    bell();
  }

  /* ---------- админ-окно ---------- */
  function loadPl(){return TW.rpc('admin_players').then(function(r){
    PL=r||[];
    /* прогресс берём прямо из профиля игрока (то, что он сохранил), а не из таблицы статистики */
    PL.forEach(function(p){var d=p.tw?TW.decode(p.tw):null;if(d){p.coins=d.coins;p.games=d.games;p.wins=d.wins;p.synced=true}});
  })}
  function openAdmin(t){
    if(!isAdmin())return;
    tab=t||tab;cur=null;
    TW.modal('<h2>&#128737; Админ-панель</h2><p>Загрузка…</p>',true);
    (tab!=='news'&&tab!=='daily'?loadPl():Promise.resolve()).then(renderAdmin).catch(function(e){
      TW.modal('<h2>&#128737; Админ-панель</h2><div class="adm-msg"><p>Сервер не ответил: '+esc(e.message||e)+'.<br>Если это первый запуск, выполни supabase/admin.sql в Supabase → SQL Editor.</p></div><div class="tw-row"><button class="tw-btn" data-a="close">Закрыть</button></div>',true);
    });
  }
  function tabs(){
    return'<div class="adm-tabs"><button class="tw-btn'+(tab==='players'?' on':'')+'" data-adm="tab" data-id="players">&#128101; Игроки ('+PL.length+')</button>'+
      '<button class="tw-btn'+(tab==='all'?' on':'')+'" data-adm="tab" data-id="all">&#127873; Всем</button>'+
      '<button class="tw-btn'+(tab==='daily'?' on':'')+'" data-adm="tab" data-id="daily">&#127919; Daily</button>'+
      '<button class="tw-btn'+(tab==='news'?' on':'')+'" data-adm="tab" data-id="news">&#128240; Новости</button></div>';
  }
  function renderAdmin(){
    var h='<h2>&#128737; Админ-панель</h2>'+tabs();
    if(tab==='news')h+=newsHtml();else if(tab==='daily')h+=dailyHtml();else if(tab==='all')h+=allHtml();else if(cur)h+=playerHtml(cur);else h+=listHtml();
    TW.modal(h+'<div class="tw-row" style="margin-top:8px"><button class="tw-btn" data-a="close">Закрыть</button></div>',true);
    var i=$('adm-q');if(i){i.value=q;i.oninput=function(){q=i.value;filter()}}
    filter();
  }
  function listHtml(){
    return'<input class="adm-search" id="adm-q" placeholder="Поиск по имени…" autocomplete="off">'+
      '<div class="adm-list" id="adm-l">'+(PL.length?PL.map(function(p){
        var lv=live(p.uid),on=!!lv;
        return'<button class="adm-p" data-adm="open" data-id="'+p.uid+'" data-n="'+esc(p.name.toLowerCase())+'"><span class="adm-on'+(on?' y':'')+'"></span><b>'+esc(p.name||'—')+'</b>'+
          (p.banned?'<span class="adm-tag r">бан</span>':'')+(p.ug?'<span class="adm-tag g">все игры</span>':'')+(p.us?'<span class="adm-tag g">магазин</span>':'')+(p.unread?'<span class="adm-tag" title="Есть непрочитанные сообщения">&#9993; '+p.unread+'</span>':'')+
          '<small><i class="coin"></i>'+(p.synced?p.coins:'—')+' · '+(lv||ago(p.seen))+'</small></button>'}).join(''):'<p>Игроков в базе пока нет: они появятся после следующего входа в игру.</p>')+'</div>';
  }
  function filter(){
    var l=$('adm-l');if(!l)return;var s=q.trim().toLowerCase();
    l.querySelectorAll('.adm-p').forEach(function(b){b.style.display=!s||b.dataset.n.indexOf(s)>=0?'':'none'});
  }
  function playerHtml(p){
    var it=TW.items(),kinds=[['skin','Скин танка'],['bullet','Форма пули'],['trail','След'],['boom','Взрыв']];
    return'<button class="tw-btn" data-adm="back">&larr; К списку</button>'+
      '<div class="tw-hero" style="margin-top:8px"><div><div class="n">'+esc(p.name)+(p.banned?' <span class="adm-tag r">бан</span>':'')+'</div><small>'+(live(p.uid)||ago(p.seen))+'</small></div></div>'+
      '<div class="adm-stat"><div><b>'+(p.synced?p.coins:'—')+'</b>монет</div><div><b>'+(p.synced?p.games:'—')+'</b>игр</div><div><b>'+(p.synced?p.wins:'—')+'</b>побед</div></div>'+
      '<div class="adm-card"><h3>&#128273; Войти как этот игрок</h3><div class="tw-row"><span style="flex:1;min-width:150px;font-size:13px">Откроется новая вкладка с его аккаунтом. Твой вход в этой вкладке не изменится.</span><button class="tw-btn blue" data-adm="imp">Открыть аккаунт</button></div></div>'+
      '<div class="adm-card"><h3>&#128176; Монеты</h3><div class="tw-row"><input type="number" id="adm-c" value="100" step="10">'+
        '<button class="tw-btn green" data-adm="coins" data-s="1">Выдать</button><button class="tw-btn red" data-adm="coins" data-s="-1">Забрать</button></div></div>'+
      '<div class="adm-card"><h3>&#127381; Доступ</h3>'+
        '<div class="tw-row" style="margin-bottom:6px"><span style="flex:1;min-width:130px">Все игры: <b>'+(p.ug?'открыты':'закрыты')+'</b></span>'+
          '<button class="tw-btn '+(p.ug?'red':'green')+'" data-adm="unl" data-w="g">'+(p.ug?'Закрыть игры':'Открыть все игры')+'</button></div>'+
        '<div class="tw-row"><span style="flex:1;min-width:130px">Весь магазин: <b>'+(p.us?'открыт':'закрыт')+'</b></span>'+
          '<button class="tw-btn '+(p.us?'red':'green')+'" data-adm="unl" data-w="s">'+(p.us?'Закрыть магазин':'Открыть весь магазин')+'</button></div>'+
        '<div class="tw-row" style="margin-top:8px"><button class="tw-btn blue" data-adm="unl" data-w="a">Открыть и игры, и магазин</button></div></div>'+
      '<div class="adm-card"><h3>&#127873; Подарок из магазина</h3>'+picker('p')+'<div class="tw-row" style="margin-top:8px"><button class="tw-btn blue" data-adm="gift">Подарить</button></div></div>'+
      '<div class="adm-card"><h3>&#9993; Личное сообщение</h3><textarea id="adm-m" maxlength="1000" placeholder="Текст сообщения…"></textarea>'+
        '<div class="tw-row" style="margin-top:6px"><button class="tw-btn pri" data-adm="dm">Отправить</button></div>'+msgsHtml(p)+'</div>'+
      '<div class="adm-card"><h3>&#128683; '+(p.banned?'Бан':'Блокировка')+'</h3>'+(p.banned?
        '<p>Причина: '+esc(p.reason||'не указана')+'</p><button class="tw-btn green" data-adm="ban" data-s="0">Разбанить</button>':
        '<div class="tw-row"><input id="adm-r" maxlength="200" placeholder="Причина (увидит игрок)" style="flex:1;min-width:140px"><button class="tw-btn red" data-adm="ban" data-s="1">Забанить</button></div>')+'</div>';
  }
  /* отправленные сообщения: одна галочка = доставлено, две зелёные = игрок прочитал */
  function msgsHtml(p){
    if(!p.msgs||!p.msgs.length)return'';
    return'<div class="adm-h" style="font-size:14px">Отправленное</div>'+p.msgs.map(function(m){
      return'<div class="adm-msg'+(m.read?'':' new')+'" style="margin:4px 0"><p>'+esc(m.body)+'</p><div class="t">'+when(m.at)+' · '+
        (m.read?'<b style="color:#3fa34d">&#10003;&#10003; прочитано</b>':'<b>&#10003; не прочитано</b>')+'</div></div>'}).join('');
  }
  function showPlayer(p){
    cur=p;G.i=-1;
    return TW.rpc('admin_inbox',{p_uid:p.uid}).catch(function(){return[]}).then(function(r){p.msgs=r||[];if(cur===p){renderAdmin()}});
  }
  /* выбор подарка как в магазине: вкладки и карточки с картинками. Выбранное хранится в G */
  var G={k:'skin',i:-1},KT=[['skin','Скины'],['bullet','Пули'],['trail','Следы'],['boom','Взрывы']],LAB={coins:'монеты',skin:'скин',bullet:'форма пули',trail:'след',boom:'взрыв'};
  function picker(ctx){
    var kinds=ctx==='a'?[['coins','Монеты']].concat(KT):KT;
    if(!kinds.some(function(k){return k[0]===G.k}))G.k=kinds[0][0];
    var h='<div class="adm-gp" id="adm-gp" data-ctx="'+ctx+'"><div class="tw-tabs adm-tabs">'+kinds.map(function(k){return'<button class="tw-btn'+(k[0]===G.k?' on':'')+'" data-adm="gk" data-id="'+k[0]+'">'+k[1]+'</button>'}).join('')+'</div>';
    if(G.k==='coins')return h+'<div class="tw-row"><input type="number" id="adm-av" value="100" step="10" min="1"> <span>монет каждому</span></div></div>';
    var L=TW.shop()[G.k];
    return h+'<div class="tw-shop adm-grid">'+L.map(function(x,i){
      return'<div class="tw-sk adm-pk'+(G.i===i?' eq':'')+'" data-adm="pick" data-id="'+i+'">'+x.pic+'<div class="n">'+esc(x.n)+'</div><small>'+(x.price?'<i class="coin"></i>'+x.price:'бесплатно')+'</small></div>'}).join('')+'</div></div>';
  }
  function redraw(){var e=$('adm-gp');if(!e)return;var t=document.createElement('div');t.innerHTML=picker(e.dataset.ctx);e.replaceWith(t.firstChild)}
  function allHtml(){
    var n=PL.filter(function(p){return!p.banned}).length;
    return'<div class="adm-card"><h3>&#127873; Подарок всем игрокам ('+n+')</h3><p style="margin:0 0 8px">Получат все, кроме забаненных. Игрок заберёт подарок при следующем входе. Выбери из магазина:</p>'+picker('a')+
      '<div class="tw-row" style="margin-top:8px"><button class="tw-btn green" data-adm="giveall">Подарить всем</button></div></div>'+
      '<div class="adm-card"><h3>&#9993; Текст подарка (увидят игроки)</h3><input id="adm-an" maxlength="200" placeholder="Например: С Новым годом!" style="width:100%"></div>';
  }
  function dailyHtml(){
    var c=window.TWDAILY||{},fx=c.seed!=null&&c.seed!=='';
    function num(id,l,v,a,b){return'<label style="display:block;margin:4px 0">'+l+' <input id="'+id+'" type="number" min="'+a+'" max="'+b+'" value="'+v+'" style="width:80px"></label>'}
    return'<div class="adm-card"><h3>&#127919; Daily Challenge</h3><p style="margin:0 0 8px">Сейчас: '+(fx?'<b>одна и та же арена</b> (номер '+esc(c.seed)+')':'<b>арена меняется каждый день</b>')+'. Настройки видят все игроки после следующей синхронизации (до минуты) или перезахода.</p>'+
      '<label style="display:block;margin:4px 0"><input type="checkbox" id="adm-dfx"'+(fx?' checked':'')+'> Зафиксировать арену (одинаковая каждый день)</label>'+
      num('adm-dseed','Номер арены',fx?c.seed:1,0,999999)+'<button class="tw-btn" data-adm="drnd" style="margin:2px 0 6px">&#127922; Случайная арена</button>'+
      num('adm-dtur','Пушек (0–3)',c.tur!=null?c.tur:3,0,3)+num('adm-dlim','Секунд',c.lim||60,10,300)+num('adm-dneed','Колец для награды',c.need||12,1,60)+num('adm-dlives','Жизней',c.lives||3,1,9)+
      '<div class="tw-row" style="margin-top:8px"><button class="tw-btn green" data-adm="dsave">Сохранить</button><button class="tw-btn" data-adm="dreset">Сбросить (каждый день разная)</button></div></div>';
  }
  function newsHtml(){
    return'<div class="adm-card"><h3>Новая новость</h3><input id="adm-nt" maxlength="120" placeholder="Заголовок" style="width:100%;margin-bottom:6px"><textarea id="adm-nb" maxlength="2000" placeholder="Текст"></textarea>'+
      '<div class="tw-row" style="margin-top:6px"><button class="tw-btn pri" data-adm="npost">Опубликовать</button></div></div>'+
      '<div class="adm-list">'+(D.news.length?D.news.map(function(n){return'<div class="adm-msg"><h4>'+esc(n.title)+'</h4>'+(n.body?'<p>'+esc(n.body)+'</p>':'')+
        '<div class="t">'+when(n.at)+' · <a href="#" data-adm="ndel" data-id="'+n.id+'" style="color:#d24a3f">удалить</a></div></div>'}).join(''):'<p style="opacity:.7">Новостей пока нет.</p>')+'</div>';
  }

  var BUSY=false;
  function run(fn,args,ok,btn){
    if(BUSY)return;BUSY=true;if(btn)btn.disabled=true;
    TW.rpc(fn,args).then(function(){BUSY=false;TW.toast(ok);return after()}).catch(function(e){BUSY=false;if(btn)btn.disabled=false;TW.toast('Ошибка: '+esc(e.message||e))});
  }
  function after(){
    return Promise.all([loadPl(),TW.rpc('me_sync',{p_name:TW.S().name,p_coins:TW.S().coins|0,p_games:TW.S().games|0,p_wins:TW.S().wins|0})]).then(function(r){
      D.news=r[1].news||D.news;
      if(cur){var np=PL.filter(function(p){return p.uid===cur.uid})[0]||null;if(np)return showPlayer(np);cur=null}
      renderAdmin();
    });
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-adm]');
    if(!b||!$('tw-m').contains(b)||!isAdmin())return;
    e.preventDefault();var a=b.dataset.adm,id=b.dataset.id,v=function(x){return $(x)?$(x).value:''};
    if(a==='tab'){tab=id;cur=null;openAdmin(id)}
    else if(a==='open'){showPlayer(PL.filter(function(p){return p.uid===id})[0])}
    else if(a==='back'){cur=null;renderAdmin()}
    else if(a==='imp'){
      if(BUSY)return;BUSY=true;b.disabled=true;
      var w=window.open('about:blank','_blank');   /* вкладку открываем сразу, до ответа сервера, иначе её заблокирует браузер */
      TW.rpc('admin_impersonate',{p_uid:cur.uid}).then(function(r){
        BUSY=false;b.disabled=false;
        var url=location.origin+location.pathname+'#imp='+encodeURIComponent(r.email+'|'+r.pw);
        if(w)w.location.href=url;else location.href=url;
        TW.toast('Открываю аккаунт: '+esc(r.name||''));
        setTimeout(function(){TW.rpc('admin_restore').catch(function(){})},25000);
      }).catch(function(e){BUSY=false;b.disabled=false;if(w)w.close();TW.toast('Ошибка: '+esc(e.message||e))});
    }
    else if(a==='coins'){var n=Math.abs(parseInt(v('adm-c'),10)||0)*(+b.dataset.s);if(!n)return;
      run('admin_give',{p_uid:cur.uid,p_kind:'coins',p_val:n,p_note:n>0?'Подарок: +'+n+' монет':''},'Готово: '+(n>0?'+':'')+n,b)}
    else if(a==='unl'){var w=b.dataset.w,ng=w==='g'?!cur.ug:w==='a'?true:!!cur.ug,ns=w==='s'?!cur.us:w==='a'?true:!!cur.us;
      run('admin_unlock',{p_uid:cur.uid,p_games:ng,p_shop:ns},'Готово',b)}
    else if(a==='gk'){G.k=id;G.i=-1;redraw()}
    else if(a==='pick'){G.i=+id;redraw()}
    else if(a==='gift'){if(G.i<0)return TW.toast('Выбери подарок из списка');var nm=TW.items()[G.k][G.i];
      run('admin_give',{p_uid:cur.uid,p_kind:G.k,p_val:G.i,p_note:'Подарок: '+LAB[G.k]+' «'+nm+'»'},'Подарок отправлен',b)}
    else if(a==='giveall'){var ak=G.k,av=ak==='coins'?Math.abs(parseInt(v('adm-av'),10)||0):G.i;
      if(ak==='coins'?!av:av<0)return TW.toast(ak==='coins'?'Укажи число монет':'Выбери подарок из списка');
      var what=ak==='coins'?'+'+av+' монет':LAB[ak]+' «'+TW.items()[ak][av]+'»',txt=v('adm-an').trim();
      if(!confirm('Подарить всем игрокам: '+what+'?'))return;
      run('admin_give_all',{p_kind:ak,p_val:av,p_note:'Подарок для всех: '+what+(txt?'. '+txt:'')},'Подарок отправлен всем',b)}
    else if(a==='dm'){var t=v('adm-m').trim();if(!t)return;run('admin_dm',{p_uid:cur.uid,p_body:t},'Сообщение отправлено',b)}
    else if(a==='ban')run('admin_ban',{p_uid:cur.uid,p_on:b.dataset.s==='1',p_reason:v('adm-r')},b.dataset.s==='1'?'Забанен':'Разбанен',b);
    else if(a==='drnd'){$('adm-dseed').value=Math.floor(Math.random()*900000)+1;$('adm-dfx').checked=true}
    else if(a==='dsave'||a==='dreset'){
      var cf=a==='dreset'?{}:{tur:+v('adm-dtur'),lim:+v('adm-dlim'),need:+v('adm-dneed'),lives:+v('adm-dlives')};
      if(a==='dsave'&&$('adm-dfx').checked)cf.seed=Math.max(0,Math.floor(+v('adm-dseed')||0));
      window.TWDAILY=cf;run('admin_daily_set',{p_cfg:cf},'Daily Challenge сохранён',b)}
    else if(a==='npost'){var t1=v('adm-nt').trim();if(!t1)return;run('admin_news_add',{p_title:t1,p_body:v('adm-nb').trim()},'Новость опубликована',b)}
    else if(a==='ndel'){if(confirm('Удалить новость?'))run('admin_news_del',{p_id:+id},'Удалено',b)}
  });

  window.TWADM={
    login:function(){
      first=true;started=true;D={news:[],inbox:[],unlock:false};bell();
      setTimeout(sync,600);
      if(!timer)timer=setInterval(sync,60000);
    },
    /* после каждого изменения прогресса: через 4 с отправляем свежие монеты и статистику на сервер */
    touch:function(){if(!started||!TW.S())return;clearTimeout(tt);tt=setTimeout(sync,4000)},
    logout:function(){clearInterval(timer);clearTimeout(tt);timer=null;started=false;D={news:[],inbox:[],unlock:false};var b=$('tw-news'),a=$('tw-adm');if(b)b.remove();if(a)a.remove()}
  };
})();
