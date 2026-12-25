"""Собирает src/games/<ключ>.html для мини-игр (xmas, invaders, ice, jet, golf) из mini/shell.html + mini/mini.js + mini/<ключ>.js.
Запускается из build.py; описания и карточки меню — здесь же (META)."""
import os,re
HERE=os.path.dirname(os.path.abspath(__file__))
def rd(p): return open(os.path.join(HERE,p),encoding='utf8').read()
def chips(name,items,default):
    return ''.join('<button class="chip%s" data-opt="%s" data-v="%s">%s</button>'%(' on' if v==default else '',name,v,t) for v,t in items)
META={
 'xmas':dict(title='Ёлочный забег',bg='#cfe7f5',edge='#7fa6c0',tag='<div class="tag">EXCLUSIVE</div>',
   desc=['Эксклюзив: пройди лабиринт из ёлок как можно быстрее. Танки гонятся за тобой и стреляют: уворачивайся, прячься за ёлками и собирай подарки, каждый убирает секунды с таймера.',
         '<b>Управление.</b> Одна кнопка (экран или Пробел): держишь — танк едет вперёд, отпустил — поворачивается, новое нажатие меняет сторону поворота.'],
   opts='<div data-opts><div class="lbl">Сложность лабиринта</div><div class="row">%s</div></div>'%chips('lv',[('0','Лёгкий'),('1','Средний'),('2','Сложный')],'1'),
   online=False,color='#2f8f4a',dk='#175a2c',gdesc='Эксклюзив. Лабиринт из ёлок на скорость: от танков, которые гонятся и стреляют, спасают повороты и подарки. Каждый подарок убирает секунды.'),
 'invaders':dict(title='Танкоиды',bg='#1f2a4a',edge='#101830',tag='',
   desc=['Сверху стоят и летят вражеские танки. Твой танк ездит по низу сам, нажатие разворачивает его и стреляет. Бочки, лазеры, щиты и камикадзе: сбивай всех и не пропускай.',
         '<b>Управление.</b> Один тык (экран или Пробел): танк меняет направление и стреляет.'],
   opts='<div data-opts><div class="lbl">Режим</div><div class="row">%s</div></div>'%chips('mode',[('solo','Один'),('bots','С ботами')],'bots'),
   online=True,color='#7a5aa8',dk='#4a3270',gdesc='Как аркада про астероиды, только это танки: враги сверху стреляют бочками и лазером, у некоторых щит, другие летят на тебя. Тык меняет направление и стреляет. Онлайн и боты.'),
 'ice':dict(title='Танки на льду',bg='#bfe3f2',edge='#6fa5be',tag='',
   desc=['Арена изо льда с лужами. Столкни соперников в воду, собирай звёздочки и бонусы. Лёд трескается под танком и позже снова замерзает.',
         '<b>Управление.</b> Держишь экран (или Пробел): тяга вперёд. Отпустил: танк поворачивается. Лёд скользкий!'],
   opts='',online=True,color='#35b6e6',dk='#1a7aa8',gdesc='Держишь: тяга, отпускаешь: поворот. Столкни соперника в лужу, собирай звёзды и бонусы, лёд ломается под тобой и снова замерзает. Онлайн и боты.'),
 'jet':dict(w=800,h=400,title='Реактивный танк',bg='#2b2f45',edge='#171a2b',tag='',
   desc=['Держишь: летишь вверх, отпустил: падаешь. Шипы, пилы, коридоры, липкие блоки и ритм-участки. 10 готовых уровней, на десятом босс. Играй один или онлайн: до 4 танков стартуют из ворот, побеждает тот, кто первым доберётся до финиша. Стена тормозит, шип убивает. Выбери уровень и сложность.',
         '<b>Управление.</b> Держи экран (или Пробел), чтобы лететь вверх.'],
   opts='<div data-opts><div class="lbl">Уровень</div><div class="row wrap">%s</div><div class="lbl">Соперники</div><div class="row">%s</div><div class="lbl">Сложность уровней</div><input class="rng" type="range" data-range="df" min="0" max="100" value="40" aria-label="Сложность"><div class="rv">40%%</div></div>'%(chips('lvl',[('c','Дальше'),('m','Марафон')]+[(str(i),str(i)) for i in range(1,11)],'c'),chips('bots',[('0','Без ботов'),('1','С ботами')],'1')),
   online=True,color='#e0782f',dk='#a84f12',gdesc='Держишь: вверх, отпускаешь: вниз. 10 готовых уровней с шипами, лазерами, турелями и батутами, на десятом большой босс. Один или онлайн-гонка.'),
 'golf':dict(title='Рикошет-гольф',bg='#a9d27f',edge='#3f7d34',tag='',
   desc=['Ты неподвижная пушка. Прицел крутится: тык, когда нужно. Потом сила: ещё тык. Пуля отскакивает от стен, попади в мишень за минимум рикошетов. Тык в полёте останавливает пулю (цена 2 рикошета), и ты стреляешь с этого места.',
         '<b>Управление.</b> Только тык по экрану или Пробел.'],
   opts='<div data-opts><div class="lbl">Лунок</div><div class="row">%s</div><div class="lbl">Режим</div><div class="row">%s</div></div>'%(chips('holes',[('3','3'),('5','5'),('9','9')],'5'),chips('mode',[('solo','Один'),('bots','С ботами')],'bots')),
   online=True,color='#5fbf5a',dk='#357d31',gdesc='Ты пушка: тык по крутящемуся прицелу, тык по силе. Пуля отскакивает от стен, попади в мишень за минимум рикошетов. Тык в полёте останавливает пулю. Онлайн и боты.'),
}
KEYS=list(META)
def tank(x,y,a,c,d):
    return '<g transform="translate(%d %d) rotate(%d)"><rect x="-20" y="-18" width="40" height="9" rx="4" fill="#3d4650"/><rect x="-20" y="9" width="40" height="9" rx="4" fill="#3d4650"/><rect x="-17" y="-11" width="34" height="22" rx="6" fill="%s" stroke="%s" stroke-width="2.5"/><rect x="2" y="-3.5" width="26" height="7" rx="2.5" fill="%s" stroke="%s" stroke-width="2.5"/></g>'%(x,y,a,c,d,c,d)
def tree(x,y,s=1):
    return '<g transform="translate(%d %d) scale(%s)"><rect x="-4" y="-6" width="8" height="12" fill="#6b4423"/><path d="M0-52L26-14H-26Z" fill="#2f8f4a" stroke="#175a2c" stroke-width="3" stroke-linejoin="round"/><path d="M0-34L32 4H-32Z" fill="#2a7d44" stroke="#175a2c" stroke-width="3" stroke-linejoin="round"/><path d="M0-52l8 12h-16z" fill="#fff"/><circle cx="-10" cy="-8" r="3" fill="#e23a46"/><circle cx="12" cy="-18" r="3" fill="#ffd23f"/><circle cx="-4" cy="-26" r="3" fill="#4fb3ff"/></g>'%(x,y,s)
GLYPH={
 'xmas':('#dcecf7',tree(60,105)+tree(120,125,.8)+tree(250,100)+tree(200,128,.8)+'<g transform="translate(160 60)"><rect x="-14" y="-12" width="28" height="24" rx="3" fill="#e23a46" stroke="#2b3a2f" stroke-width="3"/><rect x="-3" y="-12" width="6" height="24" fill="#ffd23f"/><rect x="-14" y="-2" width="28" height="5" fill="#ffd23f"/></g>'+tank(60,45,0,'#4f9fe0','#2b6aa6')+tank(215,40,180,'#c02a2a','#7a1313')),
 'invaders':('#1f2a4a',''.join(tank(40+i*60,26+(i%2)*26,90,c,d) for i,(c,d) in enumerate([('#8d9aa6','#59636e'),('#5fbf5a','#357d31'),('#a07ae0','#6a45a8'),('#e0a030','#a8761a'),('#e9645a','#a8372f')]))+'<path d="M160 118v-60" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 8"/>'+tank(160,110,-90,'#4f9fe0','#2b6aa6')+'<rect x="226" y="40" width="14" height="80" fill="rgba(255,82,82,.55)"/>'),
 'ice':('#bfe3f2','<ellipse cx="220" cy="85" rx="48" ry="26" fill="#2f76b8" stroke="#1a4e82" stroke-width="3"/><path d="M200 80q10-8 20 0M222 92q10-8 20 0" stroke="rgba(255,255,255,.5)" stroke-width="3" fill="none"/>'+tank(120,60,15,'#4f9fe0','#2b6aa6')+tank(185,85,160,'#e9645a','#a8372f')+'<path d="M70 100l6 14 15 1-11 9 4 15-14-8-14 8 4-15-11-9 15-1z" transform="translate(-10 -50) scale(.8)" fill="#ffd23f" stroke="#a8761a" stroke-width="3"/>'),
 'jet':('#2b2f45','<path d="M0 0H320V16H0z" fill="#5b6285"/><path d="M0 130H320V112H0z" fill="#5b6285"/>'+''.join('<path d="M%d 16l10 18 10-18z" fill="#e9645a"/>'%x for x in range(10,320,40))+''.join('<path d="M%d 112l10-18 10 18z" fill="#e9645a"/>'%x for x in range(30,320,40))+'<circle cx="250" cy="62" r="22" fill="#cfd5de" stroke="#59636e" stroke-width="4" stroke-dasharray="8 5"/>'+'<path d="M92 66l-34 8 34 10z" fill="#ffd23f"/>'+tank(120,64,-12,'#e0782f','#a84f12')),
 'golf':('#a9d27f','<g fill="#c6dc9a"><rect x="0" y="0" width="40" height="40"/><rect x="80" y="0" width="40" height="40"/><rect x="160" y="0" width="40" height="40"/><rect x="240" y="0" width="40" height="40"/><rect x="40" y="40" width="40" height="40"/><rect x="120" y="40" width="40" height="40"/><rect x="200" y="40" width="40" height="40"/><rect x="280" y="40" width="40" height="40"/></g><rect x="150" y="48" width="38" height="50" rx="6" fill="#c9ced6" stroke="#59636e" stroke-width="3"/><path d="M62 100L150 30L240 100L262 70" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round"/><circle cx="268" cy="62" r="22" fill="#fff" stroke="#a8372f" stroke-width="4"/><circle cx="268" cy="62" r="13" fill="#e9645a"/><circle cx="268" cy="62" r="5" fill="#fff"/>'+tank(50,104,-40,'#4f9fe0','#2b6aa6')),
}
def card(k,sticker=True):
    m=META[k];bg,gl=GLYPH[k]
    svg='<svg viewBox="0 0 320 130" aria-hidden="true"><rect width="320" height="130" fill="%s"/>%s</svg>'%(bg,gl)
    badge=('<div class="nw">NEW</div>' if sticker else '')+('<div class="ex">EXCLUSIVE</div>' if k=='xmas' else '')
    return '''    <button class="game" data-g="%s">
      %s
      <div class="gt">%s</div>
      <div class="gd">%s</div>
      <div class="go" style="background:%s;border-bottom-color:%s">Играть</div>
      <div class="rec" id="rec-%s"></div>
      %s
    </button>
'''%(k,svg,m['title'],m['gdesc'],m['color'],m['dk'],k,badge)
CARD_CSS='.game .nw{position:absolute;top:-8px;left:-8px;transform:rotate(-8deg);background:#e23a46;color:#fff;font:800 14px/1 system-ui,sans-serif;letter-spacing:1px;padding:6px 10px;border-radius:10px;border:3px solid #fff;box-shadow:0 2px 0 rgba(0,0,0,.3);pointer-events:none;z-index:3}\n.game .ex{position:absolute;top:14px;right:-6px;background:linear-gradient(90deg,#d8262f,#8a1118);color:#fff;font:800 12px/1 system-ui,sans-serif;letter-spacing:2px;padding:6px 12px;border-radius:8px 0 0 8px;border:2px solid #ffd23f;border-right:0;box-shadow:0 2px 0 rgba(0,0,0,.3);pointer-events:none;z-index:3}\n'
def build():
    shell=rd('mini/shell.html');mini=rd('mini/mini.js')
    for k,m in META.items():
        if not os.path.exists(os.path.join(HERE,'mini',k+'.js')): continue
        desc='\n'.join('    <div class="kh">%s</div>'%d for d in m['desc'])
        s=shell
        for a,b in (('{{TITLE}}',m['title']),('{{BG}}',m['bg']),('{{EDGE}}',m['edge']),('{{TAG}}',m['tag']),('{{DESC}}',desc),('{{OPTS}}',m['opts']),('{{W}}',str(m.get('w',480))),('{{H}}',str(m.get('h',640))),('{{CW}}',str(2*m.get('w',480))),('{{CH}}',str(2*(m.get('h',640)+54)))):
            s=s.replace(a,b)
        if not m['online']:
            s=s.replace('    <div class="kh" id="hLoc">Против ботов или онлайн: позови друга либо выбери случайного игрока, каждый играет на своём устройстве.</div>\n    <div class="row" data-net></div>\n','')
            s=s.replace('    <div id="bots"><div class="lbl">Сложность ботов</div>\n    <div class="row"><button class="chip" data-bl="0">Легко</button><button class="chip on" data-bl="1">Средне</button><button class="chip" data-bl="2">Сложно</button></div></div>\n','    <div id="bots" hidden></div>\n')
        js=rd('mini/%s.js'%k)
        if k=='jet':
            import json as _j
            def _prune(o,zone=False):
                if isinstance(o,dict):
                    r={}
                    for a,b in o.items():
                        if a in('note','hint','game','units','rules'): continue
                        if zone and a=='random': continue
                        if a=='boss' and isinstance(b,str): b=True
                        r[a]=_prune(b,a=='zones')
                    return r
                if isinstance(o,list): return [_prune(x,False) if not zone else _prune(x,True) for x in o]
                return o
            lv=_j.dumps(_prune(_j.load(open(os.path.join(HERE,'..','levels.json'),encoding='utf8'))),ensure_ascii=False,separators=(',',':'))
            js=js.replace('/*LVJS*/',rd('mini/jetlv.js').replace('/*LVJSON*/null',lv))
        s=s.replace('{{MINI}}',mini).replace('{{JS}}',js)
        open(os.path.join(HERE,'games',k+'.html'),'w',encoding='utf8').write(s)
if __name__=='__main__': build();print('ok',KEYS)
