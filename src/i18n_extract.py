#!/usr/bin/env python3
"""Собирает все русские надписи из src/ (html, js, py-патчи) в src/i18n/strings.txt.

  python3 i18n_extract.py            # переписать i18n/strings.txt
  python3 i18n_extract.py --check    # показать строки, которых нет в i18n/dict.tsv

Берутся строковые литералы ('..', "..", `..`) и текст между тегами. Литералы режутся по HTML-тегам и ${...},
поэтому «Раунд '+n+' из '» даёт фрагменты «Раунд» и «из». Строка «A {n} B» в словаре — шаблон.
"""
import glob, os, re, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
CY = re.compile('[А-Яа-яЁё]')
LIT = re.compile(r"""'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`""")
TEXT = re.compile(r'>([^<>]*[А-Яа-яЁё][^<>]*)<')
TAG = re.compile(r'<[^>]*>|\$\{[^}]*\}|&[a-z#0-9]+;')
SKIP_FILES = {'i18n_extract.py', 'i18n_build.py', 'i18n_test.js', 'i18n.js', 'nickcheck.js', 'nickwords.js', 'nickcheck.test.js'}


def files():
    fs = []
    for p in ('*.js', '*.py', '*.html', 'games/*.html'):
        fs += glob.glob(os.path.join(HERE, p))
    return sorted(f for f in fs if os.path.basename(f) not in SKIP_FILES)


def unescape(s):
    return (s.replace("\\'", "'").replace('\\"', '"').replace('\\n', '\n').replace('\\\\', '\\')
             .replace('&nbsp;', ' ').replace('&laquo;', '«').replace('&raquo;', '»'))


CODE = re.compile(r"[{}]|;\s*[A-Za-z]|;$|[A-Za-z_$]\w*\(|'\+|\+'|===|=>|^[#/*]|\.push|\.length")
AT = re.compile(r'(?:title|placeholder|aria-label|alt)="([^"]*)"')


def frags(raw):
    out = []
    raw = unescape(raw)
    for m in AT.finditer(raw):
        out.append(m.group(1))
    raw = AT.sub('', raw)
    raw = re.sub(r'^[^<>]*?"[^<>]*>', '', raw)
    raw = re.sub(r'^[^<>]{0,3}>\s*', '', raw)
    for part in TAG.split(raw):
        for line in part.split('\n'):
            s = re.sub(r'\s+', ' ', line).strip()
            if s and CY.search(s) and not CODE.search(s):
                out.append(s)
    return [re.sub(r'\s+', ' ', x).strip() for x in out if CY.search(x)]


def js_literals(src, out, depth=0):
    """Строки из JS-кода: учитывает комментарии, регулярки и шаблоны с ${}."""
    i, n, prev = 0, len(src), ''
    while i < n:
        c = src[i]
        if c == '/' and src[i:i + 2] == '//':
            j = src.find('\n', i); i = n if j < 0 else j; continue
        if c == '/' and src[i:i + 2] == '/*':
            j = src.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        if c in '\'"':
            j = i + 1
            while j < n and src[j] != c and src[j] != '\n':
                j += 2 if src[j] == '\\' else 1
            out.append(src[i + 1:j]); i = j + 1; prev = 'a'; continue
        if c == '`':
            j, buf = i + 1, ''
            while j < n and src[j] != '`':
                if src[j] == '\\':
                    buf += src[j:j + 2]; j += 2
                elif src[j:j + 2] == '${':
                    k, d = j + 2, 1
                    while k < n and d:
                        d += (src[k] == '{') - (src[k] == '}'); k += 1
                    js_literals(src[j + 2:k - 1], out, depth + 1)
                    buf += '<>'; j = k
                else:
                    buf += src[j]; j += 1
            out.append(buf); i = j + 1; prev = 'a'; continue
        if c == '/' and (prev == '' or prev in '(,=:[!&|?{};+-*%<>~^'):
            j, cls = i + 1, False
            while j < n and src[j] != '\n':
                if src[j] == '\\': j += 2; continue
                if src[j] == '[': cls = True
                elif src[j] == ']': cls = False
                elif src[j] == '/' and not cls: break
                j += 1
            i = j + 1; prev = 'a'; continue
        if not c.isspace():
            prev = c
        i += 1


ATTR = re.compile(r'(?:title|placeholder|aria-label|alt|value|label)="([^"<>]*[А-Яа-яЁё][^"<>]*)"')


def raw_strings(path, t):
    out = []
    if path.endswith('.js'):
        js_literals(t, out)
    elif path.endswith('.py'):
        import ast
        tree = ast.parse(t)
        doc = {id(n.body[0].value) for n in ast.walk(tree) if isinstance(n, (ast.Module, ast.FunctionDef, ast.ClassDef))
               and n.body and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Constant)}
        for n in ast.walk(tree):
            if isinstance(n, ast.Constant) and isinstance(n.value, str) and id(n) not in doc and CY.search(n.value):
                v = n.value
                if re.search(r'[;{}()]', v) and re.search(r"['\"]", v):  # кусок JS-кода, который патч вставляет в игру
                    js_literals(v, out)
                    if not re.search(r"['\"][^'\"]*[А-Яа-яЁё]", v):
                        out.append(v)
                else:
                    out.append(v)
    else:
        for m in re.finditer(r'<script[^>]*>([\s\S]*?)</script>', t):
            js_literals(m.group(1), out)
        h = re.sub(r'<script[^>]*>[\s\S]*?</script>|<style[^>]*>[\s\S]*?</style>|<!--[\s\S]*?-->', '', t)
        out += [m.group(1) for m in ATTR.finditer(h)]
        out += [m.group(1) for m in TEXT.finditer(h)]
    return [r for r in out if CY.search(r)]


def collect():
    res = collections.defaultdict(set)
    for f in files():
        t = open(f, encoding='utf8').read()
        for r in raw_strings(f, t):
            for s in frags(r):
                res[s].add(os.path.basename(f))
    return res


# имена, которые не переводятся (боты, ники-заготовки, служебные аккаунты)
NAMES = set(('Миша Катя Дима Лиза Артём Соня Гоша Ваня Маша Петя Саша Оля Вова Нина Лёша Таня аннисс '
             'Лука лука Рыжик Жёлудь Зелёнка Фиалка Лисёнок Пончик Мятный').split())


def nick_words():
    t = open(os.path.join(HERE, 'account.js'), encoding='utf8').read()
    w = set()
    for k in ('ADJ', 'NOUN'):
        m = re.search(r'var %s=\[(.*?)\]' % k, t)
        w |= set(re.findall(r"'([^']+)'", m.group(1)))
    return w


def load_dict():
    d = {}
    for p in sorted(glob.glob(os.path.join(HERE, 'i18n', 'd*.tsv'))):
        for line in open(p, encoding='utf8'):
            line = line.rstrip('\n')
            if not line or line.startswith('#'):
                continue
            a = line.split('\t')
            d[a[0]] = a[1:]
    return d


if __name__ == '__main__':
    res = collect()
    keys = sorted(res, key=lambda s: (-len(res[s]), s))
    if '--check' in sys.argv:
        d = load_dict()
        skip = NAMES | nick_words()
        miss = [k for k in keys if k not in d and (k not in skip or k == 'Лис') and 'звёзд' not in k
                and (len(k) > 1 or k == 'с') and k != 'meta уже применён']
        print('всего %d, в словаре %d, без перевода %d' % (len(keys), len(keys) - len(miss), len(miss)))
        for k in miss:
            print(k)
    else:
        open(os.path.join(HERE, 'i18n', 'strings.txt'), 'w', encoding='utf8').write('\n'.join(keys) + '\n')
        print('строк:', len(keys))
