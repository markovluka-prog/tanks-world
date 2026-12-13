/* Перевод интерфейса и игр (ru по умолчанию, en, zh, es, de, fr).
   Словарь «русская строка -> [en, zh, es, de, fr]» лежит в i18n/dict.js (TW_I18N_DICT), собирается из i18n/d*.tsv
   скриптом i18n_build.py; список русских строк собирает i18n_extract.py.

   Слой не требует правок игр: он сам
   - обходит DOM (текстовые узлы, placeholder / title / aria-label / alt / value кнопок) и следит за изменениями;
   - перехватывает canvas fillText / strokeText / measureText, alert / confirm / prompt;
   - переводит строки, собранные из кусков («Раунд '+n+' из '+m»): сначала точное совпадение, потом шаблоны ({n}, {s}),
     потом замена известных фраз внутри строки (самые длинные первыми). Ники-заготовки «Храбрый Барсук 12» и имена ботов
     в замене не участвуют.
   Выбор языка лежит в localStorage (tw_lang) и действует и в меню, и во всех играх: игра подключается
   через parent.TWI18N.install(window) (game_head.js), смена языка в меню сразу меняет и открытую игру.

   API: TWI18N.t(s), .lang(), .set(код), .pick() (окно выбора), .install(window), .addName(имя), .langs.
        В меню и играх также TW.t(s). */
(function(G){
  if(G.TWI18N)return;
  var LANGS=[['ru','Русский'],['en','English'],['zh','简体中文'],['es','Español'],['de','Deutsch'],['fr','Français']];
  var IDX={en:0,zh:1,es:2,de:3,fr:4};
  var KEY='tw_lang';
  var D=G.TW_I18N_DICT||{},NICK=G.TW_I18N_NICK||{adj:[],noun:[]};
  var CY=/[А-Яа-яЁё]/;
  var NOCY='[^А-Яа-яЁё]';
  var lang='en';
  try{var sv=localStorage.getItem(KEY);if(sv&&(sv==='ru'||IDX[sv]!==undefined))lang=sv;else{var nl=String(navigator.language||'en').slice(0,2).toLowerCase();lang=(nl==='ru'||IDX[nl]!==undefined)?nl:'en'}}catch(e){}

  function esc(s){return s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&')}

  /* ---------- словарь: точные строки, шаблоны, фразы ---------- */
  var EX={},TPL=[],KEYS=[],PHRE=null;
  Object.keys(D).forEach(function(k){
    if(/\{[nmkst]\}/.test(k)){
      var names=[],src=k.split(/(\{[nmkst]\})/).map(function(p){
        var m=/^\{([nmkst])\}$/.exec(p);
        if(!m)return esc(p);
        names.push(m[1]);
        return m[1]==='s'||m[1]==='t'?'(.+?)':'(-?\\d+(?:[.,]\\d+)?)';
      }).join('');
      TPL.push({re:new RegExp('(^|'+NOCY+')'+src+'(?!'+'[А-Яа-яЁё])','g'),names:names,to:D[k],len:k.length});
    }else{EX[k]=D[k];KEYS.push(k)}
  });
  TPL.sort(function(a,b){return b.len-a.len});
  KEYS.sort(function(a,b){return b.length-a.length});
  /* ключи, начинающиеся со знака («. Ловушки:», «: БОСС!»), ищутся без границы слева */
  var PHRE2=null;
  function phraseRe(){
    if(!PHRE){
      var w=[],p=[];
      KEYS.forEach(function(k){(/^[А-Яа-яЁёA-Za-z0-9]/.test(k)?w:p).push(esc(k))});
      PHRE=new RegExp('(^|'+NOCY+')('+(w.join('|')||'(?!)')+')(?![А-Яа-яЁё])','g');
      PHRE2=p.length?new RegExp('()('+p.join('|')+')(?![А-Яа-яЁё])','g'):false;
    }
    return PHRE;
  }

  /* ---------- имена, которые не переводятся ---------- */
  /* имена ботов никогда не переводятся (ни целиком, ни внутри фразы) */
  var BOTNAMES=['Миша','Катя','Дима','Лиза','Артём','Соня','Гоша','Ваня','Маша','Петя','Саша','Оля','Вова','Нина','Лёша','Таня','Рыжик','Жёлудь','Зелёнка','Фиалка','Лисёнок','Пончик','Мятный'];
  var extra=BOTNAMES.slice(),NAMERE=null;
  function nameRe(){
    if(NAMERE===null){
      var p=[];
      if(NICK.adj.length&&NICK.noun.length)p.push('(?:'+NICK.adj.map(esc).join('|')+') (?:'+NICK.noun.map(esc).join('|')+')(?: \\d+)?');
      extra.forEach(function(n){p.push(esc(n))});
      NAMERE=p.length?new RegExp('(^|'+NOCY+')('+p.join('|')+')(?![А-Яа-яЁё])','g'):false;
    }
    return NAMERE;
  }
  function addName(n){
    n=String(n||'').trim();
    if(n.length<2||!CY.test(n)||extra.indexOf(n)>=0)return;
    extra.push(n);NAMERE=null;CACHE={};
  }

  /* ---------- перевод строки ---------- */
  var CACHE={};
  function fill(t,names,caps){
    return t.replace(/\{(\w)\}/g,function(m,c){var i=names.indexOf(c);return i<0?m:caps[i]});
  }
  function compute(s){
    var li=IDX[lang],m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),core=m[2],norm=core.replace(/\s+/g,' ');
    if(BOTNAMES.indexOf(norm)>=0)return s;
    var e=EX[norm];
    if(e&&e[li])return m[1]+e[li]+m[3];
    var held=[],t=core,nr=nameRe();
    if(nr)t=t.replace(nr,function(a,pre,nm){held.push(nm);return pre+''+(held.length-1)+''});
    for(var i=0;i<TPL.length&&CY.test(t);i++){
      var T=TPL[i];T.re.lastIndex=0;
      t=t.replace(T.re,function(){
        var a=arguments;return a[1]+fill(T.to[li],T.names,Array.prototype.slice.call(a,2,2+T.names.length));
      });
    }
    if(CY.test(t)&&KEYS.length){
      var re=phraseRe(),sub=function(a,pre,k){var v=EX[k];return pre+(v&&v[li]?v[li]:k)};
      if(PHRE2){PHRE2.lastIndex=0;t=t.replace(PHRE2,sub)}
      re.lastIndex=0;t=t.replace(re,sub);
    }
    if(held.length)t=t.replace(/(\d+)/g,function(a,i){return held[+i]});
    return m[1]+t+m[3];
  }
  function tr(s){
    if(lang==='ru'||typeof s!=='string'||!CY.test(s))return s;
    var c=CACHE[lang]||(CACHE[lang]=Object.create(null)),v=c[s];
    if(v!==undefined)return v;
    v=compute(s);
    if(c.__n>6000){CACHE[lang]=c=Object.create(null)}
    c[s]=v;c.__n=(c.__n|0)+1;
    return v;
  }

  /* ---------- DOM ---------- */
  var TX=new WeakMap(),AT=new WeakMap();
  var ATTRS=['placeholder','title','aria-label','alt','label','value'];
  function skipEl(n){
    var t=n.nodeName;
    return t==='SCRIPT'||t==='STYLE'||t==='TEXTAREA'||t==='NOSCRIPT'||(n.hasAttribute&&n.hasAttribute('data-notr'));
  }
  function text(n){
    var pn=n.parentNode;if(pn&&(pn.nodeName==='SCRIPT'||pn.nodeName==='STYLE'||pn.nodeName==='TEXTAREA'||pn.nodeName==='NOSCRIPT'))return;
    var cur=n.nodeValue,m=TX.get(n);
    if(m&&cur===m.t){
      if(m.l!==lang){var nt=tr(m.o);if(nt!==m.t){m.t=nt;n.nodeValue=nt}m.l=lang}
      return;
    }
    if(!cur||!CY.test(cur)){if(m)TX.delete(n);return}
    var t=tr(cur);TX.set(n,{o:cur,t:t,l:lang});
    if(t!==cur)n.nodeValue=t;
  }
  function attr(el,a){
    if(a==='value'){
      var ty=(el.getAttribute('type')||'').toLowerCase();
      if(el.nodeName!=='INPUT'||(ty!=='button'&&ty!=='submit'&&ty!=='reset'))return;
    }
    var cur=el.getAttribute(a);if(cur==null)return;
    var rec=AT.get(el);if(!rec)AT.set(el,rec={});
    var m=rec[a];
    if(m&&cur===m.t){
      if(m.l!==lang){var nt=tr(m.o);if(nt!==m.t){m.t=nt;el.setAttribute(a,nt)}m.l=lang}
      return;
    }
    if(!CY.test(cur)){if(m)delete rec[a];return}
    var t=tr(cur);rec[a]={o:cur,t:t,l:lang};
    if(t!==cur)el.setAttribute(a,t);
  }
  function attrs(el){
    if(!el.hasAttribute)return;
    for(var i=0;i<ATTRS.length;i++)if(el.hasAttribute(ATTRS[i]))attr(el,ATTRS[i]);
  }
  function walk(root){
    if(!root)return;
    if(root.nodeType===3){text(root);return}
    if(root.nodeType!==1&&root.nodeType!==9)return;
    var doc=root.nodeType===9?root:root.ownerDocument,el=root.nodeType===9?root.documentElement:root;
    if(!el||skipEl(el))return;
    attrs(el);
    var w=doc.createTreeWalker(el,5,{acceptNode:function(n){return n.nodeType===1&&skipEl(n)?2:1}}),n;
    while((n=w.nextNode())){if(n.nodeType===3)text(n);else attrs(n)}
  }
  function onMut(recs){
    for(var i=0;i<recs.length;i++){
      var r=recs[i];
      if(r.type==='characterData')text(r.target);
      else if(r.type==='attributes')attr(r.target,r.attributeName);
      else for(var j=0;j<r.addedNodes.length;j++){
        var n=r.addedNodes[j];
        if(n.nodeType===3)text(n);else if(n.nodeType===1)walk(n);
      }
    }
  }

  /* ---------- подключение к окну (меню или iframe с игрой) ---------- */
  var wins=[];
  var CJK='"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","WenQuanYi Micro Hei",sans-serif';
  function install(win){
    if(!win||win.__twi)return;
    win.__twi=1;
    wins.push(win);
    try{patchCanvas(win)}catch(e){}
    try{patchDialogs(win)}catch(e){}
    try{win.TWI18N=api;win.TW=win.TW||{};if(!win.TW.t)win.TW.t=tr}catch(e){}
    try{
      var d=win.document,mo=new win.MutationObserver(onMut);
      var css=d.createElement('style');
      css.textContent='html[lang="zh"] body,html[lang="zh"] button,html[lang="zh"] input,html[lang="zh"] select{font-family:"Arial Rounded MT Bold","Nunito","Trebuchet MS",'+CJK.replace('sans-serif','system-ui,sans-serif')+'}';
      (d.head||d.documentElement).appendChild(css);
      mo.observe(d.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
      d.documentElement.lang=lang;
      walk(d);
      if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){walk(d)});
    }catch(e){}
  }
  function patchCanvas(win){
    var CP=win.CanvasRenderingContext2D&&win.CanvasRenderingContext2D.prototype;
    if(!CP)return;
    var om=CP.measureText;
    function conv(t){return typeof t==='string'?t:(t==null?'':String(t))}
    ['fillText','strokeText'].forEach(function(fn){
      var o=CP[fn];
      CP[fn]=function(t,x,y,mw){
        if(lang!=='ru'){
          var s=conv(t);
          if(CY.test(s)){
            var r=tr(s);
            if(r!==s&&mw===undefined&&r.length>s.length*.9){
              try{var a=om.call(this,s).width,b=om.call(this,r).width;if(b>a*1.25)mw=a*1.25}catch(e){}
            }
            t=r;
          }else t=s;
        }
        return mw===undefined?o.call(this,t,x,y):o.call(this,t,x,y,mw);
      };
    });
    CP.measureText=function(t){
      if(lang!=='ru'){var s=conv(t);if(CY.test(s))t=tr(s)}
      return om.call(this,t);
    };
    var fd=Object.getOwnPropertyDescriptor(CP,'font');
    if(fd&&fd.set){
      Object.defineProperty(CP,'font',{configurable:true,enumerable:true,get:fd.get,set:function(v){
        if(lang==='zh'&&typeof v==='string')v=/sans-serif\s*$/i.test(v)?v.replace(/sans-serif\s*$/i,CJK):v+','+CJK;
        fd.set.call(this,v);
      }});
    }
  }
  function patchDialogs(win){
    ['alert','confirm','prompt'].forEach(function(f){
      var o=win[f];if(typeof o!=='function')return;
      win[f]=function(m,d){return o.call(win,typeof m==='string'?tr(m):m,d)};
    });
  }

  /* ---------- выбор языка ---------- */
  var subs=[];
  function setLang(l){
    if(l!=='ru'&&IDX[l]===undefined)return;
    lang=l;
    try{localStorage.setItem(KEY,l)}catch(e){}
    wins=wins.filter(function(w){
      try{if(w.closed||!w.document||!w.document.documentElement)return false;w.document.documentElement.lang=l;walk(w.document);return true}
      catch(e){return false}
    });
    label();
    subs.forEach(function(f){try{f(l)}catch(e){}});
  }
  function label(){
    var b=G.document&&G.document.getElementById('tw-lang');
    if(b){b.innerHTML=GLOBE+'<span class="nm">'+lang.toUpperCase()+'</span>';b.setAttribute('aria-label',{ru:'Язык',en:'Language',zh:'语言',es:'Idioma',de:'Sprache',fr:'Langue'}[lang]);b.title=b.getAttribute('aria-label')}
  }
  var GLOBE='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="width:22px;height:22px"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>';
  function pick(){
    var d=G.document,m=d.getElementById('tw-lang-m');
    if(m)m.remove();
    m=d.createElement('div');m.className='tw-modal';m.id='tw-lang-m';m.style.zIndex=40;
    m.setAttribute('data-notr','');
    m.innerHTML='<div class="tw-box" role="dialog" aria-modal="true" style="width:min(380px,100%)"><button class="tw-x" data-l="" aria-label="x">&#10005;</button>'+
      '<h2>'+GLOBE+' '+({ru:'Язык',en:'Language',zh:'语言',es:'Idioma',de:'Sprache',fr:'Langue'}[lang])+'</h2>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'+LANGS.map(function(l){
        return'<button class="tw-btn'+(l[0]===lang?' pri':'')+'" data-l="'+l[0]+'" lang="'+l[0]+'" style="justify-content:center">'+l[1]+'</button>';
      }).join('')+'</div></div>';
    m.addEventListener('click',function(e){
      var b=e.target.closest?e.target.closest('[data-l]'):null;
      if(b||e.target===m){if(b&&b.dataset.l)setLang(b.dataset.l);m.remove()}
    });
    d.body.appendChild(m);
  }
  var api={t:tr,lang:function(){return lang},set:setLang,pick:pick,install:install,addName:addName,langs:LANGS,
    on:function(f){subs.push(f)},walk:function(){wins.forEach(function(w){try{walk(w.document)}catch(e){}})}};
  G.TWI18N=api;
  install(G);
  function ready(){
    label();
    var b=G.document.getElementById('tw-lang');
    if(b&&!b.__twl){b.__twl=1;b.addEventListener('click',pick)}
  }
  if(G.document.readyState==='loading')G.document.addEventListener('DOMContentLoaded',ready);else ready();
})(window);
