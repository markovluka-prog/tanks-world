(function(){
  /* Аккаунт = одно секретное число. Сервера нет. Текущее число лежит в кэше браузера (localStorage 'tw_code') до нажатия «Выйти».
     Число = [id 24 бита][зашифрованные данные + контрольная сумма 123 бита].
     Из id генерируются имя и пароль, им же задаётся ключ шифра.
     Любое изменение монет/скинов/побед даёт новое число, оно сразу перезаписывается в кэш. */
  var B=BigInt;
  var WELCOME=50,DAILY=50,IDB=24,CKB=16,DIG=45;
  var F=[['ver',3],['coins',20],['owned',16],['skin',4],['games',16],['wins',16],['stars',16],['day',16]];
  var PB=F.reduce(function(s,f){return s+f[1]},0)+CKB; /* 123 */
  var SK=[
    {id:'classic',n:'Классика',price:0,p:{b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'}},
    {id:'leaf',n:'Изумрудный',price:100,p:{b:'#5fbf5a',d:'#357d31',l:'#b4e8ae',tr:'#34463a'}},
    {id:'sun',n:'Солнечный',price:100,p:{b:'#f3c33a',d:'#a8761a',l:'#ffe9a8',tr:'#4a4230'}},
    {id:'lilac',n:'Сирень',price:150,p:{b:'#a07ae0',d:'#6a45a8',l:'#d3bdf6',tr:'#413a50'}},
    {id:'mint',n:'Мятный',price:150,p:{b:'#3fb5a8',d:'#1f7d73',l:'#9be3da',tr:'#2f4442'}},
    {id:'pink',n:'Фламинго',price:200,p:{b:'#e87fb0',d:'#a8467a',l:'#f8b9d6',tr:'#4a3442'}},
    {id:'orange',n:'Апельсин',price:200,p:{b:'#f08a3a',d:'#a8530f',l:'#fcc796',tr:'#4a3d30'}},
    {id:'camo',n:'Камуфляж',price:300,p:{b:'#7d8f4e',d:'#4b5a2a',l:'#b5c48a',tr:'#3a3d2a'}},
    {id:'snow',n:'Снежный',price:300,p:{b:'#e8eef3',d:'#7f93a6',l:'#ffffff',tr:'#5a6878'}},
    {id:'night',n:'Ночной',price:400,p:{b:'#4a5060',d:'#1c2029',l:'#8a93a8',tr:'#22252c'}},
    {id:'choco',n:'Шоколад',price:400,p:{b:'#9a6a44',d:'#5a3a20',l:'#d6ad86',tr:'#3a2c22'}},
    {id:'gold',n:'Золотой',price:750,p:{b:'#f5c542',d:'#9c6b0c',l:'#fff6c8',tr:'#5a4a20'}},
    {id:'rainbow',n:'Радуга',price:1000,rb:1,p:{b:'#f0665a',d:'#a8372f',l:'#ffc2b8',tr:'#3d4650'}}
  ];
  var ADJ=['Храбрый','Быстрый','Хитрый','Ловкий','Грозный','Весёлый','Меткий','Смелый','Тихий','Шустрый','Бравый','Лихой','Зоркий','Мудрый','Стальной','Бодрый','Звёздный','Северный','Огненный','Ледяной','Лесной','Песчаный','Дерзкий','Бесстрашный','Удачливый','Громкий','Отважный','Озорной','Упрямый','Неуловимый','Железный','Ночной'];
  var NOUN=['Барсук','Ёж','Бобр','Волк','Лис','Медведь','Енот','Тигр','Орёл','Сокол','Кот','Пёс','Хомяк','Суслик','Лось','Кабан','Ястреб','Филин','Краб','Дракон','Носорог','Пингвин','Тюлень','Жук','Шмель','Ворон','Варан','Гепард','Бизон','Мамонт','Танкист','Капитан'];

  var $=function(id){return document.getElementById(id)};
  var S=null,code='',toastT=null,mustPick=false,KEY='tw_code';

  /* ---------- шифр ---------- */
  function cyrb128(str){
    var h1=1779033703,h2=3144134277,h3=1013904242,h4=2773480762;
    for(var i=0,k;i<str.length;i++){k=str.charCodeAt(i);
      h1=h2^Math.imul(h1^k,597399067);h2=h3^Math.imul(h2^k,2869860233);
      h3=h4^Math.imul(h3^k,951274213);h4=h1^Math.imul(h4^k,2716044179)}
    h1=Math.imul(h3^(h1>>>18),597399067);h2=Math.imul(h4^(h2>>>22),2869860233);
    h3=Math.imul(h1^(h3>>>17),951274213);h4=Math.imul(h2^(h4>>>19),2716044179);
    h1^=(h2^h3^h4);h2^=h1;h3^=h1;h4^=h1;
    return[h1>>>0,h2>>>0,h3>>>0,h4>>>0];
  }
  function rng(seed){ /* sfc32 */
    var s=cyrb128(seed),a=s[0],b=s[1],c=s[2],d=s[3];
    return function(){a>>>=0;b>>>=0;c>>>=0;d>>>=0;var t=(a+b)|0;a=b^(b>>>9);b=(c+(c<<3))|0;c=(c<<21)|(c>>>11);d=(d+1)|0;t=(t+d)|0;c=(c+t)|0;return t>>>0};
  }
  function mask(n){return(B(1)<<B(n))-B(1)}
  function keystream(id){
    var r=rng('tw-key|'+id),v=B(0);
    for(var i=0;i<4;i++)v=(v<<B(32))|B(r());
    return v&mask(PB);
  }
  function check(id,p){return B(cyrb128('tw-chk|'+id+'|'+p.toString(36))[0]&0xffff)}
  function encode(s){
    var p=B(0);
    F.forEach(function(f){p=(p<<B(f[1]))|B(Math.max(0,Math.min(s[f[0]]|0,Math.pow(2,f[1])-1)))});
    var body=((p<<B(CKB))|check(s.id,p))^keystream(s.id);
    return((B(s.id)<<B(PB))|body).toString().padStart(DIG,'0');
  }
  function decode(str){
    var d=String(str).replace(/\D/g,'');
    if(!d||d.length>DIG)return null;
    var n=B(d);
    if(n>>B(PB+IDB))return null;
    var id=Number(n>>B(PB)),body=(n&mask(PB))^keystream(id),p=body>>B(CKB);
    if((body&mask(CKB))!==check(id,p))return null;
    var s={id:id};
    for(var i=F.length-1;i>=0;i--){s[F[i][0]]=Number(p&mask(F[i][1]));p>>=B(F[i][1])}
    if(s.ver!==1)return null;
    s.owned|=1;if(s.skin>=SK.length)s.skin=0;
    return s;
  }
  /* имя и пароль выводятся из числа (из его id) */
  function nameOf(id){var r=rng('tw-name|'+id);return ADJ[r()%ADJ.length]+' '+NOUN[r()%NOUN.length]+' '+(10+r()%90)}
  function pwOf(id){var r=rng('tw-pw|'+id),A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',o='';for(var i=0;i<6;i++)o+=A[r()%A.length];return o}
  function fmt(c){return c.replace(/(\d{5})(?=\d)/g,'$1 ')}
  function today(){var d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)&0xffff}

  /* ---------- состояние ---------- */
  function commit(){
    code=S?encode(S):'';
    try{if(S)localStorage.setItem(KEY,code);else localStorage.removeItem(KEY)}catch(e){}
    bar();
  }
  function skinOf(){return SK[S?S.skin:0]}
  function owns(i){return!!(S&&(S.owned>>i&1))}
  window.TW={
    /* скин передаётся в игру прямо в её HTML: игра его просто читает */
    inject:function(html){
      var s=skinOf();
      if(!S||s.id==='classic')return html;
      return html.replace('<head>','<head><script>var TWSKIN='+JSON.stringify({p:s.p,rb:!!s.rb})+';<\/script>');
    }
  };
  addEventListener('message',function(e){
    var d=e.data,fr=$('fr');
    if(!S||!d||d.tw!=='res'||!fr||e.source!==fr.contentWindow)return;
    var w=d.w?1:0,st=Math.max(0,Math.min(3,d.s|0)),n=10+w*25+st*5;
    S.games++;S.wins+=w;S.stars+=st;S.coins+=n;commit();toast('+'+n);
  });

  /* ---------- графика ---------- */
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
  function tankSvg(s){
    var p=s.p;
    return '<svg viewBox="-34 -27 68 54" aria-hidden="true"'+(s.rb?' class="rb"':'')+'>'+
      '<rect x="-20" y="-18" width="40" height="9" rx="4" fill="'+p.tr+'"/><rect x="-20" y="9" width="40" height="9" rx="4" fill="'+p.tr+'"/>'+
      '<rect x="-17" y="-11" width="34" height="22" rx="6" fill="'+p.b+'" stroke="'+p.d+'" stroke-width="2.5"/>'+
      '<rect x="-13" y="-8" width="26" height="5" rx="2.5" fill="'+p.l+'" opacity=".55"/>'+
      '<rect x="2" y="-3.5" width="26" height="7" rx="2.5" fill="'+p.b+'" stroke="'+p.d+'" stroke-width="2.5"/>'+
      '<circle cx="-2" cy="0" r="10" fill="'+p.b+'" stroke="'+p.d+'" stroke-width="2.5"/><circle cx="-2" cy="0" r="5" fill="'+p.l+'" stroke="'+p.d+'" stroke-width="1.5"/></svg>';
  }
  function bar(){
    $('tw-acc').innerHTML=tankSvg(skinOf())+'<span class="nm">'+(S?esc(nameOf(S.id)):'Войти')+'</span>';
    $('tw-coins').innerHTML='<i class="coin"></i>'+(S?S.coins:0);
  }
  function toast(n){
    var t=$('tw-toast');t.innerHTML='<i class="coin"></i>'+n;t.classList.add('on');
    clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('on')},2200);
  }
  function codeBox(){
    return '<div class="tw-code" id="tw-code">'+fmt(code)+'</div>'+
      '<div class="tw-row"><button class="tw-btn blue" data-a="copy">Скопировать число</button><span class="tw-ok" id="tw-ok"></span></div>';
  }

  /* ---------- окна ---------- */
  function modal(html,wide,locked){
    mustPick=!!locked;
    var m=$('tw-m');
    m.innerHTML='<div class="tw-box'+(wide?' wide':'')+'" role="dialog" aria-modal="true">'+(locked?'':'<button class="tw-x" data-a="close" aria-label="Закрыть">&#10005;</button>')+html+'</div>';
    m.hidden=false;
    var f=m.querySelector('input');if(f)setTimeout(function(){f.focus()},30);
  }
  function closeModal(){if(mustPick)return;$('tw-m').hidden=true;$('tw-m').innerHTML=''}
  function err(t){var e=$('tw-m').querySelector('.tw-err');if(e)e.textContent=t}

  function showWelcome(){
    modal('<h2>Танчики: аккаунт</h2>'+
      '<p>Аккаунт — это одно секретное число. Из него получаются твоё имя и пароль, а внутри зашифрованы монеты, скины и победы. Число запоминается в этом браузере, пока не нажмёшь «Выйти». Запиши его, чтобы вернуться в аккаунт после выхода или с другого устройства.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="new">Создать аккаунт</button></div>'+
      '<label class="tw-lbl">Уже есть число? Введи его<input class="tw-in" id="tw-in" inputmode="numeric" autocomplete="off" placeholder="00000 00000 ..."></label>'+
      '<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn blue" data-a="enter" data-enter>Войти</button></div>',false,true);
  }
  function showCreated(){
    modal('<h2>Аккаунт создан!</h2>'+
      '<div class="tw-hero">'+tankSvg(skinOf())+'<div><div class="n">'+esc(nameOf(S.id))+'</div><p>Пароль: <b>'+pwOf(S.id)+'</b></p></div></div>'+
      '<p>Твоё секретное число. Имя и пароль получены из него, и только по нему можно вернуться в аккаунт:</p>'+codeBox()+
      '<p>После игр и покупок число меняется, потому что внутри него монеты. Браузер сам запоминает новое, а посмотреть его можно в окне аккаунта.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="close">Я записал, играть!</button></div>');
  }
  function showAccount(){
    if(!S){showWelcome();return}
    var sk=skinOf(),daily=S.day!==today(),nown=0;
    for(var i=0;i<SK.length;i++)if(owns(i))nown++;
    modal('<h2>Аккаунт</h2>'+
      '<div class="tw-hero">'+tankSvg(sk)+'<div><div class="n">'+esc(nameOf(S.id))+'</div><p>Пароль: <b>'+pwOf(S.id)+'</b> · скин: '+sk.n+'</p></div></div>'+
      '<div class="tw-stats"><div><b>'+S.coins+'</b>монет</div><div><b>'+S.games+'</b>игр</div><div><b>'+S.wins+'</b>побед</div><div><b>'+S.stars+'</b>звёзд</div><div><b>'+nown+'/'+SK.length+'</b>скинов</div></div>'+
      '<p>Монеты: 10 за каждую сыгранную игру, 25 за победу и 5 за каждую звезду.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="daily"'+(daily?'':' disabled')+'><i class="coin"></i>'+(daily?'Ежедневный бонус +'+DAILY:'Бонус уже получен сегодня')+'</button>'+
      '<button class="tw-btn blue" data-a="shop">Магазин скинов</button></div>'+
      '<h2 style="font-size:18px">Секретное число</h2>'+codeBox()+
      '<p style="font-size:12px">Число меняется после игр и покупок. Браузер помнит его до нажатия «Выйти»; перед выходом запиши текущее число.</p>'+
      '<div class="tw-row"><button class="tw-btn" data-a="logout">Выйти</button></div>');
  }
  function showShop(){
    if(!S){showWelcome();return}
    var h=SK.map(function(s,i){
      var eq=S.skin===i,b;
      if(eq)b='<button class="tw-btn" disabled>Надет</button>';
      else if(owns(i))b='<button class="tw-btn blue" data-a="equip" data-id="'+i+'">Надеть</button>';
      else b='<button class="tw-btn pri" data-a="buy" data-id="'+i+'"'+(S.coins<s.price?' disabled':'')+'><i class="coin"></i>'+s.price+'</button>';
      return '<div class="tw-sk'+(eq?' eq':'')+'">'+tankSvg(s)+'<div class="n">'+s.n+'</div>'+b+'</div>';
    }).join('');
    modal('<h2>Магазин скинов</h2><div class="tw-row" style="font-size:18px;gap:6px"><i class="coin"></i>'+S.coins+'</div>'+
      '<p>Скин меняет цвет твоего танка во всех играх.</p><div class="tw-shop">'+h+'</div>',true);
  }

  /* ---------- действия ---------- */
  function copy(){
    var ok=function(){var o=$('tw-ok');if(o)o.textContent='Скопировано'};
    var fb=function(){
      var r=document.createRange(),el=$('tw-code');r.selectNodeContents(el);
      var s=getSelection();s.removeAllRanges();s.addRange(r);
      try{if(document.execCommand('copy'))ok()}catch(e){}
    };
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(ok,fb);else fb();
  }
  function act(a,id,btn){
    switch(a){
      case'close':mustPick=false;closeModal();break;
      case'new':{
        var r=new Uint32Array(1);crypto.getRandomValues(r);
        S={id:r[0]&0xffffff,ver:1,coins:WELCOME,owned:1,skin:0,games:0,wins:0,stars:0,day:0};
        commit();showCreated();toast('+'+WELCOME);break;
      }
      case'enter':{
        var s=decode($('tw-in').value);
        if(!s)return err('Такого числа нет. Проверь цифры.');
        S=s;commit();mustPick=false;closeModal();break;
      }
      case'copy':copy();break;
      case'logout':
        if(btn&&!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Точно выйти? Число сотрётся из браузера';btn.classList.add('warn');return}
        S=null;commit();showWelcome();break;
      case'shop':showShop();break;
      case'daily':if(S.day!==today()){S.day=today();S.coins+=DAILY;commit();toast('+'+DAILY);showAccount()}break;
      case'buy':{
        var i=+id;
        if(!owns(i)&&S.coins>=SK[i].price){S.coins-=SK[i].price;S.owned|=1<<i;S.skin=i;commit();showShop()}
        break;
      }
      case'equip':if(owns(+id)){S.skin=+id;commit();showShop()}break;
    }
  }

  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');
    if(b&&$('tw-m').contains(b)){act(b.dataset.a,b.dataset.id,b);return}
    if(e.target===$('tw-m'))closeModal();
  });
  document.addEventListener('keydown',function(e){
    if($('tw-m').hidden)return;
    if(e.code==='Escape'){closeModal();e.stopPropagation()}
    if(e.key==='Enter'&&e.target.tagName==='INPUT'){var p=$('tw-m').querySelector('[data-enter]');if(p)p.click()}
  },true);
  $('tw-acc').addEventListener('click',showAccount);
  $('tw-shop').addEventListener('click',showShop);

  var saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
  S=saved?decode(saved):null;
  if(S){code=encode(S);bar()}else{commit();showWelcome()}
})();
