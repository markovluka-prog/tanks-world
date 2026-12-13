import json,re,subprocess,sys,os
READY=sys.argv[1].split(',')
sys.path.insert(0,os.getcwd())
from botpatch import patch
import math
META={
 'hats':('Fuse Panic','tankhats','#7a5aa8','#4a3270','Каждый сам за себя: у одного танка бомба с таймером. Сбрось её на другого, пока не рвануло. Кто пережил больше раундов, тот и победил.'),
 'crusher':('Titan Rage','tankcrusher','#8d9aa6','#59636e','Бей танки и бери бонусы: шкала ярости заполнится, и ты станешь Титаном на 15 секунд. Он стреляет мощным медленным снарядом, но слабеет, а удар в спину бьёт вдвое сильнее. Больше очков за 3 минуты — победа.'),
 'tankfight':('CrateRush','tanktankfight','#4f9fe0','#2b6aa6','Разбивай выстрелами коробки с сюрпризом и лови усиления: щит, ускорение, двойной выстрел, магнит. Попал по сопернику — он оглушён, а ты забрал часть его очков. Больше всех очков за 3,5 минуты — победа.'),
 'arms':('Arms Race','tankarms','#e9645a','#a8372f','Каждое уничтожение даёт новое оружие. Пройди все 8 ступеней первым.'),
 'tankrun':('Танкобег','tanktankrun','#5aa0e0','#2b6aa6','Танк едет сам, а тап переворачивает гравитацию. 25 уровней: шипы, ямы, пилы и лазеры.'),
 'practice':('Тренировочная площадка','tankpractice','#6fa8c9','#3d7393','Потренируйся без соперников: стрельба по мишеням, езда по кольцам и уклонение от пушек. Три уровня сложности.'),
 'king':('Царь горы','tankking','#f3c33a','#a8761a','3 на 3: удерживай горку в центре карты. Очки идут команде, у которой в зоне больше танков, до 100 очков, без таймера.'),
 'escort':('Эскорт','tankescort','#8d7bd1','#5a49a0','Два раунда со сменой ролей: охрана ведёт бронегрузовик к цели, нападающие хотят его взорвать. Опасные обочины и чекпоинты.'),
 'barrelball':('Бочка-мяч','tankbarrelball','#e08a3c','#a8571c','Футбол 3 на 3: толкай большую бочку корпусом в чужие ворота, до 5 голов. Без стрельбы.'),
 'points':('Контрольные точки','tankpoints','#3fb0a8','#237a74','3 на 3: захватывай радиомачты. Каждая точка даёт очки, три из пяти включают доминирование. До 120 очков.'),
 'defense':('Оборона базы','tankdefense','#c75b5b','#8a2f2f','Кооператив: вместе с ботами защищай штаб от 8 волн врагов, ставь мины и взрывай бочки на толпе.'),
 'race':('Гонка','tankrace','#5aa0e0','#2b6aa6','Гонка на 3 круга по трассе против трёх ботов: бонусы, мины-ловушки, грязь и рискованные шорткаты. Без стрельбы.'),
 'sapper':('Сапёр','tanksapper','#7fb05a','#4a7a2f','Доберись до флага и вернись, не подорвавшись. Мины скрыты: проезжай клетки и стреляй, цифра покажет мины вокруг.'),
 'dodge':('Вышибалы','tankdodge','#e0782f','#a84f12','Корт посередине, вышибалы за забором на торцах. Выбитый переходит за забор и сам выбивает, выбивший троих возвращается бегать. Последний бегающий побеждает.'),
 'bridge':('Стеклянный мост','tankbridge','#4fb3d9','#2b7a99','Гонка на скорость по стеклянному мосту: угадывай крепкое стекло, уворачивайся от бочек и обгони трёх соперников.'),
 'last':('Последний танк','tanklast','#e9645a','#a8372f','Каждый сам за себя: ты и 7 ботов, огненная зона сужается. Бонусы, взрывные бочки, победа у последнего.'),
 'fox':('Охота на лис','tankfox','#e0a030','#a8761a','Один лис против трёх гончих: ложные следы, бочка и рывок. Следы на земле выдают лиса.'),
 'tankanaut':('Blotz','tanktankanaut','#4f9fe0','#2b6aa6','Две команды, красные и синие: стреляй через центр поля по бочкам соперника. Каждая взорванная бочка заливает место краской твоего цвета. Через 3 минуты побеждает команда с большей закрашенной площадью.'),
 'murder':('Zero Alarm','tankmurder','#7a5aa8','#4a3270','Стелс-операция: проберись в хранилище, найди ключ-карту и разминируй бомбу до взрыва. Лазеры, камеры и часовые следят за путём, а у тебя три бота-напарника.'),
}
def tank(x,y,a,c,d):
    return '<g transform="translate(%d %d) rotate(%d)"><rect x="-20" y="-18" width="40" height="9" rx="4" fill="#3d4650"/><rect x="-20" y="9" width="40" height="9" rx="4" fill="#3d4650"/><rect x="-17" y="-11" width="34" height="22" rx="6" fill="%s" stroke="%s" stroke-width="2.5"/><rect x="2" y="-3.5" width="26" height="7" rx="2.5" fill="%s" stroke="%s" stroke-width="2.5"/></g>'%(x,y,a,c,d,c,d)
GL={
 'hats':'<circle cx="160" cy="75" r="30" fill="#2b2b36" stroke="#14141c" stroke-width="4"/><circle cx="150" cy="65" r="8" fill="#555566" opacity=".7"/><path d="M175 50Q190 30 205 38" fill="none" stroke="#c9a15a" stroke-width="5" stroke-linecap="round"/><circle cx="208" cy="37" r="8" fill="#ffd23f" stroke="#e9645a" stroke-width="3"/>',
 'crusher':'<g transform="translate(150 65) scale(1.9)"><rect x="-22" y="-19" width="44" height="10" rx="4" fill="#3d4650"/><rect x="-22" y="9" width="44" height="10" rx="4" fill="#3d4650"/><rect x="-18" y="-12" width="36" height="24" rx="6" fill="#8d9aa6" stroke="#3d4650" stroke-width="2.5"/><rect x="2" y="-5" width="28" height="10" rx="3" fill="#59636e"/></g><g fill="none" stroke="#a8761a" stroke-width="7" stroke-linecap="round"><circle cx="252" cy="95" r="12"/><path d="M264 95h34M286 95v13M298 95v11"/></g>',
 'arms':'<g fill="#f3c33a" stroke="#a8761a" stroke-width="3"><rect x="115" y="80" width="26" height="26"/><rect x="147" y="60" width="26" height="46"/><rect x="179" y="38" width="26" height="68"/></g><path d="M118 52L192 16M192 16l-20 1M192 16l-11 17" stroke="#a8372f" stroke-width="6" fill="none" stroke-linecap="round"/>',
 'tankfight':'<g stroke="#7d4f24" stroke-width="4" stroke-linejoin="round"><rect x="95" y="50" width="52" height="52" rx="5" fill="#c58e4c"/><path d="M95 50l52 52M147 50l-52 52" fill="none"/><rect x="170" y="38" width="44" height="44" rx="5" fill="#d9a05c"/><rect x="215" y="76" width="44" height="44" rx="5" fill="#f3c33a" stroke="#a8761a"/></g><path d="M237 85l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="#fff" opacity=".9"/>',
 'tankrun':'<path d="M0 12H320M0 118H320" stroke="#3f7d34" stroke-width="22"/><path d="M120 107l10-22 10 22zm20 0l10-22 10 22zM210 23l10 22 10-22z" fill="#c9d1d9" stroke="#59636e" stroke-width="3"/><g transform="translate(70 40) scale(1 -1)"><rect x="-22" y="4" width="44" height="12" rx="6" fill="#3d4650"/><rect x="-17" y="-8" width="34" height="13" rx="4" fill="#4f9fe0"/><rect x="0" y="-16" width="28" height="6" rx="3" fill="#2b6aa6"/><rect x="-11" y="-19" width="19" height="13" rx="6" fill="#9bd0f7"/></g><circle cx="270" cy="75" r="18" fill="#e9645a" stroke="#a8372f" stroke-width="5" stroke-dasharray="7 5"/>',
 'practice':'<g fill="#fff" stroke="#a8372f" stroke-width="4"><circle cx="160" cy="65" r="34"/><circle cx="160" cy="65" r="19" fill="#e9645a"/><circle cx="160" cy="65" r="6"/></g>',
 'king':'<circle cx="160" cy="65" r="40" fill="#ffe28a" opacity=".6" stroke="#a8761a" stroke-width="3" stroke-dasharray="6 5"/><path d="M146 72l4-18 10 10 10-10 4 18z" fill="#f3c33a" stroke="#a8761a" stroke-width="2.5" stroke-linejoin="round"/>',
 'escort':'<path d="M0 100H320" stroke="#b9a97a" stroke-width="26"/><path d="M0 100H320" stroke="#fff" stroke-width="2" stroke-dasharray="12 10"/><rect x="130" y="82" width="64" height="34" rx="6" fill="#8d9aa6" stroke="#59636e" stroke-width="3"/><rect x="188" y="88" width="22" height="22" rx="5" fill="#aab4bf" stroke="#59636e" stroke-width="3"/>',
 'barrelball':'<rect x="10" y="40" width="14" height="50" fill="#fff" opacity=".7"/><rect x="296" y="40" width="14" height="50" fill="#fff" opacity=".7"/><circle cx="160" cy="65" r="22" fill="#c58e4c" stroke="#7d4f24" stroke-width="3"/><circle cx="160" cy="65" r="15" fill="#d9a05c" stroke="#a8763a" stroke-width="2"/><circle cx="173" cy="65" r="5" fill="#8a5a2b" stroke="#4a2c12" stroke-width="2"/>',
 'points':''.join('<circle cx="%d" cy="%d" r="15" fill="%s" opacity=".85" stroke="#2b3a2f" stroke-width="3"/><circle cx="%d" cy="%d" r="24" fill="none" stroke="%s" stroke-width="3" stroke-dasharray="5 4"/>'%(x,y,c,x,y,c) for x,y,c in((90,36,'#4f9fe0'),(160,70,'#fff'),(230,36,'#e9645a'),(90,100,'#4f9fe0'),(230,100,'#e9645a'))),
 'defense':'<rect x="132" y="82" width="56" height="36" rx="8" fill="#aab4bf" stroke="#59636e" stroke-width="3"/><rect x="150" y="68" width="20" height="14" fill="#4f9fe0" stroke="#2b6aa6" stroke-width="2.5"/>'+''.join('<circle cx="%d" cy="%d" r="9" fill="#e9645a" stroke="#a8372f" stroke-width="2.5"/>'%(x,y) for x,y in((50,24),(110,18),(210,18),(270,26),(160,10))),
 'race':'<path d="M20 100Q60 20 160 40T300 90" fill="none" stroke="#b9a97a" stroke-width="30" stroke-linecap="round"/><path d="M20 100Q60 20 160 40T300 90" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 9"/><g fill="#2b3a2f"><rect x="270" y="58" width="8" height="8"/><rect x="286" y="58" width="8" height="8"/><rect x="278" y="66" width="8" height="8"/><rect x="294" y="66" width="8" height="8"/></g>',
 'sapper':'<g font-size="22" font-weight="800" fill="#2b3a2f" text-anchor="middle" font-family="Arial">'+''.join('<rect x="%d" y="%d" width="40" height="40" fill="%s" stroke="#6a8a4a" stroke-width="2"/><text x="%d" y="%d">%s</text>'%(x,y,f,x+20,y+28,t) for x,y,f,t in((60,10,'#d8e6b8','1'),(100,10,'#d8e6b8','2'),(60,50,'#b8cf92',''),(100,50,'#d8e6b8','1'),(140,50,'#b8cf92',''),(180,50,'#b8cf92','')))+'</g><circle cx="200" cy="30" r="12" fill="#2b3a2f"/><path d="M200 12v-6M188 18l-5-4M212 18l5-4" stroke="#2b3a2f" stroke-width="3"/>',
 'dodge':'<rect x="40" y="10" width="240" height="110" rx="6" fill="none" stroke="#fff" stroke-width="3" opacity=".7" stroke-dasharray="10 6"/><circle cx="215" cy="62" r="14" fill="#fff" stroke="#e0782f" stroke-width="4"/><path d="M215 48v28M201 62h28" stroke="#e0782f" stroke-width="2.5"/><circle cx="120" cy="40" r="9" fill="#4f9fe0" stroke="#2b6aa6" stroke-width="2.5"/><circle cx="110" cy="90" r="9" fill="#4f9fe0" stroke="#2b6aa6" stroke-width="2.5"/>',
 'bridge':'<rect x="108" width="104" height="130" fill="#2f4a5c"/><rect x="118" y="10" width="40" height="30" rx="5" fill="rgba(170,225,250,.9)" stroke="#2b7a99" stroke-width="2.5"/><rect x="118" y="48" width="40" height="30" rx="5" fill="rgba(170,225,250,.9)" stroke="#2b7a99" stroke-width="2.5"/><rect x="118" y="86" width="40" height="30" rx="5" fill="rgba(170,225,250,.9)" stroke="#2b7a99" stroke-width="2.5"/><rect x="162" y="10" width="40" height="30" rx="5" fill="rgba(170,225,250,.9)" stroke="#2b7a99" stroke-width="2.5"/><rect x="162" y="48" width="40" height="30" rx="5" fill="rgba(170,225,250,.9)" stroke="#2b7a99" stroke-width="2.5"/><rect x="162" y="86" width="40" height="30" rx="5" fill="rgba(170,225,250,.9)" stroke="#2b7a99" stroke-width="2.5"/><circle cx="182" cy="63" r="13" fill="#c58e4c" stroke="#7d4f24" stroke-width="3"/>',
 'last':'<circle cx="160" cy="65" r="56" fill="none" stroke="#ff7a2e" stroke-width="6" stroke-dasharray="14 8"/><circle cx="160" cy="65" r="34" fill="rgba(255,255,255,.18)"/><path d="M148 72l12-16 12 16z" fill="#ffd23f" stroke="#a8761a" stroke-width="2.5" stroke-linejoin="round"/>',
 'fox':'<g fill="#7a5a30" opacity=".7">'+''.join('<circle cx="%d" cy="%d" r="4"/>'%(x,y) for x,y in((60,90),(90,80),(120,88),(150,76),(180,84)))+'</g><circle cx="238" cy="62" r="22" fill="#6fbf55" stroke="#3f7d34" stroke-width="3"/><circle cx="256" cy="74" r="16" fill="#62b04b" stroke="#3f7d34" stroke-width="3"/><path d="M210 28l10 12 8-14 8 14 10-12-4 24h-28z" fill="#e0a030" stroke="#a8761a" stroke-width="2.5" stroke-linejoin="round"/>',
 'tankanaut':'<circle cx="95" cy="90" r="36" fill="#e9645a" opacity=".5"/><circle cx="235" cy="45" r="38" fill="#4f9fe0" opacity=".5"/><circle cx="195" cy="85" r="22" fill="#4f9fe0" opacity=".5"/><g stroke="#7d4f24" stroke-width="3"><rect x="140" y="30" width="34" height="42" rx="8" fill="#c58e4c"/><rect x="145" y="45" width="24" height="5" fill="#8a5a2b" stroke="none"/><rect x="85" y="75" width="34" height="42" rx="8" fill="#c58e4c"/></g>',
 'murder':'<g stroke="#e9645a" stroke-width="4" stroke-linecap="round" opacity=".85"><path d="M70 20L250 110M70 60L250 60M70 110L250 30"/></g><circle cx="160" cy="65" r="26" fill="#aab4bf" stroke="#59636e" stroke-width="4"/><circle cx="160" cy="65" r="9" fill="#59636e"/><path d="M160 39v-8M160 91v8M134 65h-8M186 65h8" stroke="#59636e" stroke-width="4"/>',
}
def svg(g,col,dk):
    return '<svg viewBox="0 0 320 130" aria-hidden="true"><rect width="320" height="130" fill="#cfe3a4"/><g fill="#c6dc9a"><rect x="0" y="0" width="40" height="40"/><rect x="80" y="0" width="40" height="40"/><rect x="160" y="0" width="40" height="40"/><rect x="240" y="0" width="40" height="40"/><rect x="40" y="40" width="40" height="40"/><rect x="120" y="40" width="40" height="40"/><rect x="200" y="40" width="40" height="40"/><rect x="280" y="40" width="40" height="40"/><rect x="0" y="80" width="40" height="40"/><rect x="80" y="80" width="40" height="40"/><rect x="160" y="80" width="40" height="40"/><rect x="240" y="80" width="40" height="40"/></g>'+GL[g]+tank(48,98,-20,'#4f9fe0','#2b6aa6')+tank(276,32,160,'#e9645a','#a8372f')+'</svg>'

base=open('backup.html',encoding='utf8').read()
L=base.split("\n")
i=[k for k,l in enumerate(L) if l.startswith('<script id="data">')][0]
d=json.loads(L[i][len('<script id="data">window.GAMES='):-len(';</script>')])
d['hide']=open('hide.html',encoding='utf8').read();d['ctf']=open('ctf.html',encoding='utf8').read()
ok=[]
for g in ('ctf','hide'):
    d[g],lg=patch(g,d[g]);print(g,lg)
for g in READY:
    s=open('games/%s.html'%g,encoding='utf8').read()
    m=re.search(r"<script>\n(.*?)</script>",s,re.S)
    pass
    if g not in ('practice','bridge','tankrun'):
        s,lg=patch(g,s);print(g,lg)
    d[g]=s;ok.append(g)
L[i]='<script id="data">window.GAMES='+json.dumps(d,ensure_ascii=False).replace("</","<\\/")+';</script>'
t="\n".join(L)
# описания двух старых игр
t=t.replace("шкала «холодно-горячо» и шаги выдают соперников.","шаги выдают соперников. Бочки-маскировка, бонусы, взрывные бочки, шипы. 10 карт и 3 режима.")
t=t.replace("союзники координируются с тобой.","союзники координируются с тобой. 10 карт, 3 режима, взрывные бочки, огонь, грязь, метеориты. Без таймера.",1)
# CSS
t=t.replace(".cards{display:flex;flex-direction:column;gap:14px;width:min(380px,100%)}",".cards{display:grid;grid-template-columns:1fr;gap:14px;width:min(380px,100%)}")
t=t.replace("@media (min-width:760px) and (min-height:520px){.cards{flex-direction:row;width:min(780px,100%)}}","@media (min-width:640px){.cards{grid-template-columns:repeat(2,1fr);width:min(780px,100%)}}\n@media (min-width:1000px){.cards{grid-template-columns:repeat(3,1fr);width:min(1120px,100%)}}")
t=t.replace("#home{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;","#home{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;")
t=t.replace("#home[hidden]{display:none}","#home[hidden]{display:none}\n#home>:first-child{margin-top:auto}\n#home>:last-child{margin-bottom:auto}")
# карточки
cards=""
for g in ok:
    ttl,key,col,dk,desc=META[g]
    cards+='''    <button class="game" data-g="%s">
      %s
      <div class="gt">%s</div>
      <div class="gd">%s</div>
      <div class="go" style="background:%s;border-bottom-color:%s">Играть</div>
      <div class="rec" id="rec-%s"></div>
    </button>
'''%(g,svg(g,col,dk),ttl,desc,col,dk,g)
marker='''      <div class="rec" id="rec-hide"></div>
    </button>
'''
assert t.count(marker)==1
t=t.replace(marker,marker+cards)
recs=",".join("['%s','%s']"%(g,META[g][1]) for g in ok)
old="[['ctf','tankctf'],['hide','tankhide']]"
assert old in t
t=t.replace(old,"[['ctf','tankctf'],['hide','tankhide'],"+recs+"]")
import i18n_build; i18n_build.main()  # словарь переводов i18n/d*.tsv -> i18n/dict.js
from meta import apply as meta_apply  # аккаунт-число, монеты, скины
t=meta_apply(t)
open(os.path.join(os.path.dirname(os.getcwd()),"index.html"),"w",encoding="utf8").write(t)
# проверка
L2=t.split("\n");i2=[k for k,l in enumerate(L2) if l.startswith('<script id="data">')][0]
d2=json.loads(L2[i2][len('<script id="data">window.GAMES='):-len(';</script>')])
print('included',ok,'keys',list(d2.keys()))
m=re.findall(r"<script>\n(.*?)</script>",t,re.S)
open(os.path.join(__import__('tempfile').gettempdir(),'_home.js'),'w',encoding='utf8').write(m[-1])
print(subprocess.run(['node','--check',os.path.join(__import__('tempfile').gettempdir(),'_home.js')],capture_output=True,text=True).returncode)

os.makedirs('chk',exist_ok=True)
bad=0
for k,v in d2.items():
    js="\n".join(re.findall(r"<script>\n(.*?)</script>",v,re.S))
    open('chk/%s.js'%k,'w',encoding='utf8').write(js)
    r=subprocess.run(['node','--check','chk/%s.js'%k],capture_output=True,text=True)
    if r.returncode:bad+=1;print('BAD',k,r.stderr[:300])
print('syntax bad',bad)
