import re
HEAD="""const BLV=[{spd:.7,rot:.8,acc:2,err:.28},{spd:.85,rot:1,acc:1.4,err:.12},{spd:1,rot:1.2,acc:1,err:0}];
let botLv=1;try{const v=localStorage.getItem('tanklvl');if(v!==null&&BLV[+v])botLv=+v}catch(e){}
const BK=t=>BLV[t&&t.team===0?2:botLv];
"""
MENU="""<div class="lbl">Боты</div>
      <div class="row" id="lvlRow"><button class="chip" data-lvl="0">Лёгкие</button><button class="chip" data-lvl="1">Средние</button><button class="chip" data-lvl="2">Сложные</button></div>
      """
TAIL="""<script>
(function(){
  const bs=document.querySelectorAll('[data-lvl]');
  const mark=()=>bs.forEach(b=>b.classList.toggle('on',+b.dataset.lvl===botLv));
  bs.forEach(b=>b.addEventListener('click',()=>{botLv=+b.dataset.lvl;try{localStorage.setItem('tanklvl',botLv)}catch(e){}mark()}));
  mark();
})();
</script>
"""
def patch(name,s):
    log=[]
    boost="BLV.forEach(l=>{l.spd*=1.15;l.rot*=1.2;l.acc*=.65;l.err*=.5});\n" if name in ('escort','points','race') else ""
    s=s.replace("<script>\n","<script>\n"+HEAD+boost,1)
    # одна кнопка: либо крутится, либо едет прямо
    a=s.find("\nfunction drive(")
    if a>=0 and "function botButton(" not in s:  # в таких играх бот уже жмёт одну кнопку
        b=s.index("\n}\n",a)
        body=s[a:b]
        body,n1=re.subn(r"\n  if\(Math\.abs\(err\)>1\.9\)\{[^\n]*dir=-1\}","",body)
        body,n2=re.subn(r"const tr=3\.6([^;]*?)\*dt;",r"const tr=3.0\1*BK(e).rot*dt;",body)
        body,n3=re.subn(r"e\.a\+=clamp\(err,-tr,tr\);\s*if\(Math\.abs\(err\)<0\.6\)\{",
          "if(e.fwd){if(Math.abs(err)>0.35)e.fwd=false}else if(Math.abs(err)<0.12)e.fwd=true;\n  if(!e.fwd)e.a+=clamp(err,-tr,tr);\n  else{",body)
        body,n4=re.subn(r"const s=([^;]*?)\*dt",r"const s=\1*BK(e).spd*dt",body)
        assert n1==n2==n3==n4==1,(name,n1,n2,n3,n4)
        s=s[:a]+body+s[b:];log.append('drive')
    if name=='race' and "/* бот только жмёт одну кнопку" not in s:
        old="""  e.a+=clamp(err,-tr,tr);
  e.ta=e.a;
  if(go&&e.stopT<=0){"""
        assert s.count(old)==1
        s=s.replace(old,"""  if(e.fwd){if(Math.abs(err)>0.4)e.fwd=false}else if(Math.abs(err)<0.14)e.fwd=true;
  if(!e.fwd)e.a+=clamp(err,-tr*BK().rot/1.2,tr*BK().rot/1.2);
  e.ta=e.a;
  if(go&&e.stopT<=0&&e.fwd){""")
        assert s.count("const sp=150*e.pace")==1
        s=s.replace("const sp=150*e.pace","const sp=150*BK().spd*e.pace");log.append('race')
    # меткость вражеских ботов
    s,n=re.subn(r"const ang=t\.ta\+\((bot|t\.kind==='bot')\?(.*?):0\);",
        r"const ang=t.ta+(\1?BK(t).acc*(\2)+BK(t).err*(Math.random()-.5):0);",s)
    if n:log.append('aim')
    old="const spread=bot?(t.pers.spread||.2):0;"
    if old in s:s=s.replace(old,"const spread=bot?(t.pers.spread||.2)*BK(t).acc+(t.team===0?0:BK(t).err):0;");log.append('aim')
    old="const a=t.a+(t.kind==='bot'?t.aimErr:0);"
    if old in s:s=s.replace(old,"const a=t.a+(t.kind==='bot'?t.aimErr*BK(t).acc+BK(t).err*(Math.random()-.5):0);");log.append('aim')
    old="t.aimErr=(Math.random()*2-1)*0.1;t.errT=.5}"
    if name=='dodge':
        assert old in s
        s=s.replace(old,"t.aimErr=(Math.random()*2-1)*0.1*BK(t).acc+(Math.random()-.5)*BK(t).err;t.errT=.5}");log.append('aim')
    # меню
    m='<div class="lbl">Карта</div>'
    if m not in s:m='<div class="row" id="mapRow">'
    assert m in s,name
    s=s.replace(m,MENU+m,1)
    i=s.rindex("</body>");s=s[:i]+TAIL+s[i:]
    return s,log
