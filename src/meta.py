"""Аккаунты, монеты и скины.

Встраивает account.css / account.js в оболочку tanks-all.html и учит каждую игру
красить танк игрока в выбранный скин и сообщать меню итог матча.
Аккаунт целиком живёт в секретном числе (см. account.js), хранилищ нет.

  python3 meta.py ../tanks-all.html      # пропатчить готовую сборку на месте
  from meta import apply; t = apply(t)    # из integrate.py перед записью
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
MARK = '<!-- tw-meta -->'

# Скрипт в <head> каждой игры (скин, форма пули, след). TWSKIN подставляет меню при запуске.
HEAD = '<script>\n' + open(os.path.join(HERE, 'game_head.js'), encoding='utf8').read() + '</script>\n'
# Конец матча: игра сообщает меню победу и число уничтоженных танков, меню начисляет монеты и опыт.
RES = re.compile(r"rec\.games\+\+;if\(([^)]*)\)rec\.wins\+\+;rec\.stars\+=st;")

BUL = re.compile(r"rr\(-6,-3\.5,12,7,3\.5,([^,]+),([^,]+),2\)")
STARS = [("'<div class=\"stars\">'+'\u2605'.repeat(st)+'<i>'+'\u2605'.repeat(3-st)+'</i></div>", "'"),
         ("+', звёзд: '+rec.stars+'", "+'")]

FIT = [
    (',VW=480,', ',VW=twView(WW),'),
    ('cv.width=VW*S;', 'cv.width=(VW+TWP)*S;'),
    ('Math.min(stage.clientWidth/VW,', 'Math.min(stage.clientWidth/(VW+TWP),'),
    ("cv.style.width=Math.floor(VW*k)+'px'", "cv.style.width=Math.floor((VW+TWP)*k)+'px'"),
    ('g.rect(0,HUD,VW,VH);g.clip()', 'g.rect(0,HUD,VW,VH);if(TWP)g.rect(VW,0,TWP,H);g.clip()'),
    ('function drawMinimap(){', 'function drawMinimap(){twPanel();'),
]
MM = ('x0=8,y0=VH-mh-8', 'x0=TWP?VW+Math.round((TWP-mw)/2):8,y0=TWP?14:VH-mh-8')
DODGE_MM = ('x0=VW-mw-8,y0=VH-mh-34', 'x0=TWP?VW+Math.round((TWP-mw)/2):VW-mw-8,y0=TWP?14:VH-mh-34')
FOX_PTR = ('/rc.width*VW,', '/rc.width*(VW+TWP),')

STD = ("  const pal=Object.assign({},PAL[t.pal]);\n", "  let pal=Object.assign({},PAL[t.pal]);if(t===player)pal=twSkin(pal);\n")
# Для каждой игры: строка, где выбирается палитра танка, и её замена.
GAME = {
    'ctf': [STD], 'king': [STD], 'escort': [STD], 'points': [STD], 'race': [STD],
    'defense': [STD], 'barrelball': [STD],
    'last': [("  const pal=Object.assign({},t.pal);\n", "  let pal=Object.assign({},t.pal);if(t===player)pal=twSkin(pal);\n")],
    'hide': [("  const pal=PAL[t.team?'red':(t===player?'me':'ally')];\n",
              "  let pal=PAL[t.team?'red':(t===player?'me':'ally')];if(t===player)pal=twSkin(pal);\n")],
    # лис остаётся рыжим: это его роль
    'fox': [("  const pal=t.role==='fox'?PAL.fox:(t===player?PAL.me:PAL.ally);\n",
             "  let pal=t.role==='fox'?PAL.fox:(t===player?PAL.me:PAL.ally);if(t===player&&t.role!=='fox')pal=twSkin(pal);\n")],
    'murder': [("  const pal=dead?{b:'#8d9298',d:'#585d63',l:'#b8bcc1'}:CP[t.ci];\n",
                "  let pal=dead?{b:'#8d9298',d:'#585d63',l:'#b8bcc1'}:CP[t.ci];if(t===player&&!dead)pal=twSkin(pal);\n")],
    # вышибала остаётся оранжевым: цвет показывает роль
    'dodge': [("  const pal=PAL[t.role];\n", "  let pal=PAL[t.role];if(t===player&&t.role==='runner')pal=twSkin(pal);\n")],
    'bridge': [("  const[b,d,l]=t.pal,", "  const[b,d,l]=t===player&&TWSKIN?(q=>[q.b,q.d,q.l])(twSkin({})):t.pal,")],
    'practice': [("  const pal={b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'};\n",
                  "  const pal=twSkin({b:'#4f9fe0',d:'#2b6aa6',l:'#9bd0f7',tr:'#3d4650'});\n")],
}


def patch_game(key, html):
    if 'function twSkin(' in html:
        return html
    for a, b in GAME.get(key, []):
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
        for a, b in FIT + ([DODGE_MM] if key == 'dodge' else [MM]) + ([FOX_PTR] if key == 'fox' else []):
            assert html.count(a) == 1, (key, a)
            html = html.replace(a, b)
    # звёзд больше нет
    for a, b in STARS:
        html = html.replace(a, b)
    html = html.replace("g.fillText('\u2605 '+pl.wins", "g.fillText('Побед: '+pl.wins")
    assert '\u2605' not in html, key
    assert html.count('</head>') == 1, key
    return html.replace('</head>', HEAD + '</head>')


def patch_shell(t):
    css = open(os.path.join(HERE, 'account.css'), encoding='utf8').read()
    js = open(os.path.join(HERE, 'account.js'), encoding='utf8').read()
    def rep(a, b):
        nonlocal t
        assert t.count(a) == 1, a
        t = t.replace(a, b)

    rep('</style>\n</head>', css + '</style>\n</head>')
    rep('<div id="home">\n',
        '<div id="home">\n  <div id="tw-bar">\n'
        '    <button class="tw-btn" id="tw-acc" aria-label="Аккаунт"></button>\n'
        '    <span class="sp"></span>\n'
        '    <div id="tw-coins" title="Монеты"></div>\n'
        '    <button class="tw-btn" id="tw-lvl" aria-label="Уровень"></button>\n'
        '    <button class="tw-btn blue" id="tw-shop">Магазин</button>\n'
        '  </div>\n')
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
    p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'tanks-all.html')
    t = open(p, encoding='utf8').read()
    t = apply(t)
    open(p, 'w', encoding='utf8').write(t)
    print('ok', p)
