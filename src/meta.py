"""Аккаунты, монеты и скины.

Встраивает account.css / account.js в оболочку tanks-all.html и учит каждую игру
красить танк игрока в выбранный скин и сообщать меню итог матча.
Аккаунт целиком живёт в секретном числе (см. account.js), хранилищ нет.

  python3 meta.py ../tanks-all.html      # пропатчить готовую сборку на месте
  from meta import apply; t = apply(t)    # из integrate.py перед записью
"""
import json, os, re, sys
from twlets import lets

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = '<!-- tw-meta -->'

# Скрипт в <head> каждой игры (скин, форма пули, след). TWSKIN подставляет меню при запуске.
TAIL = open(os.path.join(HERE, 'game_tail.js'), encoding='utf8').read()
# Подписи («Боты», «Твоя команда», «Время матча») не должны налезать на кнопки при длинных переводах
FIXCSS = ('<style>.card .lbl{margin-bottom:0!important;line-height:1.25;overflow-wrap:anywhere}'
          '.card .row{flex-wrap:wrap}'
          '.card .chip{min-width:0;overflow-wrap:anywhere;hyphens:auto;flex:1 1 auto}'
          '.card .row+.lbl,.card .btn+.lbl{margin-top:2px}'
          '.card{box-sizing:border-box;touch-action:pan-y;overscroll-behavior:contain}</style>\n')
HEAD = FIXCSS + '<script>\n' + open(os.path.join(HERE, 'game_head.js'), encoding='utf8').read() + '</script>\n'
# Конец матча: игра сообщает меню победу и число уничтоженных танков, меню начисляет монеты и опыт.
RES = re.compile(r"rec\.games\+\+;if\(([^)]*)\)rec\.wins\+\+;rec\.stars\+=st;")

BUL = re.compile(r"rr\(-6,-3\.5,12,7,3\.5,([^,]+),([^,]+),2\)")
STARS = [("'<div class=\"stars\">'+'\u2605'.repeat(st)+'<i>'+'\u2605'.repeat(3-st)+'</i></div>", "'"),
         ("+', звёзд: '+rec.stars+'", "+'")]

FIT = [
    (',VW=480,', ',VW=twView(WW),'),
    (',VH=640,HUD=54,', ',VH=twVH(),HUD=54,'),  # на низком окне поле крупнее (twVH в game_head.js)
    ('cv.width=VW*S;', 'cv.width=(VW+TWP)*S;'),
    ('Math.min(stage.clientWidth/VW,', 'Math.min(stage.clientWidth/(VW+TWP),'),
    ("cv.style.width=Math.floor(VW*k)+'px'", "cv.style.width=Math.floor((VW+TWP)*k)+'px'"),
    ('g.rect(0,HUD,VW,VH);g.clip()', 'g.rect(0,HUD,VW,VH);if(TWP)g.rect(VW,0,TWP,H);g.clip()'),
    ('function drawMinimap(){', 'function drawMinimap(){twPanel();'),
]
MM = ('x0=8,y0=VH-mh-8', 'x0=TWP?VW+Math.round((TWP-mw)/2):8,y0=TWP?14:VH-mh-8')
DODGE_MM = ('x0=VW-mw-8,y0=VH-mh-34', 'x0=TWP?VW+Math.round((TWP-mw)/2):VW-mw-8,y0=TWP?14:VH-mh-34')
FOX_PTR = ('/rc.width*VW,', '/rc.width*(VW+TWP),')
# то же для кнопки «бочкой» в прятках: холст шире поля на полосу мини-карты
HIDE_PTR = ('x=(e.clientX-r.left)*VW/r.width,', 'x=(e.clientX-r.left)*(VW+TWP)/r.width,')

STD = ("  const pal=Object.assign({},PAL[t.pal]);\n", "  let pal=Object.assign({},PAL[t.pal]);pal=twSkinT(t,pal);\n")
# Для каждой игры: строка, где выбирается палитра танка, и её замена.
GAME = {
    'ctf': [STD], 'king': [STD], 'escort': [STD], 'points': [STD], 'race': [STD],
    'defense': [STD], 'barrelball': [STD],
    'last': [("  const pal=Object.assign({},t.pal);\n", "  let pal=Object.assign({},t.pal);pal=twSkinT(t,pal);\n")],
    **{k: [("  const pal=Object.assign({},t.pal);\n", "  let pal=Object.assign({},t.pal);pal=twSkinT(t,pal);\n")] for k in ('hats', 'crusher', 'arms', 'tankfight')},
    'hide': [("  const pal=PAL[t.team?'red':(t===player?'me':'ally')];\n",
              "  let pal=PAL[t.team?'red':(t===player?'me':'ally')];pal=twSkinT(t,pal);\n"),
             # надпись «бочка» стояла на краю плашки и вылезала на поле: плашка шире, текст внутри
             ("    rr(VW/2-34,y-9,68,18,8,'rgba(246,233,194,.9)','#b79b5c',2);\n    g.save();g.translate(VW/2,y);",
              "    const bw=player.dis?104:68,bx=player.dis?VW/2-26:VW/2;\n"
              "    rr(VW/2-bw/2,y-9,bw,18,8,'rgba(246,233,194,.9)','#b79b5c',2);\n    g.save();g.translate(bx,y);"),
             ("g.fillText('бочка',VW/2+34,y)", "g.fillText('бочка',VW/2+16,y)")],
    # лис остаётся рыжим: это его роль
    'fox': [("  const pal=t.role==='fox'?PAL.fox:(t===player?PAL.me:PAL.ally);\n",
             "  let pal=t.role==='fox'?PAL.fox:(t===player?PAL.me:PAL.ally);if(t.role!=='fox')pal=twSkinT(t,pal);\n")],
    'murder': [("  const pal=dead?{b:'#8d9298',d:'#585d63',l:'#b8bcc1'}:CP[t.ci];\n",
                "  let pal=dead?{b:'#8d9298',d:'#585d63',l:'#b8bcc1'}:CP[t.ci];if(!dead)pal=twSkinT(t,pal);\n")],
    # вышибала остаётся оранжевым: цвет показывает роль
    'dodge': [("  const pal=PAL[t.role];\n", "  let pal=PAL[t.role];if(t.role==='runner')pal=twSkinT(t,pal);\n")],
    'bridge': [("  const[b,d,l]=t.pal,", "  const[b,d,l]=twHasSkin(t)?(q=>[q.b,q.d,q.l])(twSkinT(t,{})):t.pal,")],
    'practice': [("  const pal={b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'};\n",
                  "  const pal=twSkin({b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'});\n")],
}

# Гонки: боты объезжают глину сбоку (в том числе по кустам) и иногда срезают через шорткат с шипами.
RACE_SC = "const SC={snake:[[15,18,15,8],[18,34,18,26]],shoe:[[19,33.5,19,23.5]],swamp:[[20,35,20,26]]};\n"
RACE = [
    ("  e.lane+=clamp((e.laneTo||0)-e.lane,-70*dt,70*dt);", "  e.lane+=clamp((e.laneTo||0)-e.lane,-110*dt,110*dt);"),
    ("function chooseLane(e){\n  let bestC=1e9,bl=0;\n  const pp=pointAt(e.s+84);\n  for(const l of[-30,-15,0,15,30]){",
     RACE_SC + "function laneLim(){return track.W*TS/2+TS/2-4}\n"
     "function sdS(x,y,s){const L=track.L;let d=projAll(x,y).s-s;d=((d%L)+L)%L;return d>L/2?d-L:d}\n"
     "function chooseLane(e){\n  let bestC=1e9,bl=0;\n  const pp=pointAt(e.s+84),lim=laneLim(),LS=[];\n"
     "  for(let l=-Math.floor(lim/14)*14;l<=lim;l+=14)LS.push(l);\n  for(const l of LS){"),
    # дальние стены важны меньше: полосу всё равно пересчитывают каждые 0.35 с, а глина рядом важнее
    ("        if(tl&&tl.t!=='bush')c+=off===0?60:25;\n",
     "        const fw=k<=3?1:.2;\n        if(tl&&tl.t!=='bush')c+=(off===0?60:25)*fw;else if(tl&&off===0)c+=1.2;\n"),
    ("else if(h==='m'&&off===0)c+=4;", "else if(h==='m')c+=off===0?22:7;"),
    ("  const lane=clamp(e.lane+e.wob,-34,34),tp=pointAt(e.s+100);\n  let D=Math.atan2(tp.y+tp.ux*lane-e.y,tp.x-tp.uy*lane-e.x);\n",
     "  const LL=laneLim(),lane=clamp(e.lane+e.wob,-LL,LL),tp=pointAt(e.s+(Math.abs(lane)>40?70:100));\n  let D=Math.atan2(tp.y+tp.ux*lane-e.y,tp.x-tp.uy*lane-e.x);\n"
     "  if(!e.sc&&!e.done)for(const q of SC[selMap]||[]){\n"
     "    const x1=q[0]*TS,y1=q[1]*TS,ds=sdS(x1,y1,e.s),lap=Math.floor(e.dist/track.L),id=q.join()+'@'+lap;\n"
     "    if(ds>40&&ds<170&&e.scId!==id){e.scId=id;if(Math.random()<.45)e.sc={x1,y1,x2:q[2]*TS,y2:q[3]*TS,ph:0,T:0}}\n"
     "  }\n"
     "  if(e.sc){\n"
     "    const q=e.sc;q.T+=dt;\n"
     "    if(q.ph===0&&Math.hypot(q.x1-e.x,q.y1-e.y)<22)q.ph=1;\n"
     "    if(q.T>9||e.fieldT>0||(q.ph===1&&Math.hypot(q.x2-e.x,q.y2-e.y)<36)||(q.ph===0&&sdS(q.x1,q.y1,e.s)<-60))e.sc=null;\n"
     "    else D=q.ph?Math.atan2(q.y2-e.y,q.x2-e.x):Math.atan2(q.y1-e.y,q.x1-e.x);\n"
     "  }\n"),
]

# Онлайн: танки людей из сети ходят по своим нажатиям (twHold), а не по клавиатуре хоста.
NET = {
    'race': [("if(t===player&&!t.done)stepPlayer(t,dt,racing)", "if((t===player||t.net)&&!t.done)stepPlayer(t,dt,racing)")],
    'bridge': [("  if(t===player){\n    const hold=holdNow()", "  if(t===player||t.net){\n    const hold=twHold(t)")],
    'murder': [("let thr=keyThrow;keyThrow=false;", "let thr=t===player&&keyThrow;if(t===player)keyThrow=false;")],
}
NET_DISPATCH = re.compile(r"if\(t\.kind==='player'\)(?=(step\w+\(t|t\.prev=))")
NET_HOLD = re.compile(r"(const hold=\(?t\.kind==='bot'&&!t\.net\?!!t\.vh:|const hold=|t\.prev=)holdNow\(\)")


def patch_net(key, html):
    for a, b in NET.get(key, []):
        assert html.count(a) == 1, (key, a)
        html = html.replace(a, b)
    html, n = NET_DISPATCH.subn("if(t.kind==='player'||t.net)", html)
    assert n or key in ('race', 'bridge'), key
    html = NET_HOLD.sub(lambda m: m.group(1) + 'twHold(t)', html)
    src = '\n'.join(re.findall(r'<script>\n([\s\S]*?)</script>', html))
    vs = [v for v in dict.fromkeys(lets(src)) if v not in ('TWSKIN', 'TWP')]
    cs = [c for c in ('ball',) if re.search(r'^const %s=\{' % c, src, re.M)]
    tail = '<script>\nvar TWV=%s,TWC=%s;\n%s</script>\n' % (json.dumps(vs), json.dumps(cs), TAIL)
    assert html.count('</body>') == 1, key
    return html.replace('</body>', tail + '</body>')


# Взрыв своего танка по скину из магазина: twBoom (game_head.js) подменяет рисование взрыва.
BOOM = [('function explode(x,y,big){', 'function explode(x,y,big){if(big&&twBoom(x,y))return;'),
        ('function explode(x,y,pal,mine){', 'function explode(x,y,pal,mine){if(mine&&twBoom(x,y,1,.45))return;'),
        ('function boom(x,y,pal){', 'function boom(x,y,pal){if(twBoom(x,y))return;'),
        ("sfx('stop',t.x,t.y);explode(t.x,t.y,false);", "sfx('stop',t.x,t.y);if(!(t===player&&why==='blast'&&twBoom(t.x,t.y)))explode(t.x,t.y,false);")]


def patch_boom(html):
    for a, b in BOOM:
        if html.count(a) == 1:
            html = html.replace(a, b)
    return html


def patch_ctl(key, html):
    """Управление «стрелки / джойстик» (game_head.js, TWCTL) вместо одной кнопки в играх, где она есть."""
    if 'function holdNow(' not in html:
        return html
    nf = '1' if key == 'murder' else '0'
    html, n1 = re.subn(r"^(\s*const hold=.*?)(holdNow\(\)|twHold\(t\))", lambda m: m.group(1) + 'TWCTL.hold(t,dt,%s,%s)' % (m.group(2), nf), html, flags=re.M)
    html, n2 = re.subn(r"ride\(t,dt,(holdNow\(\)|twHold\(t\)),1,1\)", lambda m: 'ride(t,dt,TWCTL.hold(t,dt,%s,0),1,1)' % m.group(1), html)
    assert n1 + n2 >= 1, key
    a = "for(const c of ['Space','Enter','KeyF','KeyW','ArrowUp'])"
    assert html.count(a) == 1, key
    html = html.replace(a, 'for(const c of TWCTL.hk())')
    if key == 'murder':
        a = 'let thr=t===player&&keyThrow;'
        assert html.count(a) == 1
        html = html.replace(a, 'let thr=t===player&&(keyThrow||TWCTL.takeFire());')
    return html.replace('</head>', '<script>TWCTL.used=1</script></head>', 1)


def patch_game(key, html):
    if 'function twSkin(' in html:
        return html
    if key in ('tankrun',):  # своя физика и свой итог матча: нужен только скин
        return patch_boom(html).replace('</head>', HEAD + '</head>')
    for a, b in GAME.get(key, []) + (RACE if key == 'race' else []):
        assert html.count(a) == 1, (key, a)
        html = html.replace(a, b)
    if key != 'practice':
        assert len(RES.findall(html)) == 1, key
        html = RES.sub(lambda m: "try{parent.postMessage({tw:'res',w:(%s)?1:0,k:(typeof stats!=='undefined'&&stats&&stats.kills)|0},'*')}catch(e){}" % m.group(1) + m.group(0), html)
    # пуля игрока рисуется через twBullet (форма и след из магазина)
    if key not in ('bridge', 'race', 'dodge'):
        n = len(BUL.findall(html)); assert n == 1, (key, n)
        html = BUL.sub(lambda m: 'twBullet(b,%s,%s)' % (m.group(1), m.group(2)), html)
    # под экран и мини-карта сбоку
    if key not in ('bridge', 'practice'):
        for a, b in FIT + ([DODGE_MM] if key == 'dodge' else [MM]) + ([FOX_PTR] if key in ('fox', 'traps') else []) + ([HIDE_PTR] if key == 'hide' else []):
            assert html.count(a) == 1, (key, a)
            html = html.replace(a, b)
    # звёзд больше нет
    for a, b in STARS:
        html = html.replace(a, b)
    html = html.replace("g.fillText('\u2605 '+pl.wins", "g.fillText('Побед: '+pl.wins")
    assert '\u2605' not in html, key
    assert html.count('</head>') == 1, key
    if key not in ('practice', 'tankfight'):  # у TankFight своё онлайн-управление внутри игры
        html = patch_net(key, html)
    return patch_ctl(key, patch_boom(html)).replace('</head>', HEAD + '</head>')


def patch_shell(t):
    css = open(os.path.join(HERE, 'account.css'), encoding='utf8').read()
    # перевод интерфейса и игр: словарь и слой подключаются первыми (i18n.js, см. README «Языки»)
    js = open(os.path.join(HERE, 'i18n', 'dict.js'), encoding='utf8').read()
    js += open(os.path.join(HERE, 'i18n.js'), encoding='utf8').read()
    js += open(os.path.join(HERE, 'nickwords.js'), encoding='utf8').read()
    js += open(os.path.join(HERE, 'nickcheck.js'), encoding='utf8').read()
    js += open(os.path.join(HERE, 'account.js'), encoding='utf8').read()
    js += open(os.path.join(HERE, 'net.js'), encoding='utf8').read()
    def rep(a, b):
        nonlocal t
        assert t.count(a) == 1, a
        t = t.replace(a, b)

    rep('</style>\n</head>', css + '</style>\n</head>')
    rep('<div id="home">\n',
        '<div id="home">\n  <div id="tw-bar">\n'
        '    <button class="tw-btn" id="tw-acc" aria-label="Аккаунт"></button>\n'
        '    <span class="sp"></span>\n'
        '    <button class="tw-btn" id="tw-lang" aria-label="Язык"></button>\n'
        '    <div id="tw-coins" title="Монеты"></div>\n'
        '    <button class="tw-btn" id="tw-lvl" aria-label="Уровень"></button>\n'
        '    <button class="tw-btn blue" id="tw-shop">Магазин</button>\n'
        '  </div>\n')
    rep('<div id="home">\n  <div id="tw-bar">', open(os.path.join(HERE, 'splash.html'), encoding='utf8').read() + '<div id="home">\n  <div id="tw-bar">')
    rep('<iframe id="fr"',
        '<div class="tw-modal" id="tw-m" hidden></div>\n<div id="tw-toast" aria-live="polite"></div>\n<iframe id="fr"')
    shell = '<script>\n(function(){\n  var home='
    rep(shell, MARK + '\n<script>\n' + js + '</script>\n' + shell)
    rep('fr.srcdoc=window.GAMES[k];', 'fr.srcdoc=window.TW?TW.inject(window.GAMES[k],k):window.GAMES[k];')
    house = ('<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'
             '<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10v9.5h5V14h3v5.5h5V10"/></svg>')
    rep('aria-label="В главное меню">&#8962;</button>', 'aria-label="В главное меню">' + house + '</button>')
    rep("back.innerHTML='&#8962;'", "back.innerHTML='" + house + "'")
    rep('  function open(k){\n', '  function open(k){\n    if(window.TW&&!TW.canOpen(k))return;\n')
    # онлайн: меню открывает игру само (по приглашению или из комнаты), выход из игры = выход из комнаты
    rep('  function close(){\n', '  function close(){\n    if(window.TWNET)TWNET.leave();\n')
    rep('  rec();\n})();', '  window.twOpen=open;\n  rec();\n})();')
    rep("+', звёзд: '+(r.stars||0)", '')
    return t


def apply(t):
    if MARK in t:
        raise SystemExit('meta уже применён')
    t = patch_shell(t)
    L = t.split('\n')
    i = [k for k, l in enumerate(L) if l.startswith('<script id="data">')][0]
    pre, post = '<script id="data">window.GAMES=', ';</script>'
    d = json.loads(L[i][len(pre):-len(post)])
    for k in d:
        d[k] = patch_game(k, d[k])
    L[i] = pre + json.dumps(d, ensure_ascii=False).replace('</', '<\\/') + post
    return '\n'.join(L)


if __name__ == '__main__':
    p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'index.html')
    t = open(p, encoding='utf8').read()
    t = apply(t)
    open(p, 'w', encoding='utf8').write(t)
    print('ok', p)
