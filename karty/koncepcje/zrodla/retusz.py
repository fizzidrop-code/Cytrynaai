"""Usuwa ze zdjęć białe punkty na czarnej krawędzi szyby telefonów. To odbicia słońca, ale na zdjęciu wyglądają jak pyłek.
Krawędź jest prostowana w pasek, punkt znika pod kolorem z tej samej krawędzi tuż obok, a pasek wraca na miejsce."""
import json, os
import numpy as np
from PIL import Image

def probka(a, x, y):
    """Kolor obrazu w ułamkowych współrzędnych"""
    H, W = a.shape[:2]; x, y = np.clip(x, 0, W - 1.001), np.clip(y, 0, H - 1.001); i, j = x.astype(int), y.astype(int); s, t = (x - i)[..., None], (y - j)[..., None]; a = a if a.ndim == 3 else a[..., None]
    return (a[j, i] * (1 - s) + a[j, i + 1] * s) * (1 - t) + (a[j + 1, i] * (1 - s) + a[j + 1, i + 1] * s) * t

def powieksz(m, ile, gdzie=None):
    for _ in range(ile):
        n = m.copy(); n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]; n = n if gdzie is None else n & gdzie
        if (n == m).all(): break
        m = n
    return m

def retusz(m, plik):
    if not os.path.exists(plik): return m, 0
    d = json.load(open(plik)); z = d['szer']; a = np.asarray(m.convert('RGB')).astype(float); wynik = a.copy(); ile = 0; u = np.arange(-1.15 * z, .95 * z, .5)
    for l in d['linie']:
        p = np.array(l, float); dl = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); n = int(dl[-1] * 2)
        if n < 200: continue
        t = np.linspace(0, dl[-1], n); q = np.stack([np.interp(t, dl, p[:, k]) for k in (0, 1)], 1); k = np.gradient(q, axis=0); jadro = np.ones(13) / 13
        k = np.stack([np.convolve(np.pad(k[:, c], 6, 'edge'), jadro, 'valid') for c in (0, 1)], 1); k /= np.hypot(*k.T)[:, None] + 1e-9; do_srodka = np.stack([k[:, 1], -k[:, 0]], 1)
        pas = probka(a, q[:, :1] + u * do_srodka[:, :1], q[:, 1:] + u * do_srodka[:, 1:]); okno = np.clip(np.arange(n)[:, None] + np.arange(-90, 91, 6), 0, n - 1); wzor = np.median(pas[okno], axis=1); nad = pas.mean(2) - wzor.mean(2)
        punkt = (nad > 55) & (pas.mean(2) > 140) & (u > -.62 * z); punkt[:12] = punkt[-12:] = False
        if not punkt.any(): continue
        plama = powieksz(punkt, 24, nad > 9); kol = np.nonzero(plama.any(1))[0]
        for g in np.split(kol, np.nonzero(np.diff(kol) > 8)[0] + 1):
            if len(g) > 110: continue  # długi, łagodny połysk zostaje
            b = np.zeros_like(plama); b[g] = plama[g]; miekka = powieksz(b, 3).astype(float)
            for o in (0, 1): miekka = (np.roll(miekka, 1, o) + miekka * 2 + np.roll(miekka, -1, o)) / 4
            i0, i1 = max(0, g[0] - 14), min(n - 1, g[-1] + 14); x0, y0 = np.floor(q[i0:i1 + 1].min(0) - 2 * z).astype(int).clip(0); x1, y1 = np.ceil(q[i0:i1 + 1].max(0) + 2 * z).astype(int); y1, x1 = min(y1, a.shape[0] - 1), min(x1, a.shape[1] - 1)
            Y, X = np.mgrid[y0:y1 + 1, x0:x1 + 1]; r = np.hypot(X[..., None] - q[i0:i1 + 1, 0], Y[..., None] - q[i0:i1 + 1, 1]); i = r.argmin(2) + i0; w = (X - q[i, 0]) * do_srodka[i, 0] + (Y - q[i, 1]) * do_srodka[i, 1]
            kx = (w - u[0]) / .5; ok = (i > i0) & (i < i1) & (kx >= 0) & (kx <= len(u) - 1); s = probka(miekka, kx, i.astype(float)) * ok[..., None]; wynik[y0:y1 + 1, x0:x1 + 1] = wynik[y0:y1 + 1, x0:x1 + 1] * (1 - s) + probka(wzor, kx, i.astype(float)) * s; ile += 1
    w = Image.fromarray(np.clip(wynik + .5, 0, 255).astype('uint8'))
    if m.mode == 'RGBA': w.putalpha(m.getchannel('A'))
    return w, ile
