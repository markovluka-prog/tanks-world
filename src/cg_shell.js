/* CrazyGames: gameplayStart/Stop, реклама после матча, комнаты для друзей, первый заход сразу в игру. */
(function(){
  var playing=false,wasOn=false,adT=null,landed=false;
  function G(){return TWCG&&TWCG.ok?CrazyGames.SDK.game:null}
  function frame(){return document.getElementById('fr')}
  function set(on){
    if(on===playing)return;playing=on;
    var g=G();if(!g)return;
    try{on?g.gameplayStart():g.gameplayStop()}catch(e){}
  }
  addEventListener('message',function(e){
    var d=e.data,fr=frame();
    if(!d||d.tw!=='cgplay'||!fr||e.source!==fr.contentWindow)return;
    set(!!d.on);
    clearTimeout(adT);
    if(d.on){wasOn=true}
    else if(wasOn){
      wasOn=false;
      /* матч закончился: показываем результат, потом ролик (платформа сама не чаще раза в 3 минуты) */
      adT=setTimeout(function(){var f=frame();if(!playing&&f&&!f.hidden)TWCG.ad('midgame')},1500);
    }
  });
  setInterval(function(){
    var fr=frame();
    if(playing&&(!fr||fr.hidden))set(false);
    if(!fr||fr.hidden)wasOn=false;
  },500);

  /* комната для друзей: платформа показывает кнопку «позвать» и ведёт по ссылке */
  var lastRoom='';
  setInterval(function(){
    var g=G(),N=window.TWNET;if(!g||!N)return;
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
    var g=G();if(!g)return;
    try{g.addJoinRoomListener(joinParams)}catch(e){}
    var ip=null;try{ip=g.inviteParams}catch(e){}
    if(ip){joinParams(ip);landed=true}
    /* Instant Multiplayer: игрок заходит по кнопке «играть с друзьями» и сразу попадает в новую приватную комнату */
    var im=false;try{im=!!g.isInstantMultiplayer}catch(e){}
    if(im&&!ip){
      landed=true;var k=0,t=setInterval(function(){
        if(window.TWNET&&window.TW&&TW.me()){clearInterval(t);
          /* любая онлайн-игра, уже открытая у игрока; новичку достаётся Захват флага */
          var L=['ctf','hide','king','escort','points','bridge','last','race','defense','fox','murder','dodge','barrelball','hats','crusher','arms','duel','pong','tankfight'].filter(function(x){return TW.canPlay(x)});
          TWNET.create(L.length?L[Math.floor(Math.random()*L.length)]:'ctf')}
        else if(++k>60)clearInterval(t);
      },500);
    }
  });

  /* первый заход: сразу в игру (Танкобег, уровень 1), без меню */
  TWCG.ready.then(function(){
    var n=0,t=setInterval(function(){
      if(landed){clearInterval(t);return}
      var card=document.querySelector('.game[data-g="tankrun"]');
      if(window.TW&&TW.me()&&card){
        clearInterval(t);landed=true;card.click();
        var fr=frame();if(!fr)return;
        fr.addEventListener('load',function(){try{fr.contentWindow.start(1)}catch(e){}});
      }else if(++n>60)clearInterval(t);
    },300);
  });
})();
