/* CrazyGames: SDK v3 подключается тегом в <head> (см. cg.py), здесь настройка и реклама. Работает лишь в их сборке. */
window.TWCG={ok:false,mute:false,adMute:false,user:null,ready:null,adblock:false};
Object.defineProperty(window,'TWMUTE',{get:function(){return!!(TWCG.mute||TWCG.adMute)}});
TWCG.ready=(function(){
  var SDK=window.CrazyGames&&CrazyGames.SDK;
  if(!SDK)return Promise.resolve();
  return SDK.init().then(function(){
    TWCG.ok=true;
    try{TWCG.mute=!!SDK.game.settings.muteAudio;SDK.game.addSettingsChangeListener(function(s){TWCG.mute=!!(s&&s.muteAudio)})}catch(e){}
    try{SDK.ad.hasAdblock().then(function(b){TWCG.adblock=!!b}).catch(function(){})}catch(e){}
    return SDK.user.getUser().then(function(u){TWCG.user=u}).catch(function(){});
  }).catch(function(){TWCG.ok=false});
})();
/* экран на время рекламы: закрывает интерфейс, звук глушится через TWMUTE */
TWCG.veil=function(on){
  var v=document.getElementById('tw-adveil');
  if(!v&&on){v=document.createElement('div');v.id='tw-adveil';v.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#10151c';document.body.appendChild(v)}
  if(v)v.style.display=on?'block':'none';
};
TWCG.ad=function(type,done){
  /* done(ok): ok=true только если реклама показана до конца */
  var SDK=window.CrazyGames&&CrazyGames.SDK;
  if(!TWCG.ok||!SDK){done&&done(false);return}
  var fin=false;function end(ok){if(fin)return;fin=true;TWCG.adMute=false;TWCG.veil(false);done&&done(ok)}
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
TWCG.reward=function(ok){
  if(!TWCG.canReward())return;
  TWCG.ad('rewarded',function(good){
    if(!good)return;
    try{localStorage.setItem(TWR_KEY,String(Date.now()))}catch(e){}
    ok&&ok();
  });
};
