"""Składa zdjęcia do sekcji, w której dodaje się pieczątki: całe ujęcie, kadr na telefon i po jednym wycinku na każdy dokładany przedmiot.
Użycie: python stol.py <folder z podfolderami kulka, rolek, spokoj>"""
import sys, os, json, tempfile
import numpy as np
from PIL import Image, ImageFilter
sys.dont_write_bytecode = True
from retusz import retusz
tu = os.path.dirname(os.path.abspath(__file__)); cel = os.path.join(tu, '../wspolne/obrazy'); skad = sys.argv[1]
W, H = 2600, 1800; PAS = (60, 30, 424, 900); TEL = (112, 20, 1172, 826); STOL = {'kulka': 10, 'rolek': 8, 'spokoj': 6}; wynik = {}

def bez_pylku(m, plik, dx=0, dy=0):
    """Retusz krawędzi telefonu; dla wycinka linie są przesunięte o jego położenie"""
    d = json.load(open(plik)); d['linie'] = [[(x - dx, y - dy) for x, y in l if 0 <= x - dx < m.width and 0 <= y - dy < m.height] for l in d['linie']]; d['linie'] = [l for l in d['linie'] if len(l) > 1]
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as t: json.dump(d, t)
    m = retusz(m, t.name)[0]; os.unlink(t.name); return m

def zmiana(a, b, k):
    """Prostokąt, w którym dwa stany różnią się widocznie"""
    d = np.asarray(Image.fromarray(np.abs(np.asarray(a).astype(int) - np.asarray(b)).max(2).astype('uint8')).filter(ImageFilter.BoxBlur(3 * k))) > 4
    y, x = (np.nonzero(d.sum(o) > 5 * k)[0] for o in (1, 0)); z = round(14 * k)
    return tuple(int(v) for v in (max(0, x[0] - z), max(0, y[0] - z), min(a.width, x[-1] + z), min(a.height, y[-1] + z)))

def miekko(m, k):
    """Brzegi wycinka przechodzą płynnie w zdjęcie"""
    f = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (9 * k), 0, 1); a = np.minimum(f(m.height)[:, None], f(m.width)[None]); m = m.convert('RGBA'); m.putalpha(Image.fromarray((a * 255).astype('uint8'))); return m

for id, ile in STOL.items():
    f = f'{skad}/{id}'; c = Image.open(f'{f}/d_stol_{id}.png').convert('RGB'); k = c.width / W; brzeg = f'{f}/d_stol_{id}.json'; ox, oy = round(PAS[0] * k), round(PAS[1] * k)
    c = bez_pylku(c, brzeg); stany = [bez_pylku(Image.open(f'{f}/d_stol_{id}_{n}.png').convert('RGB'), brzeg, ox, oy) for n in range(ile + 1)]
    c.save(f'{cel}/d_stol_{id}.webp', quality=86, method=6); c.crop([round(v * k) for v in TEL]).save(f'{cel}/d_stol_{id}_m.webp', quality=88, method=6)
    w0, h0 = stany[0].size; start = c.crop((ox, oy, ox + w0, oy + h0)); kaw = []
    for n, m in enumerate(stany): r = zmiana(m, stany[n - 1] if n else start, k); kaw.append((r, miekko(m.crop(r), k)))
    sz, wy = sum(m.width + 2 for _, m in kaw) - 2, max(m.height for _, m in kaw); ark = Image.new('RGBA', (sz, wy)); x = 0; dane = []
    for r, m in kaw: ark.paste(m, (x, 0)); dane.append([ox + r[0], oy + r[1], m.width, m.height, x]); x += m.width + 2
    ark.save(f'{cel}/d_stol_{id}_w.webp', quality=86, method=6, exact=False); wynik[id] = {'ark': [sz, wy], 'kawalki': dane, 'kadr': [c.width, c.height]}
    rogi = json.load(open(f'{f}/rogi.json'))[f'stol_{id}']; print(id, 'wycinki:', [(m.width, m.height) for _, m in kaw], 'arkusz', ark.size, 'KB:', [os.path.getsize(f'{cel}/d_stol_{id}{e}.webp') // 1024 for e in ('', '_m', '_w')])
open(os.path.join(tu, '../d/stol.js'), 'w', encoding='utf-8').write('// Zapisuje zrodla/stol.py. rogi: gdzie na zdjęciu jest ekran telefonu. kawalki: położenie wycinka (x, y, szerokość, wysokość) i jego miejsce na arkuszu\nconst STOL = ' + json.dumps({'rogi': rogi, **wynik}, separators=(',', ':')) + ';\n')
