// node sim_all.js <html> : прогон всех игр, замер застреваний ботов
const fs=require('fs'),vm=require('vm');
const L=fs.readFileSync(process.argv[2],'utf8').split('\n').find(l=>l.startsWith('<script id="data">'));
const G=JSON.parse(L.slice('<script id="data">window.GAMES='.length,-';</script>'.length));
const P=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:P(),apply:()=>P(),set:()=>true,construct:()=>P()});
for(const [name,html] of Object.entries(G)){
  if(name==='practice'){
    // отдельный прогон тренировки
  }
  let src=[...html.matchAll(/<script>\n([\s\S]*?)<\/script>/g)][0][1];
  src+=`;globalThis.__run=(lv)=>{
    if(typeof botLv!=='undefined')botLv=lv;
    const go=()=>{ if(typeof startMatch==='function')startMatch(); else start(3) };
    let still=0,tot=0,frames=0;
    for(let game=0;game<3;game++){
      go();const last=new Map();
      for(let f=0;f<3000;f++){
        if(typeof down!=='undefined'){if(f%40===0)down.add('Space');if(f%40===22)down.delete('Space')}
        update(0.033);draw();frames++;
        if(f%90===0&&typeof tanks!=='undefined')for(const t of tanks){
          if(t.kind==='player'||t.alive===false||t.out||t.dis)continue;
          const l=last.get(t);
          if(l){tot++;if(Math.hypot(t.x-l[0],t.y-l[1])<6)still++}
          last.set(t,[t.x,t.y]);
        }
        if(typeof state!=='undefined'&&state==='over')break;
      }
    }
    return {still,tot,frames}}`;
  const ctx={document:P(),window:P(),localStorage:{getItem(){return null},setItem(){}},ResizeObserver:function(){return{observe(){}}},addEventListener(){},removeEventListener(){},requestAnimationFrame(){},cancelAnimationFrame(){},parent:{postMessage(){}},CanvasRenderingContext2D:function(){},Path2D:function(){return P()},matchMedia:()=>P(),navigator:{},innerWidth:480,innerHeight:700,devicePixelRatio:1,performance:{now:()=>0},Math,console,setInterval(){return 0},clearInterval(){},setTimeout(){return 0},clearTimeout(){}};
  ctx.globalThis=ctx;vm.createContext(ctx);
  try{
    vm.runInContext(src,ctx);
    if(name==='practice'){
      vm.runInContext("for(const m of ['shoot','drive','dodge'])for(let l=0;l<3;l++){mode=m;lv=l;start();for(let f=0;f<1500;f++){if(f%30===0)down.add('Space');if(f%30===15)down.delete('Space');update(.033);draw()}}",ctx);
      console.log(name,'ok');continue;
    }
    const out=[];
    for(const lv of [0,1,2]){const r=ctx.__run(lv);out.push(`L${lv} still ${r.tot?Math.round(100*r.still/r.tot):'-'}% of ${r.tot}`)}
    console.log(name,out.join(' | '));
  }catch(e){console.log(name,'ERR',e.stack.split('\n').slice(0,4).join(' | '))}
}
