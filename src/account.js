(function(){
  /* Аккаунт = одно секретное число (монеты, опыт, покупки, имя зашифрованы внутри). Сервера нет.
     Число шифруется паролем игрока (PBKDF2 + AES-GCM) и лежит в cookie 'tw_save'.
     «Запомнить на этом устройстве» кладёт ключ в cookie 'tw_key', чтобы не спрашивать пароль.
     Перенос на другое устройство: файл сохранения (тот же шифр) или резервный код (само число).
     Нужен https или http://localhost: иначе браузер не даёт шифровать (crypto.subtle). */
  var B=BigInt;
  var WELCOME=50,DAILY=50,IDB=24,CKB=16;
  /* старые форматы: только читаем */
  var F1=[['ver',3],['coins',20],['owned',16],['skin',4],['games',16],['wins',16],['stars',16],['day',16]];
  var F2=F1.concat([['adj',5],['noun',5],['nn',7]]);
  /* v3: без звёзд; пули, следы, задания дня */
  var F3=[['ver',3],['coins',20],['games',16],['wins',16],['day',16],
    ['owned',16],['skin',4],['ob',8],['bs',3],['ot',8],['bt',3],
    ['adj',5],['noun',5],['nn',7],
    ['qday',16],['qm',4],['qw',4],['qk',6],['qg',14],['qd',3]];
  function lay(F,ver){var pb=F.reduce(function(s,f){return s+f[1]},0)+CKB;return{F:F,ver:ver,pb:pb,dig:String((B(1)<<B(pb+IDB))-B(1)).length}}
  /* v4: плюс флаг аккаунта разработчика */
  var F4=F3.concat([['dev',1]]);
  var V1=lay(F1,1),V2=lay(F2,2),V3=lay(F3,3),V4=lay(F4,4);
  /* dev-аккаунт: имя и хеш пароля (PBKDF2-SHA256, соль 'tanks-dev-v1', 250000 повторов); сам пароль в коде не хранится */
  var DEV_NAME='Лука',DEV_HASH='036d9a4ad0b8cdb1841b0b20737f8c8ee8b35f239f56f506728e6481ce1314b8';

  var SK=[
    {n:'Классика',price:0,p:{b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'}},
    {n:'Изумрудный',price:100,p:{b:'#5fbf5a',d:'#357d31',l:'#b4e8ae',tr:'#34463a'}},
    {n:'Солнечный',price:100,p:{b:'#f3c33a',d:'#a8761a',l:'#ffe9a8',tr:'#4a4230'}},
    {n:'Сирень',price:150,p:{b:'#a07ae0',d:'#6a45a8',l:'#d3bdf6',tr:'#413a50'}},
    {n:'Мятный',price:150,p:{b:'#3fb5a8',d:'#1f7d73',l:'#9be3da',tr:'#2f4442'}},
    {n:'Фламинго',price:200,p:{b:'#e87fb0',d:'#a8467a',l:'#f8b9d6',tr:'#4a3442'}},
    {n:'Апельсин',price:200,p:{b:'#f08a3a',d:'#a8530f',l:'#fcc796',tr:'#4a3d30'}},
    {n:'Камуфляж',price:300,p:{b:'#7d8f4e',d:'#4b5a2a',l:'#b5c48a',tr:'#3a3d2a'}},
    {n:'Снежный',price:300,p:{b:'#e8eef3',d:'#7f93a6',l:'#ffffff',tr:'#5a6878'}},
    {n:'Ночной',price:400,p:{b:'#4a5060',d:'#1c2029',l:'#8a93a8',tr:'#22252c'}},
    {n:'Шоколад',price:400,p:{b:'#9a6a44',d:'#5a3a20',l:'#d6ad86',tr:'#3a2c22'}},
    {n:'Золотой',price:750,p:{b:'#f5c542',d:'#9c6b0c',l:'#fff6c8',tr:'#5a4a20'}},
    {n:'Радуга',price:1000,rb:1,p:{b:'#f0665a',d:'#a8372f',l:'#ffc2b8',tr:'#3d4650'}}
  ];
  /* формы пуль и следы: номера совпадают с game_head.js */
  var BS=[{n:'Обычная',price:0},{n:'Шар',price:150},{n:'Звезда',price:300},{n:'Ракета',price:400},{n:'Стрела',price:250},{n:'Кубик',price:200}];
  var BT=[{n:'Без следа',price:0},{n:'Дымок',price:150},{n:'Огонь',price:350},{n:'Радуга',price:600},{n:'Искры',price:250},{n:'Плазма',price:450}];
  /* игры: порядок = биты в qg; уровень, с которого игра открыта */
  var GORD=['ctf','hide','practice','king','escort','points','bridge','last','race','defense','fox','murder','dodge','barrelball'];
  var UNL={ctf:1,hide:1,practice:1,king:2,race:3,bridge:4,points:5,escort:6,barrelball:7,dodge:8,last:9,fox:10,defense:11,murder:12};
  var GNAME={ctf:'Захват флага',hide:'Прятки',practice:'Тренировочная площадка',king:'Царь горы',race:'Гонка',bridge:'Стеклянный мост',points:'Контрольные точки',escort:'Эскорт',barrelball:'Бочка-мяч',dodge:'Вышибалы',last:'Последний танк',fox:'Охота на лис',defense:'Оборона базы',murder:'Murder Mystery'};
  var QT={
    m:{n:[2,3,4],r:[30,40,50],t:function(n){return'Сыграй '+n+' '+pl(n,'матч','матча','матчей')}},
    w:{n:[1,2,3],r:[40,60,80],t:function(n){return'Победи '+n+' '+pl(n,'раз','раза','раз')}},
    k:{n:[5,10,15],r:[30,50,70],t:function(n){return'Уничтожь '+n+' '+pl(n,'танк','танка','танков')}},
    g:{n:[2,3],r:[40,60],t:function(n){return'Сыграй в '+n+' разные игры'}}
  };
  var ADJ=['Храбрый','Быстрый','Хитрый','Ловкий','Грозный','Весёлый','Меткий','Смелый','Тихий','Шустрый','Бравый','Лихой','Зоркий','Мудрый','Стальной','Бодрый','Звёздный','Северный','Огненный','Ледяной','Лесной','Песчаный','Дерзкий','Бесстрашный','Удачливый','Громкий','Отважный','Озорной','Упрямый','Неуловимый','Железный','Ночной'];
  var NOUN=['Барсук','Ёж','Бобр','Волк','Лис','Медведь','Енот','Тигр','Орёл','Сокол','Кот','Пёс','Хомяк','Суслик','Лось','Кабан','Ястреб','Филин','Краб','Дракон','Носорог','Пингвин','Тюлень','Жук','Шмель','Ворон','Варан','Гепард','Бизон','Мамонт','Танкист','Капитан'];

  var $=function(id){return document.getElementById(id)};
  var S=null,code='',mustPick=false,KEY='tw_code',curGame=null,shopTab=0,toastQ=[],toastBusy=false;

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
  function keystream(id,pb){
    var r=rng('tw-key|'+id),v=B(0);
    for(var i=0;i*32<pb;i++)v=(v<<B(32))|B(r());
    return v&mask(pb);
  }
  function check(id,p){return B(cyrb128('tw-chk|'+id+'|'+p.toString(36))[0]&0xffff)}
  function encode(s){
    var L=V4,F=L.F,PB=L.pb,p=B(0);s.ver=4;
    F.forEach(function(f){p=(p<<B(f[1]))|B(Math.max(0,Math.min(s[f[0]]|0,Math.pow(2,f[1])-1)))});
    var body=((p<<B(CKB))|check(s.id,p))^keystream(s.id,PB);
    return((B(s.id)<<B(PB))|body).toString().padStart(L.dig,'0');
  }
  function decodeAs(n,L){
    var F=L.F,PB=L.pb;
    if(n>>B(PB+IDB))return null;
    var id=Number(n>>B(PB)),body=(n&mask(PB))^keystream(id,PB),p=body>>B(CKB);
    if((body&mask(CKB))!==check(id,p))return null;
    var s={id:id};
    for(var i=F.length-1;i>=0;i--){s[F[i][0]]=Number(p&mask(F[i][1]));p>>=B(F[i][1])}
    return s.ver===L.ver?s:null;
  }
  function decode(str){
    var d=String(str).replace(/\D/g,'');
    if(!d||d.length>V3.dig)return null;
    var n=B(d),s=decodeAs(n,V4)||decodeAs(n,V3)||(d.length<=V2.dig&&decodeAs(n,V2))||(d.length<=V1.dig&&decodeAs(n,V1));
    if(!s)return null;
    if(s.ver===1){var g=genName(s.id);s.adj=g[0];s.noun=g[1];s.nn=g[2]}
    if(s.ver<3){s.ob=1;s.bs=0;s.ot=1;s.bt=0;s.qday=0;s.qm=s.qw=s.qk=s.qg=s.qd=0;delete s.stars}
    if(s.ver<4)s.dev=0;
    if(s.nn>89)s.nn=0;
    s.owned|=1;s.ob|=1;s.ot|=1;
    if(s.skin>=SK.length)s.skin=0;if(s.bs>=BS.length)s.bs=0;if(s.bt>=BT.length)s.bt=0;
    return s;
  }
  function genName(id){var r=rng('tw-name|'+id);return[r()%ADJ.length,r()%NOUN.length,r()%90]}
  function nameOf(s){if(s.dev)return DEV_NAME;return ADJ[s.adj]+' '+NOUN[s.noun]+' '+(10+s.nn)}
  function fmt(c){return c.replace(/(\d{5})(?=\d)/g,'$1 ')}
  function today(){var d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)&0xffff}
  function pl(n,a,b,c){var m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c}
  function bits(x){var c=0;while(x){c+=x&1;x>>>=1}return c}

  /* ---------- уровни ---------- */
  function xp(s){return s.games*20+s.wins*30}
  function need(n){return 15*n*(n-1)} /* опыт, нужный для уровня n */
  function level(s){var n=1;while(xp(s)>=need(n+1))n++;return n}
  function lvl(s){return s.dev?99:level(s)} /* для открытия игр */

  /* ---------- задания дня ---------- */
  function quests(s,day){
    var r=rng('tw-q|'+s.id+'|'+day),k=['m','w','k','g'];
    for(var i=k.length-1;i>0;i--){var j=r()%(i+1),t=k[i];k[i]=k[j];k[j]=t}
    return k.slice(0,3).map(function(t){var q=QT[t],v=r()%q.n.length;return{t:t,n:q.n[v],r:q.r[v],txt:q.t(q.n[v])}});
  }
  function qprog(s,q){
    if(s.qday!==today())return 0;
    return q.t==='m'?s.qm:q.t==='w'?s.qw:q.t==='k'?s.qk:bits(s.qg);
  }
  function rollDay(){if(S.qday!==today()){S.qday=today();S.qm=S.qw=S.qk=S.qg=S.qd=0}}

  /* ---------- пароль и хранение ---------- */
  var KEYC=null,SALT=null,REM=false,saving=Promise.resolve(),pendingSave=null,ITER=250000;
  function ck(n){var m=document.cookie.match(new RegExp('(?:^|;\\s*)'+n+'=([^;]*)'));return m&&m[1]?decodeURIComponent(m[1]):null}
  function setCk(n,v){try{document.cookie=n+'='+(v?encodeURIComponent(v):'')+';path=/;SameSite=Strict;max-age='+(v?400*864e2:0)}catch(e){}}
  function b64(u){var s='';for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function unb64(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
  function rnd(n){var u=new Uint8Array(n);crypto.getRandomValues(u);return u}
  function derive(pw,salt){
    return crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']).then(function(base){
      return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:ITER,hash:'SHA-256'},base,{name:'AES-GCM',length:256},true,['encrypt','decrypt']);
    });
  }
  function parseSave(v){
    var p=String(v||'').trim().split('.');
    if(p.length!==4||p[0]!=='1')return null;
    try{return{salt:unb64(p[1]),iv:unb64(p[2]),ct:unb64(p[3]),raw:p.join('.')}}catch(e){return null}
  }
  function seal(){
    if(!S||!KEYC)return;
    var iv=rnd(12),k=KEYC,salt=SALT;
    return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(code)).then(function(ct){
      if(k===KEYC)setCk('tw_save','1.'+b64(salt)+'.'+b64(iv)+'.'+b64(new Uint8Array(ct)));
    });
  }
  function unseal(sv,key){return crypto.subtle.decrypt({name:'AES-GCM',iv:sv.iv},key,sv.ct).then(function(pt){return decode(new TextDecoder().decode(pt))})}
  function remember(on){
    REM=!!on;
    if(REM&&KEYC){var k=KEYC;crypto.subtle.exportKey('raw',k).then(function(r){if(REM&&k===KEYC)setCk('tw_key',b64(new Uint8Array(r)))})}
    else setCk('tw_key',null);
  }
  function commit(){
    code=S?encode(S):'';bar();
    if(S&&KEYC)saving=saving.then(seal,seal);
  }
  function setPassword(pw,rem){ /* новый пароль для текущего S */
    SALT=rnd(16);
    return derive(pw,SALT).then(function(k){
      KEYC=k;commit();remember(rem);
      setCk('tw_code',null);try{localStorage.removeItem(KEY)}catch(e){} /* следы старой версии без пароля */
    });
  }
  function checkPw(){
    var a=$('tw-pw').value,b=$('tw-pw2').value;
    if(a.length<6){err('Пароль должен быть не короче 6 символов');return null}
    if(a!==b){err('Пароли не совпадают');return null}
    return a;
  }
  function busy(btn,on){if(btn){btn.disabled=on;if(on){btn.dataset.t=btn.textContent;btn.textContent='Секунду…'}else if(btn.dataset.t)btn.textContent=btn.dataset.t}}
  function exportFile(){
    saving.then(function(){
      var v=ck('tw_save');if(!v)return;
      var blob=new Blob(['Танчики: файл сохранения аккаунта «'+nameOf(S)+'».\nОткрыть: «Загрузить файл сохранения» на экране входа, затем ввести пароль.\n'+v+'\n'],{type:'text/plain'});
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tanks-'+nameOf(S).replace(/\s+/g,'-')+'.txt';
      document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);
    });
  }
  function importFile(){
    var f=document.createElement('input');f.type='file';f.accept='.txt,text/plain';
    f.onchange=function(){
      var file=f.files&&f.files[0];if(!file)return;
      file.text().then(function(t){
        var m=t.match(/(^|\s)(1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/),sv=m&&parseSave(m[2]);
        if(!sv){toast('Это не файл сохранения');return}
        showLogin(sv,'Сохранение из файла');
      });
    };
    f.click();
  }
  function owns(m,i){return!!(m>>i&1)}

  /* ---------- связь с игрой ---------- */
  window.TW={
    canOpen:function(k){
      if(!S)return false;
      var n=UNL[k]||1;
      if(lvl(S)>=n)return true;
      toast('&#128274; Откроется на '+n+' уровне');return false;
    },
    inject:function(html,k){
      curGame=k||null;
      if(!S)return html;
      var s=SK[S.skin],c={bs:S.bs,bt:S.bt};
      if(S.skin){c.p=s.p;c.rb=!!s.rb}
      return html.replace('<head>','<head><script>var TWSKIN='+JSON.stringify(c)+';<\/script>');
    }
  };
  addEventListener('message',function(e){
    var d=e.data,fr=$('fr');
    if(!S||!d||d.tw!=='res'||!fr||e.source!==fr.contentWindow)return;
    result(curGame,d.w?1:0,Math.max(0,Math.min(15,d.k|0)));
  });
  function result(gk,w,k){
    rollDay();
    var lv0=level(S),gain=10+w*25+k*3;
    S.games++;S.wins+=w;S.coins+=gain;
    S.qm=Math.min(15,S.qm+1);S.qw=Math.min(15,S.qw+w);S.qk=Math.min(63,S.qk+k);
    var gi=GORD.indexOf(gk);if(gi>=0)S.qg|=1<<gi;
    toast('<i class="coin"></i>+'+gain+(k?' <small>(уничтожено: '+k+')</small>':''));
    quests(S,S.qday).forEach(function(q,i){
      if(!owns(S.qd,i)&&qprog(S,q)>=q.n){S.qd|=1<<i;S.coins+=q.r;toast('Задание «'+q.txt+'» <i class="coin"></i>+'+q.r)}
    });
    var lv1=level(S);
    if(lv1>lv0){
      var bonus=50*(lv1-lv0);S.coins+=bonus;
      var opened=GORD.filter(function(g){return UNL[g]>lv0&&UNL[g]<=lv1}).map(function(g){return GNAME[g]});
      toast('Уровень '+lv1+'! <i class="coin"></i>+'+bonus+(opened.length?' <small>Открыто: '+opened.join(', ')+'</small>':''));
    }
    commit();
  }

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
  function star(r1,r2){var o=[];for(var i=0;i<10;i++){var r=i%2?r2:r1,a=i*Math.PI/5;o.push((Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1))}return o.join(' ')}
  /* пуля с хвостом для витрины; рисунки повторяют game_head.js */
  function shotSvg(bs,bt){
    var sk=SK[S?S.skin:0],l=sk.p.l,d=sk.p.d,t='',i,sh;
    if(bt===1)for(i=1;i<=5;i++)t+='<circle cx="'+(-8-i*6)+'" r="'+(2+i*.9)+'" fill="#9aa3ab" opacity="'+(.45*(1-i/6)).toFixed(2)+'"/>';
    if(bt===2)for(i=1;i<=6;i++)t+='<circle cx="'+(-6-i*5)+'" r="'+Math.max(1,4.5-i*.55)+'" fill="'+(i<2?'#fff3a0':i<4?'#ffb02e':'#e9645a')+'" opacity="'+(1-i/7).toFixed(2)+'"/>';
    if(bt===3)for(i=0;i<7;i++)t+='<rect x="'+(-11-(i+1)*4.4)+'" y="-2.5" width="4.9" height="5" fill="hsl('+i*50+',85%,60%)"/>';
    if(bt===4)for(i=0;i<8;i++)t+='<circle cx="'+(-8-((i*37)%30))+'" cy="'+(((i*53)%9)-4.5)+'" r="1.6" fill="#ffe066"/>';
    if(bt===5)t='<path d="M-40 0H-4" stroke="rgba(94,200,255,.4)" stroke-width="7" stroke-linecap="round"/><path d="M-40 0H-4" stroke="#d8f6ff" stroke-width="2" stroke-linecap="round"/>';
    var a=' fill="'+l+'" stroke="'+d+'" stroke-width="2" stroke-linejoin="round"';
    sh=bs===1?'<circle r="5"'+a+'/>':bs===2?'<polygon points="'+star(7.5,3)+'"'+a+'/>':
      bs===3?'<path d="M-7 -3H3L9 0L3 3H-7L-10 6L-9 0L-10 -6Z"'+a+'/>':
      bs===4?'<path d="M-9 -1.5H2V-4.5L9 0L2 4.5V1.5H-9Z"'+a+'/>':
      bs===5?'<rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(20)"'+a+'/>':
      '<rect x="-6" y="-3.5" width="12" height="7" rx="3.5"'+a+'/>';
    return '<svg viewBox="-46 -13 62 26" aria-hidden="true"'+(sk.rb?' class="rb"':'')+'>'+t+sh+'</svg>';
  }
  function bar(){
    $('tw-acc').innerHTML=tankSvg(SK[S?S.skin:0])+'<span class="nm">'+(S?esc(nameOf(S)):'Войти')+'</span>';
    $('tw-coins').innerHTML='<i class="coin"></i>'+(S?(S.dev?'&infin;':S.coins):0);
    var lv=S?level(S):1,x=S?xp(S):0,a=need(lv),b=need(lv+1);
    if(S&&S.dev){$('tw-lvl').innerHTML='DEV';locks();return}
    $('tw-lvl').innerHTML='Ур. '+lv+'<span class="xpb"><i style="width:'+Math.round(100*(x-a)/(b-a))+'%"></i></span>';
    locks();
  }
  function locks(){
    var lv=S?lvl(S):99;
    document.querySelectorAll('.game[data-g]').forEach(function(el){
      var n=UNL[el.dataset.g]||1,lk=el.querySelector('.lock'),off=lv<n;
      el.classList.toggle('locked',off);
      if(off&&!lk){lk=document.createElement('div');lk.className='lock';el.appendChild(lk)}
      if(lk){if(off)lk.innerHTML='&#128274; Уровень '+n;else lk.remove()}
    });
  }
  function toast(html){toastQ.push(html);if(!toastBusy)nextToast()}
  function nextToast(){
    var t=$('tw-toast'),h=toastQ.shift();
    if(h===undefined){toastBusy=false;return}
    toastBusy=true;t.innerHTML=h;t.classList.add('on');
    setTimeout(function(){t.classList.remove('on');setTimeout(nextToast,350)},2000);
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

  function remBox(on){return '<label class="tw-chk"><input type="checkbox" id="tw-rem"'+(on?' checked':'')+'> Запомнить на этом устройстве (не спрашивать пароль)</label>'}
  function showWelcome(){
    var sv=parseSave(ck('tw_save'));
    if(sv)return showLogin(sv,'С возвращением!');
    modal('<h2>Танчики</h2>'+
      '<p>Создай аккаунт: в нём копятся монеты, опыт и покупки. Аккаунт защищён паролем, и войти в него можешь только ты. Сервера нет: всё хранится в этом браузере.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="newform">Создать аккаунт</button></div>'+
      '<div class="tw-row"><button class="tw-link" data-a="import">Загрузить файл сохранения</button><button class="tw-link" data-a="codeform">Войти по резервному коду</button><button class="tw-link" data-a="devform">Разработчик</button></div>',false,true);
  }
  function showLogin(sv,title){
    pendingSave=sv;
    modal('<h2>'+title+'</h2><p>Введи пароль от аккаунта.</p>'+
      '<label class="tw-lbl">Пароль<input class="tw-in" id="tw-pw" type="password" autocomplete="current-password"></label>'+
      remBox(false)+'<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="login" data-enter>Войти</button></div>'+
      '<div class="tw-row"><button class="tw-link" data-a="import">Загрузить файл сохранения</button><button class="tw-link" data-a="codeform">Войти по резервному коду</button><button class="tw-link" data-a="newform">Новый аккаунт</button><button class="tw-link" data-a="devform">Разработчик</button></div>',false,true);
  }
  function pwForm(title,text,action){
    var other=action==='create'&&ck('tw_save');
    modal('<h2>'+title+'</h2><p>'+text+'</p>'+
      (other?'<p style="color:#a8372f">Аккаунт, который уже сохранён в этом браузере, будет заменён. Если он нужен, сначала войди в него и скачай файл сохранения.</p>':'')+
      '<label class="tw-lbl">Пароль: не короче 6 символов, лучше 3–4 слова<input class="tw-in" id="tw-pw" type="password" autocomplete="new-password"></label>'+
      '<label class="tw-lbl">Повтори пароль<input class="tw-in" id="tw-pw2" type="password" autocomplete="new-password"></label>'+
      remBox(action==='chpw'&&REM)+'<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="'+action+'" data-enter>Готово</button>'+(action==='create'?'<button class="tw-btn" data-a="back">Назад</button>':'')+'</div>',false,action!=='chpw');
  }
  function showDevForm(){
    modal('<h2>Вход разработчика</h2>'+
      (ck('tw_save')?'<p style="color:#a8372f">Аккаунт, сохранённый в этом браузере, будет заменён аккаунтом разработчика.</p>':'')+
      '<label class="tw-lbl">Имя<input class="tw-in" id="tw-dn" autocomplete="username"></label>'+
      '<label class="tw-lbl">Пароль<input class="tw-in" id="tw-pw" type="password" autocomplete="current-password"></label>'+
      remBox(false)+'<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="devlogin" data-enter>Войти</button><button class="tw-btn" data-a="back">Назад</button></div>',false,true);
  }
  function devCheck(pw){
    return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']).then(function(k){
      return crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode('tanks-dev-v1'),iterations:ITER,hash:'SHA-256'},k,256);
    }).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return(x<16?'0':'')+x.toString(16)}).join('')===DEV_HASH});
  }
  function showCodeForm(){
    modal('<h2>Резервный код</h2><p>Введи длинное число из окна аккаунта.</p>'+
      '<label class="tw-lbl">Код<input class="tw-in" id="tw-in" inputmode="numeric" autocomplete="off" placeholder="00000 00000 ..."></label>'+
      '<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="enter" data-enter>Дальше</button><button class="tw-btn" data-a="back">Назад</button></div>',false,true);
  }
  function showCreated(){
    modal('<h2>Аккаунт создан!</h2>'+
      '<div class="tw-hero">'+tankSvg(SK[S.skin])+'<div><div class="n">'+esc(nameOf(S))+'</div><p>Имя можно поменять в окне аккаунта.</p></div></div>'+
      '<p>Аккаунт защищён твоим паролем. Чтобы играть на другом устройстве, скачай в окне аккаунта файл сохранения и открой его там.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="close">Играть!</button><button class="tw-btn" data-a="help">Как получить монеты</button></div>');
  }
  function sel(id,list,v){
    return '<select class="tw-in" id="'+id+'">'+list.map(function(t,i){return'<option value="'+i+'"'+(i===v?' selected':'')+'>'+t+'</option>'}).join('')+'</select>';
  }
  var NN=[];for(var k=10;k<100;k++)NN.push(String(k));
  function pickName(){return[+$('tw-adj').value,+$('tw-noun').value,+$('tw-nn').value]}
  function namePreview(){
    var n=pickName();$('tw-name').textContent=nameOf({adj:n[0],noun:n[1],nn:n[2]});
    $('tw-sname').disabled=n[0]===S.adj&&n[1]===S.noun&&n[2]===S.nn;
  }
  function questsHtml(){
    var day=today(),done=S.qday===day?S.qd:0;
    return '<div class="tw-qs">'+quests(S,day).map(function(q,i){
      var p=Math.min(q.n,qprog(S,q)),ok=owns(done,i);
      return '<div class="tw-q'+(ok?' ok':'')+'"><span>'+(ok?'&#10004; ':'')+q.txt+'</span><span class="pr">'+p+'/'+q.n+'</span><span class="rw"><i class="coin"></i>'+q.r+'</span></div>';
    }).join('')+'</div>';
  }
  function showAccount(){
    if(!S){showWelcome();return}
    var daily=S.day!==today(),lv=level(S),x=xp(S),a=need(lv),b=need(lv+1),nown=bits(S.owned)+bits(S.ob)+bits(S.ot)-3;
    var next=GORD.filter(function(g){return UNL[g]===lv+1}).map(function(g){return GNAME[g]});
    modal('<h2>Аккаунт</h2>'+
      '<div class="tw-hero">'+tankSvg(SK[S.skin])+'<div><div class="n" id="tw-name">'+esc(nameOf(S))+'</div></div></div>'+
      '<div class="tw-lv"><b>Уровень '+lv+'</b><span class="xpb big"><i style="width:'+Math.round(100*(x-a)/(b-a))+'%"></i></span><span>'+(x-a)+'/'+(b-a)+' опыта</span></div>'+
      (next.length?'<p>На '+(lv+1)+' уровне откроется: '+next.join(', ')+'. Опыт: 20 за матч и ещё 30 за победу.</p>':'<p>Все игры открыты!</p>')+
      '<div class="tw-stats"><div><b>'+S.coins+'</b>монет</div><div><b>'+S.games+'</b>игр</div><div><b>'+S.wins+'</b>побед</div><div><b>'+nown+'</b>покупок</div></div>'+
      '<h2 style="font-size:18px">Задания дня</h2>'+questsHtml()+
      '<div class="tw-row"><button class="tw-btn pri" data-a="daily"'+(daily?'':' disabled')+'><i class="coin"></i>'+(daily?'Ежедневный бонус +'+DAILY:'Бонус уже получен сегодня')+'</button>'+
      '<button class="tw-btn blue" data-a="shop">Магазин</button><button class="tw-btn" data-a="help">Как получить монеты</button></div>'+
      (S.dev?'<p><b>Аккаунт разработчика:</b> бесконечные монеты, все игры открыты, всё в магазине бесплатно.</p>':
      '<h2 style="font-size:18px">Конструктор имени</h2>'+
      '<div class="tw-name">'+sel('tw-adj',ADJ,S.adj)+sel('tw-noun',NOUN,S.noun)+sel('tw-nn',NN,S.nn)+'</div>'+
      '<div class="tw-row"><button class="tw-btn blue" data-a="rname">Случайное</button><button class="tw-btn pri" data-a="sname" id="tw-sname" disabled>Сохранить имя</button></div>')+
      '<h2 style="font-size:18px">Защита и перенос</h2>'+
      '<label class="tw-chk"><input type="checkbox" id="tw-rem2"'+(REM?' checked':'')+'> Запомнить на этом устройстве (не спрашивать пароль)</label>'+
      '<div class="tw-row"><button class="tw-btn blue" data-a="export">Скачать файл сохранения</button><button class="tw-btn" data-a="chpwform">Сменить пароль</button></div>'+
      '<p style="font-size:12px">Файл сохранения зашифрован паролем: открыть его на другом устройстве можно только с паролем.</p>'+
      '<details><summary style="cursor:pointer;font-size:14px">Резервный код</summary>'+
      '<p style="font-size:12px;margin:6px 0">По этому числу можно войти без пароля, поэтому никому его не показывай. Оно меняется после игр и покупок.</p>'+codeBox()+'</details>'+
      '<div class="tw-row"><button class="tw-btn" data-a="logout">Выйти</button><span style="flex:1"></span><button class="tw-btn" data-a="forget">Удалить с этого устройства</button></div>');
  }
  function showHelp(){
    var rows=[['Сыграть матч','+10'],['Победа','+25'],['Уничтоженный танк','+3 (до 15 за матч)'],['Задание дня','+30…80, три задания каждый день'],['Новый уровень','+50'],['Ежедневный бонус','+'+DAILY+' раз в день (в окне аккаунта)']];
    modal('<h2>Как получить монеты</h2><div class="tw-help">'+rows.map(function(r){return'<div><span>'+r[0]+'</span><b><i class="coin"></i>'+r[1]+'</b></div>'}).join('')+'</div>'+
      '<p>Тренировочная площадка монет и опыта не даёт. Монеты тратятся в магазине на скины танка, формы пуль и следы.</p>'+
      '<div class="tw-row">'+(S?'<button class="tw-btn blue" data-a="shop">В магазин</button><button class="tw-btn" data-a="acc">Аккаунт</button>':'')+'</div>');
  }
  function showShop(){
    if(!S){showWelcome();return}
    var tabs=['Скины','Пули','Следы'],list=[SK,BS,BT][shopTab],m=[S.owned,S.ob,S.ot][shopTab],eqi=[S.skin,S.bs,S.bt][shopTab];
    var h=list.map(function(s,i){
      var eq=eqi===i,b,pic=shopTab===0?tankSvg(s):shopTab===1?shotSvg(i,0):shotSvg(S.bs,i);
      if(eq)b='<button class="tw-btn" disabled>Выбрано</button>';
      else if(owns(m,i))b='<button class="tw-btn blue" data-a="equip" data-id="'+i+'">Выбрать</button>';
      else b='<button class="tw-btn pri" data-a="buy" data-id="'+i+'"'+(S.coins<s.price&&!S.dev?' disabled':'')+'><i class="coin"></i>'+s.price+'</button>';
      return '<div class="tw-sk'+(eq?' eq':'')+'">'+pic+'<div class="n">'+s.n+'</div>'+b+'</div>';
    }).join('');
    modal('<h2>Магазин</h2><div class="tw-row"><div class="tw-tabs">'+tabs.map(function(t,i){return'<button class="tw-btn'+(i===shopTab?' blue':'')+'" data-a="tab" data-id="'+i+'">'+t+'</button>'}).join('')+'</div>'+
      '<span style="flex:1"></span><span style="display:inline-flex;gap:6px;align-items:center;font-size:18px"><i class="coin"></i>'+S.coins+'</span></div>'+
      '<p>'+['Скин меняет цвет твоего танка во всех играх.','Форма твоих снарядов во всех играх со стрельбой.','След, который тянется за твоими снарядами.'][shopTab]+
      ' <a href="#" data-a="help">Как получить монеты?</a></p><div class="tw-shop">'+h+'</div>',true);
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
      case'newform':pwForm('Новый аккаунт','Придумай пароль. Без него в аккаунт не войти, поэтому запомни его.','create');break;
      case'back':pendingSave=null;showWelcome();break;
      case'codeform':showCodeForm();break;
      case'devform':showDevForm();break;
      case'devlogin':{
        var dn=$('tw-dn').value.trim(),dp=$('tw-pw').value,drem=$('tw-rem').checked;
        if(dn.toLowerCase()!==DEV_NAME.toLowerCase())return err('Неверное имя или пароль');
        busy(btn,true);
        devCheck(dp).then(function(ok){
          if(!ok){busy(btn,false);err('Неверное имя или пароль');return}
          var r=new Uint32Array(1);crypto.getRandomValues(r);
          S={id:r[0]&0xffffff,ver:4,dev:1,coins:0,games:0,wins:0,day:0,owned:(1<<SK.length)-1,skin:0,ob:(1<<BS.length)-1,bs:0,ot:(1<<BT.length)-1,bt:0,adj:0,noun:0,nn:0,qday:0,qm:0,qw:0,qk:0,qg:0,qd:0};
          return setPassword(dp,drem).then(function(){mustPick=false;closeModal();toast('Режим разработчика')});
        });
        break;
      }
      case'import':importFile();break;
      case'export':exportFile();break;
      case'chpwform':pwForm('Сменить пароль','Старый пароль перестанет работать, а старые файлы сохранения откроются только старым паролем.','chpw');break;
      case'create':{
        var pw=checkPw();if(!pw)return;
        var r=new Uint32Array(1);crypto.getRandomValues(r);
        var nid=r[0]&0xffffff,g=genName(nid),rem=$('tw-rem').checked;
        busy(btn,true);
        S={id:nid,ver:4,dev:0,coins:WELCOME,games:0,wins:0,day:0,owned:1,skin:0,ob:1,bs:0,ot:1,bt:0,adj:g[0],noun:g[1],nn:g[2],qday:0,qm:0,qw:0,qk:0,qg:0,qd:0};
        setPassword(pw,rem).then(function(){mustPick=false;showCreated();toast('<i class="coin"></i>+'+WELCOME)});
        break;
      }
      case'login':{
        var sv=pendingSave,pw2=$('tw-pw').value,rem2=$('tw-rem').checked;
        if(!sv||!pw2)return err('Введи пароль');
        busy(btn,true);
        derive(pw2,sv.salt).then(function(k){
          return unseal(sv,k).then(function(st){
            if(!st)throw 0;
            S=st;KEYC=k;SALT=sv.salt;pendingSave=null;setCk('tw_save',sv.raw);
            commit();remember(rem2);mustPick=false;closeModal();
          });
        }).catch(function(){busy(btn,false);err('Неверный пароль')});
        break;
      }
      case'enter':{
        var st=decode($('tw-in').value);
        if(!st)return err('Такого кода нет. Проверь цифры.');
        S=st;KEYC=null;bar();
        pwForm('Придумай пароль','Код подошёл! Теперь придумай пароль: дальше вход будет по нему.','setpw');
        break;
      }
      case'setpw':case'chpw':{
        var pw3=checkPw();if(!pw3)return;
        busy(btn,true);
        setPassword(pw3,$('tw-rem').checked).then(function(){mustPick=false;if(a==='chpw'){showAccount();toast('Пароль изменён')}else closeModal()});
        break;
      }
      case'copy':copy();break;
      case'logout':S=null;KEYC=null;remember(false);bar();showWelcome();break;
      case'forget':
        if(btn&&!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Точно? Без файла сохранения аккаунт не вернуть';btn.classList.add('warn');return}
        S=null;KEYC=null;remember(false);setCk('tw_save',null);bar();showWelcome();break;
      case'acc':showAccount();break;
      case'help':showHelp();break;
      case'shop':showShop();break;
      case'tab':shopTab=+id;showShop();break;
      case'daily':if(S.day!==today()){S.day=today();S.coins+=DAILY;commit();toast('<i class="coin"></i>+'+DAILY);showAccount()}break;
      case'rname':{
        var q=new Uint32Array(3);crypto.getRandomValues(q);
        $('tw-adj').value=q[0]%ADJ.length;$('tw-noun').value=q[1]%NOUN.length;$('tw-nn').value=q[2]%90;namePreview();break;
      }
      case'sname':{var n=pickName();S.adj=n[0];S.noun=n[1];S.nn=n[2];commit();showAccount();toast('Имя сохранено');break}
      case'buy':case'equip':{
        var i=+id,F=['owned','ob','ot'][shopTab],E=['skin','bs','bt'][shopTab],L=[SK,BS,BT][shopTab];
        if(!L[i])break;
        if(a==='buy'){if(owns(S[F],i)||(S.coins<L[i].price&&!S.dev))break;if(!S.dev)S.coins-=L[i].price;S[F]|=1<<i}
        if(owns(S[F],i)){S[E]=i;commit();showShop()}
        break;
      }
    }
  }

  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');
    if(b&&$('tw-m').contains(b)){e.preventDefault();act(b.dataset.a,b.dataset.id,b);return}
    if(e.target===$('tw-m'))closeModal();
  });
  document.addEventListener('change',function(e){
    if(/^tw-(adj|noun|nn)$/.test(e.target.id))namePreview();
    if(e.target.id==='tw-rem2')remember(e.target.checked);
  });
  document.addEventListener('keydown',function(e){
    if($('tw-m').hidden)return;
    if(e.code==='Escape'){closeModal();e.stopPropagation()}
    if(e.key==='Enter'&&e.target.tagName==='INPUT'){var p=$('tw-m').querySelector('[data-enter]');if(p)p.click()}
  },true);
  $('tw-acc').addEventListener('click',showAccount);
  $('tw-lvl').addEventListener('click',showAccount);
  $('tw-shop').addEventListener('click',showShop);

  /* ---------- запуск ---------- */
  bar();
  (function(){
    if(!(window.crypto&&crypto.subtle)){
      modal('<h2>Открой игру через localhost</h2><p>Браузер разрешает шифровать аккаунт только на https или http://localhost. Сейчас страница открыта по-другому (например, как файл).</p>',false,true);
      return;
    }
    var sv=parseSave(ck('tw_save')),kr=ck('tw_key'),old=null;
    try{old=ck('tw_code')||localStorage.getItem(KEY)}catch(e){}
    /* освежаем cookie при каждом открытии: срок (400 дней, в Safari 7) отсчитывается заново */
    if(sv)setCk('tw_save',sv.raw);
    if(kr)setCk('tw_key',kr);
    if(sv&&kr){ /* запомненное устройство */
      crypto.subtle.importKey('raw',unb64(kr),'AES-GCM',true,['encrypt','decrypt']).then(function(k){
        return unseal(sv,k).then(function(st){if(!st)throw 0;S=st;KEYC=k;SALT=sv.salt;REM=true;commit()});
      }).catch(function(){setCk('tw_key',null);showWelcome()});
    }else if(sv)showWelcome();
    else if(old&&decode(old)){ /* прошлая версия: число лежало открыто, просим задать пароль */
      S=decode(old);bar();
      pwForm('Придумай пароль','Теперь аккаунт защищается паролем, и войти в него сможешь только ты.','setpw');
    }else showWelcome();
  })();
})();
