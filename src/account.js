(function(){
  /* Аккаунты в Supabase (Auth): вход по имени и паролю с любого устройства.
     Прогресс (монеты, опыт, покупки, задания) упакован в число encode() и хранится в user_metadata.tw.
     Онлайн-игра — net.js. */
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
  /* v5: плюс взрывы (купленные и выбранный) */
  var F5=F4.concat([['oe',8],['bx',3]]);
  /* v6: больше места под покупки: до 24 скинов и по 16 пуль, следов и взрывов */
  var W6={owned:24,skin:5,ob:16,bs:4,ot:16,bt:4,oe:16,bx:4};
  var F6=F5.map(function(f){return[f[0],W6[f[0]]||f[1]]});
  /* v7: места под новогодние (и будущие) покупки: до 30 скинов, пуль, следов и взрывов */
  var W7={owned:30,skin:6,ob:30,bs:5,ot:30,bt:5,oe:30,bx:5};
  var F7=F5.map(function(f){return[f[0],W7[f[0]]||f[1]]});
  var V1=lay(F1,1),V2=lay(F2,2),V3=lay(F3,3),V4=lay(F4,4),V5=lay(F5,5),V6=lay(F6,6),V7=lay(F7,7);
  var DEV_NAME='WinnerAll'; /* флаг разработчика ставится на сервере (app_metadata.dev) */
  var ALL_SHOP=['criogen','аннисс','anniss','winnerall']; /* этим аккаунтам открыто всё в магазине (имена уникальны, сравниваем без регистра) */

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
    {n:'Радуга',price:1000,rb:1,p:{b:'#f0665a',d:'#a8372f',l:'#ffc2b8',tr:'#3d4650'}},
    {n:'Лазурный',price:250,p:{b:'#35b6e6',d:'#1a7aa8',l:'#a8e6fa',tr:'#2f4650'}},
    {n:'Вишнёвый',price:250,p:{b:'#c4274a',d:'#7e1230',l:'#f08aa2',tr:'#47282f'}},
    {n:'Лайм',price:300,p:{b:'#a6dd2f',d:'#6a9418',l:'#dcf79a',tr:'#3d4a22'}},
    {n:'Пустыня',price:300,p:{b:'#d9b779',d:'#9a7a3c',l:'#f2e0b4',tr:'#4a4030'}},
    {n:'Графит',price:350,p:{b:'#6b717b',d:'#363b43',l:'#b9bec6',tr:'#25282d'}},
    {n:'Персик',price:350,p:{b:'#ffa383',d:'#c96a4a',l:'#ffd5c4',tr:'#4d3a33'}},
    {n:'Индиго',price:400,p:{b:'#4a4fc4',d:'#262a82',l:'#a5a9f0',tr:'#2e2f4f'}},
    {n:'Лава',price:500,p:{b:'#3a2a2a',d:'#1a1010',l:'#ff7a2e',tr:'#2a1a1a'}},
    {n:'Розовое золото',price:650,p:{b:'#e8a598',d:'#a8665a',l:'#fde0d8',tr:'#52403c'}},
    {n:'Космос',price:900,p:{b:'#2b1f5c',d:'#120c33',l:'#9a7cff',tr:'#1c1a2e'}},
    /* Новый год */
    {n:'Дед Мороз',price:500,p:{b:'#d8262f',d:'#8a1118',l:'#ffffff',tr:'#eceef2'}},
    {n:'Ёлка',price:450,p:{b:'#2f8f4a',d:'#175a2c',l:'#ffd23f',tr:'#5a3a1e'}},
    {n:'Снегурочка',price:450,p:{b:'#9fd8ff',d:'#4b8fc4',l:'#ffffff',tr:'#c93a4a'}},
    {n:'Леденец',price:400,p:{b:'#ffffff',d:'#d8262f',l:'#ffb8be',tr:'#d8262f'}},
    {n:'Пряник',price:350,p:{b:'#c98a4e',d:'#7a4a22',l:'#ffe9c8',tr:'#f6f0e4'}}
  ];
  /* формы пуль и следы: номера совпадают с game_head.js */
  var BS=[{n:'Обычная',price:0},{n:'Шар',price:150},{n:'Звезда',price:300},{n:'Ракета',price:400},{n:'Стрела',price:250},{n:'Кубик',price:200},{n:'Капля',price:200},{n:'Сердце',price:300},{n:'Молния',price:350},{n:'Ромб',price:250},{n:'Крест',price:250},{n:'Кольцо',price:300},{n:'Месяц',price:350},{n:'Треугольник',price:200},{n:'Шестерня',price:450},{n:'Искра',price:400},{n:'Ёлочка',price:250},{n:'Снежинка',price:300},{n:'Конфета',price:250},{n:'Рождественская звезда',price:400}];
  var BX=[{n:'Обычный',price:0},{n:'Конфетти',price:200},{n:'Лёд',price:300},{n:'Кольцо',price:350},{n:'Токсик',price:400},{n:'Звездопад',price:500},{n:'Салют',price:400},{n:'Огненный шар',price:450},{n:'Дым',price:250},{n:'Лепестки',price:350},{n:'Сердечки',price:450},{n:'Электро',price:500},{n:'Слизь',price:300},{n:'Золотой дождь',price:550},{n:'Призраки',price:450},{n:'Чёрная дыра',price:700},{n:'Новогодний салют',price:500},{n:'Ёлочные шары',price:450},{n:'Метель',price:400},{n:'Взрыв-ёлка',price:600}];
  var BT=[{n:'Без следа',price:0},{n:'Дымок',price:150},{n:'Огонь',price:350},{n:'Радуга',price:600},{n:'Искры',price:250},{n:'Плазма',price:450},{n:'Снег',price:250},{n:'Сердечки',price:400},{n:'Лёд',price:350},{n:'Токсин',price:300},{n:'Золото',price:500},{n:'Тень',price:300},{n:'Пунктир',price:200},{n:'Зигзаг',price:450},{n:'Звёзды',price:500},{n:'Лава',price:550},{n:'Гирлянда',price:400},{n:'Леденцовая лента',price:350},{n:'Хвоя',price:300},{n:'Бенгальский огонь',price:450}];
  /* игры: порядок = биты в qg; уровень, с которого игра открыта */
  /* новогодний эксклюзив: до 20 января (включительно), потом в магазине их уже не купить (купленные остаются навсегда), а игра пропадает */
  var NY_END=new Date(2027,0,21).getTime(),NYX=Date.now()>=NY_END;
  var NYF=[SK.length-5,16,16,16]; /* первый новогодний номер: скины, пули, следы, взрывы */
  function isNY(tab,i){return i>=NYF[tab]}
  /* 31 декабря всё новогоднее стоит 200 монет */
  var _nd=new Date(),NYSALE=_nd.getMonth()===11&&_nd.getDate()===31;
  function priceOf(L,tab,i){return NYSALE&&isNY(tab,i)?200:L[i].price}
  if(NYX){var nst=document.createElement('style');nst.textContent='.game[data-g="xmas"]{display:none!important}';(document.head||document.documentElement).appendChild(nst)}
  var GORD=['ctf','hide','practice','tankrun','king','escort','points','bridge','last','race','defense','fox','murder','dodge','barrelball','hats','crusher','arms','tankfight','xmas','invaders','ice','jet','golf'];
  var UNL={ctf:1,hide:1,practice:1,tankrun:1,king:2,race:3,bridge:4,points:5,escort:6,barrelball:7,dodge:8,last:9,fox:10,defense:11,murder:12,hats:3,crusher:6,arms:9,tankfight:4,xmas:1,golf:1,jet:2,invaders:2,ice:3};
  var GNAME={tankrun:'Танкобег',ctf:'Захват флага',hide:'Прятки',practice:'Тренировочная площадка',king:'Царь горы',race:'Гонка',bridge:'Стеклянный мост',points:'Контрольные точки',escort:'Эскорт',barrelball:'Бочка-мяч',dodge:'Вышибалы',last:'Последний танк',fox:'Охота на лис',defense:'Оборона базы',murder:'Zero Alarm',hats:'Fuse Panic',crusher:'Titan Rage',arms:'Arms Race',tankfight:'CrateRush',xmas:'Ёлочный забег',invaders:'Танкоиды',ice:'Танки на льду',jet:'Реактивный танк',golf:'Рикошет-гольф'};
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
    var L=V7,F=L.F,PB=L.pb,p=B(0);s.ver=7;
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
    if(!d||d.length>V7.dig)return null;
    var n=B(d),s=decodeAs(n,V7)||decodeAs(n,V6)||decodeAs(n,V5)||decodeAs(n,V4)||decodeAs(n,V3)||(d.length<=V2.dig&&decodeAs(n,V2))||(d.length<=V1.dig&&decodeAs(n,V1));
    if(!s)return null;
    if(s.ver===1){var g=genName(s.id);s.adj=g[0];s.noun=g[1];s.nn=g[2]}
    if(s.ver<3){s.ob=1;s.bs=0;s.ot=1;s.bt=0;s.qday=0;s.qm=s.qw=s.qk=s.qg=s.qd=0;delete s.stars}
    if(s.ver<4)s.dev=0;
    if(s.ver<5){s.oe=1;s.bx=0}
    if(s.nn>89)s.nn=0;
    s.owned|=1;s.ob|=1;s.ot|=1;s.oe|=1;
    if(s.skin>=SK.length)s.skin=0;if(s.bs>=BS.length)s.bs=0;if(s.bt>=BT.length)s.bt=0;if(s.bx>=BX.length)s.bx=0;
    return s;
  }
  function genName(id){var r=rng('tw-name|'+id);return[r()%ADJ.length,r()%NOUN.length,r()%90]}
  function nameOf(s){if(s.name)return s.dev||!window.TWNICK||TWNICK.valid(s.name)?s.name:TWNICK.fallback(s.uid||s.id);if(s.dev)return DEV_NAME;return ADJ[s.adj]+' '+NOUN[s.noun]+' '+(10+s.nn)}
  function fmt(c){return c.replace(/(\d{5})(?=\d)/g,'$1 ')}
  function today(){var d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)&0xffff}
  function pl(n,a,b,c){var m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<12||h>14)?b:c}
  function bits(x){var c=0;while(x){c+=x&1;x>>>=1}return c}

  /* ---------- уровни ---------- */
  function xp(s){return s.games*20+s.wins*30}
  function need(n){return 15*n*(n-1)} /* опыт, нужный для уровня n */
  function level(s){var n=1;while(xp(s)>=need(n+1))n++;return n}
  function lvl(s){return s.dev||s.ua?99:level(s)} /* для открытия игр */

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

  /* ---------- аккаунт в Supabase ----------
     Вход по имени и паролю через Supabase Auth: имя превращается во внутреннюю почту p<hex>@players.tanks.game.
     Прогресс — число из encode() в user_metadata.tw. Флаг разработчика — app_metadata.dev (его ставит только админ).
     В cookie tw_rt лежит токен обновления сессии; «Запомнить меня» = cookie на 400 дней, иначе до закрытия браузера. */
  var SB_URL='https://cxhpcmgtvuhxhqhjryth.supabase.co',SB_KEY='sb_publishable_yX0EWf3P33twsEOIH3gtfQ_eLynPpj-';
  var SESSION=null,REM=false,pushT=null,refreshT=null,dirty=false;
  function ck(n){var m=document.cookie.match(new RegExp('(?:^|;\\s*)'+n+'=([^;]*)'));return m&&m[1]?decodeURIComponent(m[1]):null}
  /* вкладка админа «войти как игрок»: cookie не трогаем, чтобы не сбить вход админа в других вкладках */
  var IMP=/^#imp=/.test(location.hash)?decodeURIComponent(location.hash.slice(5)).split('|'):null;
  if(IMP)try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  function setCk(n,v,keep){if(IMP)return;try{document.cookie=n+'='+(v?encodeURIComponent(v):'')+';path=/;SameSite=Strict'+(v?(keep?';max-age='+400*864e2:''):';max-age=0')}catch(e){}}
  function api(path,o){
    o=o||{};var h={apikey:SB_KEY,'Content-Type':'application/json'};
    if(o.auth&&SESSION)h.Authorization='Bearer '+SESSION.access_token;
    return fetch(SB_URL+path,{method:o.method||(o.body?'POST':'GET'),headers:h,body:o.body?JSON.stringify(o.body):undefined,keepalive:!!o.keepalive})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(d){
        if(!r.ok){var e=new Error(d.msg||d.error_description||d.message||('HTTP '+r.status));e.code=d.error_code||d.error||'';e.status=r.status;throw e}
        return d;
      })});
  }
  function email(n){var b=new TextEncoder().encode(n.trim().toLowerCase()),h='';for(var i=0;i<b.length;i++)h+=(b[i]<16?'0':'')+b[i].toString(16);return'p'+h+'@players.tanks.game'}
  function authErr(e){
    if(e.code==='user_already_exists')return'Это имя уже занято';
    if(e.code==='invalid_credentials')return'Неверное имя или пароль';
    if(e.code==='weak_password')return'Пароль слишком простой';
    if(/rate_limit/.test(e.code)||e.status===429)return'Слишком много попыток. Подожди минуту';
    if(e instanceof TypeError)return'Нет связи с сервером. Проверь интернет';
    return'Ошибка: '+e.message;
  }
  function setSession(d,rem){
    SESSION=d;REM=!!rem;
    setCk('tw_rt',d.refresh_token,REM);setCk('tw_rm',REM?'1':'',REM);
    clearTimeout(refreshT);
    refreshT=setTimeout(function(){refresh().catch(function(){})},Math.max(30,(d.expires_in||3600)-120)*1000);
  }
  function refresh(){
    var rt=SESSION?SESSION.refresh_token:ck('tw_rt');
    if(!rt)return Promise.reject(new Error('нет сессии'));
    return api('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:rt}}).then(function(d){setSession(d,REM||ck('tw_rm')==='1');return d});
  }
  function fromUser(u){
    var md=u.user_metadata||{},s=md.tw?decode(md.tw):null;
    if(!s)s=newState(false);
    s.name=String(md.name||'Игрок');s.uid=u.id;
    FR=Array.isArray(md.fr)?md.fr.filter(function(f){return f&&typeof f.id==='string'}).slice(0,100):[];
    s.dev=u.app_metadata&&u.app_metadata.dev?1:0;
    if(s.dev||ALL_SHOP.indexOf(s.name.trim().toLowerCase())>=0){s.owned=(1<<SK.length)-1;s.ob=(1<<BS.length)-1;s.ot=(1<<BT.length)-1;s.oe=(1<<BX.length)-1}
    return s;
  }
  /* ---------- перевод старых имён на английский ---------- */
  var TRL={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
  function englishName(old,uid,salt){
    if(String(old).trim().toLowerCase()==='лука')return 'WinnerAll';
    var o=String(old).toLowerCase(),r='';
    for(var i=0;i<o.length;i++)r+=TRL[o[i]]!==undefined?TRL[o[i]]:o[i];
    r=r.replace(/[^a-z0-9 _-]/g,'').replace(/\s+/g,' ').trim();
    r=r.charAt(0).toUpperCase()+r.slice(1);
    if(salt)r=r.slice(0,13)+(10+Math.floor(Math.random()*90));
    r=r.slice(0,16);
    if(r.length<3)r=(r+'Player').slice(0,16);
    if(window.TWNICK&&!TWNICK.valid(r))r=TWNICK.fallback(uid||'');
    return r;
  }
  function migrateName(u){
    var md=u.user_metadata||{},old=String(md.name||'');
    if(!old||md.nm1||(window.TWNICK?TWNICK.valid(old):/^[A-Za-z0-9 _-]{3,16}$/.test(old)))return;
    function attempt(n,left){
      var nn=englishName(old,u.id,n);
      return api('/auth/v1/user',{method:'PUT',auth:true,body:{email:email(nn),data:{name:nn,nm1:1,nmo:old}}})
        .then(function(){return{nn:nn,login:true}})
        .catch(function(e){
          if(left>0&&/already|registered|exists|taken/i.test(String(e&&(e.message||e.msg||e))))return attempt(n+1,left-1);
          /* смена входа не удалась: меняем только отображаемое имя, вход остаётся по прежнему имени */
          return api('/auth/v1/user',{method:'PUT',auth:true,body:{data:{name:nn,nm1:1,nmo:old}}}).then(function(){return{nn:nn,login:false}});
        });
    }
    attempt(0,3).then(function(r){
      var nn=r.nn;
      if(S){S.name=nn;bar()}
      modal('<h2>Имя обновлено</h2><p>В связи с обновлением ваше имя переведено на английский:</p>'+
        '<div class="tw-hero"><div><div class="n">'+esc(old)+' &rarr; '+esc(nn)+'</div></div></div>'+
        (r.login?'<p>Это был последний вход под русским именем. Дальше входите с новым именем <b>'+esc(nn)+'</b> и прежним паролем.</p>'
                :'<p>В игре вы теперь <b>'+esc(nn)+'</b>, а входить пока можно по прежнему имени <b>'+esc(old)+'</b> и тем же паролем.</p>')+
        '<div class="tw-row"><button class="tw-btn pri" data-a="close">Понятно</button></div>');
    }).catch(function(){});
  }
  function signedIn(d,rem){setSession(d,rem);S=fromUser(d.user);code=encode(S);bar();mustPick=false;closeModal();migrateName(d.user);if(window.TWADM)TWADM.login()}
  function push(keepalive){
    clearTimeout(pushT);pushT=null;
    if(!S||!SESSION||!dirty)return;
    dirty=false;
    api('/auth/v1/user',{method:'PUT',auth:true,body:{data:{tw:code}},keepalive:keepalive}).catch(function(e){
      dirty=true;
      if(e.status===401)refresh().then(function(){push()}).catch(function(){});
      else pushT=setTimeout(push,5000);
    });
  }
  function commit(){
    code=S?encode(S):'';bar();if(window.TWADM&&TWADM.touch)TWADM.touch();
    if(window.TWCG&&S)cgSave(code);
    if(S&&SESSION){dirty=true;clearTimeout(pushT);pushT=setTimeout(push,1200)}
  }
  addEventListener('pagehide',function(){push(true)});
  function newState(dev){
    var r=new Uint32Array(1);crypto.getRandomValues(r);var nid=r[0]&0xffffff,g=genName(nid);
    return{id:nid,ver:7,dev:0,coins:WELCOME,games:0,wins:0,day:0,owned:1,skin:0,ob:1,bs:0,ot:1,bt:0,oe:1,bx:0,
      adj:g[0],noun:g[1],nn:g[2],qday:0,qm:0,qw:0,qk:0,qg:0,qd:0};
  }
  function checkName(n){
    return window.TWNICK?TWNICK.check(n).msg:'';
  }
  function checkPw(){
    var a=$('tw-pw').value,b=$('tw-pw2').value;
    if(a.length<6){err('Пароль должен быть не короче 6 символов');return null}
    if(a!==b){err('Пароли не совпадают');return null}
    return a;
  }
  function busy(btn,on){if(btn){btn.disabled=on;if(on){btn.dataset.t=btn.textContent;btn.textContent='Секунду…'}else if(btn.dataset.t)btn.textContent=btn.dataset.t}}
  function owns(m,i){return!!(m>>i&1)}

  /* ---------- связь с игрой ---------- */
  window.TW={
    t:function(s){return window.TWI18N?TWI18N.t(s):s},
    canOpen:function(k){
      if(!S)return false;
      if(window.TWNET&&TWNET.allow(k))return true;
      var n=UNL[k]||1;
      if(lvl(S)>=n)return true;
      toast('&#128274; Откроется на '+n+' уровне');return false;
    },
    inject:function(html,k){
      curGame=k||null;
      if(window.TWNET)TWNET.opened(curGame);
      var FH='<style>'+(window.TWFONT||'')+'</style>';
      if(!S)return html.replace('<head>','<head>'+FH);
      var s=SK[S.skin],c={bs:S.bs,bt:S.bt,bx:S.bx|0};
      if(S.skin){c.p=s.p;c.rb=!!s.rb}
      var on=window.TWNET&&TWNET.active(k)?'var TWON='+JSON.stringify({g:k})+';':'';
      return html.replace('<head>','<head>'+FH+'<script>var TWSKIN='+JSON.stringify(c)+';'+on+'<\/script>');
    },
    /* для онлайна (net.js) */
    me:function(){
      if(!S||!S.uid)return null;
      var s=SK[S.skin];
      return{id:S.uid,name:nameOf(S),skin:{p:S.skin?s.p:null,rb:S.skin?!!s.rb:false,bs:S.bs|0,bt:S.bt|0,bx:S.bx|0}};
    },
    canPlay:function(k){return!!S&&k!=='practice'&&lvl(S)>=(UNL[k]||1)},
    gname:function(k){return GNAME[k]||k},
    modal:function(h,w){modal(h,w)},closeModal:closeModal,toast:toast,login:function(){showWelcome()},
    /* для админ-окна и новостей (admin.js) */
    S:function(){return S},decode:decode,esc:esc,refresh:function(){bar()},commit:commit,logout:function(){act('logout')},
    rpc:function(fn,body){return SESSION?api('/rest/v1/rpc/'+fn,{auth:true,body:body||{}}).catch(function(e){if(e.status===401)return refresh().then(function(){return api('/rest/v1/rpc/'+fn,{auth:true,body:body||{}})});throw e}):Promise.reject(new Error('нет сессии'))},
    /* как в магазине: название, цена и картинка каждого предмета (для выбора подарка в админке) */
    shop:function(){var bs=S?S.bs:0;function m(L,f){return L.map(function(x,i){return{n:x.n,price:x.price,pic:f(x,i)}})}
      return{skin:m(SK,function(x){return tankSvg(x)}),bullet:m(BS,function(x,i){return shotSvg(i,0)}),trail:m(BT,function(x,i){return shotSvg(bs,i)}),boom:m(BX,function(x,i){return boomSvg(i)})}},
    items:function(){var n=function(L){return L.map(function(x){return x.n})};return{skin:n(SK),bullet:n(BS),trail:n(BT),boom:n(BX)}},
    own:function(kind,i){var F={skin:'owned',bullet:'ob',trail:'ot',boom:'oe'}[kind];if(F&&i>=0)S[F]|=1<<i},
    allOwned:function(){S.owned=(1<<SK.length)-1;S.ob=(1<<BS.length)-1;S.ot=(1<<BT.length)-1;S.oe=(1<<BX.length)-1},
    friends:function(){return FR.slice()},account:showAccount,
    addFriend:function(id,n){if(FR.some(function(f){return f.id===id}))return;FR.push({id:id,n:String(n).slice(0,20)});saveFR();toast(esc(n)+' теперь в друзьях')},
    delFriend:function(id){FR=FR.filter(function(f){return f.id!==id});saveFR()}
  };
  var FR=[];
  function saveFR(){
    if(window.TWCG){cgSet('fr',JSON.stringify(FR));return}
    if(!SESSION)return;
    api('/auth/v1/user',{method:'PUT',auth:true,body:{data:{fr:FR}}}).catch(function(e){
      if(e.status===401)refresh().then(saveFR).catch(function(){});
    });
  }
  addEventListener('message',function(e){
    var d=e.data,fr=$('fr');
    if(!S||!d||d.tw!=='res'||!fr||e.source!==fr.contentWindow)return;
    result(curGame,d.w?1:0,Math.max(0,Math.min(15,d.k|0)));
  });
  /* тренировка: +100 монет за рекорд упражнения, по одному разу в день на каждое */
  var PRAC={dodge:'100 уклонений',shoot:'100% меткости на 50 выстрелах',drive:'5 колец за 10 секунд'};
  addEventListener('message',function(e){
    var d=e.data,fr=$('fr');
    if(!S||!d||d.tw!=='bonus'||!PRAC[d.k]||!fr||e.source!==fr.contentWindow||curGame!=='practice')return;
    var key='twprac',st={};
    try{st=JSON.parse(localStorage.getItem(key)||'{}')}catch(x){}
    var t=today();if(st.d!==t)st={d:t};
    if(st[d.k]){toast('Награда «'+PRAC[d.k]+'» сегодня уже получена');return}
    st[d.k]=1;try{localStorage.setItem(key,JSON.stringify(st))}catch(x){}
    S.coins+=100;toast('«'+PRAC[d.k]+'» <i class="coin"></i>+100');commit();
  });
  function result(gk,w,k){
    rollDay();
    var lv0=level(S),gain=10+w*25+k*3;
    S.games++;S.wins+=w;S.coins+=gain;
    S.qm=Math.min(15,S.qm+1);S.qw=Math.min(15,S.qw+w);S.qk=Math.min(63,S.qk+k);
    var gi=GORD.indexOf(gk);if(gi>=0)S.qg|=1<<(gi%14); /* в числе аккаунта на qg всего 14 бит */
    toast('<i class="coin"></i>+'+gain+(k?' <small>(уничтожено: '+k+')</small>':''));
    quests(S,S.qday).forEach(function(q,i){
      if(!owns(S.qd,i)&&qprog(S,q)>=q.n){S.qd|=1<<i;S.coins+=q.r;toast('Задание «'+q.txt+'» <i class="coin"></i>+'+q.r)}
    });
    var lv1=level(S);
    if(lv1>lv0){
      var bonus=50*(lv1-lv0);S.coins+=bonus;
      var opened=GORD.filter(function(g){return UNL[g]>lv0&&UNL[g]<=lv1}).map(function(g){return GNAME[g]});
      toast('Уровень '+lv1+'! <i class="coin"></i>+'+bonus+(opened.length?' <small>Открыто: '+opened.join(', ')+'</small>':''));
      if(window.TWCG){TWCG.happy();cgPct()}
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
  var SHP={'6': '10,0 -0.5,3.0 -3.2,4.5 -6.3,4.0 -8.3,1.6 -8.3,-1.6 -6.3,-4.0 -3.2,-4.5 -0.5,-3.0', '7': '-1.7,-0.0 -2.6,-0.3 -3.9,-1.9 -3.5,-4.3 -1.4,-5.4 1.1,-4.3 3.3,-1.9 5.0,-0.3 5.8,-0.0 5.0,0.3 3.3,1.9 1.1,4.3 -1.4,5.4 -3.5,4.3 -3.9,1.9 -2.6,0.3', '8': '-9,3 -1,-1 -4,-1 9,-5 1,1 4,1', '9': '-9,0 0,-4.5 9,0 0,4.5', '10': '-2,-7 2,-7 2,-2 7,-2 7,2 2,2 2,7 -2,7 -2,2 -7,2 -7,-2 -2,-2', '12': '-3.4,4.9 -2.1,5.6 -0.5,6.0 1.0,5.9 2.5,5.4 3.9,4.6 4.9,3.4 5.6,2.1 6.0,0.5 5.9,-1.0 5.4,-2.5 4.6,-3.9 3.4,-4.9 2.1,-5.6 0.5,-6.0 -1.0,-5.9 -2.5,-5.4 -3.5,-4.9 -1.7,-4.9 -0.1,-4.3 1.2,-3.2 2.1,-1.7 2.4,0.0 2.1,1.7 1.2,3.2 -0.1,4.3 -1.7,4.9', '13': '10,0 -7,-6 -7,6', '14': '5.3,-1.5 7.4,-1.2 7.4,1.2 5.3,1.5 4.8,2.7 6.1,4.4 4.4,6.1 2.7,4.8 1.5,5.3 1.2,7.4 -1.2,7.4 -1.5,5.3 -2.7,4.8 -4.4,6.1 -6.1,4.4 -4.8,2.7 -5.3,1.5 -7.4,1.2 -7.4,-1.2 -5.3,-1.5 -4.8,-2.7 -6.1,-4.4 -4.4,-6.1 -2.7,-4.8 -1.5,-5.3 -1.2,-7.4 1.2,-7.4 1.5,-5.3 2.7,-4.8 4.4,-6.1 6.1,-4.4 4.8,-2.7', '15': '0,-8 2,-2 8,0 2,2 0,8 -2,2 -8,0 -2,-2'};
  /* пуля с хвостом для витрины; рисунки повторяют game_head.js */
  function shotSvg(bs,bt){
    var sk=SK[S?S.skin:0],l=sk.p.l,d=sk.p.d,t='',i,sh;
    if(bt===1)for(i=1;i<=5;i++)t+='<circle cx="'+(-8-i*6)+'" r="'+(2+i*.9)+'" fill="#9aa3ab" opacity="'+(.45*(1-i/6)).toFixed(2)+'"/>';
    if(bt===2)for(i=1;i<=6;i++)t+='<circle cx="'+(-6-i*5)+'" r="'+Math.max(1,4.5-i*.55)+'" fill="'+(i<2?'#fff3a0':i<4?'#ffb02e':'#e9645a')+'" opacity="'+(1-i/7).toFixed(2)+'"/>';
    if(bt===3)for(i=0;i<7;i++)t+='<rect x="'+(-11-(i+1)*4.4)+'" y="-2.5" width="4.9" height="5" fill="hsl('+i*50+',85%,60%)"/>';
    if(bt===4)for(i=0;i<8;i++)t+='<circle cx="'+(-8-((i*37)%30))+'" cy="'+(((i*53)%9)-4.5)+'" r="1.6" fill="#ffe066"/>';
    if(bt===5)t='<path d="M-40 0H-4" stroke="rgba(94,200,255,.4)" stroke-width="7" stroke-linecap="round"/><path d="M-40 0H-4" stroke="#d8f6ff" stroke-width="2" stroke-linecap="round"/>';
    if(bt===6)for(i=0;i<8;i++)t+='<circle cx="'+(-8-((i*29)%32))+'" cy="'+(((i*47)%11)-5.5)+'" r="1.9" fill="#f4fbff" stroke="#9fd3ee" stroke-width="1"/>';
    if(bt===7)for(i=1;i<=3;i++)t+='<text x="'+(-8-i*10)+'" y="'+(3+(i%2?-2:2))+'" font-size="10" fill="#ff7aa8" opacity="'+(1-i*.2).toFixed(2)+'">&#9829;</text>';
    if(bt===8)for(i=1;i<=4;i++)t+='<polygon points="'+(-6-i*8-3.5)+',0 '+(-6-i*8)+',-3.5 '+(-6-i*8+3.5)+',0 '+(-6-i*8)+',3.5" fill="#bdeeff" stroke="#4aa8d8" stroke-width="1" opacity="'+(1-i*.15).toFixed(2)+'"/>';
    if(bt===9)for(i=1;i<=5;i++)t+='<circle cx="'+(-6-i*6)+'" cy="'+((i%2?-1.5:1.5))+'" r="'+(3.8-i*.5)+'" fill="#7bd85a" opacity="'+(.7-i*.1).toFixed(2)+'"/>';
    if(bt===10)for(i=0;i<9;i++)t+='<circle cx="'+(-8-((i*31)%34))+'" cy="'+(((i*53)%9)-4.5)+'" r="'+(1.3+i%3*.5)+'" fill="'+(i%2?'#fff3a0':'#ffd23f')+'"/>';
    if(bt===11)for(i=1;i<=6;i++)t+='<circle cx="'+(-4-i*6)+'" r="'+(5.5-i*.6)+'" fill="#2b2f3a" opacity="'+(.5-i*.07).toFixed(2)+'"/>';
    if(bt===12)t='<path d="M-40 0H-6" stroke="#2b3a2f" stroke-width="4.6" stroke-linecap="round" stroke-dasharray="5 6"/><path d="M-40 0H-6" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 6"/>';
    if(bt===13)t='<polyline points="-42,0 -36,-4 -30,4 -24,-4 -18,4 -12,-3 -6,0" fill="none" stroke="#ffd23f" stroke-width="2.4" stroke-linejoin="round"/>';
    if(bt===14)for(i=1;i<=3;i++)t+='<polygon points="'+(-4-i*12)+',-5 '+(-3-i*12)+',-1 '+(1-i*12)+',0 '+(-3-i*12)+',1 '+(-4-i*12)+',5 '+(-5-i*12)+',1 '+(-9-i*12)+',0 '+(-5-i*12)+',-1" fill="#ffd23f" stroke="#a8761a" stroke-width="1" opacity="'+(1-i*.2).toFixed(2)+'"/>';
    if(bt===15)for(i=1;i<=6;i++)t+='<circle cx="'+(-5-i*5.5)+'" cy="'+((i%2?-1.4:1.4))+'" r="'+Math.max(1,4.6-i*.55)+'" fill="'+(i%3===0?'#3a1a10':i%2?'#ff5a1f':'#ffb02e')+'" opacity="'+(1-i/7).toFixed(2)+'"/>';
    if(bt===16)for(i=1;i<=6;i++)t+='<circle cx="'+(-4-i*6)+'" cy="'+(i%2?-2:2)+'" r="2.2" fill="'+['#ff4d5a','#ffd23f','#5be07b','#fff'][i%4]+'" opacity="'+(1-i/8).toFixed(2)+'"/>';
    if(bt===17)for(i=0;i<7;i++)t+='<rect x="'+(-11-(i+1)*4.4)+'" y="-2.8" width="4.9" height="5.6" fill="'+(i%2?'#fff':'#e23a46')+'"/>';
    if(bt===18)for(i=1;i<=5;i++)t+='<polygon points="'+(-6-i*7)+',-4 '+(-2-i*7)+',0 '+(-6-i*7)+',4" fill="#3fa05a" opacity="'+(1-i*.15).toFixed(2)+'"/>';
    if(bt===19)for(i=0;i<9;i++)t+='<circle cx="'+(-8-((i*37)%32))+'" cy="'+(((i*53)%11)-5.5)+'" r="'+(1+i%3*.6)+'" fill="'+(i%2?'#fff3a0':'#fff')+'"/>';
    var a=' fill="'+l+'" stroke="'+d+'" stroke-width="2" stroke-linejoin="round"';
    sh=bs===1?'<circle r="5"'+a+'/>':bs===2?'<polygon points="'+star(7.5,3)+'"'+a+'/>':
      bs===3?'<path d="M-7 -3H3L9 0L3 3H-7L-10 6L-9 0L-10 -6Z"'+a+'/>':
      bs===4?'<path d="M-9 -1.5H2V-4.5L9 0L2 4.5V1.5H-9Z"'+a+'/>':
      bs===5?'<rect x="-4.5" y="-4.5" width="9" height="9" transform="rotate(20)"'+a+'/>':
      bs===11?'<circle r="5.2" fill="none" stroke="'+d+'" stroke-width="4.6"/><circle r="5.2" fill="none" stroke="'+l+'" stroke-width="2.2"/>':
      SHP[bs]?'<polygon points="'+SHP[bs]+'"'+a+'/>':
      '<rect x="-6" y="-3.5" width="12" height="7" rx="3.5"'+a+'/>';
    return '<svg viewBox="-46 -13 62 26" aria-hidden="true"'+(sk.rb?' class="rb"':'')+'>'+t+sh+'</svg>';
  }
  /* значок взрыва в магазине: цвета те же, что в twBoom (game_head.js) */
  var BXV=[['#ffb02e','#ff7a2e','#fff3c4','#ffd23f'],['#ff5d5d','#ffd23f','#5ec8ff','#7be07b','#c58bff','#ff8fd0'],['#e8fbff','#9fe3ff','#5ec8ff','#ffffff'],['#fff3c4','#ffd23f','#ffb02e'],['#9be34a','#5fbf5a','#2f7d32','#d6ff7a'],['#fff7b0','#ffd23f','#ffffff','#ffe066'],['#ffd23f','#ff5d5d','#5ec8ff','#ffffff'],['#fff3a0','#ffb02e','#ff5a1f','#c0301a'],['#8a8d93','#b8bbc1','#ffb02e'],['#ffc2d9','#ff8fb8','#ffffff'],['#ff8fb8','#ff5d7d','#ffd0e0'],['#e8fbff','#7be3ff','#ffffff'],['#7be07b','#b06bff','#c4f56a'],['#ffd23f','#fff3a0','#ffb02e'],['#ffffff','#bcd2ff','#e6dcff'],['#9a7cff','#3a1f78','#1a1030'],['#ffffff','#e23a46','#ffd23f','#ffffff'],['#e23a46','#ffd23f','#ffffff','#2f8f4a'],['#ffffff','#cfeaff','#9fd3ee'],['#2f8f4a','#3fb85a','#ffd23f','#175a2c']];
  SHP[16]='10,0 5,-3 7,-3 1,-6 3,-6 -5,-9 -5,-2 -9,-2 -9,2 -5,2 -5,9 3,6 1,6 7,3 5,3';
  SHP[17]=star(8,2.5);
  SHP[18]='-10,-5 -5,-1.5 5,-1.5 10,-5 10,5 5,1.5 -5,1.5 -10,5';
  SHP[19]=(function(){var o=[];for(var i=0;i<16;i++){var r=i%2?3.5:9,a=i*Math.PI/8;o.push((Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1))}return o.join(' ')})();
  function boomSvg(i){
    var c=BXV[i]||BXV[0],t='',k,n=i===3?12:14,r=i===3?15:6+(i===5?4:0);
    for(k=0;k<n;k++){var a=k*Math.PI*2/n+(i===3?0:k%3*.15),d=i===3?r:6+(k%3)*5.5;
      t+='<circle cx="'+(Math.cos(a)*d).toFixed(1)+'" cy="'+(Math.sin(a)*d).toFixed(1)+'" r="'+(i===5?(k%2?1.6:2.8):(i===3?2.4:2+(k%3)*.7))+'" fill="'+c[k%c.length]+'"/>'}
    if(i!==3)t='<circle r="5" fill="'+c[0]+'" opacity=".85"/>'+t;
    return '<svg viewBox="-24 -16 48 32" aria-hidden="true">'+t+'</svg>';
  }
  var nyShown=false;
  function bar(){
    if(S&&!nyShown&&nameOf(S)==='WinnerAll'){nyShown=true;setTimeout(function(){if(window.TWNYplay)TWNYplay()},900)}
    var av=window.TWCG&&TWCG.user&&TWCG.user.profilePictureUrl;
    $('tw-acc').innerHTML=(av?'<img class="tw-cgav" alt="" src="'+esc(av)+'" onerror="this.remove()">':tankSvg(SK[S?S.skin:0]))+'<span class="nm">'+(S?esc(nameOf(S)):'Войти')+'</span>';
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

  /* ---------- окна ---------- */
  function modal(html,wide,locked){
    mustPick=!!locked;
    var m=$('tw-m');
    m.innerHTML='<div class="tw-box'+(wide?' wide':'')+'" role="dialog" aria-modal="true">'+(locked?'':'<button class="tw-x" data-a="close" aria-label="Закрыть">&#10005;</button>')+html+(locked?'<div class="tw-row"><button class="tw-btn" data-a="lang">&#127760; Язык / Language</button></div>':'')+'</div>';
    m.hidden=false;
    var f=m.querySelector('input');if(f)setTimeout(function(){f.focus()},30);
  }
  function closeModal(){if(mustPick)return;$('tw-m').hidden=true;$('tw-m').innerHTML=''}
  function err(t){var e=$('tw-m').querySelector('.tw-err');if(e)e.textContent=t}

  function remBox(on){return '<label class="tw-chk"><input type="checkbox" id="tw-rem"'+(on?' checked':'')+'> Запомнить меня</label>'}
  function showWelcome(){
    if(window.TWCG)return;
    modal('<h2>Вход</h2>'+
      '<label class="tw-lbl">Имя<input class="tw-in" id="tw-nm" maxlength="15" autocomplete="username"></label>'+
      '<label class="tw-lbl">Пароль<input class="tw-in" id="tw-pw" type="password" autocomplete="current-password"></label>'+
      remBox(true)+'<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="login" data-enter>Войти</button><button class="tw-btn blue" data-a="regform">Зарегистрироваться</button></div>',false,true);
  }
  function showRegister(){
    modal('<h2>Регистрация</h2>'+
      '<label class="tw-lbl">Ник (английские буквы, цифры, _ и -; 3–16 символов)<input class="tw-in" id="tw-nm" maxlength="16" autocomplete="username"></label>'+
      '<label class="tw-lbl">Пароль: не короче 6 символов, лучше 3–4 слова<input class="tw-in" id="tw-pw" type="password" autocomplete="new-password"></label>'+
      '<label class="tw-lbl">Повтори пароль<input class="tw-in" id="tw-pw2" type="password" autocomplete="new-password"></label>'+
      remBox(true)+'<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="register" data-enter>Зарегистрироваться</button><button class="tw-btn" data-a="back">У меня есть аккаунт</button></div>',false,true);
    var inp=$('tw-nm'),go=$('tw-m').querySelector('[data-a=register]');
    function live(){
      var v=inp.value.replace(/[^A-Za-z0-9 _-]/g,'');
      if(v!==inp.value)inp.value=v;
      var m=v.trim()?checkName(v.trim()):'';
      err(m&&v.trim().length>=3?m:'');
      if(go)go.disabled=!!m;
    }
    inp.addEventListener('input',live);
  }
  function pwForm(){
    modal('<h2>Сменить пароль</h2>'+
      '<label class="tw-lbl">Новый пароль<input class="tw-in" id="tw-pw" type="password" autocomplete="new-password"></label>'+
      '<label class="tw-lbl">Повтори пароль<input class="tw-in" id="tw-pw2" type="password" autocomplete="new-password"></label>'+
      '<div class="tw-err"></div>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="chpw" data-enter>Готово</button><button class="tw-btn" data-a="acc">Назад</button></div>');
  }
  function showCreated(){
    modal('<h2>Готово!</h2>'+
      '<div class="tw-hero">'+tankSvg(SK[S.skin])+'<div><div class="n">'+esc(nameOf(S))+'</div><p>Добро пожаловать в Танчики.</p></div></div>'+
      '<p>Входи по имени и паролю с любого устройства: монеты и покупки хранятся на сервере.</p>'+
      '<div class="tw-row"><button class="tw-btn pri" data-a="tut">Пройти обучение</button><button class="tw-btn" data-a="close">Пропустить</button></div>');
  }
  /* ---------- обучение: показывается после регистрации, потом доступно в окне аккаунта ---------- */
  var TUT=[
    ['Добро пожаловать!','Танчики: быстрые игры на танках. Покажем главное за минуту.'],
    ['Одна кнопка','Держи экран или Пробел: танк едет прямо и стреляет. Отпусти: танк крутится. Тапни ещё раз, и он повернёт в другую сторону.'],
    ['Выбери игру','Нажми на карточку игры. За матчи ты получаешь монеты и опыт, а с новыми уровнями открываются новые игры.'],
    ['Попробуй','Начни с тренировки: там нет соперников, можно спокойно привыкнуть к управлению.']
  ];
  function showTutorial(i){
    i=Math.max(0,Math.min(TUT.length-1,i|0));var last=i===TUT.length-1,dots='';
    for(var k=0;k<TUT.length;k++)dots+='<span style="display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 3px;background:'+(k===i?'#5fbf5a':'#cfd8cf')+'"></span>';
    modal('<h2>'+TUT[i][0]+'</h2><p>'+TUT[i][1]+'</p><p style="text-align:center">'+dots+'</p>'+
      '<div class="tw-row">'+(last?'<button class="tw-btn pri" data-a="tut-go">Пройти тренировку</button>':'<button class="tw-btn pri" data-a="tut" data-i="'+(i+1)+'">Дальше</button>')+
      '<button class="tw-btn" data-a="close">'+(last?'Закрыть':'Пропустить')+'</button></div>');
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
    var daily=S.day!==today(),lv=level(S),x=xp(S),a=need(lv),b=need(lv+1),nown=bits(S.owned)+bits(S.ob)+bits(S.ot)+bits(S.oe)-4;
    var next=GORD.filter(function(g){return UNL[g]===lv+1}).map(function(g){return GNAME[g]});
    modal('<h2>Аккаунт</h2>'+
      '<div class="tw-hero">'+tankSvg(SK[S.skin])+'<div><div class="n" id="tw-name">'+esc(nameOf(S))+'</div></div></div>'+
      '<div class="tw-lv"><b>Уровень '+lv+'</b><span class="xpb big"><i style="width:'+Math.round(100*(x-a)/(b-a))+'%"></i></span><span>'+(x-a)+'/'+(b-a)+' опыта</span></div>'+
      (next.length?'<p>На '+(lv+1)+' уровне откроется: '+next.join(', ')+'. Опыт: 20 за матч и ещё 30 за победу.</p>':'<p>Все игры открыты!</p>')+
      '<div class="tw-stats"><div><b>'+(S.dev?'&infin;':S.coins)+'</b>монет</div><div><b>'+S.games+'</b>игр</div><div><b>'+S.wins+'</b>побед</div><div><b>'+nown+'</b>покупок</div></div>'+
      '<h2 style="font-size:18px">Задания дня</h2>'+questsHtml()+
      '<div class="tw-row"><button class="tw-btn pri" data-a="daily"'+(daily?'':' disabled')+'><i class="coin"></i>'+(daily?'Ежедневный бонус +'+DAILY:'Бонус уже получен сегодня')+'</button>'+
      '<button class="tw-btn blue" data-a="shop">Магазин</button><button class="tw-btn" data-a="help">Как получить монеты</button><button class="tw-btn" data-a="tut">Обучение</button></div>'+
      (S.dev?'<p><b>Аккаунт разработчика:</b> бесконечные монеты, все игры открыты, всё в магазине бесплатно.</p>':'')+
      (window.TWNET&&!(window.TWCG&&TWCG.offline)?'<h2 style="font-size:18px">Друзья</h2><div class="tw-qs" id="tw-fr">'+TWNET.friendsHtml()+'</div>':'')+
      '<h2 style="font-size:18px">Вход</h2>'+
      (!window.TWCG?'<p>Входи по имени <b>'+esc(S.name)+'</b> и паролю с любого устройства: прогресс хранится на сервере.</p>':
        TWCG.user?'<p>Аккаунт CrazyGames: <b>'+esc(TWCG.user.username||'')+'</b></p><p>Прогресс сохраняется в аккаунте CrazyGames.</p>':
        '<p>Ты играешь как гость: прогресс сохраняется в этом браузере. Войди в CrazyGames, чтобы он был в аккаунте на любом устройстве.</p>'+
        (TWCG.acct?'<div class="tw-row"><button class="tw-btn" data-a="cglogin">Войти через CrazyGames</button></div>':''))+
      (window.TWCG&&!TWCG.offline?'<p style="font-size:13px;opacity:.75">Для онлайн-игры твой ник и случайный номер игрока передаются другим игрокам через сервер Supabase. Мы их не храним.</p>':'')+
      '<div class="tw-row">'+(window.TWCG?'':'<button class="tw-btn" data-a="chpwform">Сменить пароль</button>')+'<button class="tw-btn" data-a="lang">&#127760; Язык / Language</button>'+(window.TWCG&&TWCG.canReward&&TWCG.canReward()?'<button class="tw-btn blue" data-a="cgreward">&#9654; Видео: +50 монет</button>':'')+(window.TWCG?'':'<button class="tw-btn" data-a="logout">Выйти</button>')+'</div>');
  }
  function showHelp(){
    var rows=[['Сыграть матч','+10'],['Победа','+25'],['Уничтоженный танк','+3 (до 15 за матч)'],['Задание дня','+30…80, три задания каждый день'],['Новый уровень','+50'],['Ежедневный бонус','+'+DAILY+' раз в день (в окне аккаунта)']];
    modal('<h2>Как получить монеты</h2><div class="tw-help">'+rows.map(function(r){return'<div><span>'+r[0]+'</span><b><i class="coin"></i>'+r[1]+'</b></div>'}).join('')+'</div>'+
      '<p>Тренировочная площадка монет и опыта не даёт. Монеты тратятся в магазине на скины танка, формы пуль и следы.</p>'+
      '<div class="tw-row">'+(S?'<button class="tw-btn blue" data-a="shop">В магазин</button><button class="tw-btn" data-a="acc">Аккаунт</button>':'')+'</div>');
  }
  function showShop(){
    if(!S){showWelcome();return}
    var tabs=['Скины','Пули','Следы','Взрывы'],list=[SK,BS,BT,BX][shopTab],m=[S.owned,S.ob,S.ot,S.oe][shopTab],eqi=[S.skin,S.bs,S.bt,S.bx][shopTab];
    var h=list.map(function(s,i){
      if(NYX&&isNY(shopTab,i)&&!owns(m,i))return '';
      var eq=eqi===i,b,pic=shopTab===0?tankSvg(s):shopTab===1?shotSvg(i,0):shopTab===2?shotSvg(S.bs,i):boomSvg(i);
      if(eq)b='<button class="tw-btn" disabled>Выбрано</button>';
      else if(owns(m,i))b='<button class="tw-btn blue" data-a="equip" data-id="'+i+'">Выбрать</button>';
      else b='<button class="tw-btn pri" data-a="buy" data-id="'+i+'"'+(S.coins<priceOf(list,shopTab,i)&&!S.dev?' disabled':'')+'><i class="coin"></i>'+priceOf(list,shopTab,i)+'</button>';
      return '<div class="tw-sk'+(eq?' eq':'')+(isNY(shopTab,i)?' ny':'')+'">'+(isNY(shopTab,i)?'<div class="ex">EXCLUSIVE</div>':'')+pic+'<div class="n">'+s.n+'</div>'+(isNY(shopTab,i)&&!NYX?'<div class="nyt">до 20 января</div>':'')+b+'</div>';
    }).join('');
    modal('<h2>Магазин</h2><div class="tw-row"><div class="tw-tabs">'+tabs.map(function(t,i){return'<button class="tw-btn'+(i===shopTab?' blue':'')+'" data-a="tab" data-id="'+i+'">'+t+'</button>'}).join('')+'</div>'+
      '<span style="flex:1"></span><span style="display:inline-flex;gap:6px;align-items:center;font-size:18px"><i class="coin"></i>'+S.coins+'</span></div>'+
      '<p>'+['Скин меняет цвет твоего танка во всех играх.','Форма твоих снарядов во всех играх со стрельбой.','След, который тянется за твоими снарядами.','Так взрывается твой танк, когда его уничтожают.'][shopTab]+
      ' <a href="#" data-a="help">Как получить монеты?</a></p><div class="tw-shop">'+h+'</div>',true);
  }

  /* ---------- действия ---------- */
  function act(a,id,btn){
    switch(a){
      case'close':mustPick=false;closeModal();break;
      case'tut':showTutorial(+(btn.getAttribute('data-i')||0));break;
      case'tut-go':{closeModal();var pc=document.querySelector('.game[data-g="practice"]');if(pc)pc.click();break}
      case'regform':showRegister();break;
      case'back':showWelcome();break;
      case'chpwform':pwForm();break;
      case'lang':if(window.TWI18N)TWI18N.pick();break;
      case'login':{
        var nm=$('tw-nm').value.trim(),pw=$('tw-pw').value,rem=$('tw-rem').checked;
        if(!nm||!pw)return err('Введи имя и пароль');
        busy(btn,true);
        /* прежние имена: если по новому английскому имени не пустило, пробуем старое русское (аккаунт ещё не переведён) */
        var OLD={winnerall:'Лука'};
        function tryLogin(n){return api('/auth/v1/token?grant_type=password',{body:{email:email(n),password:pw}})}
        tryLogin(nm).catch(function(e){
          var o=OLD[nm.toLowerCase()];
          if(!o)throw e;
          return tryLogin(o).catch(function(){throw e});
        }).then(function(d){signedIn(d,rem)}).catch(function(e){busy(btn,false);err(authErr(e))});
        break;
      }
      case'register':{
        var rn=$('tw-nm').value.trim(),e=checkName(rn);
        if(e)return err(e);
        var rp=checkPw();if(!rp)return;
        var st=newState(false);
        busy(btn,true);
        api('/auth/v1/signup',{body:{email:email(rn),password:rp,data:{name:rn,tw:encode(st)}}}).then(function(d){
          if(!d.access_token)throw new Error('Регистрация требует подтверждения почты: выключи «Confirm email» в Supabase');
          signedIn(d,$('tw-rem').checked);showCreated();toast('<i class="coin"></i>+'+WELCOME);
        }).catch(function(e){busy(btn,false);err(authErr(e))});
        break;
      }
      case'chpw':{
        var cp=checkPw();if(!cp)return;
        busy(btn,true);
        api('/auth/v1/user',{method:'PUT',auth:true,body:{password:cp}}).then(function(){showAccount();toast('Пароль изменён')})
          .catch(function(e){busy(btn,false);err(e.code==='same_password'?'Это и есть текущий пароль':authErr(e))});
        break;
      }
      case'logout':
        push(true);if(window.TWADM)TWADM.logout();
        if(SESSION)api('/auth/v1/logout',{method:'POST',auth:true}).catch(function(){});
        SESSION=null;S=null;clearTimeout(refreshT);setCk('tw_rt',null);setCk('tw_rm',null);bar();showWelcome();
        if(window.TWNET)TWNET.leave();
        break;
      case'acc':showAccount();break;
      case'reload':location.reload();break;
      case'help':showHelp();break;
      case'shop':showShop();break;
      case'tab':shopTab=+id;showShop();break;
      case'cgreward':TWCG.reward(function(){S.coins+=50;commit();toast('<i class="coin"></i>+50');showAccount()},function(){toast('Видео сейчас недоступно, попробуй позже')});break;
      case'cglogin':closeModal();TWCG.login();break;
      case'daily':if(S.day!==today()){S.day=today();S.coins+=DAILY;commit();toast('<i class="coin"></i>+'+DAILY);showAccount()}break;
      case'buy':case'equip':{
        var i=+id,F=['owned','ob','ot','oe'][shopTab],E=['skin','bs','bt','bx'][shopTab],L=[SK,BS,BT,BX][shopTab];
        if(!L[i])break;
        if(a==='buy'){var pr=priceOf(L,shopTab,i);if(owns(S[F],i)||(S.coins<pr&&!S.dev))break;if(!S.dev)S.coins-=pr;S[F]|=1<<i}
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
  /* ---------- версия для CrazyGames: без своего входа, прогресс в Data-модуле SDK ----------
     Гость: Data-модуль хранит у себя в браузере; вошёл в CrazyGames: в аккаунте, на всех устройствах.
     После входа платформа сама перезагружает игру. localStorage только без SDK (локальная проверка). */
  /* ключи в Data-модуле tw_save, tw_uid, tw_fr (tw_save - как в прошлых версиях), запасные в localStorage tw_cg_* */
  function cgGet(k){
    try{if(TWCG.ok)return CrazyGames.SDK.data.getItem('tw_'+k)}catch(e){} /* Data-модуль выключен: запасной вариант ниже */
    try{return localStorage.getItem('tw_cg_'+k)}catch(e){return null}
  }
  function cgSet(k,v){
    try{if(TWCG.ok){CrazyGames.SDK.data.setItem('tw_'+k,v);return}}catch(e){}
    try{localStorage.setItem('tw_cg_'+k,v)}catch(e){}
  }
  function cgSave(c){cgSet('save',c)}
  function cgPct(){if(S&&TWCG.progress)TWCG.progress(Math.min(100,100*(level(S)-1)/11))}
  function cgStart(){
    modal('<h2>…</h2>',false,true);
    (TWCG.ready||Promise.resolve()).then(function(){
      var saved=cgGet('save'),uid=cgGet('uid');
      /* прошлые версии этой сборки писали ещё и в localStorage: переносим, только если игрок гость */
      if(!saved&&TWCG.ok&&!TWCG.user)try{saved=localStorage.getItem('tw_cg_save');if(saved)cgSet('save',saved)}catch(e){}
      var st=saved?decode(saved):null;
      TWCG.fresh=!st;
      if(!st)st=newState(false);
      if(!uid&&TWCG.ok&&!TWCG.user)try{uid=localStorage.getItem('tw_cg_uid')}catch(e){}
      if(!uid){var r=new Uint32Array(3);crypto.getRandomValues(r);uid='cg'+Array.prototype.map.call(r,function(x){return x.toString(16)}).join('')}
      cgSet('uid',uid);
      try{var fr=JSON.parse(cgGet('fr')||'[]');FR=Array.isArray(fr)?fr.filter(function(f){return f&&typeof f.id==='string'}).slice(0,100):[]}catch(e){FR=[]}
      /* ник = имя в CrazyGames (друзья узнают друг друга); гостю - Player+номер */
      var un=TWCG.user&&TWCG.user.username;
      st.uid=uid;st.dev=0;
      st.name=un&&window.TWNICK&&TWNICK.valid(un)?un:(window.TWNICK?TWNICK.fallback(uid):'Player');
      S=st;code=encode(S);bar();mustPick=false;closeModal();
      cgSave(code);cgPct();
    });
  }
  (function(){
    if(window.TWCG)return cgStart();
    if(!(window.crypto&&crypto.subtle)){
      modal('<h2>Открой игру через https или localhost</h2><p>Браузер не даёт этой странице нужные функции. Открой игру по адресу http://localhost или https.</p>',false,true);
      return;
    }
    /* старые локальные данные прошлых версий больше не нужны */
    document.cookie.split(/;\s*/).map(function(c){return c.split('=')[0]}).forEach(function(n){if(/^tw_(a_[0-9a-f]+|save|key|code)$/.test(n))setCk(n,null)});
    if(IMP&&IMP.length===2){
      modal('<h2>Вход…</h2><p>Входим в аккаунт игрока.</p>',false,true);
      api('/auth/v1/token?grant_type=password',{body:{email:IMP[0],password:IMP[1]}}).then(function(d){
        signedIn(d,false);document.title='[админ] '+nameOf(S);
        var bn=document.createElement('div');bn.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99;background:#d24a3f;color:#fff;text-align:center;font:800 14px sans-serif;padding:5px';
        bn.textContent='Админ-режим: вы вошли как '+nameOf(S)+'. Закройте вкладку, когда закончите.';document.body.appendChild(bn);
      }).catch(function(e){modal('<h2>Не удалось войти</h2><p>'+esc(authErr(e))+'</p>')});
      return;
    }
    if(!ck('tw_rt'))return showWelcome();
    modal('<h2>Вход…</h2><p>Подключаемся к серверу.</p>',false,true);
    refresh().then(function(d){S=fromUser(d.user);code=encode(S);bar();mustPick=false;closeModal();migrateName(d.user);if(window.TWADM)TWADM.login()})
      .catch(function(e){
        if(e instanceof TypeError){
          modal('<h2>Нет связи</h2><p>Не удалось подключиться к серверу. Проверь интернет.</p><div class="tw-row"><button class="tw-btn pri" data-a="reload">Повторить</button></div>',false,true);
        }else{setCk('tw_rt',null);showWelcome()}
      });
  })();
})();
/* Happy New Year: подарок-анимация на главной (15 декабря — 20 января) */
(function(){
  var n=new Date(),m=n.getMonth(),d=n.getDate();
  var season=(m===11&&d>=15)||(m===0&&d<=20),inited=false;
  var st=document.createElement('style');
  st.textContent='#ny-gift{position:fixed;left:14px;bottom:14px;width:78px;height:78px;z-index:40;cursor:pointer;animation:nyb 1.4s ease-in-out infinite;filter:drop-shadow(0 4px 4px rgba(0,0,0,.3))}'+
  '#ny-gift .lid{transform-origin:10% 100%;transition:transform .45s cubic-bezier(.3,1.6,.5,1)}#ny-gift.open{animation:none}#ny-gift.open .lid{transform:translate(8px,-26px) rotate(-28deg)}'+
  '@keyframes nyb{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-8px) rotate(3deg)}}'+
  '#ny-hny{position:fixed;left:50%;top:38%;z-index:60;pointer-events:none;transform:translate(-50%,-50%) scale(.2);opacity:0;font:900 clamp(34px,9vw,72px)/1 system-ui,sans-serif;color:#fff;text-align:center;-webkit-text-stroke:3px #a8111d;paint-order:stroke fill;text-shadow:0 5px 0 #a8111d,0 10px 20px rgba(0,0,0,.35);white-space:nowrap}'+
  '#ny-hny.on{animation:nyp 3.6s ease-out forwards}@keyframes nyp{0%{opacity:0;transform:translate(-50%,-50%) scale(.2) rotate(-8deg)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(3deg)}22%{transform:translate(-50%,-50%) scale(1) rotate(0)}80%{opacity:1;transform:translate(-50%,-60%) scale(1)}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}'+
  '#ny-cv{position:fixed;inset:0;width:100%;height:100%;z-index:55;pointer-events:none}';
  document.head.appendChild(st);
  var g=document.createElement('div');g.id='ny-gift';g.title='Happy New Year!';
  g.innerHTML='<svg viewBox="0 0 78 78"><rect x="10" y="38" width="58" height="34" rx="4" fill="#e23a46" stroke="#7a1018" stroke-width="3"/><rect x="34" y="38" width="10" height="34" fill="#ffd23f"/><g class="lid"><rect x="6" y="26" width="66" height="14" rx="4" fill="#f05a64" stroke="#7a1018" stroke-width="3"/><rect x="34" y="26" width="10" height="14" fill="#ffd23f"/><path d="M39 26C27 8 14 20 39 26ZM39 26C51 8 64 20 39 26Z" fill="#ffd23f" stroke="#a8761a" stroke-width="2.5"/></g></svg>';
  var t=document.createElement('div');t.id='ny-hny';t.textContent='Happy New Year! 🎄';
  var cv=document.createElement('canvas');cv.id='ny-cv';
  var ps=[],raf=0,snow=[];
  function size(){cv.width=innerWidth;cv.height=innerHeight}
  function loop(){
    var c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
    for(var i=ps.length-1;i>=0;i--){var p=ps[i];p.vy+=420*.016;p.x+=p.vx*.016;p.y+=p.vy*.016;p.r+=p.vr*.016;p.l-=.016;
      if(p.l<=0||p.y>cv.height+20){ps.splice(i,1);continue}
      c.save();c.translate(p.x,p.y);c.rotate(p.r);c.globalAlpha=Math.min(1,p.l*2);c.fillStyle=p.c;
      if(p.s)c.fillRect(-4,-2,8,4);else{c.beginPath();c.arc(0,0,3.5,0,7);c.fill()}c.restore()}
    c.fillStyle='rgba(255,255,255,.85)';
    for(var k=0;k<snow.length;k++){var s=snow[k];s.y+=s.v;s.x+=Math.sin(s.y/40+s.p)*.5;if(s.y>cv.height){s.y=-6;s.x=Math.random()*cv.width}c.beginPath();c.arc(s.x,s.y,s.r,0,7);c.fill()}
    var hm=document.getElementById('home'),vis=!(hm&&hm.hidden);cv.style.display=g.style.display=vis?'':'none';
    raf=requestAnimationFrame(loop)}
  function boom(){
    var r=g.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+10,cols=['#e23a46','#ffd23f','#fff','#5be07b','#3b7fd9'];
    for(var i=0;i<110;i++){var a=-Math.PI/2+(Math.random()-.5)*2.2,sp=300+Math.random()*520;ps.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r:0,vr:(Math.random()-.5)*14,l:2+Math.random()*1.5,c:cols[i%5],s:i%2})}
    t.classList.remove('on');void t.offsetWidth;t.classList.add('on');
    g.classList.add('open');setTimeout(function(){g.classList.remove('open')},1800)}
  function init(){
    if(inited)return;inited=true;
    document.body.appendChild(cv);document.body.appendChild(t);document.body.appendChild(g);size();addEventListener('resize',size);
    for(var i=0;i<45;i++)snow.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,v:.6+Math.random()*1.1,r:1.5+Math.random()*2,p:Math.random()*6});
    g.addEventListener('click',boom);loop();if(season)setTimeout(boom,1400);
  }
  window.TWNYplay=function(){init();boom()};
  if(season){if(document.body)init();else addEventListener('DOMContentLoaded',init)}
})();
