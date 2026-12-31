# Sceny. Osobno od narzędzi, żeby łatwo zmieniać kadr i światło.
GIPS = '#ebe7df'
def studio(kolor=GIPS, slonko=3.1, kier=(.62, .55, -.62), okn=True, cel=(0, 0, 6), swiatlo=.62):
    s = czysc(); swiat('#eef2f7', swiatlo); m = szum(mat(kolor, .85), 1.6, .1, .05); slonce(kier, slonko, 1.6)
    if okn: okno(kier, cel, 90, 46, 40, 3, 2, 3)
    return s, m

@scena
def d_hero(nazwa='d_hero', mob=False):
    s, g = studio(cel=(3, 4, 9)); tlo(g, 22, 10)
    b = szum(mat('#f1ece2', .85), 2.2, .12, .05)
    pudlo(13, 9, 5, b, -2.5, 6.5, 0, .14); pudlo(8.5, 5, 19, b, 10.6, 11, 0, .14); pudlo(12, 9.5, 2.4, b, 19.5, 4.5, 0, .14); walec(3.4, 9.5, b, 21, 9.4, 2.4, .14)
    xk = .6 if mob else -3; pudlo(7, 3, 17, b, xk, 10.4, 5, .14)
    k = telefon('and.kulka.7.png', 'and', 'jasny'); postaw(k, xk, 5.6, 5, 11, 7)
    p = telefon('ios.spokoj.4.png', 'ios', 'tytan'); postaw(p, 8.9, 5.1, 0, 12, -5)
    r = telefon('ios.rolek.5.noc.png', 'ios', 'grafit'); postaw(r, 17.4 if mob else 18.7, 2.6, 2.4, 14, -14)
    if mob: kamera((9.4, -54, 17), (9, 4, 10.4), 78); render(nazwa, 1240, 1160)
    else: kamera((-4, -70, 18), (-3.2, 4, 12), 48); render(nazwa, 2600, 1460)
@scena
def d_hero_m(): d_hero('d_hero_m', True)

@scena
def d_krok1():
    s, g = studio(cel=(0, 2, 6)); tlo(g, 26, 12); plakat('plakat.spokoj.png', -4.4, 6, 0, 12, 7, 'drewno')
    t = telefon('aparat.png', 'ios', 'tytan'); postaw(t, 6.6, -1.5, 0, 9, -16); kl = pudlo(4, 3, 9, szum(mat('#f1ece2', .85), 2.2, .12, .05), 7.8, 3.2, 0, .14, -16)
    kamera((3, -58, 19), (.6, 2, 10.2), 70); render('d_krok1', 1500, 1500)
@scena
def d_widok():
    """Obraz z aparatu: sam plakat"""
    s, g = studio(cel=(0, 2, 6)); tlo(g, 26, 12); p = plakat('plakat.spokoj.png', 0, 4, 0, 3, 7, 'drewno'); k = kamera((1.5, -34, 15), (0, 4, 11.2), 50)
    render('d_widok', 1179, 1680, 90); w, h = p['w'], p['wys']; o = []
    for X, Y in ((56, 724), (326, 724), (326, 994), (56, 994)): q = world_to_camera_view(bpy.context.scene, k, p.matrix_world @ Vector((X / 740 * w - w / 2, h / 2 - Y / 1050 * h, .063))); o.append([round(q.x, 4), round(1 - q.y, 4)])
    zapisz('widok', o)
@scena
def d_krok2():
    s, g = studio(okn=True, cel=(1, 1, 0)); tlo(g, 80, 12); pap = mat('#faf8f3', .8); pudlo(24, 32, .12, pap, 2, 1, 0, .02, 9); pudlo(19, 25, .1, mat('#e3ddcf', .8), -4, -2, .12, .02, -7)
    t = telefon('dodaj.spokoj.0.png', 'ios', 'tytan'); poloz(t, .4, .2, .23, 11); kamera((0, -9, 52), (0, .2, 0), 82); render('d_krok2', 1500, 1500)
@scena
def d_krok3():
    s, g = studio(cel=(1, 1, 3)); tlo(g, 60, 12); b = szum(mat('#f1ece2', .85), 2.2, .12, .05); pudlo(11, 19, 1.6, b, 6, 2.4, 0, .14, -8)
    t = telefon('ob.spokoj.4.png', 'and', 'grafit'); poloz(t, -5, -1.7, 0, 10); u = telefon('ios.spokoj.4.png', 'ios', 'tytan'); poloz(u, 6, 2.4, 1.6, -8); kamera((1, -34, 47), (.3, .3, 0), 72); render('d_krok3', 1500, 1500)
@scena
def d_kulka():
    s, g = studio('#dccdf0', cel=(0, 0, 0), swiatlo=.7); tlo(g, 90, 12); a = telefon('ios.kulka.7.png', 'ios', 'jasny'); poloz(a, -4.2, .6, 0, 17); b = telefon('and.kulka.7.png', 'and', 'grafit'); poloz(b, 5.4, -1.2, 0, 17)
    kamera((3, -22, 58), (.4, -.3, 0), 74); render('d_kulka', 2000, 1500)
@scena
def d_rolek():
    s = czysc(); swiat('#dfe4ee', 1.0); g = szum(mat('#535869', .75), 1.6, .12, .05); tlo(g, 24, 12); slonce((.62, .55, -.62), 5, 1.6); okno((.62, .55, -.62), (0, 2, 8), 90, 46, 40, 3, 2, 3)
    b = szum(mat('#6a7084', .75), 2.2, .12, .05); pudlo(11, 5, 11, b, 3.6, 12, 0, .14); pudlo(15, 10, 2.2, b, 4, 4.6, 0, .14); a = telefon('ios.rolek.5.noc.png', 'ios', 'grafit'); postaw(a, 3.2, 4.2, 2.2, 13, -6); plakat('plakat.rolek.png', -9.4, 9, 0, 12, 7, 'kamien', 21, '#6a7084')
    kamera((0, -60, 17), (-2.6, 4, 10.6), 74); render('d_rolek', 1500, 1700)
@scena
def d_spokoj():
    s, g = studio('#c9d5c7', cel=(0, 0, 3), swiatlo=.7); tlo(g, 60, 12); ka = szum(mat('#6d7f73', .6), 5, .2, .03, ('#5d7066', '#82958a'))
    pudlo(12, 21, 2, szum(mat('#dfe6dc', .85), 2.2, .12, .05), -1.4, 1.5, 0, .14, 12); a = telefon('and.spokoj.4.png', 'and', 'jasny'); poloz(a, -1.4, 1.6, 2, 12); z = 0
    for k, (rx, ry, rz) in enumerate(((3.3, 2.7, 1.45), (2.4, 2.0, 1.2), (1.6, 1.35, .95))): z = kamien(9.4 + (.15, -.1, .1)[k], 3 + (.0, .1, -.1)[k], z - (.12 if k else 0), rx, ry, rz, k + 2, ka)['gora']
    kamera((3, -40, 41), (2.4, 1.6, 0), 66); render('d_spokoj', 1700, 1700)
@scena
def d_komplet():
    s, g = studio(cel=(0, 0, 2)); tlo(g, 80, 12); pudlo(24, 32, .12, mat('#faf8f3', .8), 3, 3, 0, .02, -14); t = telefon('ios.spokoj.6.png', 'ios', 'tytan'); poloz(t, 0, 0, .12, -24)
    kamera((-12, -30, 34), (.6, .3, 0), 78, (0, 2.4, 1), 4); render('d_komplet', 2000, 1400)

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
