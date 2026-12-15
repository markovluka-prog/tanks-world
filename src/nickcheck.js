/* Проверка никнеймов (общий модуль). В браузере кладёт window.TWNICK, в node — module.exports.
   Словарь лежит отдельно в nickwords.js (TWNICKW) и игроку не показывается.
   Ник допустим, если:
     1) только латиница A-Z a-z, цифры, пробел, _ и -; длина 3-16; есть буква; без пробелов по краям и двойных пробелов;
     2) после нормализации (гомоглифы, leetspeak, повторы букв, разделители, склейка) в нём нет неприличных слов.
   Исключения (слова-невинности вроде class, Essex) не дают ложных срабатываний. */
(function(g){
  var W=g.TWNICKW;
  if(!W&&typeof require==='function'){try{W=require('./nickwords.js')}catch(e){}}
  if(!W)W={r:[],e:[],x:[]};

  var MSG='Ник недопустим. Только английские буквы, цифры, _ и -; без неприличных слов';
  var MIN=3,MAX=16;
  /* версия для CrazyGames: ники берутся из аккаунта CrazyGames (6-20 символов, буквы, цифры, точка, _),
     их надо показывать как есть, чтобы друзья узнавали друг друга */
  var CG=!!g.TWCG;if(CG)MAX=20;

  /* ---- нормализация ---- */
  var HOMO={'а':'a','в':'b','е':'e','ё':'e','к':'k','м':'m','н':'h','о':'o','р':'p','с':'c','т':'t','у':'y','х':'x','і':'i','ј':'j','ѕ':'s','ү':'y','ь':'b',
    'α':'a','β':'b','ε':'e','ι':'i','κ':'k','ο':'o','ν':'v','ρ':'p','τ':'t','υ':'u','χ':'x','ω':'w','ı':'i','ɡ':'g','ɑ':'a'};
  function fold(s){
    s=String(s==null?'':s);
    try{s=s.normalize('NFKD')}catch(e){}
    s=s.replace(/[̀-ͯ​-‏⁠­﻿]/g,'');
    return s.replace(/[^\x00-\x7f]/g,function(c){
      var l=c.toLowerCase(),m=HOMO[l];
      return m?(c===l?m:m.toUpperCase()):c;
    });
  }
  var LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','8':'b','9':'g','@':'a','$':'s','!':'i','+':'t','(':'c','|':'i'};
  /* варианты строки: 0 — цифры/знаки выброшены; 1 — leetspeak (1 как i); 2 — leetspeak (1 как l) */
  function variants(s){
    s=s.replace(/([a-z])([A-Z])/g,'$1 $2');
    var out=[],seen={};
    [0,1,2].forEach(function(m){
      var v=s.replace(/[^A-Za-z]/g,function(c){
        if(m===0)return' ';
        if(c==='1'&&m===2)return'l';
        return LEET[c]||' ';
      }).toLowerCase();
      if(!seen[v]){seen[v]=1;out.push(v)}
    });
    return out;
  }
  function tokens(v){
    var t=v.split(/[^a-z]+/).filter(Boolean),o=[],cur='';
    t.forEach(function(w){
      if(w.length===1)cur+=w;
      else{if(cur){o.push(cur);cur=''}o.push(w)}
    });
    if(cur)o.push(cur);
    return o;
  }
  var cap2=function(s){return s.replace(/(.)\1{2,}/g,'$1$1')};
  var col1=function(s){return s.replace(/(.)\1+/g,'$1')};

  /* ---- словари в двух формах: F2 (повторы >2 режутся до 2) и F1 (повторы схлопнуты) ---- */
  function mk(list,f1){
    var set={},arr=[];
    list.forEach(function(w){
      if(!w)return;
      var c=f1?col1(w):w;
      if(f1&&!(c===w||c.length>=4))return;
      if(!set[c]){set[c]=1;arr.push(c)}
    });
    return{set:set,arr:arr};
  }
  var R=[mk(W.r,0),mk(W.r,1)],E=[mk(W.e,0),mk(W.e,1)];
  var X=[W.x.map(function(w){return w}),W.x.map(col1)];
  var XC=[{},{}]; /* корень -> исключения, в которых он встречается */
  function excFor(f,root){
    var m=XC[f];
    if(!m[root])m[root]=X[f].filter(function(x){return x.indexOf(root)>=0});
    return m[root];
  }
  function covered(f,j,i,root,run){
    var ex=excFor(f,root);
    for(var a=0;a<ex.length;a++){
      var x=ex[a],o=-1;
      if(f&&run&&x===root)continue; /* niiigger -> niger: исключение не спасает ник с растянутыми буквами */
      while((o=x.indexOf(root,o+1))>=0){
        if(i-o>=0&&j.substr(i-o,x.length)===x)return true;
      }
    }
    return false;
  }
  function scan(tk){
    for(var m=0;m<3;m++){
      var f=m===2?1:0,T=m===0?tk:tk.map(m===1?cap2:col1);
      /* слова целиком */
      var all=T.join('');
      if(E[f].set[all])return true;
      for(var k=0;k<T.length;k++)if(E[f].set[T[k]])return true;
      /* корни внутри склейки; совпадение через границу слов — только по границам слов */
      var st={},en={},p=0,tid=[];
      T.forEach(function(w,n){st[p]=1;for(var q=0;q<w.length;q++)tid.push(n);p+=w.length;en[p]=1});
      var rs=R[f].arr,run=/(.)\1/.test(tk.join(''));
      for(var r=0;r<rs.length;r++){
        var root=rs[r],i=-1;
        while((i=all.indexOf(root,i+1))>=0){
          var e=i+root.length;
          if(tid[i]!==tid[e-1]&&!(st[i]&&en[e]))continue;
          if(covered(f,all,i,root,run))continue;
          return true;
        }
      }
    }
    return false;
  }

  var cache={},cn=0;
  /* true — в строке неприличное слово (любые символы, с учётом обходов) */
  function bad(s){
    s=String(s==null?'':s);
    if(cache[s]!==undefined)return cache[s];
    var f=fold(s),res=false;
    if(/1488/.test(f.replace(/[\s_-]/g,'')))res=true;
    if(!res){var vs=variants(f);for(var i=0;i<vs.length&&!res;i++)res=scan(tokens(vs[i]))}
    if(cn++>5000){cache={};cn=0}
    return cache[s]=res;
  }
  /* '' — формат верный; иначе 'len' | 'chars' */
  function fmt(s){
    if(typeof s!=='string')return'chars';
    if(!(CG?/^[A-Za-z0-9 ._-]*$/:/^[A-Za-z0-9 _-]*$/).test(s))return'chars';
    if(s.length<MIN||s.length>MAX)return'len';
    if(!/[A-Za-z]/.test(s)||/^ | $|  /.test(s))return'chars';
    return'';
  }
  function valid(s){return!fmt(s)&&!bad(s)}
  function check(s){return valid(s)?{ok:true,msg:''}:{ok:false,msg:MSG}}
  function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
  /* запасное имя «Player»+номер (номер стабилен для одного id) */
  function fallback(id){return'Player'+(100+hash(id==null?'':id)%900)}
  /* допустимый ник как есть, иначе запасное имя */
  function safe(n,id){return valid(n)?n:fallback(id)}

  var API={valid:valid,bad:bad,fmt:fmt,check:check,safe:safe,fallback:fallback,MSG:MSG,MIN:MIN,MAX:MAX};
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  g.TWNICK=API;
})(typeof window!=='undefined'?window:globalThis);
