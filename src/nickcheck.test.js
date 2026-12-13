/* node src/nickcheck.test.js — модульный тест nickcheck.js.
   Неприличные примеры строятся из словаря nickwords.js прямо в памяти и на экран не выводятся:
   печатаются только pass/fail и счётчики. Безобидные строки, на которых тест упал, печатать можно. */
var W=require('./nickwords.js'),N=require('./nickcheck.js');
var total=0,fails=0,groups={};
function ok(group,cond,label){
  total++;groups[group]=groups[group]||{n:0,f:0};groups[group].n++;
  if(!cond){fails++;groups[group].f++;if(label!==undefined&&group.indexOf('ok:')===0)console.log('FAIL',group,JSON.stringify(label))}
}

/* 1. словарь: сами слова и их обходы должны отклоняться */
var leet=function(s){return s.replace(/o/g,'0').replace(/i/g,'1').replace(/e/g,'3').replace(/a/g,'4').replace(/s/g,'5').replace(/t/g,'7')};
var dbl=function(s){return s.replace(/(.)/g,'$1$1')};
var trip=function(s){return s.replace(/(.)/g,'$1$1$1')};
var sep=function(s,c){return s.split('').join(c)};
var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
var words=W.r.concat(W.e);
words.forEach(function(w){
  var forms={
    plain:w,upper:w.toUpperCase(),cap:cap(w),leet:leet(w),dbl:dbl(w),trip:trip(w),
    under:sep(w,'_'),dash:sep(w,'-'),space:sep(w,' '),dig:w+'123',pre:'x'+w+'x'
  };
  Object.keys(forms).forEach(function(k){
    var s=forms[k];
    if(k==='pre'&&W.e.indexOf(w)>=0&&W.r.indexOf(w)<0)return; /* слова-целиком внутри склейки не ловим */
    if(k==='leet'&&leet(w)===w)return;
    if((k==='dbl'||k==='trip')&&/(.)\1/.test(w)&&w.replace(/(.)\1+/g,'$1').length<4)return;
    if(k==='dig'&&W.e.indexOf(w)<0&&W.r.indexOf(w)<0)return;
    ok('bad:'+k,N.bad(s),null);
  });
  if(w.length>=3&&w.length<=16)ok('bad:valid()',!N.valid(w),null);
  /* слова с цифрами-подменами при любом регистре и склейке двух слов */
  ok('bad:camel',N.bad('Big'+cap(w)),null);
});
/* склейка: слово в середине длинного ника */
W.r.forEach(function(w){ok('bad:glue',N.bad('mr'+w+'killer'),null)});
/* гомоглифы (кириллица/греческий/полная ширина) — формат их и так отклоняет, но и слово видно */
ok('bad:homoglyph',N.bad('ѕhіt')&&N.bad('ｆｕｃｋ'),null);
ok('bad:homoglyph',N.fmt('ѕhіt')!=='' ,null);
/* 1488 */
ok('bad:num',N.bad('Tank1488')&&N.bad('14 88'),null);

/* 2. безобидные ники должны проходить */
var good=('Tank Player1 Alex_99 Sam-Fox Nick Maria Ivan Dmitry Katya Boss Hunter Shadow Ghost Wolf Falcon Thunder Viper Cobra Ninja Samurai Dragon Phoenix Rocket Turbo Blaze Storm Frost '+
  'Cassandra Assassin Classic Class Glass Grass Pass Passage Bass Mass Massive Massage Assist Assistant Assembly Assume Asset Embassy Compass Cassette Harass Hassle Lass Brass Sassy Bassoon '+
  'Scunthorpe Essex Sussex Middlesex Sextant Sexton Unisex Penistone Peacock Hancock Cockpit Cocktail Cockroach Hitchcock Woodcock Cockatoo Cocker Dickens Dickinson Dickson Benedict '+
  'Analyst Analysis Canal Banal Final Original Personal Cucumber Document Accumulate Circumstance Title Titan Titanic Tithe Swank Fickle Heroine Nigeria Niger Niggle '+
  'Computer Compute Dispute Deputy Input Reputation Amputate Debate Rebate Debut Therapist Grapefruit Drape Scrape Grape Escape Shell Hello Helmet Shiitake Method Methane Tweed '+
  'Moroni Semenov Huynh Fukushima Fukuoka Nazir Slutsky Salopette Chingachgook Pedicure Pedal Pediatric Mississippi Cumin Cumulus Skillet Spicy Spice Skinny Tanker Tankist '+
  'Night_Owl Red-Baron Blue Fox Cool Pro_Gamer X_Killer Sniper_77 Robin Hood Zorro Rambo Terminator Hero Legend Champion Winner Captain Major General Sergeant Private Commander '+
  'Kitty Puppy Bunny Teddy Panda Koala Tiger Lion Eagle Shark Orca Dolphin Penguin Moose Badger Otter Hamster Cookie Muffin Pancake Waffle Banana Pickle Potato Tomato Cheese Pizza Burger '+
  'Pixel Quantum Cosmo Nebula Galaxy Comet Rocketman Spaceman Tanky TankMaster Sassafras Glasgow Lassie Passion Peasant Pleasant Skater Therapy Cockney Tittle Dixie Chuck Hank Dolly Sherlock Watson').split(' ');
good.forEach(function(w){
  ok('ok:good',N.valid(w),w);
  ok('ok:good-leet-upper',N.valid(w.toUpperCase())||N.fmt(w.toUpperCase())!=='',w.toUpperCase());
});
/* исключения из словаря сами по себе безобидны (кроме отдельных пустых/коротких) */
W.x.forEach(function(w){
  if(w.length<3||w.length>16)return;
  ok('ok:exceptions',!N.bad(w),w);
});

/* 3. формат */
ok('fmt',N.fmt('abc')==='',null);
ok('fmt',N.fmt('ab')==='len',null);
ok('fmt',N.fmt('a'.repeat(17))==='len',null);
ok('fmt',N.fmt('a'.repeat(16))==='',null);
ok('fmt',N.fmt('Лука')!=='',null);
ok('fmt',N.fmt('Tank😀')!=='',null);
ok('fmt',N.fmt('a.b c')!=='',null);
ok('fmt',N.fmt('123456')!=='',null);
ok('fmt',N.fmt(' abc')!=='',null);
ok('fmt',N.fmt('ab  cd')!=='',null);
ok('fmt',N.fmt(null)!=='',null);
ok('fmt',N.valid('Tank_1')&&N.valid('Tank-1')&&N.valid('Tank 1'),null);

/* 4. API */
var r=N.check('Tank_1'),b=N.check(words[0]),c=N.check('Лука');
ok('api',r.ok&&r.msg==='',null);
ok('api',!b.ok&&b.msg===N.MSG&&!c.ok&&c.msg===N.MSG,null);
ok('api',/^Player\d{3}$/.test(N.fallback('abc'))&&N.fallback('abc')===N.fallback('abc'),null);
ok('api',N.safe('Tank_1','x')==='Tank_1'&&N.safe(words[0],'x')===N.fallback('x')&&N.safe(undefined,'x')===N.fallback('x'),null);
ok('api',N.valid(N.fallback('q')),null);
ok('api',N.MSG.indexOf(words[0])<0,null);

console.log('groups:');
Object.keys(groups).sort().forEach(function(k){console.log(' ',k,groups[k].n-groups[k].f+'/'+groups[k].n)});
console.log('dictionary: roots='+W.r.length+' exact='+W.e.length+' exceptions='+W.x.length);
console.log(fails?'FAIL: '+fails+' of '+total:'PASS: '+total+' checks');
process.exit(fails?1:0);
