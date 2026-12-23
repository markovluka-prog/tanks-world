"""Пересборка index.html (вся игра одним файлом): python3 src/build.py
Берёт игры из src/games/, оболочку (аккаунт, сеть, языки) из src/ и подставляет в готовый index.html."""
import json,os,re,sys,subprocess
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,R+'/src')
import meta
import minigen
from botpatch import patch
minigen.build()  # games/<мини-игра>.html из mini/
p=R+'/index.html'
t=open(p,encoding='utf8').read()
rd=lambda f:open(R+'/src/'+f,encoding='utf8').read()
css='body{user-select:none;-webkit-user-select:none}\ninput,textarea{user-select:text;-webkit-user-select:text}\n'
if css not in t:
    assert t.count('</style>\n</head>')==1
    t=t.replace('</style>\n</head>',css+'</style>\n</head>')
css2='#tw-toast:not(.on){visibility:hidden}\n'  # пустое уведомление не торчит сверху
if css2 not in t:
    assert t.count('</style>\n</head>')==1
    t=t.replace('</style>\n</head>',css2+'</style>\n</head>')
# карточки новых мини-игр (xmas, invaders, ice, jet, golf): стикеры NEW / EXCLUSIVE, в начале списка
if '.game .nw{' not in t:
    t=t.replace('</style>\n</head>',minigen.CARD_CSS+'</style>\n</head>',1)
for k in minigen.KEYS:
    t=re.sub(r'    <button class="game" data-g="%s">[\s\S]*?</button>\n'%k,'',t)
first=t.index('    <button class="game" data-g="')
t=t[:first]+''.join(minigen.card(k) for k in minigen.KEYS)+t[first:]
# оболочка: заменить блок аккаунта/сети
btn='    <button class="tw-btn" id="tw-lang" aria-label="Язык"></button>\n'
if 'id="tw-lang"' not in t:
    m='    <div id="tw-coins" title="Монеты"></div>\n'
    assert t.count(m)==1
    t=t.replace(m,btn+m)
h='<div id="home">\n  <div id="tw-bar">'
assert t.count(h)==1
if 'id="tw-splash"' in t:  # заменить старую заставку (логотип мог поменяться)
    i=t.index('<!-- tw-splash -->');j=t.index(h)
    t=t[:i]+t[j:]
t=t.replace(h,rd('splash.html')+h)
a=meta.MARK+'\n<script>\n'
i=t.index(a)
shell='</script>\n<script>\n(function(){\n  var home='
j=t.index(shell,i)
js=rd('font.js')+rd('i18n/dict.js')+rd('i18n.js')+rd('nickwords.js')+rd('nickcheck.js')+rd('account.js')+rd('admin.js')+rd('net.js')
t=t[:i]+a+js+t[j:]
# версия игры сбоку: 1.<число коммитов>
try:
    nv=subprocess.run(['git','rev-list','--count','HEAD'],cwd=R,capture_output=True,text=True).stdout.strip() or '0'
except Exception: nv='0'
VER='v1.'+nv
css3='#tw-ver{position:fixed;right:3px;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;font:700 9px/1 system-ui,sans-serif;color:#000;opacity:.18;letter-spacing:1px;pointer-events:none;z-index:99999}\n'
t=re.sub(r'#tw-ver\{[^\n]*\}\n','',t)
t=t.replace('</style>\n</head>',css3+'</style>\n</head>',1)
t=re.sub(r'<div id="tw-ver">[^<]*</div>\n','',t)
t=t.replace('<div id="home">','<div id="tw-ver">'+VER+'</div>\n<div id="home">',1)
L=t.split('\n')
k=[n for n,l in enumerate(L) if l.startswith('<script id="data">')][0]
pre,post='<script id="data">window.GAMES=',';</script>'
d=json.loads(L[k][len(pre):-len(post)])
for mk in minigen.KEYS: d.setdefault(mk,'')
for key in d:
    src=R+('/src/%s.html'%key if key in('ctf','hide') else '/src/games/%s.html'%key)
    if not os.path.exists(src): print('skip',key);continue
    s=open(src,encoding='utf8').read()
    if key in('ctf','hide'): s,_=patch(key,s)
    if key in('duel','pong')+tuple(minigen.KEYS):
        d[key]=meta.patch_boom(s).replace('</head>',meta.HEAD+'</head>') if 'function twSkin(' not in s else s
    else: d[key]=meta.patch_game(key,s)
L[k]=pre+json.dumps(d,ensure_ascii=False).replace('</','<\\/')+post
t='\n'.join(L)
open(p,'w',encoding='utf8').write(t)
import tempfile
sd=tempfile.mkdtemp(prefix='twchk');os.makedirs(sd,exist_ok=True)
bad=0
def chk(name,html):
    global bad
    js='\n'.join(re.findall(r'<script>\n([\s\S]*?)</script>',html))
    f=sd+'/'+name+'.js';open(f,'w',encoding='utf8').write(js)
    r=subprocess.run(['node','--check',f],capture_output=True,text=True)
    if r.returncode:bad+=1;print('BAD',name,r.stderr[:300])
for key,v in d.items(): chk(key,v)
chk('shell',t.replace(L[k],''))
print('games',len(d),'bad',bad)
