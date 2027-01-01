"""Obróbka zdjęć dla wersji D: kadry, kolory, wycięcia i podmiana telefonów w dłoniach.

Użycie: python zdjecia.py <folder ze zdjęciami> <folder wyjściowy> [nazwa zadania…]
Źródła i licencje zdjęć są w README.md. Potrzebne: pillow, numpy, opencv-python-headless, scipy.
"""
import os, sys
import numpy as np, cv2
from PIL import Image, ImageOps
from scipy.interpolate import splprep, splev

Image.MAX_IMAGE_PIXELS = None
WE, WY = sys.argv[1:3]; os.makedirs(WY, exist_ok=True); ZADANIA = {}
def zadanie(f): ZADANIA[f.__name__] = f; return f

def wczytaj(nazwa, wycinek=None, szer=None):
    """Zdjęcie jako liczby 0–1. wycinek: (x0, y0, x1, y1) w pikselach oryginału"""
    i = ImageOps.exif_transpose(Image.open(os.path.join(WE, nazwa + '.jpg'))).convert('RGB')
    if wycinek: i = i.crop(wycinek)
    if szer: i = i.resize((szer, round(i.height * szer / i.width)), Image.LANCZOS)
    return np.asarray(i, np.float32) / 255
def zapisz(a, nazwa, q=86):
    i = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); i.save(os.path.join(WY, nazwa + '.webp'), quality=q, method=6)
    print(nazwa, i.size, os.path.getsize(os.path.join(WY, nazwa + '.webp')) // 1024, 'KB', flush=True)
def hex_(h): return np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)], np.float32) / 255
def jasnosc(a): return a[..., :3] @ np.array([.2126, .7152, .0722], np.float32)
def rozmyj(a, s): return cv2.GaussianBlur(a, (0, 0), s) if s > 0 else a
def rozmiar(a, w, h): return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if w < a.shape[1] else cv2.INTER_CUBIC)
def mieszaj(a, b, m): m = m[..., None] if m.ndim < a.ndim else m; return a * (1 - m) + b * m
def krok(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def obrys(punkty, n=900, gladko=0):
    """Zamknięta gładka krzywa przez podane punkty"""
    p = np.array(punkty + punkty[:1], float).T; t, _ = splprep(p, s=gladko, per=True, k=3); return np.stack(splev(np.linspace(0, 1, n), t), 1)
def maska(ksztalt, w, h, miekko=1., p=4):
    m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.round(ksztalt * 2 ** p).astype(np.int32)], 255, cv2.LINE_AA, p); return rozmyj(m.astype(np.float32) / 255, miekko)
def czysty_brzeg(a, m, ile):
    """Zwęża wycięcie i przenosi na brzeg kolory ze środka, żeby nie zostawała obwódka ze starego tła"""
    d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5); _, nr = cv2.distanceTransformWithLabels((d <= ile * 2).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    srodek = d > ile * 2; kol = np.zeros((nr.max() + 1, 3), np.float32); kol[nr[srodek]] = a[srodek]; b = rozmyj(kol[nr], 1.2); return mieszaj(b, a, np.clip((d - ile * 2) / 2, 0, 1)), np.clip(d - ile + .5, 0, 1)
def kolory(a, nasyc=1., cienie=0., swiatla=1., gamma=1., balans=(1, 1, 1)):
    a = np.clip(a * np.array(balans, np.float32), 0, 1) ** gamma; s = jasnosc(a)[..., None]; a = s + (a - s) * nasyc; return cienie + a * (swiatla - cienie)

# ---------------------------------------------------------------- Kulka
SKOS = .5  # kubek wycinam w połowie rozdzielczości, i tak jest to 1350 px szerokości
def kubek():
    """Wycięty kubek: kolor i przezroczystość"""
    x0, y0, x1, y1 = 880, 2680, 3820, 6560; a = wczytaj('boba', (x0, y0, x1, y1), round((x1 - x0) * SKOS)); h, w = a.shape[:2]
    obr = [(1000, 3330), (1030, 3200), (1130, 3080), (1330, 2950), (1620, 2850), (1960, 2802), (2340, 2793), (2720, 2806), (3070, 2862), (3370, 2965), (3570, 3085), (3676, 3210), (3703, 3330), (3692, 3440), (3640, 3555), (3563, 3632),
           (3546, 3800), (3528, 3990), (3468, 4500), (3406, 5020), (3384, 5260), (3356, 5470), (3314, 5700), (3240, 5905), (3145, 6080), (3022, 6225), (2860, 6338), (2660, 6408), (2400, 6440), (2140, 6430), (1900, 6388), (1712, 6300), (1560, 6150), (1440, 5960), (1366, 5750), (1318, 5520), (1288, 5290), (1258, 5040), (1214, 4520), (1168, 3990), (1152, 3800), (1138, 3640), (1062, 3555), (1012, 3440)]
    k = (obrys(obr, 1600, 60) - [x0, y0]) * SKOS; m = maska(k, w, h, 1.1)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = xx / SKOS + x0, yy / SKOS + y0
    # przez przezroczysty dół kubka prześwituje czerwone drewno: zmieniam je na śliwkowy cień
    dol = krok(Y, 5150, 5600); brzeg = 1 - np.clip(cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / (330 * SKOS), 0, 1)
    s = jasnosc(a)[..., None]; a = mieszaj(a, s * np.array([1.12, .9, 1.3], np.float32), np.clip(dol * (.35 + .65 * brzeg), 0, 1) * .85)
    a, m = czysty_brzeg(a, m, 3); m = rozmyj(m, .9)
    return a, m, k
def na_lawendzie(W, H, srodek, podstawa, szer, tlo='#D9C8F2', ciemniej='#C3ABE6'):
    """Kubek jak na sesji na jednolitym tle. srodek, podstawa: gdzie stoi; szer: szerokość kubka w pikselach obrazka"""
    a, m, k = kubek(); S = 2; W2, H2 = W * S, H * S; skala = szer * S / (2703 * SKOS); a = np.clip(a * 1.04, 0, 1) ** .94
    h, w = round(a.shape[0] * skala), round(a.shape[1] * skala); a, m = rozmiar(a, w, h), rozmiar(m, w, h)
    yy, xx = np.mgrid[0:H2, 0:W2].astype(np.float32); cx, by = srodek * S, podstawa * S; r = szer * S
    t = np.ones((H2, W2, 3), np.float32) * hex_(tlo)
    # blat trochę ciemniejszy od ściany, łagodne przejście za kubkiem
    lin = by - .34 * r; t = mieszaj(t, np.ones_like(t) * hex_(ciemniej), krok(yy, lin - .25 * r, lin + .5 * r) * .42)
    cien = np.exp(-(((xx - cx - .30 * r) / (.62 * r)) ** 2 + ((yy - by + .10 * r) / (.13 * r)) ** 2)) * .42 + np.exp(-(((xx - cx - .03 * r) / (.34 * r)) ** 2 + ((yy - by + .035 * r) / (.055 * r)) ** 2)) * .6
    t = mieszaj(t, np.ones_like(t) * hex_('#3A1D5C'), np.clip(cien, 0, .82))
    x, y = round(cx - (a.shape[1] / 2 + (2352 - 2350) * SKOS * skala)), round(by - (6425 - 2680) * SKOS * skala)
    pl = np.zeros((H2, W2, 3), np.float32); pm = np.zeros((H2, W2), np.float32); X0, Y0, X1, Y1 = max(x, 0), max(y, 0), min(x + w, W2), min(y + h, H2)
    pl[Y0:Y1, X0:X1] = a[Y0 - y:Y1 - y, X0 - x:X1 - x]; pm[Y0:Y1, X0:X1] = m[Y0 - y:Y1 - y, X0 - x:X1 - x]
    return rozmiar(mieszaj(t, pl, pm), W, H)
@zadanie
def kulka_pasek(): zapisz(na_lawendzie(1134, 450, 925, 486, 332), 'k_kulka', 88)
@zadanie
def kulka_komplet(): zapisz(na_lawendzie(1134, 450, 880, 690, 500), 'k_kulka_nagroda', 88)

# ---------------------------------------------------------------- paski kart
def kadr(n, x0, y0, x1, y1, w, lustro=False):
    """Kadr, który może wystawać poza zdjęcie: brakujące miejsce wypełniają kolory z brzegu albo odbicie (tam i tak stoją telefony)"""
    i = ImageOps.exif_transpose(Image.open(os.path.join(WE, n + '.jpg'))).convert('RGB'); W, H = i.size; a, b, c, d = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H); s = w / (x1 - x0)
    k = np.asarray(i.crop((a, b, c, d)).resize((round((c - a) * s), round((d - b) * s)), Image.LANCZOS), np.float32) / 255
    h = round((y1 - y0) * s); t, l = round((b - y0) * s), round((a - x0) * s); return cv2.copyMakeBorder(k, t, max(h - t - k.shape[0], 0), l, max(w - l - k.shape[1], 0), cv2.BORDER_REFLECT_101 if lustro else cv2.BORDER_REPLICATE)[:h, :w]
def pasek(n, x0, y0, x1, kolor, od, do, odbij=False, w=1134, h=450, **k):
    """Pasek karty: z lewej jednolity kolor pod pieczątki, z prawej zdjęcie. od, do: gdzie zdjęcie się pojawia"""
    a = kadr(n, x0, y0, x1, y0 + round((x1 - x0) * h / w), w); a = rozmiar(a, w, h); a = a[:, ::-1].copy() if odbij else a; a = kolory(a, **k)
    x = np.linspace(0, 1, w, dtype=np.float32)[None, :]; return mieszaj(a, np.ones_like(a) * hex_(kolor), np.broadcast_to(1 - krok(x, od, do), (h, w)))
CZERN, SZALWIA = '#14161F', '#DFE7DC'
@zadanie
def rolek_pasek(): zapisz(pasek('sushi4', 232, 1290, 2954, CZERN, .40, .62, gamma=.86, nasyc=1.04), 'k_rolek', 84)
@zadanie
def rolek_komplet(): zapisz(pasek('sushi5', 560, 560, 3060, CZERN, .46, .68, gamma=.80, nasyc=1.12, balans=(1.05, 1, .94)), 'k_rolek_nagroda', 84)
@zadanie
def spokoj_pasek(): zapisz(pasek('olejki', 540, 1500, 4980, SZALWIA, .54, .70, True, balans=(.955, 1, .99), nasyc=.9), 'k_spokoj', 86)
@zadanie
def spokoj_komplet(): zapisz(pasek('olejki', 375, 700, 3650, SZALWIA, .32, .56, balans=(.955, 1, .99), nasyc=.9), 'k_spokoj_nagroda', 86)

# Inne branże, do karty próbnej z nazwą wpisaną na stronie
@zadanie
def kawiarnia(): zapisz(pasek('kawagora', 931, 1480, 3199, '#2B2926', -1, -.5, nasyc=.95, gamma=1.06), 'b_kawiarnia', 62)
@zadanie
def pizzeria(): zapisz(pasek('pizza', -2000, 800, 1740, '#15181C', .525, .605), 'b_pizzeria', 82)
@zadanie
def cukiernia():
    # jedna babeczka i kawałek drugiej; tło po lewej rysuję od nowa w kolorach ściany i blatu ze zdjęcia
    y0, y1, x0, x1 = 1560, 3010, 2846, 4560; s = 450 / (y1 - y0); b = kadr('babeczki', x0, y0, x1, y1, round((x1 - x0) * s)); b = rozmiar(b, b.shape[1], 450); w = b.shape[1]
    y = np.linspace(y0, y1, 450, dtype=np.float32)[:, None, None]; sciana = b[:40, :14].mean((0, 1)); blat = b[-40:, :14].mean((0, 1))
    przy = rozmyj(np.repeat(b[:, 2:9].mean(1, keepdims=True), 9, 1), 5)[:, 4:5]; g = krok(np.arange(1134, dtype=np.float32), 1134 - w - 380, 1134 - w)[None, :, None]  # przy babeczce kolory ze zdjęcia, dalej czyste tło
    t = (sciana + (blat - sciana) * krok(y, 2250, 2960)) * (1 - g) + przy * g; m = np.broadcast_to(krok(np.arange(w, dtype=np.float32), 0, 17)[None], (450, w)); t[:, 1134 - w:] = mieszaj(t[:, 1134 - w:], b, m); zapisz(t, 'b_cukiernia', 84)
@zadanie
def kwiaciarnia(): zapisz(pasek('tulipany', 0, 820, 5900, '#1D3A2B', -.06, .46, gamma=.92), 'b_kwiaciarnia', 82)
@zadanie
def barber(): zapisz(pasek('barber2', 180, 760, 3080, '#1B1D1E', .14, .40, True, gamma=.84), 'b_barber', 82)

# ---------------------------------------------------------------- plakaty A5, 740 x 1050 w dwukrotnej rozdzielczości
@zadanie
def plakat_kulka(): zapisz(na_lawendzie(1480, 2100, 1080, 1990, 860, '#E9DDF7', '#CDB6EC'), 'p_kulka', 88)
@zadanie
def plakat_rolek():
    a = kolory(kadr('sushi4', 1560, 1040, 3040, 2330, 1480), gamma=.86, nasyc=1.04); h = a.shape[0]; t = np.ones((2100, 1480, 3), np.float32) * hex_(CZERN); y = np.arange(h, dtype=np.float32)[:, None]; t[:h] = mieszaj(t[:h], a, np.broadcast_to(1 - krok(y, h * .72, h * .99), (h, 1480))); zapisz(t, 'p_rolek', 86)
@zadanie
def plakat_spokoj(): zapisz(kolory(kadr('olejki', 560, 640, 3560, 3260, 1480), balans=(.955, 1, .99), nasyc=.9), 'p_spokoj', 86)

# ---------------------------------------------------------------- telefon w dłoni
RAMKI, EKRANY = os.environ.get('RAMKI', ''), os.environ.get('EKRANY', '')  # foldery z rendery.py i ekrany.mjs
def telefon(ekran, typ='ios'):
    """Ramka z rendery.py i zrzut ekranu z ekrany.mjs złożone w jeden obraz. Zwraca kolor, przezroczystość i narożniki obudowy"""
    import json
    f = np.asarray(Image.open(os.path.join(RAMKI, f'ramka_{typ}.png')).convert('RGBA'), np.float32) / 255; h, w = f.shape[:2]; r = np.array(json.load(open(os.path.join(RAMKI, 'rogi.json')))[f'ramka_{typ}']) * [w, h]
    x0, y0 = r[0]; x1, y1 = r[2]; e = Image.open(os.path.join(EKRANY, ekran + '.png')).convert('RGB'); ew, eh = round(x1 - x0), round(y1 - y0); e = np.asarray(e.resize((ew, eh), Image.LANCZOS), np.float32) / 255
    prom = ew * ({'ios': 1.055, 'and': .87}[typ] / {'ios': 6.62, 'and': 6.6}[typ]); duzy = Image.new('L', (ew * 4, eh * 4)); from PIL import ImageDraw; ImageDraw.Draw(duzy).rounded_rectangle((0, 0, ew * 4 - 1, eh * 4 - 1), prom * 4, 255); m = np.asarray(duzy.resize((ew, eh), Image.LANCZOS), np.float32) / 255
    X, Y = round(x0), round(y0); k = f[..., :3].copy(); k[Y:Y + eh, X:X + ew] = mieszaj(k[Y:Y + eh, X:X + ew], e, m); cm, H = {'ios': (7.35, 15.0), 'and': (7.38, None)}[typ]; mx, my = w * .12 / cm, .08 * w / cm
    return k, f[..., 3], np.float32([[mx, my], [w - mx, my], [w - mx, h - my], [mx, h - my]])
def w_dloni(foto, wyc, ekran, rogi, przod=(), typ='ios', ostrosc=(2.2, 1.2), brzeg=(4., 1.6), balans=(1, .975, .935), jasno=.97, cien=.26, kier=(-14, 22), cien_r=34, ziarno=.012, skala=1., barwa=None, zamaluj=(), scisnij=4):
    """Zastępuje telefon na zdjęciu naszym. rogi: narożniki obudowy w pikselach oryginału; przod: obrysy palców, które mają zostać przed telefonem;
    zamaluj: resztki starego telefonu do zastąpienia tłem; barwa: poprawa kolorów zdjęcia (bez ekranu)"""
    x0, y0, x1, y1 = wyc; W = round((x1 - x0) * skala); a = wczytaj(foto, wyc, W); H = a.shape[0]; k, al, src = telefon(ekran, typ)
    for o in zamaluj:  # tło jest tu rozmyte, więc wystarczy wypełnienie policzone na małym obrazku
        q = 10; m = maska((np.array(o, float) - [x0, y0]) * skala, W, H, 0); mm = (rozmiar(m, W // q, H // q) > .02).astype(np.uint8); mm = cv2.dilate(mm, np.ones((3, 3), np.uint8)); maly = (np.clip(rozmiar(a, W // q, H // q), 0, 1) * 255).astype(np.uint8)
        f = cv2.inpaint(maly, mm, 6, cv2.INPAINT_TELEA).astype(np.float32) / 255; a = mieszaj(a, rozmyj(rozmiar(f, W, H), 8 * skala), np.clip(rozmyj(m, 14 * skala) * 1.6, 0, 1))
    if barwa: a = np.clip(kolory(a, **barwa), 0, 1)
    M = cv2.getPerspectiveTransform(src, ((np.float32(rogi) - [x0, y0]) * skala).astype(np.float32)); k, al = (cv2.warpPerspective(q, M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE if q.ndim == 3 else cv2.BORDER_CONSTANT) for q in (k, al))
    # u góry telefon jest dalej od punktu ostrości niż u dołu
    g, d = (min(p[1] for p in rogi) - y0) * skala, (max(p[1] for p in rogi) - y0) * skala; t = np.clip((np.arange(H, dtype=np.float32)[:, None] - g) / (d - g), 0, 1)
    k = mieszaj(rozmyj(k, ostrosc[0] * skala), rozmyj(k, ostrosc[1] * skala), np.broadcast_to(t, (H, W))); al = rozmyj(al, brzeg[0] * skala) * (1 - t) + rozmyj(al, brzeg[1] * skala) * t
    k = np.clip(k * np.array(balans, np.float32) * jasno + .012, 0, 1); f = np.zeros((H, W), np.float32); miekko = 1.
    for o, miekko in przod: f = np.maximum(f, maska((obrys(o, 500, 40) - [x0, y0]) * skala, W, H, 0))
    if len(przod):  # palce przed telefonem: brzeg bez koloru starego telefonu i dwa cienie, wąski przy palcu i szeroki, ledwo widoczny
        p, f = czysty_brzeg(a, f, scisnij * skala); f = rozmyj(f, miekko * skala); c = rozmyj(np.roll(f, (round(kier[1] * skala), round(kier[0] * skala)), (0, 1)), cien_r * skala); w = rozmyj(f, 5 * skala)
        k = k * ((1 - cien * np.clip(c * 1.1, 0, 1)) * (1 - .30 * np.clip(w * 1.6, 0, 1)))[..., None]
    rng = np.random.default_rng(3); n = rozmyj(rng.normal(0, 1, (H, W)).astype(np.float32), 1.1 * skala) * 2.2; k = k + n[..., None] * ziarno * (.35 + .65 * (1 - jasnosc(k)))[..., None]
    o = mieszaj(a, k, al); return mieszaj(o, p, f * np.clip(al * 14, 0, 1)) if len(przod) else o  # palec zasłania telefon także na jego miękkim brzegu

DLON1 = [([(4080, 2096), (4010, 2116), (3980, 2150), (3963, 2200), (3961, 2250), (3970, 2305), (3994, 2362), (4028, 2402), (4075, 2434), (4109, 2441), (4149, 2422), (4233, 2328), (4236, 2241), (4209, 2174), (4162, 2127)], 3.),
    ([(3871, 2540), (3879, 2490), (3900, 2460), (3930, 2447), (3975, 2446), (4008, 2457), (4060, 2455), (4110, 2466), (4180, 2540), (4190, 2640), (4140, 2730), (4089, 2770), (4058, 2779), (4015, 2751), (3968, 2717), (3921, 2693), (3899, 2675), (3883, 2640), (3873, 2600)], 2.4),
    ([(3744, 2915), (3752, 2870), (3780, 2842), (3814, 2834), (3881, 2836), (3915, 2832), (3962, 2823), (4002, 2822), (4056, 2829), (4102, 2843), (4143, 2888), (4176, 2955), (4193, 3036), (4193, 3083), (4160, 3160), (4080, 3190), (4010, 3182), (3962, 3137), (3915, 3110), (3881, 3090), (3841, 3073), (3794, 3036), (3766, 2996), (3750, 2955)], 2.2),
    ([(2862, 2790), (2872, 2828), (2883, 2861), (2901, 2888), (2914, 2906), (2927, 2933), (2945, 2962), (2972, 3000), (2988, 3024), (3012, 3071), (3030, 3110), (3050, 3180), (2900, 3300), (2700, 3200), (2640, 2950), (2760, 2790)], 2.4),
    ([(2885, 1734), (2912, 1748), (2928, 1786), (2932, 1830), (2928, 1880), (2919, 1940), (2906, 2010), (2880, 2070), (2780, 2090), (2680, 1980), (2720, 1850), (2810, 1760)], 7.)]
# lewe palce i kciuk na zdjęciu dlon2
DLON2 = [([(2708, 1216), (2721, 1245), (2735, 1278), (2746, 1322), (2750, 1365), (2748, 1409), (2740, 1442), (2726, 1472), (2704, 1496), (2676, 1513), (2638, 1526), (2605, 1527), (2570, 1512), (2550, 1440), (2570, 1330), (2640, 1230)], 1.4),
    ([(2731, 1697), (2744, 1713), (2768, 1740), (2792, 1781), (2805, 1822), (2808, 1860), (2803, 1898), (2789, 1936), (2767, 1972), (2736, 1991), (2698, 2000), (2660, 1991), (2627, 1966), (2595, 1925), (2560, 1850), (2570, 1740), (2640, 1680)], 1.4),
    ([(2728, 2084), (2745, 2113), (2770, 2145), (2792, 2184), (2805, 2216), (2810, 2260), (2808, 2304), (2797, 2342), (2775, 2369), (2736, 2391), (2704, 2400), (2665, 2398), (2638, 2385), (2616, 2364), (2590, 2310), (2580, 2200), (2640, 2100)], 1.4),
    ([(2699, 2440), (2700, 2477), (2709, 2522), (2725, 2566), (2747, 2598), (2752, 2611), (2731, 2640), (2693, 2665), (2648, 2680), (2604, 2675), (2578, 2643), (2569, 2600), (2590, 2530), (2640, 2450)], 1.4),
    ([(3685, 1648), (3673, 1694), (3665, 1775), (3663, 1832), (3671, 1907), (3682, 1976), (3705, 2004), (3745, 1998), (3800, 1965), (3860, 1870), (3878, 1780), (3850, 1700), (3790, 1642), (3730, 1628)], 1.4)]
DLON3 = [([(1790, 1752), (1840, 1768), (1862, 1800), (1876, 1850), (1884, 1910), (1884, 1960), (1876, 2010), (1860, 2070), (1835, 2130), (1780, 2180), (1650, 2200), (1560, 2060), (1620, 1880), (1720, 1780)], 5.)]
def dlon1(ekran, wyc, skala): return w_dloni('dlon1', wyc, ekran, [(2931, 756), (4043, 775), (3976, 3110), (2864, 3062)], DLON1, skala=skala, barwa=dict(nasyc=.86, cienie=.035, gamma=.9, balans=(.99, 1, 1.05)))
def dlon2(ekran, wyc, skala): return w_dloni('dlon2', wyc, ekran, [(2709, 566), (3716, 586), (3682, 2660), (2686, 2656)], DLON2, skala=skala, ostrosc=(1.2, 1.2), brzeg=(1.6, 1.4), balans=(.985, .985, .97), kier=(14, 18), ziarno=.006, barwa=dict(nasyc=.9, balans=(1.045, 1, .955), gamma=1.02))
def dlon3(ekran, wyc, skala): return w_dloni('dlon3', wyc, ekran, [(1852, 576), (3806, 576), (3834, 4680), (1830, 4680)], DLON3, skala=skala, ostrosc=(1.6, 1.6), brzeg=(2.4, 2.4), balans=(.99, .98, .965), ziarno=.012, barwa=dict(nasyc=.72, balans=(1, .99, .97)),
    zamaluj=([(1835, 540), (2260, 540), (2260, 620), (1960, 900), (1835, 900)], [(3830, 540), (3400, 540), (3400, 620), (3700, 900), (3830, 900)]))
def dwa(o, nazwa, wyc, sk, duzy, maly, w, wm, q=82, qm=80):
    """Z jednego zdjęcia kadr na komputer i kadr na telefon, podane w pikselach oryginału"""
    for (x0, y0, x1, y1), n, sz, j in ((duzy, nazwa, w, q), (maly, nazwa + '_m', wm, qm)):
        c = o[round((y0 - wyc[1]) * sk):round((y1 - wyc[1]) * sk), round((x0 - wyc[0]) * sk):round((x1 - wyc[0]) * sk)]; zapisz(rozmiar(c, sz, round(c.shape[0] * sz / c.shape[1])), n, j)
@zadanie
def d_hero(): w = (1480, 140, 5320, 3744); dwa(dlon1('ios.rolek.5', w, .7), 'd_hero', w, .7, (1500, 150, 5300, 3744), (1900, 560, 4420, 3460), 2400, 1170, 80, 82)
@zadanie
def d_krok1():
    # plakat z rendery.py (scena stol_kulka) na prawdziwym stole
    a = wczytaj('mrozona', None, 2464); p = np.asarray(Image.open(os.path.join(RAMKI, 'stol_kulka.png')).convert('RGBA'), np.float32) / 255; p = rozmiar(p, 2464, a.shape[0]); a = kolory(a, nasyc=.95, gamma=.9, cienie=.01)
    k = np.clip(p[..., :3], 0, 1); rng = np.random.default_rng(5); k = k + rozmyj(rng.normal(0, 1, a.shape[:2]).astype(np.float32), .8)[..., None] * .012; o = mieszaj(a, k, p[..., 3]); dwa(o, 'd_krok1', (0, 0, 4928, 3280), .5, (240, 420, 3440, 3260), (240, 470, 3440, 3050), 1300, 1170)
@zadanie
def d_krok2(): w = (500, 100, 5000, 3899); dwa(dlon3('dodaj.kulka.0', w, .4), 'd_krok2', w, .4, (1560, 300, 4100, 3899), (900, 320, 4780, 3899), 900, 1170, 78, 76)
@zadanie
def d_krok3(): w = (1900, 200, 5250, 3600); dwa(dlon2('ios.kulka.7', w, .5), 'd_krok3', w, .5, (2110, 330, 5110, 3130), (2130, 330, 5130, 2830), 1200, 1170)

# ---------------------------------------------------------------- tła z produktem, na których stoją telefony
def u_(w): return np.arange(w, dtype=np.float32)[None]
@zadanie
def d_kulka():
    x0, y0, x1, y1, w = 560, 790, 8760, 7350, 1600; sk = w / (x1 - x0); a = kadr('boba', x0, y0, 4912, y1, round((4912 - x0) * sk)); h, wz = a.shape[:2]
    # zdjęcie jest za wąskie: drewno na prawo od kubka rozciągam, zaraz przy kubku jeszcze bez zmiany
    od = round((3900 - x0) * sk); u = np.arange(w - od, dtype=np.float32); L, M = w - od, wz - od - 1; t = u / L; src = np.concatenate([np.arange(od, dtype=np.float32), od + M * (.72 * t + .28 * (1 - (1 - t) ** 2))])
    a = cv2.remap(a, np.broadcast_to(src[None], (h, w)).astype(np.float32).copy(), np.broadcast_to(np.arange(h, dtype=np.float32)[:, None], (h, w)).copy(), cv2.INTER_LINEAR)
    a = mieszaj(a, rozmyj(a, 5), np.broadcast_to(np.clip((u_(w) - od) / 260, 0, 1), (h, w)))  # dalej od kubka coraz mniej ostro
    b, m, k = kubek(); mm = maska((k / SKOS + [880, 2680] - [x0, y0]) * sk, w, h, 1.2); s = jasnosc(a)[..., None]; t = s + (a - s) * .42
    t = np.clip(t * np.array([.96, .90, 1.10], np.float32) * 1.12, 0, 1) ** .86  # drewno w spokojniejszym, śliwkowym odcieniu
    zapisz(mieszaj(t, np.clip(a * 1.03, 0, 1) ** .95, mm), 'd_kulka', 82)
@zadanie
def d_rolek(): zapisz(kolory(kadr('sushi5', 60, 0, 4380, 3456, 1600), gamma=.80, nasyc=1.08, balans=(1.04, 1, .95)), 'd_rolek', 78)
@zadanie
def d_spokoj(): zapisz(kolory(kadr('olejki', 640, 60, 5090, 3620, 1600, True), balans=(.955, 1, .985), nasyc=.86, gamma=1.04), 'd_spokoj', 80)
# Tła do karty próbnej, 5:6, produkt po lewej stronie, telefon stoi po prawej
@zadanie
def d_kawiarnia(): zapisz(kolory(kadr('kawagora', 2230, 760, 4600, 3604, 1100), nasyc=.95), 'd_kawiarnia', 52)
@zadanie
def d_pizzeria(): zapisz(kadr('pizza', 0, 0, 3040, 3648, 1100), 'd_pizzeria', 62)
@zadanie
def d_cukiernia(): zapisz(kadr('babeczki', 1600, 0, 4548, 3537, 1200), 'd_cukiernia', 82)
@zadanie
def d_kwiaciarnia(): zapisz(kadr('tulipany', 2350, 250, 6150, 4810, 1200), 'd_kwiaciarnia', 76)
@zadanie
def d_barber(): zapisz(kolory(kadr('barber2', 0, 300, 2666, 3499, 1200), gamma=.84), 'd_barber', 78)
def caly_telefon(ekran, typ, nazwa, wys=1500):
    k, a, _ = telefon(ekran, typ); i = Image.fromarray((np.clip(np.dstack([k, a]), 0, 1) * 255 + .5).astype(np.uint8)); i = i.resize((round(i.width * wys / i.height), wys), Image.LANCZOS)
    i.save(os.path.join(WY, nazwa + '.webp'), quality=88, method=6); print(nazwa, i.size, os.path.getsize(os.path.join(WY, nazwa + '.webp')) // 1024, 'KB', flush=True)
@zadanie
def telefony():
    for f, n, m in (('kulka', 7, 10), ('rolek', 5, 8), ('spokoj', 4, 6)): caly_telefon(f'ios.{f}.{n}', 'ios', f't_{f}'); caly_telefon(f'and.{f}.{m}', 'and', f't_{f}_pelna')
    caly_telefon('ob.kulka.7.krok', 'and', 't_obsluga')
@zadanie
def ramki():
    for t in ('ios', 'and'):
        i = Image.open(os.path.join(RAMKI, f'ramka_{t}.png')); i = i.resize((round(i.width * .625), 1500), Image.LANCZOS); i.save(os.path.join(WY, f'ramka_{t}.webp'), quality=90, method=6); print(t, i.size, os.path.getsize(os.path.join(WY, f'ramka_{t}.webp')) // 1024, 'KB')

if __name__ == '__main__':
    for n in sys.argv[3:] or ZADANIA: ZADANIA[n]()
