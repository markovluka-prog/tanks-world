const fs=require('fs'),vm=require('vm');
const P=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='forEach'?()=>{}:P(),apply:()=>P(),set:()=>true,construct:()=>P()});
let src=fs.readFileSync('games/bridge.html','utf8').match(/<script>\n([\s\S]*?)<\/script>/)[1];
src+=`;globalThis.__r=()=>{for(const l of[12,18,24])for(let lv=0;lv<3;lv++){len=l;botLv=lv;let sum=0,n=0,un=0;
for(let g0=0;g0<10;g0++){start();player.y=-20;let f=0;state='play';
 const first={t:0};for(;f<9000&&!first.t;f++){update(.033);draw();for(const t of tanks)if(t!==player&&t.done){first.t=t.done;break}}
 if(first.t){sum+=first.t;n++}else un++}
console.log('len',l,'lvl',lv,'best bot avg',n?(sum/n).toFixed(1):'-','unfinished',un)}}`;
const ctx={document:P(),addEventListener(){},requestAnimationFrame(){},parent:{postMessage(){}},localStorage:{getItem(){return null},setItem(){}},window:{},Math,console};
vm.createContext(ctx);try{vm.runInContext(src,ctx);ctx.__r()}catch(e){console.log(e.stack.split('\n').slice(0,5).join('\n'))}
