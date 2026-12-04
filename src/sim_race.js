const fs=require('fs'),vm=require('vm');
const P=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='forEach'?()=>{}:P(),apply:()=>P(),set:()=>true,construct:()=>P()});
const L=fs.readFileSync(process.argv[2],'utf8').split('\n').find(l=>l.startsWith('<script id="data">'));
const html=JSON.parse(L.slice('<script id="data">window.GAMES='.length,-';</script>'.length)).race;
let src=html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
src+=`;globalThis.__x=()=>{const o=[];for(const lv of[0,1,2]){botLv=lv;let sum=0,n=0;for(let g=0;g<6;g++){start();for(let f=0;f<1800;f++)update(.033);for(const t of tanks)if(t.kind==='bot'){sum+=t.dist;n++}}o.push('L'+lv+' '+Math.round(sum/n))}return o.join(' | ')}`;
const ctx={document:P(),window:P(),localStorage:{getItem(){return null},setItem(){}},ResizeObserver:function(){return{observe(){}}},addEventListener(){},requestAnimationFrame(){},parent:{postMessage(){}},CanvasRenderingContext2D:function(){},Math,console,setInterval(){return 0},clearInterval(){},setTimeout(){return 0}};
vm.createContext(ctx);try{vm.runInContext(src,ctx);console.log(ctx.__x())}catch(e){console.log(e.stack.split('\n').slice(0,4).join('\n'))}
