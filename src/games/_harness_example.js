const fs=require('fs'),vm=require('vm');
const P=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:P(),apply:()=>P(),set:()=>true,construct:()=>P()});
let src=fs.readFileSync('ctf.js','utf8');
const i=src.lastIndexOf('requestAnimationFrame(loop)');
src=src.slice(0,i);
src+=`;globalThis.__run=()=>{let errs=0,stall=0,tot=0;
 for(const m of Object.keys(MAPS)){ for(const md of ['norm','blitz','chaos']){
  selMap=m;selMode=md;theme=THEMES[m];start(3);
  const last=new Map();
  for(let f=0;f<3600;f++){
    if(f%35===0)down.add('Space');if(f%35===17)down.delete('Space');
    try{update(0.033);draw()}catch(e){errs++;console.log(m,md,f,e.stack.split('\\n').slice(0,3).join('|'));break}
    if(f%90===0){for(const t of tanks){if(t.kind!=='bot'||!t.alive)continue;const l=last.get(t);tot++;if(l&&Math.hypot(t.x-l.x,t.y-l.y)<6)stall++;last.set(t,{x:t.x,y:t.y})}}
    if(state==='over')break;
  }}
  console.log(m,'ok score',score.join(':'));
 }
 console.log('stalls',stall,'/',tot);return errs}`;
const ctx={document:P(),window:P(),localStorage:{getItem(){return null},setItem(){}},ResizeObserver:function(){return{observe(){}}},addEventListener(){},requestAnimationFrame(){},parent:{postMessage(){}},CanvasRenderingContext2D:function(){},Math,console,setInterval(){return 0},clearInterval(){}};
ctx.globalThis=ctx;vm.createContext(ctx);
try{vm.runInContext(src,ctx);console.log('errs',ctx.__run())}catch(e){console.log(e.stack.split("\n").slice(0,6).join("\n"))}
