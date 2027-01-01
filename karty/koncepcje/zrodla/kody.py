"""Przykładowe kody QR: po zeskanowaniu pokazują tylko tekst, nie otwierają żadnego adresu.
Użycie: python kody.py  (wymaga: pip install segno). Zapisuje ../wspolne/kody.js"""
import os, json, segno
FIRMY = {'kulka': 'Kulka', 'rolek': 'Osiem Rolek', 'spokoj': 'Spokój'}
RODZAJ = {'karta': 'Przykład. Karta klienta: ', 'plakat': 'Przykład. Plakat: '}

def sciezka(tekst):
    m = [list(w) for w in segno.make(tekst, version=3, error='m', mode='byte', encoding='utf-8', eci=False, boost_error=False).matrix]; o = ''
    for y, w in enumerate(m):
        x = 0
        while x < len(w):
            n = x
            while n < len(w) and w[n]: n += 1
            if n > x: o += f'M{x} {y}h{n - x}v1h-{n - x}z'
            x = max(n, x + 1)
    return o

d = {r: {f: sciezka(t + n) for f, n in FIRMY.items()} for r, t in RODZAJ.items()}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../wspolne/kody.js')
open(p, 'w', encoding='utf-8').write('// Przykładowe kody QR (29 × 29): zawierają sam tekst „Przykład…”, niczego nie otwierają. Zapisuje zrodla/kody.py\nconst KODY = ' + json.dumps(d, indent=1) + ';\n')
