#!/usr/bin/env python3
"""Собирает i18n/d*.tsv в i18n/dict.js (подключается перед i18n.js).

Строка TSV: русский ключ <TAB> en <TAB> zh <TAB> es <TAB> de <TAB> fr.
Шаблоны в ключе: {n} {m} {k} — числа, {s} {t} — любой текст; в переводе те же метки.
Также кладёт в dict.js списки слов ников-заготовок (account.js) и имена ботов (game_tail.js):
их слой не переводит.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from i18n_extract import load_dict, nick_words, HERE

LANGS = ['en', 'zh', 'es', 'de', 'fr']


def main():
    d = load_dict()
    bad = [k for k, v in d.items() if len(v) != 5 or not all(v)]
    if bad:
        raise SystemExit('неполные строки: %r' % bad[:5])
    for k, v in d.items():  # те же метки шаблона во всех языках
        ph = sorted(re.findall(r'\{\w\}', k))
        for l, t in zip(LANGS, v):
            if sorted(re.findall(r'\{\w\}', t)) != ph:
                raise SystemExit('метки шаблона не совпадают: %r (%s)' % (k, l))
    t = open(os.path.join(HERE, 'account.js'), encoding='utf8').read()
    adj = re.findall(r"'([^']+)'", re.search(r'var ADJ=\[(.*?)\]', t).group(1))
    noun = re.findall(r"'([^']+)'", re.search(r'var NOUN=\[(.*?)\]', t).group(1))
    g = open(os.path.join(HERE, 'game_tail.js'), encoding='utf8').read()
    bots = re.findall(r"'([^']+)'", re.search(r'var BOTN=\[(.*?)\]', g).group(1))
    out = 'var TW_I18N_DICT=%s;\nvar TW_I18N_NICK=%s;\n' % (
        json.dumps(d, ensure_ascii=False, separators=(',', ':')),
        json.dumps({'adj': adj, 'noun': noun, 'bots': bots}, ensure_ascii=False, separators=(',', ':')))
    open(os.path.join(HERE, 'i18n', 'dict.js'), 'w', encoding='utf8').write(out)
    print('dict.js: %d строк, %d байт' % (len(d), len(out.encode('utf8'))))


if __name__ == '__main__':
    main()
