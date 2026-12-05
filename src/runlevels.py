"""Карты «Танкобега»: переносит 25_levels/*.svg в src/games/tankrun.html.

Картинка уровня берётся из SVG как есть, а препятствия для физики разбираются отсюда же.
  python3 src/runlevels.py
"""
import glob, json, os, re
import xml.etree.ElementTree as ET

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
NS = '{http://www.w3.org/2000/svg}'
SUB = re.compile(r'M\s*([\d.]+)[ ,]([\d.]+)h([\d.]+)v48(?:H[\d.]+|h-[\d.]+)z')


def parse(path):
    root = ET.parse(path).getroot()
    d = {'solid': [], 'spikes': [], 'saws': [], 'lasers': [], 'boosts': []}
    defs = {e.get('id'): e for e in root.find(NS + 'defs')}
    sp_w = max(map(float, re.findall(r'L([\d.]+) 0Z', defs['sp'].get('d'))))
    boost_w = 96 if 'M52' in defs['boost'].get('d') else 48

    def walk(e, fill):
        tag, fill = e.tag.replace(NS, ''), e.get('fill', fill)
        if tag == 'rect' and e.get('height') == '48' and float(e.get('width')) >= 48 and e.get('x', '0') != '9504':
            d['solid'].append([float(e.get('x', 0)), float(e.get('y', 0)), float(e.get('width')), 48])
        elif tag == 'path' and 'v48' in e.get('d', ''):
            found = SUB.findall(e.get('d'))
            assert len(found) == e.get('d').count('M'), (path, e.get('d'))
            d['solid'] += [[float(x), float(y), float(w), 48] for x, y, w in found]
        elif tag == 'use':
            k, x, y = e.get('href')[1:], float(e.get('x', 0)), float(e.get('y', 0))
            # шипы: [левый край, основание, ширина, направление]
            if k == 'sp': d['spikes'].append([x, y, sp_w, -1])
            elif k == 'spd': d['spikes'].append([x, y, sp_w, 1])
            elif k == 'two': d['spikes'].append([x, y, 48 + sp_w, -1])
            elif k == 'twod': d['spikes'].append([x, y, 48 + sp_w, 1])
            elif k == 'row4': d['spikes'].append([x, y, 144 + sp_w, 1])
            elif k == 'saw': d['saws'].append([x, y])
            elif k == 'laser': d['lasers'].append([x, y])
            elif k == 'boost': d['boosts'].append([x, y, boost_w])
            else: assert k in ('bush', 'cactus'), (path, k)
        for c in e:
            walk(c, fill)

    for e in root:
        if e.tag != NS + 'defs':
            walk(e, None)
    assert any(r[1] == 384 for r in d['solid']) and any(r[1] == 0 for r in d['solid']), path
    d['svg'] = open(path, encoding='utf8').read().strip()
    return d


files = sorted(glob.glob(os.path.join(ROOT, '25_levels', 'level_*.svg')))
maps = [parse(f) for f in files]
data = json.dumps(maps, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
out = os.path.join(ROOT, 'src', 'games', 'tankrun.html')
t = open(out, encoding='utf8').read()
t, n = re.subn(r'(<script id="maps">\n).*?(\n</script>)', lambda m: m[1] + 'const MAPS=' + data + ';' + m[2], t, flags=re.S)
assert n == 1
open(out, 'w', encoding='utf8').write(t)
print('уровней', len(maps))
