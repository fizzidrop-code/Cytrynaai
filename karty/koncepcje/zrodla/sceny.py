# Sceny. Osobno od narzędzi, żeby łatwo zmieniać kadr i światło.
GIPS = '#ebe7df'
def studio(kolor=GIPS, slonko=3.1, kier=(.62, .55, -.62), okn=True, cel=(0, 0, 6), swiatlo=.62):
    KIER[0] = kier; s = czysc(); swiat('#eef2f7', swiatlo); m = szum(mat(kolor, .85), 1.6, .1, .05); slonce(kier, slonko, 1.6)
    if okn: okno(kier, cel, 90, 46, 40, 3, 2, 3)
    return s, m

Z_GORY = (.6, -.52, -.64)  # w ujęciach z góry słońce pada z lewego górnego rogu
def gips(k='#f1ece2'): return szum(mat(k, .85), 2.2, .12, .05)
def maki_(x, y, z, ziarno, obrot, s=1, lezy=False):
    g = rolka(0, 0, 0, ziarno, obrot, lezy); g.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Scale(s, 4) @ g.matrix_world.copy(); return g

def cieplo(sila=.95): swiat('#f5f1ea', sila)
def kartka(plik, x, y, z=0, obrot=0, wys=13.2):
    """Plakat leżący płasko"""
    w = wys * 740 / 1050; g = bpy.data.objects.new('kartka', None); bpy.context.collection.objects.link(g)
    for o in (bryla('karton', w, wys, .06, [(0, 0), (0, .1)], mat('#f6f4ef', .7)), plaski('druk', w, wys, .06, .103, obraz(plik, polysk=False, papier=True))): o.parent = g
    g.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(R(obrot), 4, 'Z'); return g
def telefon_(n, typ, ramka): return telefon(n + '.png', typ, ramka)

@scena
def d_hero():
    """Przed każdym telefonem leży tyle przedmiotów, ile pieczątek ma jego karta: 4 kamienie, 7 kulek, 5 rolek"""
    s, g = studio(cel=(6, 4, 9), slonko=2.5); cieplo(); tlo(g, 24, 10); b = gips()
    pudlo(8.6, 7, 5.6, b, 2.3, 9, 0, .14); pudlo(8.2, 3, 23, b, 3.2, 14.6, 0, .14); pudlo(13, 10, 1.6, b, 9.3, 2.4, 0, .14); pudlo(9.4, 8, 4.2, b, 17.0, 8.4, 0, .14)
    a = telefon_('ios.spokoj.4', 'ios', 'tytan'); postaw(a, 2.2, 9.6, 5.6, 10, 9); k = telefon_('and.kulka.7', 'and', 'jasny'); postaw(k, 9.2, 3.6, 1.6, 10, 2); r = telefon_('ios.rolek.5.noc', 'ios', 'grafit'); postaw(r, 16.5, 8.4, 4.2, 11, -9)
    stos(-1.1, 2.9, 0, ((2.3, 1.9, .95), (1.75, 1.5, .8), (1.3, 1.1, .68), (.85, .75, .5)))
    perly([(4.5, .1, 1.6, .94), (6.2, -1.0, 1.6, .86), (7.9, -.2, 1.6, .9), (9.3, -1.5, 1.6, .8), (11.7, -.7, 1.6, .93), (13.4, .2, 1.6, .84), (14.3, -1.6, 1.6, .88)])
    for n, (x, y, z, o) in enumerate(((16.9, 1.3, 0, 8), (19.1, 1.5, 0, -6), (17.95, 1.4, 1.9, 14), (17.3, 5.0, 4.2, -12), (19.5, 5.2, 4.2, 9))): maki_(x, y, z, n, o, .63, True)
    kamera((-2, -70, 19), (1.9, 4, 10.7), 63.9, sy=-.003); render('d_hero', 2600, 1480)
@scena
def d_hero_m():
    """Ta sama scena ułożona w pionie: Kulka z przodu, dwa pozostałe telefony wyżej za nią. Osiem Rolek stoi z lewej, żeby przedni telefon nie zasłonił piątej pieczątki"""
    s, g = studio(cel=(2, 4, 9), slonko=2.5); cieplo(); tlo(g, 24, 10); b = gips()
    pudlo(14, 7, 6.6, b, -7.5, 9.4, 0, .14); pudlo(14, 7, 6.0, b, 7.5, 9.4, 0, .14); pudlo(26, 9, 1.2, b, 0, 2.4, 0, .14)
    r = telefon_('ios.rolek.5.noc', 'ios', 'grafit'); postaw(r, -4.35, 9.2, 6.6, 10, 5); a = telefon_('ios.spokoj.4', 'ios', 'tytan'); postaw(a, 4.35, 9.0, 6.0, 10, -5); k = telefon_('and.kulka.7', 'and', 'jasny'); postaw(k, 0, 3.4, 1.2, 9, 1)
    stos(6.45, 3.5, 1.2, ((1.5, 1.3, .7), (1.15, 1.0, .58), (.85, .75, .48), (.58, .52, .36)))
    perly([(-4.5, -.3, 1.2, .74), (-3.2, -1.1, 1.2, .68), (-1.8, -.4, 1.2, .72), (-.5, -1.3, 1.2, .64), (1.6, -.8, 1.2, .74), (3.0, -.2, 1.2, .68), (4.0, -1.2, 1.2, .7)])
    for n, (x, y, z, o) in enumerate(((-7.3, 3.3, 1.2, 8), (-5.6, 3.5, 1.2, -6), (-6.45, 3.4, 2.6, 14), (-7.5, 5.9, 6.6, -12), (-5.9, 6.1, 6.6, 9))): maki_(x, y, z, n, o, .46, True)
    kamera((-1, -66, 21), (.05, 4, 10.9), 107.4, sx=-.0055, sy=-.0113); render('d_hero_m', 1240, 1600)

@scena
def d_widok():
    """Obraz z aparatu: sam plakat"""
    s, g = studio(cel=(0, 2, 6), slonko=2.5); cieplo(); tlo(g, 26, 12); p = plakat('plakat.spokoj.png', 0, 4, 0, 3, 7, 'drewno'); k = kamera((1.5, -34, 15), (0, 4, 11.2), 50)
    render('d_widok', 1179, 1680, 90); w, h = p['w'], p['wys']; o = []
    for X, Y in ((56, 724), (326, 724), (326, 994), (56, 994)): q = world_to_camera_view(bpy.context.scene, k, p.matrix_world @ Vector((X / 740 * w - w / 2, h / 2 - Y / 1050 * h, .063))); o.append([round(q.x, 4), round(1 - q.y, 4)])
    zapisz('widok', o)
@scena
def d_krok1():
    s, g = studio(cel=(0, 2, 6), slonko=2.5); cieplo(); tlo(g, 26, 12); plakat('plakat.spokoj.png', -3.5, 7, 0, 8, 7, 'drewno', 18.4)
    t = telefon('aparat.png', 'ios', 'tytan'); postaw(t, 5.3, -3.4, 1.2, 8, -8); pudlo(14, 8, 1.2, gips(), 8.0, -2.95, 0, .14, -8); pudlo(3.6, 2.4, 9, gips(), 6.0, -.2, 1.2, .14, -8)
    kamera((1.6, -62, 17), (-.55, 2, 10.0), 95, sx=.0318); render('d_krok1', 1500, 1700)
@scena
def d_krok2(mob=False):
    """Ta sama strona na iPhonie i na Androidzie: każdy widzi przycisk swojego portfela"""
    s, g = studio(cel=(1, 1, 0), slonko=2.5, kier=Z_GORY); cieplo(); blat(g); pudlo(24, 24, .5, gips('#f6f2ea'), 2, -8.4, 0, .1, 5); q = 3 if mob else 5
    a = telefon_('dodaj.spokoj.0', 'ios', 'tytan'); poloz(a, -3.95, -1.0, .5, q); b = telefon_('dodaj.spokoj.0.and', 'and', 'grafit'); poloz(b, 4.05, -2.1, .5, q)
    if mob: kamera((.6, -14, 56), (.05, 0, 0), 119, sx=.004); render('d_krok2_m', 1300, 1140)
    else: kamera((.6, -14, 56), (.05, 0, 0), 115.4, sx=.0105, sy=.0104); render('d_krok2', 2130, 1700)
@scena
def d_krok2_m(): d_krok2(True)
@scena
def d_krok3(mob=False):
    """Telefon klienta z kodem i telefon pracownika z przyciskiem. Leżący kamień to pieczątka, która zaraz trafi na kartę"""
    s, g = studio(cel=(1, 1, 3), slonko=2.5, kier=Z_GORY); cieplo(); blat(g)
    if mob:
        pudlo(9.4, 16, 1.3, gips(), 4.6, -7.4, 0, .14, -3); u = telefon_('ios.spokoj.4', 'ios', 'tytan'); poloz(u, -2.8, .55, 0, 3); t = telefon_('ob.spokoj.4.krok', 'and', 'grafit'); poloz(t, 2.65, -6.6, 1.3, -3); otoczaki(((4.0, 4.6, 0, 1.5, 1.2, .75),), 1)
        kamera((.3, -14, 58), (0, .1, 0), 112.3, sx=.0084); render('d_krok3_m', 1300, 1700); return
    pudlo(11, 24, 1.4, gips(), -5.9, -1.5, 0, .14, 5); u = telefon_('ios.spokoj.4', 'ios', 'tytan'); poloz(u, -5.0, -1.5, 1.4, 5); t = telefon_('ob.spokoj.4.krok', 'and', 'grafit'); poloz(t, 4.3, -2.0, 0, -5); otoczaki(((10.4, .9, 0, 1.6, 1.3, .8),), 1)
    kamera((.8, -16, 58), (.9, .1, 0), 93.1, sx=.0209, sy=-.0127); render('d_krok3', 2200, 1400)
@scena
def d_krok3_m(): d_krok3(True)
OD_GORY = dict(okno_=(-10, 11, 17), jasno=.75)  # odbicie okna od strony słońca, jaśniejszy środek
def lila(cel=(0, 0, 0)):
    s, g = studio('#dccdf0', cel=cel, swiatlo=.78, slonko=2.7, kier=Z_GORY); blat(g); return s
@scena
def d_kulka():
    lila(); kartka('plakat.kulka.png', -7.9, -.1, 0, 5, 12.6); a = telefon_('ios.kulka.7', 'ios', 'jasny'); poloz(a, 1.1, -2.5, 0, 7); b = telefon_('and.kulka.7', 'and', 'grafit'); poloz(b, 9.0, -1.9, 0, 7)
    perly([(-1.7, 5.3, 0, .82), (-.1, 5.9, 0, .72), (1.5, 6.35, 0, .74), (3.5, 6.35, 0, .72), (5.0, 6.1, 0, .78), (-2.6, -5.9, 0, .8), (-2.9, -4.2, 0, .7)], **OD_GORY)
    kamera((.3, -12, 58), (.15, .1, 0), 76.3, sx=.011); render('d_kulka', 2600, 1430)
@scena
def d_kulka_m():
    """Siedem kulek na karcie i siedem przed plakatem"""
    lila((-4, -3.5, 0)); kartka('plakat.kulka.png', -3.35, 3.1, 0, 3, 8.8); a = telefon_('ios.kulka.7', 'ios', 'jasny'); poloz(a, 3.2, -2.9, 0, 3)
    perly([(-5.2, -3.2, 0, .86), (-3.45, -3.5, 0, .8), (-1.7, -3.1, 0, .88), (-4.4, -4.9, 0, .92), (-2.55, -5.1, 0, .84), (-5.3, -6.6, 0, .82), (-3.5, -6.7, 0, .88)], **OD_GORY)
    kamera((.2, -12, 58), (0, 0, 0), 120, sx=.0187); render('d_kulka_m', 1300, 1600)
@scena
def d_rolek(mob=False):
    s = czysc(); swiat('#dfe4ee', 1.0); g = szum(mat('#535869', .75), 1.6, .12, .05); tlo(g, 24, 12); slonce((.62, .55, -.62), 5, 1.6); okno((.62, .55, -.62), (-1, 3, 9) if mob else (-1, 4, 10), 90, 44, 36, 1, 1, 3); b = szum(mat('#6a7084', .75), 2.2, .12, .05)
    if mob:
        pudlo(9.5, 5, 6.3, b, -4.6, 2.6, 0, .14); plakat('plakat.rolek.png', -3.3, 2.9, 6.3, 5, 7, 'kamien', 8.9, '#6a7084', .45)
        pudlo(8.4, 12, .9, b, 3.5, -3.4, 0, .14); a = telefon_('ios.rolek.5.noc', 'ios', 'grafit'); postaw(a, 3.2, -1.2, .9, 10, -4); pudlo(3.4, 2, 9, b, 3.5, 2.6, .9, .14)
        for n, (x, z) in enumerate(((-5.2, 0), (-3.35, 0), (-1.5, 0), (-4.28, 1.59), (-2.43, 1.59))): maki_(x, -2.6 + .1 * (n % 2), z, n, (8, -6, 4, 12, -9)[n], .52, True)
        kamera((-.2, -62, 14), (.3, 0, 7.55), 125); render('d_rolek_m', 1300, 1600); return
    pudlo(10.6, 15, 1.4, b, 5.4, -8.1, 0, .14); a = telefon_('ios.rolek.5.noc', 'ios', 'grafit'); postaw(a, 4.7, -5.4, 1.4, 10, -5); pudlo(4, 2, 10, b, 5.2, -1.6, 1.4, .14); plakat('plakat.rolek.png', -4.2, 6.6, 0, 9, 7, 'kamien', 17.6, '#6a7084')
    for n, (x, y, z, o) in enumerate(((-5.4, -6.4, 0, 8), (-3.1, -6.2, 0, -6), (-4.3, -6.3, 1.95, 14), (.9, -7.6, 1.4, 5), (7.5, -8.6, 1.4, -10))): maki_(x, y, z, n, o, .64, True)
    kamera((0, -62, 16), (-.35, 0, 9.0), 93.1, sx=.02); render('d_rolek', 1700, 1900)
@scena
def d_rolek_m(): d_rolek(True)
@scena
def d_spokoj():
    s, g = studio('#c9d5c7', cel=(0, 0, 3), swiatlo=.8, slonko=2.7, kier=Z_GORY); blat(g); pudlo(8.8, 24, 1.2, szum(mat('#dfe6dc', .85), 2.2, .12, .05), -1.5, -1.5, 0, .14, 8); a = telefon_('and.spokoj.4', 'and', 'jasny'); poloz(a, -1.1, -2.0, 1.2, 8)
    otoczaki(((4.0, 4.7, 0, 1.45, 1.2, .8), (4.8, 1.6, 0, 1.6, 1.3, .85), (4.5, -1.7, 0, 1.3, 1.1, .75), (5.25, -4.7, 0, 1.5, 1.25, .8)))
    kamera((1.4, -18, 54), (.75, -.1, 1), 132); render('d_spokoj', 1500, 1700)
@scena
def d_komplet(mob=False):
    """Ta sama karta przed szóstą pieczątką i po niej"""
    s, g = studio(cel=(0, 0, 2), slonko=2.5, kier=Z_GORY); cieplo(); blat(g); pudlo(*((9.4, 16) if mob else (12, 26)), 1.4, gips(), 4.9 if mob else 5.4, -7.4 if mob else -2, 0, .14, 3 if mob else 8)
    if mob: a = telefon_('ios.spokoj.5', 'ios', 'grafit'); poloz(a, -2.75, .55, 0, 3); b = telefon_('ios.spokoj.6', 'ios', 'tytan'); poloz(b, 2.85, -6.3, 1.4, 3); kamera((-.3, -14, 58), (-.05, .1, 0), 108.8, sx=.0207, sy=-.015); render('d_komplet_m', 1300, 1700); return
    a = telefon_('ios.spokoj.5', 'ios', 'grafit'); poloz(a, -4.6, -2.6, 0, 8); b = telefon_('ios.spokoj.6', 'ios', 'tytan'); poloz(b, 4.7, -1.4, 1.4, 8)
    kamera((-1, -18, 55), (.2, .3, 0), 96); render('d_komplet', 2000, 1400)
@scena
def d_komplet_m(): d_komplet(True)
@scena
def d_zestaw(mob=False):
    """Wszystko, co dostaje firma: plakat, karta klienta i telefon pracownika"""
    s, g = studio(cel=(1, 5, 8), slonko=2.5); cieplo(); tlo(g, 24, 10); b = gips(); q = 1 if mob else 0
    plakat('plakat.kulka.png', -7.0 + 1.1 * q, 7.5, 0, 6, 7, 'drewno', 18.5 - 1.3 * q)
    pudlo(10 - 1.6 * q, 9, 1.3, b, 3.3 + .3 * q, -.4, 0, .14, 3); a = telefon_('ios.kulka.7', 'ios', 'tytan'); postaw(a, 3.0 + .4 * q, .6, 1.3, 9, 5); pudlo(4, 2.4, 10, b, 3.2 + .4 * q, 4.4, 1.3, .14, 3)
    pudlo(9.6 - 1.4 * q, 8 - 2.4 * q, 3.4, b, 12.2 - 1.2 * q, 3.6 + 1.2 * q, 0, .14, -5); t = telefon_('ob.kulka.7.krok', 'and', 'grafit'); postaw(t, 11.7 - 1.0 * q, 4.2, 3.4, 9, -7); pudlo(4, 2.4, 10, b, 12.0 - 1.0 * q, 7.9, 3.4, .14, -5)
    if mob: perly([(-7.3, -.5, 0, .84), (-5.6, .4, 0, .9), (-3.8, -.6, 0, .82), (-2.2, .2, 0, .88), (9.0, -2.4, 0, .9), (10.6, -1.5, 0, .8), (12.1, -2.6, 0, .88)]); kamera((0, -66, 18), (1.45, 3, 9.1), 85.5, sx=.01, sy=-.0096); render('d_zestaw_m', 1300, 1040); return
    perly([(-6.9, -1.4, 0, .88), (-5.2, -.6, 0, .92), (-3.4, -1.6, 0, .84), (9.7, -2.5, 0, .9), (11.3, -1.6, 0, .8), (12.8, -2.7, 0, .88), (14.5, -1.8, 0, .84)])
    kamera((0, -66, 18), (1.5, 3, 9.5), 70.8, sy=-.0102); render('d_zestaw', 2200, 1500)
@scena
def d_zestaw_m(): d_zestaw(True)
@scena
def d_telefon():
    """Telefon na wprost, bez tła: ekran podmienia strona"""
    czysc(); swiat('#ffffff', .7); lampa(-30, -40, 30, (0, 0, 0), 7000, 30, rozm2=40); lampa(34, -20, 10, (0, 0, 0), 5000, 14, rozm2=40); t = telefon_('ios.spokoj.4', 'ios', 'tytan'); t.matrix_world = Matrix.Rotation(R(90), 4, 'X'); kamera((0, -200, 0), (0, 0, 0), 410); render('d_telefon', 900, 1860, 110, True); zapisz('telefon', rogi(t))

# ---------------------------------------------------------------- E
def czyste(alfa=True):
    s = czysc(); swiat('#ffffff', .5); lampa(-30, -30, 40, (0, 0, 8), 9000, 26, rozm2=40); lampa(34, -10, 26, (0, 0, 8), 5200, 14, rozm2=40); lampa(0, 40, 40, (0, 0, 8), 5000, 40); return s
def zawies(o, x, y, z, obrot, pochyl=0, skret=0):
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(R(obrot), 4, 'Z') @ Matrix.Rotation(R(90 - pochyl), 4, 'X') @ Matrix.Rotation(R(skret), 4, 'Z')
DANE = os.path.join(OUT, 'rogi.json')
def zapisz(n, v): d = json.load(open(DANE)) if os.path.exists(DANE) else {}; d[n] = v; json.dump(d, open(DANE, 'w'))
@scena
def e_obsluga():
    czyste(); t = telefon('ob.kulka.6.png', 'and', 'grafit'); zawies(t, 0, 0, 0, 24, 4, -2); kamera((0, -62, 5), (0, 0, 0), 110); render('e_obsluga', 1100, 1500, 120, True); zapisz('obsluga', rogi(t))
@scena
def e_klient():
    czyste(); t = telefon('ios.kulka.6.png', 'ios', 'srebro'); zawies(t, 0, 0, 0, -24, 4, 2); kamera((0, -62, 5), (0, 0, 0), 110); render('e_klient', 1100, 1500, 120, True); zapisz('klient', rogi(t))
def para(id, n, noc=''):
    czyste(); a = telefon(f'ios.{id}.{n}{noc}.png', 'ios', 'tytan'); zawies(a, -2.7, 0, .6, 20, 6, 0); b = telefon(f'and.{id}.{n}.png', 'and', 'grafit'); zawies(b, 4.6, 5.5, -.4, 20, 6, 0); kamera((0, -66, 9), (.9, 2, 0), 122); render(f'e_{id}', 1500, 1500, 110, True)
@scena
def e_kulka(): para('kulka', 7)
@scena
def e_rolek(): para('rolek', 5, '.noc')
@scena
def e_spokoj(): para('spokoj', 4)
@scena
def e_droga():
    """Cztery telefony w rzędzie: karta zapełnia się od 1 do 10"""
    s = czysc(); swiat('#cfd8e6', .3); tlo(mat('#22252b', .42), 200, 12); lampa(-20, 40, 46, (0, 0, 0), 16000, 60, rozm2=20); lampa(-40, -30, 40, (0, 0, 0), 7000, 30)
    for k, n in enumerate((1, 3, 6, 10)): t = telefon(f'ios.kulka.{n}.png', 'ios', 'grafit' if k < 3 else 'jasny'); poloz(t, -14 + k * 9.4, 0, 0 if k < 3 else 1.6, 0); 
    pudlo(10, 18, 1.6, mat('#7A3FC0', .5), 14.2, 0, 0, .3)
    kamera((-17, -52, 44), (.9, -.2, 0), 53); render('e_droga', 2600, 1300)
@scena
def e_plakat():
    s = czysc(); swiat('#f1f3f6', .95); tlo(mat('#e6e8eb', .5), 40, 20); lampa(-34, -20, 44, (0, 0, 8), 21000, 24, rozm2=30); lampa(30, 10, 30, (0, 0, 8), 4000, 20)
    plakat('plakat.kulka.png', -3, 4, 0, 14, 8, 'metal'); t = telefon('dodaj.kulka.0.png', 'ios', 'grafit'); poloz(t, 11, -4, 0, -24); kamera((9, -58, 25), (2.2, 1, 9.8), 60); render('e_plakat', 1700, 1500)

# ---------------------------------------------------------------- F: ostre słońce, przedmioty, mocne kolory tła
def slonce_f(kier=(-.75, .5, -.62), sila=4.2, niebo=.42): slonce(kier, sila, .55, '#fff6e9'); swiat('#dbe7f5', niebo)
@scena
def f_hero(nazwa='f_hero', mob=False):
    czysc(); slonce_f(); m = szum(mat('#a9c3d8', .8), 1.4, .08, .04); tlo(m, 34, 3); b = szum(mat('#c2d5e4', .8), 2, .1, .04); pudlo(17, 12, 3.2, b, 1.2, 6, 0, .1)
    pudlo(6, 4, 13, b, -.8, 11, 3.2, .1); t = telefon('ios.kulka.7.png', 'ios', 'jasny'); postaw(t, -1.2, 4.7, 3.2, 12, 9); herbata(7, 4.4, 3.2, .9)
    if mob: kamera((-8, -52, 19), (2, 4, 9.6), 62); render(nazwa, 1200, 1300)
    else: kamera((-9, -54, 19), (1.6, 4, 10.6), 60); render(nazwa, 1700, 2000)
@scena
def f_rolek():
    czysc(); slonce_f((.6, .55, -.62), 4.4, .4); tlo(szum(mat('#6b4636', .8), 1.4, .1, .04), 200, 3); ta = szum(mat('#20222b', .35), 5, .1, .03); talerz(7.2, 3, 0, 8.4, ta)
    for k, (x, y) in enumerate(((4.2, 5.8), (8.6, 6.6), (5.6, 1.4), (10.2, 2.4))): rolka(x, y, .37, k, k * 40)
    rolka(8.6, -1.2, .37, 9, 60, True); t = telefon('ios.rolek.5.noc.png', 'ios', 'grafit'); poloz(t, -7.2, .4, 0, 13); paleczki(4.4, -8.6, 0, 12, mat('#8f2a2e', .3))
    kamera((1.8, -20, 60), (2.4, -.2, 0), 62); render('f_rolek', 2100, 1500)
@scena
def f_spokoj():
    czysc(); slonce_f((-.7, .55, -.5), 4.2, .5); m = szum(mat('#d3dbd2', .85), 1.6, .1, .05); tlo(m, 60, 3); ka = szum(mat('#66766c', .6), 5, .2, .03, ('#56685e', '#7f9287')); jas = szum(mat('#b9b6aa', .65), 5, .2, .03, ('#a7a498', '#cfccc1'))
    kamien(-.6, 6, 0, 7.6, 5.4, 2.1, 5, jas); t = telefon('ios.spokoj.4.png', 'ios', 'tytan'); t.matrix_world = Matrix.Translation((-1.4, 1.6, 3.75)) @ Matrix.Rotation(R(14), 4, 'Z') @ Matrix.Rotation(R(27), 4, 'X') @ Matrix.Translation((0, 0, 0)); z = 0
    for k, (rx, ry, rz) in enumerate(((3.2, 2.6, 1.1), (2.4, 2.0, .95), (1.7, 1.45, .75), (1.05, .95, .5))): z = kamien(9.4 + (.15, -.15, .1, 0)[k], 6 + (0, .1, -.1, 0)[k], z - (.12 if k else 0), rx, ry, rz, k + 2, ka)['gora']
    kamera((-4, -44, 34), (2.4, 2.8, 2.6), 60); render('f_spokoj', 1900, 1700)
@scena
def f_plakat():
    czysc(); slonce_f((-.8, .5, -.5), 4.2, .5); tl = tlo(szum(mat('#e9e6df', .85), 1.2, .08, .04), 20, 2); tl.location.z = -40; pudlo(120, 26, 4, szum(mat('#6b4636', .75), 1.4, .1, .04), 0, 2, -4, .2); plakat('plakat.rolek.png', -2.4, 2, 0, -12, 7, 'drewno', 21, ('#c39a6b', '#dcb98d'))
    t = telefon('ob.rolek.5.png', 'and', 'grafit'); poloz(t, 12.6, -5, 0, -28); kamera((9, -58, 24), (3.8, 1, 9.2), 54); render('f_plakat', 2100, 1500)
@scena
def f_komplet():
    czysc(); slonce_f((-.72, .5, -.56), 4.4, .5); m = szum(mat('#7a5241', .8), 1.4, .08, .04); tlo(m, 26, 3); b = szum(mat('#8a6150', .8), 2, .1, .04); pudlo(15, 9, 2.4, b, .6, 4.6, 0, .1); pudlo(7, 4, 10, b, -1.6, 9.4, 2.4, .1)
    t = telefon('ios.rolek.8.png', 'ios', 'srebro'); postaw(t, -1.8, 3.4, 2.4, 13, 12); rolka(5.6, 2.6, 2.4, 3, 20); rolka(4.6, 6.2, 2.4, 5, 70); kamera((-6, -50, 18), (.9, 4, 9), 60); render('f_komplet', 1700, 1500)
@scena
def f_reka():
    """Telefon klienta i telefon pracownika nad ladą"""
    czysc(); slonce_f((-.7, .45, -.6), 4.2, .5); tlo(szum(mat('#a9c3d8', .8), 1.4, .08, .04), 200, 3); a = telefon('ios.kulka.6.png', 'ios', 'jasny'); poloz(a, -4.6, 1.4, 0, 8); b = telefon('ob.kulka.6.png', 'and', 'grafit'); poloz(b, 5.4, -1.2, 0, -14); kamera((0, -28, 50), (.3, .1, 0), 74); render('f_reka', 1700, 1500)
@scena
def f_hero_m(): f_hero('f_hero_m', True)
@scena
def f_kulka():
    """Fizyczna karta: taca z dziesięcioma wgłębieniami, siedem kulek"""
    czysc(); slonce_f((-.68, .5, -.62), 4.4, .5); tlo(szum(mat('#a9c3d8', .8), 1.4, .08, .04), 200, 3); m = szum(mat('#d9c9ef', .7), 2, .08, .03); ta = pudlo(23.4, 10.4, 2.6, m, 0, 0, 0, .12); kul = mat('#7A3FC0', .14, 0, Specular_IOR_Level=.6)
    rnd = random.Random(2)
    for k in range(10):
        x, y = -8.8 + (k % 5) * 4.4, 2.3 - (k // 5) * 4.6
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.75); d = siatka('dół', bm, m); d.location = (x, y, 3.1); d.hide_render = True
        q = ta.modifiers.new('d', 'BOOLEAN'); q.object = d; q.operation = 'DIFFERENCE'; q.solver = 'EXACT'
        if k < 7: bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=1.6); o = siatka('kulka', bm, kul, True, 180); o.location = (x, y, 2.98)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(ta.evaluated_get(bpy.context.evaluated_depsgraph_get())); ta.modifiers.clear(); ta.data = me
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=R(28)); ta.location.x, ta.location.y = 5.2, -5.2; ta.rotation_euler.z = R(-9); bpy.context.view_layer.update()
    for o in list(bpy.data.objects):
        if o.name.startswith(('kulka', 'dół')): p = Vector(o.location); o.location = ta.matrix_world @ (p - Vector((0, 0, 1.3)))
    t = telefon('ios.kulka.7.png', 'ios', 'jasny'); poloz(t, -8.6, 5.4, 0, 14); kamera((0, -24, 56), (2.6, .2, 0), 58); render('f_kulka', 1700, 1500)
@scena
def e_dodaj():
    czyste(); t = telefon('dodaj.kulka.0.png', 'ios', 'grafit'); zawies(t, 0, 0, 0, -20, 6, 2); kamera((0, -62, 8), (0, 0, 0), 110); render('e_dodaj', 1100, 1500, 110, True)
@scena
def f_dodaj():
    czysc(); slonce_f((-.7, .5, -.55), 4.4, .5); m = szum(mat('#e7e2d8', .85), 1.4, .08, .04); tlo(m, 24, 3); pudlo(9, 6, 3.4, drewno('#c39a6b', '#dcb98d'), 0, 4.2, 0, .14, -8); pudlo(5, 3, 14, szum(mat('#f0ece4', .85), 2, .1, .04), .6, 8.6, 0, .1)
    t = telefon('dodaj.rolek.0.png', 'ios', 'srebro'); postaw(t, -.2, 3.0, 3.4, 12, -12); kamera((8, -48, 19), (0, 4, 10.4), 74); render('f_dodaj', 1200, 1500)
@scena
def e_droga_m():
    """Te same cztery karty na wąski ekran, 2 na 2"""
    czysc(); swiat('#cfd8e6', .3); tlo(mat('#22252b', .42), 200, 12); lampa(-20, 40, 46, (0, 0, 0), 16000, 60, rozm2=20); lampa(-40, -30, 40, (0, 0, 0), 8000, 30)
    for k, n in enumerate((1, 3, 6, 10)): poloz(telefon(f'ios.kulka.{n}.png', 'ios', 'grafit' if k < 3 else 'jasny'), -4.9 + (k % 2) * 10.4, 8.8 - (k // 2) * 18, 0 if k < 3 else 1.6, 0)
    pudlo(10, 18, 1.6, mat('#7A3FC0', .5), 5.7, -9.2, 0, .3); kamera((-8.4, -56, 58), (1.7, -1.4, 0), 82); render('e_droga_m', 1200, 1450)
