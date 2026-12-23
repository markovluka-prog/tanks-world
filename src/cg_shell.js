/* CrazyGames: gameplayStart/Stop, реклама после матча, комнаты для друзей, первый заход сразу в игру. */
(function(){
  var playing=false,adT=null,landed=false;
  function G(){return TWCG&&TWCG.ok?CrazyGames.SDK.game:null}
  function frame(){return document.getElementById('fr')}
  function gameOpen(){var f=frame();return!!f&&!f.hidden}
  function set(on){
    if(on===playing)return;playing=on;
    var g=G();if(!g)return;
    try{on?g.gameplayStart():g.gameplayStop()}catch(e){}
  }
  /* в онлайн-комнате с людьми матч не ставят на паузу, поэтому ролик там не показываем */
  function withPeople(){var N=window.TWNET;try{return!!(N&&N.code()&&N.players().length>1)}catch(e){return false}}
  addEventListener('message',function(e){
    var d=e.data,fr=frame();
    if(!d||d.tw!=='cgplay'||!fr||e.source!==fr.contentWindow)return;
    set(!!d.on);
    clearTimeout(adT);
    /* ролик только после конца матча (экран итогов), не при выходе в меню и не по кнопкам навигации;
       частоту ограничивает платформа (не чаще раза в 3 минуты, иначе adError и игра идёт дальше) */
    if(!d.on&&d.end&&!withPeople()){
      adT=setTimeout(function(){if(!playing&&gameOpen()&&!withPeople())TWCG.ad('midgame')},1500);
    }
  });
  setInterval(function(){if(playing&&!gameOpen())set(false)},500);

  /* Escape у платформы выходит из полноэкранного режима: игру он не закрывает */
  addEventListener('keydown',function(e){if(e.code==='Escape'&&gameOpen())e.stopImmediatePropagation()},true);
  /* правая кнопка мыши: без меню браузера (кроме полей ввода) */
  addEventListener('contextmenu',function(e){var t=e.target;if(!t||!t.closest||!t.closest('input,textarea'))e.preventDefault()});

  /* приложение CrazyGames: отступы от выреза и закруглений экрана (их переменные, не env()) */
  var css=document.createElement('style');
  css.textContent='html.cg-app #home,html.cg-app #fr{top:var(--safe-area-inset-top,0px);left:var(--safe-area-inset-left,0px);right:auto;bottom:auto;'+
    'width:calc(100% - var(--safe-area-inset-left,0px) - var(--safe-area-inset-right,0px));height:calc(100% - var(--safe-area-inset-top,0px) - var(--safe-area-inset-bottom,0px))}'+
    'html.cg-app #back{right:calc(10px + var(--safe-area-inset-right,0px));bottom:calc(10px + var(--safe-area-inset-bottom,0px))}'+
    '.tw-cgav{width:26px;height:26px;border-radius:50%;object-fit:cover;flex:none}';
  document.head.appendChild(css);

  /* заметка о данных (не всплывающее окно): ник уходит другим игрокам через сервер онлайна */
  TWCG.ready.then(function(){
    var home=document.getElementById('home');if(!home||TWCG.offline)return;
    var p=document.createElement('p');p.id='tw-cgpriv';
    p.style.cssText='margin:14px 8px 4px;font-size:12px;opacity:.6;text-align:center;max-width:640px';
    p.textContent='Для онлайн-игры твой ник и случайный номер игрока передаются другим игрокам через сервер Supabase. Мы их не храним.';
    home.appendChild(p);
  });

  /* комната для друзей: платформа показывает кнопку «позвать» и ведёт по ссылке */
  var lastRoom='';
  setInterval(function(){
    var g=G(),N=window.TWNET;if(!g||!N||TWCG.offline)return;
    var code=N.code(),gm=N.game();
    var key=code?code+'|'+gm+'|'+N.players().length:'';
    if(key===lastRoom)return;lastRoom=key;
    try{
      if(!code)g.leftRoom();
      else g.updateRoom({roomId:code,isJoinable:N.players().length<N.max(gm),inviteParams:{r:code}});
    }catch(e){}
  },1000);
  function joinParams(p){
    var c=p&&(p.r||(p.get&&p.get('r')));if(!c)return;
    var n=0,t=setInterval(function(){
      if(window.TWNET&&window.TW&&TW.me()){clearInterval(t);TWNET.joinCode(c)}
      else if(++n>60)clearInterval(t);
    },500);
  }
  TWCG.ready.then(function(){
    var g=G();if(!g||TWCG.offline)return;
    try{g.addJoinRoomListener(joinParams)}catch(e){}
    var ip=null;try{ip=g.inviteParams}catch(e){}
    if(ip&&(ip.r||(ip.get&&ip.get('r')))){joinParams(ip);landed=true}
    /* Instant Multiplayer: игрок заходит по кнопке «играть с друзьями» и сразу попадает в новую приватную комнату */
    var im=false;try{im=!!g.isInstantMultiplayer}catch(e){}
    if(im&&!landed){
      landed=true;var k=0,t=setInterval(function(){
        if(window.TWNET&&window.TW&&TW.me()){clearInterval(t);
          /* любая онлайн-игра, уже открытая у игрока; новичку достаётся Захват флага */
          var L=['ctf','hide','king','escort','points','bridge','last','race','defense','fox','murder','dodge','barrelball','hats','crusher','arms','duel','pong','tankfight','invaders','ice','jet','golf'].filter(function(x){return TW.canPlay(x)});
          TWNET.create(L.length?L[Math.floor(Math.random()*L.length)]:'ctf')}
        else if(++k>60)clearInterval(t);
      },500);
    }
  });

  /* первый заход нового игрока: сразу в матч «Захват флага» с ботами, без меню и лишних нажатий */
  TWCG.ready.then(function(){
    var n=0,t=setInterval(function(){
      if(landed){clearInterval(t);return}
      if(!window.TW||!TW.me()){if(++n>60)clearInterval(t);return}
      clearInterval(t);
      if(!TWCG.fresh||gameOpen())return;
      var card=document.querySelector('.game[data-g="ctf"]');if(!card)return;
      landed=true;card.click();
      var sp=document.getElementById('tw-splash');if(sp)sp.click();
      var fr=frame();if(!fr||fr.hidden)return;
      fr.addEventListener('load',function(){try{fr.contentWindow.start(3)}catch(e){}});
    },300);
  });
})();
