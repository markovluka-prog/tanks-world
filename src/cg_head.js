/* CrazyGames: SDK v3 подключается тегом в <head> (см. cg.py), здесь настройка и реклама. Работает лишь в их сборке. */
window.TWCG={ok:false,mute:false,adMute:false,user:null,ready:null,adblock:false,
  device:'',locale:'',app:false,offline:false,acct:false,fresh:false};
Object.defineProperty(window,'TWMUTE',{get:function(){return!!(TWCG.mute||TWCG.adMute)}});
/* язык по locale из SDK, пока игрок сам не выбрал язык (en-US -> en, всё незнакомое -> en) */
TWCG.langOf=function(loc){
  var l=String(loc||'').toLowerCase().split(/[-_]/)[0];
  return{ru:'ru',en:'en',zh:'zh',es:'es',de:'de',fr:'fr'}[l]||'en';
};
/* init только когда есть <body>: SDK вставляет туда свои элементы, а из <head> падает и init не завершается.
   Не ответил за 15 с - игра идёт без SDK (прогресс тогда в localStorage, Data-модуль не трогаем). */
TWCG.ready=new Promise(function(res){
  var SDK=window.CrazyGames&&CrazyGames.SDK;
  if(!SDK)return res();
  var late=false;
  setTimeout(function(){late=true;res()},15000);
  function go(){initSDK(SDK,function(){return late}).then(res,res)}
  if(document.body)go();else document.addEventListener('DOMContentLoaded',go);
});
function initSDK(SDK,isLate){
  return SDK.init().then(function(){
    if(isLate())return;
    TWCG.ok=true;
    try{TWCG.mute=!!SDK.game.settings.muteAudio;SDK.game.addSettingsChangeListener(function(s){TWCG.mute=!!(s&&s.muteAudio)})}catch(e){}
    try{SDK.ad.hasAdblock().then(function(b){TWCG.adblock=!!b}).catch(function(){})}catch(e){}
    /* устройство и язык берём у платформы, а не по сенсорному экрану */
    try{
      var si=SDK.user.systemInfo||{};
      TWCG.device=(si.device&&si.device.type)||'';
      TWCG.locale=si.locale||'';
      TWCG.app=si.applicationType==='google_play_store'||si.applicationType==='apple_store';
    }catch(e){}
    try{TWCG.offline=!!SDK.game.isOfflineMode}catch(e){}
    try{TWCG.acct=!!SDK.user.isUserAccountAvailable}catch(e){}
    var h=document.documentElement;
    if(TWCG.device)h.classList.add('cg-'+TWCG.device);
    if(TWCG.app)h.classList.add('cg-app');
    var saved=null;try{saved=localStorage.getItem('tw_lang')}catch(e){}
    if(!saved){var n=0;(function lang(){
      if(window.TWI18N)TWI18N.set(TWCG.langOf(TWCG.locale||navigator.language),true);
      else if(++n<50)setTimeout(lang,100);
    })()}
    return SDK.user.getUser().then(function(u){TWCG.user=u||null}).catch(function(){});
  }).catch(function(){TWCG.ok=false});
}
/* вход через аккаунт CrazyGames: после входа платформа сама перезагрузит игру с данными аккаунта */
TWCG.login=function(){
  if(!TWCG.ok||!TWCG.acct)return;
  try{CrazyGames.SDK.user.showAuthPrompt().catch(function(){})}catch(e){}
};
/* «счастливый момент»: только на редких достижениях (новый уровень) */
TWCG.happy=function(){if(TWCG.ok)try{CrazyGames.SDK.game.happytime()}catch(e){}};
/* прогресс прохождения 0-100: все игры открыты к 12 уровню */
var twPct=-1;
TWCG.progress=function(p){
  p=Math.max(0,Math.min(100,Math.round(p)));
  if(!TWCG.ok||p===twPct)return;twPct=p;
  try{CrazyGames.SDK.game.reportGameCompletedPercentage(p)}catch(e){}
};
/* экран на время рекламы: закрывает интерфейс, звук глушится через TWMUTE */
TWCG.veil=function(on){
  var v=document.getElementById('tw-adveil');
  if(!v&&on){v=document.createElement('div');v.id='tw-adveil';v.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#10151c';document.body.appendChild(v)}
  if(v)v.style.display=on?'block':'none';
};
TWCG.ad=function(type,done){
  /* done(ok): ok=true только если реклама показана до конца; ошибка (нет рекламы, перерыв, блокировщик) - игра идёт дальше */
  var SDK=window.CrazyGames&&CrazyGames.SDK;
  if(!TWCG.ok||!SDK||TWCG.adBusy){done&&done(false);return}
  var fin=false;TWCG.adBusy=true;
  function end(ok){if(fin)return;fin=true;TWCG.adBusy=false;TWCG.adMute=false;TWCG.veil(false);done&&done(ok)}
  try{
    SDK.ad.requestAd(type,{
      adStarted:function(){TWCG.adMute=true;TWCG.veil(true)},
      adFinished:function(){end(true)},
      adError:function(){end(false)}
    });
  }catch(e){end(false)}
};
var TWR_KEY='tw_cg_rw';
TWCG.canReward=function(){
  if(!TWCG.ok||TWCG.adblock)return false;
  try{return Date.now()-(+localStorage.getItem(TWR_KEY)||0)>10*60*1000}catch(e){return true}
};
TWCG.reward=function(ok,fail){
  if(!TWCG.canReward())return;
  TWCG.ad('rewarded',function(good){
    if(!good){fail&&fail();return}
    try{localStorage.setItem(TWR_KEY,String(Date.now()))}catch(e){}
    ok&&ok();
  });
};
