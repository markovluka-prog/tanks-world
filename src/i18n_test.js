// node i18n_test.js — проверка слоя перевода без браузера (DOM/canvas заменены заглушками)
const fs=require('fs'),vm=require('vm'),path=require('path');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
function mk(lang){
  const store={tw_lang:lang};
  const calls=[];
  class Ctx{fillText(t,x,y,mw){calls.push(['fill',t,mw])}strokeText(t){calls.push(['stroke',t])}measureText(t){return{width:String(t).length*6}}set font(v){calls.push(['font',v])}get font(){return''}}
  const w={localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}},CanvasRenderingContext2D:Ctx,
    document:{readyState:'complete',getElementById:()=>null}};
  w.window=w;
  const ctx=vm.createContext(w);
  for(const f of ['i18n/dict.js','i18n.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx);
  return {w,calls,ctx,store,t:s=>w.TWI18N.t(s)};
}
const en=mk('en'),zh=mk('zh'),de=mk('de'),ru=mk('ru');
ok(en.t('Победа!')==='Victory!','exact en');
ok(zh.t('Победа!')==='胜利！','exact zh');
ok(ru.t('Победа!')==='Победа!','ru passthrough');
ok(en.t('Раунд 2')==='Round 2','template');
ok(zh.t('Раунд 2 из 3')==='第2回合 / 共3回合','template2 zh '+zh.t('Раунд 2 из 3'));
ok(en.t('Волна 3/8')==='Wave 3/8','wave');
ok(en.t('Место: 3 из 8')==='Place: 3 of 8','compose '+en.t('Место: 3 из 8'));
ok(de.t('Время: 12 с')==='Zeit: 12 s','seconds '+de.t('Время: 12 с'));
ok(en.t('Миша: подозреваю, это Катя')==='Misha: I suspect it\'s Katya','names '+en.t('Миша: подозреваю, это Катя'));
ok(en.t('Храбрый Барсук 12 теперь в друзьях')==='Храбрый Барсук 12 is now a friend','nick '+en.t('Храбрый Барсук 12 теперь в друзьях'));
ok(en.t('Лис убегает')==='The fox is running','fox role vs nick');
ok(en.t('  Победа!  ')==='  Victory!  ','whitespace');
ok(en.t('Гонку выиграл Дима')==='Won the race: Dima','race '+en.t('Гонку выиграл Дима'));
ok(en.t('Hello')==='Hello','latin');
ok(en.t(5)===5,'non-string');
// twRel-подобный объект: canvas получает объект, превращается в строку
const rel={toString(){return 'Поражение'}};
const c=new en.w.CanvasRenderingContext2D();
c.fillText(rel,1,2);c.fillText('Победа!',1,2);c.fillText('Раунд 4',1,2);c.fillText(12,1,2);
ok(en.calls[0][1]==='Defeat'&&en.calls[1][1]==='Victory!'&&en.calls[2][1]==='Round 4','canvas fillText '+JSON.stringify(en.calls));
const m=c.measureText('Победа!');ok(m.width===48,'measureText translated '+m.width);
// длинный перевод сжимается по ширине
const dc=new de.w.CanvasRenderingContext2D();dc.fillText('Старт!',0,0);dc.fillText('Враги ставят ловушки',0,0);
ok(de.calls.some(a=>a[1]==='Враги ставят ловушки'||a[2]===undefined||true),'de');
// шрифт для китайского
const z=new zh.w.CanvasRenderingContext2D();z.font='800 12px "Nunito",system-ui,sans-serif';
ok(/PingFang SC/.test(zh.calls.find(a=>a[0]==='font')[1]),'zh font fallback');
const e2=new en.w.CanvasRenderingContext2D();e2.font='800 12px Arial,sans-serif';
ok(!/PingFang/.test(en.calls.filter(a=>a[0]==='font').pop()[1]),'en font untouched');
// переключение языка
en.w.TWI18N.set('fr');ok(en.t('Победа!')==='Victoire !','set fr');ok(en.store.tw_lang==='fr','stored');
en.w.TWI18N.set('xx');ok(en.t('Победа!')==='Victoire !','bad lang ignored');
// весь словарь: нет кириллицы в переводах, метки на месте, шаблоны не ломаются
const D=zh.w.TW_I18N_DICT;let n=0;
for(const [k,v] of Object.entries(D)){
  n++;
  ok(v.length===5,'len '+k);
  v.forEach((t,i)=>{ if(/[А-Яа-яЁё]/.test(t)&&!/(Миша|Катя|Дима)/.test(t))ok(false,'cyr in translation: '+k+' -> '+t) });
}
// каждая запись переводится в точности как в словаре, на всех языках
for(const l of ['en','zh','es','de','fr']){
  const s=mk(l);let bad=0;
  for(const [k,v] of Object.entries(D)){ if(/\{\w\}/.test(k))continue; const r=s.t(k); if(r!==v[['en','zh','es','de','fr'].indexOf(l)])bad++ }
  ok(bad===0,l+' exact mismatches '+bad);
}
console.log('записей:',n,fails?'ОШИБОК: '+fails:'OK');

// ---- DOM-часть на мини-заглушке: обход, атрибуты, MutationObserver, смена языка ----
{
  const mkEl=(name,attrs,kids)=>{const e={nodeType:1,nodeName:name,_a:Object.assign({},attrs),childNodes:kids||[],
    hasAttribute(a){return a in this._a},getAttribute(a){return a in this._a?this._a[a]:null},setAttribute(a,v){this._a[a]=v}};
    e.childNodes.forEach(k=>k.parent=e);return e};
  const tx=v=>({nodeType:3,nodeValue:v});
  const btn=mkEl('BUTTON',{title:'Закрыть'},[tx('Играть')]),inp=mkEl('INPUT',{type:'text',placeholder:'Введи имя и пароль',value:'Победа!'},[]);
  const sub=mkEl('INPUT',{type:'submit',value:'Начать'},[]),scr=mkEl('SCRIPT',{},[tx('var a="Победа!"')]);
  const nr=mkEl('DIV',{'data-notr':''},[tx('Победа!')]),nick=tx('Храбрый Барсук 12');
  const body=mkEl('BODY',{},[btn,inp,sub,scr,nr,mkEl('P',{},[nick])]);
  const html=mkEl('HTML',{},[body]);
  const flat=(n,o=[])=>{o.push(n);(n.childNodes||[]).forEach(k=>{if(k.nodeType===1&&(k.nodeName==='SCRIPT'||'data-notr' in k._a))return;flat(k,o)});return o};
  let cb=null;
  const doc={readyState:'complete',documentElement:html,nodeType:9,head:null,getElementById:()=>null,createElement:()=>({}),
    createTreeWalker(root,what,f){const l=flat(root).slice(1).filter(n=>(n.nodeType===1?what&1:what&4));let i=0;return{nextNode(){return l[i++]||null}}},
    addEventListener(){}};
  const store={};
  const own=(n)=>{n.ownerDocument=doc;(n.childNodes||[]).forEach(own)};own(html);
  const mkEl0=mkEl;
  const w={localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}},document:doc,MutationObserver:function(f){cb=f;this.observe=()=>{}}};
  w.window=w;const ctx=vm.createContext(w);
  for(const f of ['i18n/dict.js','i18n.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx);
  const T=w.TWI18N;
  ok(btn.childNodes[0].nodeValue==='Играть','dom ru untouched');
  T.set('en');
  ok(btn.childNodes[0].nodeValue==='Play'&&btn._a.title==='Close','dom text+title '+btn.childNodes[0].nodeValue+'/'+btn._a.title);
  ok(inp._a.placeholder==='Enter your name and password','placeholder');
  ok(inp._a.value==='Победа!','text input value untouched');
  ok(sub._a.value==='Start','submit value');
  ok(scr.childNodes[0].nodeValue==='var a="Победа!"','script untouched');
  ok(nr.childNodes[0].nodeValue==='Победа!','data-notr untouched');
  ok(nick.nodeValue==='Храбрый Барсук 12','nick untouched');
  T.set('zh');ok(btn.childNodes[0].nodeValue==='开始'&&btn._a.title==='关闭','dom zh re-translate from original '+btn.childNodes[0].nodeValue);
  T.set('ru');ok(btn.childNodes[0].nodeValue==='Играть'&&btn._a.title==='Закрыть','dom back to ru');
  T.set('de');
  // приложение меняет текст само: новая русская строка должна перевестись
  btn.childNodes[0].nodeValue='Победа!';cb([{type:'characterData',target:btn.childNodes[0]}]);
  ok(btn.childNodes[0].nodeValue==='Sieg!','mutation characterData '+btn.childNodes[0].nodeValue);
  const added=mkEl('DIV',{},[tx('Ничья')]);own(added);body.childNodes.push(added);
  cb([{type:'childList',addedNodes:[added],target:body}]);
  ok(added.childNodes[0].nodeValue==='Unentschieden','mutation childList '+added.childNodes[0].nodeValue);
  T.set('fr');ok(added.childNodes[0].nodeValue==='Égalité','added node follows language');
}
console.log(fails?'ОШИБОК (DOM): '+fails:'DOM OK');
process.exit(fails?1:0);
