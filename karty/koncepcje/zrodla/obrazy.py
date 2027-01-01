"""Zamienia rendery PNG na WebP dla stron, przycina telefony E i zapisuje rogi ekranów. Użycie: python obrazy.py <folder pełnych> <folder zapasowy>"""
import sys, os, json, glob
from PIL import Image
sys.dont_write_bytecode = True
from retusz import retusz
tu = os.path.dirname(os.path.abspath(__file__)); cel = os.path.join(tu, '../wspolne/obrazy'); A, B = sys.argv[1:3]; rogi = {}
KADR = {'d_krok2': (0, 0, 2130, 1624)}  # bez uciętego napisu na pasku adresu przy dolnej krawędzi
for n in sorted({os.path.basename(p)[:-4] for d in (A, B) for p in glob.glob(d + '/*.png')} - {'d_widok'}):
    skad = A if os.path.exists(f'{A}/{n}.png') else B; m = retusz(Image.open(f'{skad}/{n}.png'), f'{skad}/{n}.json')[0]
    if n in KADR: m = m.crop(KADR[n])
    if n in ('e_obsluga', 'e_klient', 'e_dodaj'):
        a = m.getchannel('A').point(lambda v: 255 if v > 8 else 0); x0, y0, x1, y1 = a.getbbox(); W, H = m.size; s = 8 * W // 880
        # stała proporcja 620:1200, telefon na środku
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; h = max((y1 - y0) + 2 * s, ((x1 - x0) + 2 * s) * 1200 / 620); w = h * 620 / 1200; bx = (round(cx - w / 2), round(cy - h / 2), round(cx + w / 2), round(cy + h / 2)); m = m.crop(bx)
        k = n[2:]; p = os.path.join(skad, 'rogi.json'); d = json.load(open(p)) if os.path.exists(p) else {}
        if k in d: rogi[k] = [[round((x * W - bx[0]) / (bx[2] - bx[0]), 5), round((y * H - bx[1]) / (bx[3] - bx[1]), 5)] for x, y in d[k]]
    if n == 'd_telefon':  # telefon do próby karty: ciasny kadr i położenie ekranu do d/styl.css
        W, H = m.size; x0, y0, x1, y1 = m.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); m = m.crop((x0, y0, x1, y1)); d = json.load(open(os.path.join(skad, 'rogi.json')))['telefon']; w, h = m.size
        l, t, r, b = d[0][0] * W - x0, d[0][1] * H - y0, d[2][0] * W - x0, d[2][1] * H - y0; print(f'd_telefon {w}x{h}  .tel{{--tx:{l / w:.3%};--ty:{t / h:.3%};--tw:{(r - l) / w:.3%};--th:{(b - t) / h:.3%}}}')
    if n in ('e_kulka', 'e_rolek', 'e_spokoj'):  # pary telefonów: ten sam ciasny kadr dla wszystkich trzech
        W, H = m.size; m = m.crop((round(.115 * W), round(.092 * H), round(.849 * W), round(.883 * H)))
    m.save(f'{cel}/{n}.webp', quality=88, method=5)
    if skad == B: print('zapas:', n)
if rogi: open(os.path.join(tu, '../e/rogi.js'), 'w').write('// Położenie ekranów na zdjęciach telefonów, w ułamkach szerokości i wysokości (zapisuje zrodla/obrazy.py)\nconst ROGI = ' + json.dumps(rogi) + ';\n')
