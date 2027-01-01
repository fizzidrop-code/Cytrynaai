"""Rendery telefonów, plakatów i scenek dla koncepcji E i F oraz ramki telefonów i plakat dla D (Blender Cycles, moduł bpy).
Użycie: python rendery.py <folder tekstur> <folder wyjściowy> <skala 0..1> scena [scena...]"""
import bpy, bmesh, math, random, sys, os, json, time
from mathutils import Matrix, Vector, noise
from bpy_extras.object_utils import world_to_camera_view

TEX, OUT, SKALA = sys.argv[1], sys.argv[2], float(sys.argv[3])
R = math.radians

def srgb(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (a,)

def czysc():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .035
    c.max_bounces = 10; c.transmission_bounces = 10; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.blur_glossy = .6
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    return s

def swiat(kolor, sila):
    n = bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value = srgb(kolor); n.inputs[1].default_value = sila

def mat(kolor='#ffffff', rough=.5, metal=0, **k):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(kolor); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m

def szum(m, skala=8, sila=.12, dist=.02, kolor=None):
    """Delikatna faktura: nierówność powierzchni i opcjonalnie plamki koloru."""
    t = m.node_tree; b = t.nodes['Principled BSDF']; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = skala; n.inputs['Detail'].default_value = 8
    co = t.nodes.new('ShaderNodeTexCoord'); t.links.new(co.outputs['Object'], n.inputs['Vector'])
    bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = sila; bu.inputs['Distance'].default_value = dist
    t.links.new(n.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    if kolor:
        r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .7
        r.color_ramp.elements[0].color = srgb(kolor[0]); r.color_ramp.elements[1].color = srgb(kolor[1]); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color'])
    return m

def drewno(a, b_, skala=1):
    m = mat(a, .5); t = m.node_tree; b = t.nodes['Principled BSDF']; co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (.35 * skala, 5 * skala, 5 * skala); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 10; n.inputs['Distortion'].default_value = .6
    r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = srgb(a); r.color_ramp.elements[1].color = srgb(b_)
    t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color'])
    return m

def obraz(plik, sila=1, polysk=True, papier=False):
    m = mat('#000000', .06 if polysk else .5); t = m.node_tree; b = t.nodes['Principled BSDF']
    i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(plik if os.path.isabs(plik) else os.path.join(TEX, plik)); i.interpolation = 'Cubic'
    if papier: t.links.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Specular IOR Level'].default_value = .25
    else:
        t.links.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = sila; b.inputs['Specular IOR Level'].default_value = .35
    return m

def siatka(nazwa, bm, m, gladko=True, kat=35):
    me = bpy.data.meshes.new(nazwa); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nazwa, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if gladko:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=R(kat))
    return o

def obrys(w, h, r, ile=22, e=2.35):
    p = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for k in range(ile + 1):
            t = k / ile * math.pi / 2; c, s = max(math.cos(t), 0) ** (2 / e), max(math.sin(t), 0) ** (2 / e)
            if a0 % 2: c, s = s, c
            p.append((sx * (w / 2 - r + r * c), sy * (h / 2 - r + r * s)))
    return p

def bryla(nazwa, w, h, r, prof, m, gora=True, dol=True):
    """prof: lista (wcięcie, z) od dołu do góry"""
    bm = bmesh.new(); pier = []
    for ins, z in prof: pier.append([bm.verts.new((x, y, z)) for x, y in obrys(w - 2 * ins, h - 2 * ins, max(r - ins, .02))])
    n = len(pier[0])
    for a, b in zip(pier, pier[1:]):
        for i in range(n):
            try: bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
            except ValueError: pass
    if gora: bm.faces.new(pier[-1])
    if dol: bm.faces.new(pier[0][::-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return siatka(nazwa, bm, m)

def luk(r, z0, z1, n=6):
    """Zaokrąglona krawędź boczna: od spodu do wierzchu"""
    d = [(r - r * math.sin(t), z0 + r - r * math.cos(t)) for t in (k / n * math.pi / 2 for k in range(n + 1))]
    return d + [(i, z0 + z1 - z) for i, z in d[::-1]]

def plaski(nazwa, w, h, r, z, m):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in obrys(w, h, r)])
    for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    return siatka(nazwa, bm, m, False)

RAMKI = {'stal': ('#6b6d72', .3), 'tytan': ('#8d8880', .3), 'grafit': ('#2b2c2f', .3), 'srebro': ('#c9cbce', .22), 'jasny': ('#d8d3ca', .26), 'roz': ('#b99a8f', .28)}

# szerokość i wysokość ekranu, czarna ramka wokół ekranu, grubość, promień rogu
WYM = {'ios': (6.62, 6.62 * 852 / 393, .245, .8, 1.28), 'and': (6.6, 6.6 * 917 / 412, .27, .84, 1.12), 'tablet': (22.6, 22.6 * 600 / 860, .86, .62, 1.62), 'pion': (22.6 * 600 / 860, 22.6, .86, .62, 1.62)}
def telefon(ekran, typ='ios', ramka='tytan', sila=1):
    """Telefon albo tablet w cm. Środek w punkcie 0, ekran patrzy w +z."""
    ios = typ == 'ios'; sw, sh, b, t, r = WYM[typ]; w, h = sw + 2 * b, sh + 2 * b
    k, ro = RAMKI[ramka]; metal = mat(k, ro, 1); grupa = bpy.data.objects.new('telefon', None); bpy.context.collection.objects.link(grupa)
    cz = [bryla('korpus', w, h, r, luk(.17, -t / 2, t / 2), metal)]
    # czarna szyba z minimalnie zaokrągloną krawędzią
    szklo = mat('#050506', .05, 0, Specular_IOR_Level=.5)
    cz.append(bryla('szyba', w - .15, h - .15, r - .075, [(0, t / 2 - .05), (0, t / 2 + .012), (.012, t / 2 + .022), (.035, t / 2 + .026)], szklo))
    cz.append(plaski('ekran', sw, sh, r - b + .02, t / 2 + .0275, obraz(ekran, sila)))
    tyl = mat(k, .45, .1); cz.append(bryla('tył', w - .2, h - .2, r - .1, [(.05, -t / 2 - .02), (0, -t / 2 + .02)], tyl))
    # przyciski i paski anten
    def guzik(x, y, dl):
        g = bryla('guzik', .26, dl, .12, luk(.05, 0, .09, 3), metal); g.matrix_local = Matrix.Translation((x - math.copysign(.035, x), y, 0)) @ Matrix.Rotation(math.copysign(R(90), x), 4, 'Y'); return g
    if typ in ('tablet', 'pion'): pass
    elif ios: cz += [guzik(w / 2, 2.6, 1.7), guzik(-w / 2, 3.1, 1.0), guzik(-w / 2, 1.6, 1.0), guzik(-w / 2, 4.55, .55)]
    else: cz += [guzik(w / 2, 3.6, .95), guzik(w / 2, 1.3, 2.0)]
    ant = mat(k, .6)
    for sx in (1, -1) if typ in ('ios', 'and') else ():
        for y in (h / 2 - 1.75, -h / 2 + 1.75):
            bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); a = siatka('antena', bm, ant, False); a.scale = (.02, .055, t - .3); a.location = (sx * (w / 2 - .0085), y, 0); cz.append(a)
    for o in cz: o.parent = grupa
    grupa['w'], grupa['h'], grupa['t'], grupa['sw'], grupa['sh'], grupa['r'] = w, h, t, sw, sh, r
    return grupa

def postaw(o, x, y, z=0, odchyl=12, obrot=0):
    h, t = o['h'], o['t']
    o.matrix_world = Matrix.Translation((x, y, z + t / 2 * math.sin(R(odchyl)))) @ Matrix.Rotation(R(obrot), 4, 'Z') @ Matrix.Rotation(R(90 - odchyl), 4, 'X') @ Matrix.Translation((0, h / 2, 0))
def poloz(o, x, y, z=0, obrot=0, pochyl=0):
    o.matrix_world = Matrix.Translation((x, y, z + o['t'] / 2 + .03)) @ Matrix.Rotation(R(obrot), 4, 'Z') @ Matrix.Rotation(R(pochyl), 4, 'X')

def pudlo(w, d, h, m, x=0, y=0, z=0, r=.12, obrot=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); o = siatka('pudło', bm, m, True, 40); o.scale = (w, d, h); bpy.context.view_layer.update()
    o.data.transform(Matrix.Diagonal((w, d, h, 1))); o.scale = (1, 1, 1); o.location = (x, y, z + h / 2); o.rotation_euler = (0, 0, R(obrot))
    b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 4; b.harden_normals = False; return o

def walec(r, h, m, x=0, y=0, z=0, faza=.12, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=128, radius1=r, radius2=r2 or r, depth=h); o = siatka('walec', bm, m); o.location = (x, y, z + h / 2)
    if faza: b = o.modifiers.new('b', 'BEVEL'); b.width = faza; b.segments = 4; b.limit_method = 'ANGLE'
    return o

def tlo(m, y_sciana=30, r=14, szer=400, przod=-120, wys=160):
    """Podłoga płynnie przechodząca w ścianę"""
    bm = bmesh.new(); prof = [(przod, 0)] + [(y_sciana - r + r * math.sin(t), r - r * math.cos(t)) for t in (k / 24 * math.pi / 2 for k in range(25))] + [(y_sciana, wys)]
    a = [bm.verts.new((-szer / 2, y, z)) for y, z in prof]; b = [bm.verts.new((szer / 2, y, z)) for y, z in prof]
    for i in range(len(prof) - 1): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    return siatka('tło', bm, m, True, 60)

def plakat(plik, x, y, z=0, obrot=0, odchyl=6, podstawa='drewno', wys=21, kolor=None, st=1):
    w = wys * 740 / 1050; g = bpy.data.objects.new('plakat', None); bpy.context.collection.objects.link(g)
    pap = mat('#f6f4ef', .7); k = bryla('karton', w, wys, .06, [(0, -.06), (0, .06)], pap); f = plaski('druk', w, wys, .06, .063, obraz(plik, polysk=False, papier=True)); cz = [k, f]
    if podstawa == 'akryl':
        szk = mat('#ffffff', .02, 0, Transmission_Weight=1, IOR=1.49)
        cz += [bryla('akryl', w + .9, wys + .9, .3, luk(.05, .1, .28, 3), szk)]
    for o in cz: o.parent = g
    c, s = math.cos(R(odchyl)), math.sin(R(odchyl)); wn = 1.0
    if podstawa == 'akryl':
        b = pudlo(w + 3, 7, .7, szk, 0, 0, 0, .1)
    else:
        b = pudlo(w * .62 if podstawa not in ('kamien', 'metal') else w * .8, 4.6 * st, 2.3 * st, drewno(*(kolor or ('#a9835a', '#c9a87c'))) if podstawa == 'drewno' else mat(kolor or '#8d9299', .3, 1) if podstawa == 'metal' else szum(mat(kolor or '#e9e4da', .8), 3, .25), 0, 0, 0, .14)
    b.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(R(obrot), 4, 'Z') @ Matrix.Translation((0, 0, b.location.z))
    g['w'], g['wys'] = w, wys
    g.matrix_world = Matrix.Translation((x, y, z + (.75 if podstawa == 'akryl' else 1.5 * st))) @ Matrix.Rotation(R(obrot), 4, 'Z') @ Matrix.Rotation(R(90 - odchyl), 4, 'X') @ Matrix.Translation((0, wys / 2, 0))
    return g

def lampa(x, y, z, cel, moc, rozm, kolor='#ffffff', rozm2=None, widoczna=True):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = moc; l.color = srgb(kolor)[:3]; l.shape = 'RECTANGLE'; l.size = rozm; l.size_y = rozm2 or rozm
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(cel) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = widoczna; o.visible_camera = False; return o
def slonce(kier, sila, kat, kolor='#fff9f1'):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = sila; l.angle = R(kat); l.color = srgb(kolor)[:3]; o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.rotation_euler = Vector(kier).to_track_quat('-Z', 'Y').to_euler(); return o

def kamera(poz, cel, ogn, ostrosc=None, f=None, sx=0, sy=0, przechyl=0):
    c = bpy.data.cameras.new('k'); c.lens = ogn; c.shift_x, c.shift_y = sx, sy; o = bpy.data.objects.new('k', c); bpy.context.collection.objects.link(o); o.location = poz; c.clip_end = 2000
    o.rotation_euler = ((Vector(cel) - Vector(poz)).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(R(przechyl), 3, 'Z')).to_euler()
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = (Vector(ostrosc or cel) - Vector(poz)).length
    bpy.context.scene.camera = o; return o

def krawedzie(nazwa):
    """Zapisuje, gdzie na zdjęciu widać czarną krawędź szyby telefonów. obrazy.py usuwa z niej białe punkty, czyli odbicia słońca, które wyglądają jak pyłek"""
    bpy.context.view_layer.update(); s = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); W, H = s.render.resolution_x, s.render.resolution_y; oko = s.camera.matrix_world.translation; linie = []; skala = 0
    def widac(tel, p):
        o, k = oko.copy(), (p - oko).normalized()
        for _ in range(8):
            jest, m, _n, _i, ob, _m = s.ray_cast(dg, o, k)
            if not jest: return True
            if ob.original.visible_camera: return ob.original.parent == tel
            o = m + k * .002
        return False
    na = lambda p: (lambda q: (q.x * W, (1 - q.y) * H))(world_to_camera_view(s, s.camera, p))
    for tel in [o for o in s.objects if 'sw' in o]:
        m, d = tel.matrix_world, .15 + .09; q = obrys(tel['w'] - d, tel['h'] - d, tel['r'] - d / 2); z = tel['t'] / 2 + .024; ciag = []
        skala = max(skala, math.dist(na(m @ Vector((-1, 0, z))), na(m @ Vector((1, 0, z)))) / 2)
        for (x0, y0), (x1, y1) in zip(q, q[1:] + q[:1]):
            n = max(1, int(math.dist((x0, y0), (x1, y1)) / .06))
            for i in range(n):
                p = m @ Vector((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, z)); x, y = na(p)
                if -5 < x < W + 5 and -5 < y < H + 5 and widac(tel, p): ciag.append((round(x, 1), round(y, 1)))
                elif ciag: linie.append(ciag); ciag = []
        if ciag: linie.append(ciag)
    json.dump({'szer': round(.09 * skala, 2), 'linie': [l for l in linie if len(l) > 1]}, open(os.path.join(OUT, nazwa + '.json'), 'w'))

def render(nazwa, w, h, probki=110, alfa=False, wycinek=None):
    """wycinek: (x0, y0, x1, y1) w pikselach pełnego kadru, gdy potrzebny jest tylko fragment zdjęcia"""
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = int(w * SKALA), int(h * SKALA); s.render.resolution_percentage = 100
    s.render.use_border = s.render.use_crop_to_border = bool(wycinek)
    if wycinek: x0, y0, x1, y1 = wycinek; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0 / w, x1 / w, 1 - y1 / h, 1 - y0 / h
    elif not alfa: krawedzie(nazwa)
    s.cycles.samples = int(probki * .42); s.render.film_transparent = alfa; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if alfa else 'RGB'
    s.render.filepath = os.path.join(OUT, nazwa + '.png'); t = time.time(); bpy.ops.render.render(write_still=True); print(f'== {nazwa} {time.time() - t:.0f}s', flush=True)

def rogi(tel):
    """Rogi ekranu w ułamkach obrazu: lewy górny, prawy górny, prawy dolny, lewy dolny"""
    bpy.context.view_layer.update(); s = bpy.context.scene; a, b, z = tel['sw'] / 2, tel['sh'] / 2, tel['t'] / 2 + .0275; o = []
    for x, y in ((-a, b), (a, b), (a, -b), (-a, -b)):
        p = world_to_camera_view(s, s.camera, tel.matrix_world @ Vector((x, y, z))); o.append([round(p.x, 5), round(1 - p.y, 5)])
    return o

# ---------------------------------------------------------------- rekwizyty
def kamien(x, y, z, rx, ry, rz, ziarno, m):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1); off = Vector((ziarno * 7.3, ziarno * 1.9, 3))
    for v in bm.verts:
        n = v.co.normalized(); q = 1 + .16 * noise.noise(n * .9 + off) + .05 * noise.noise(n * 2.1 + off); zz = math.copysign(abs(n.z) ** .8, n.z); v.co = Vector((n.x * q * rx, n.y * q * ry, zz * q * rz))
    lo = min(v.co.z for v in bm.verts); o = siatka('kamień', bm, m, True, 180); o.location = (x, y, z - lo); o['gora'] = z - lo + max(v.co.z for v in o.data.vertices); return o

def herbata(x, y, z=0, s=1.0):
    """Szklanka bubble tea: szkło, napój, perły, słomka"""
    szk = mat('#ffffff', .0, 0, Transmission_Weight=1, IOR=1.45); H, r0, r1, g = 13.5, 2.9, 3.9, .16; bm = bmesh.new()
    rr = lambda h: r0 + (r1 - r0) * h / H
    prof = [(0, .02), (rr(0) - .25, 0), (rr(.25), .3), (rr(H), H), (rr(H) - g / 2, H + .07), (rr(H) - g, H), (rr(.9) - g, .95), (0, .85)]
    seg = 128; pier = [[bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in (k / seg * 2 * math.pi for k in range(seg))] for r, h in prof[1:-1]]
    for a, b in zip(pier, pier[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(pier[0][::-1]); bm.faces.new(pier[-1]); cz = [siatka('szkło', bm, szk, True, 50)]
    # napój z łagodnym przejściem od karmelu do mleka
    nap = mat('#cfa27c', .35, 0, Subsurface_Weight=.5, Emission_Strength=.0); t = nap.node_tree; b = t.nodes['Principled BSDF']; co = t.nodes.new('ShaderNodeTexCoord'); se = t.nodes.new('ShaderNodeSeparateXYZ'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .35; n.inputs['Detail'].default_value = 3; n.inputs['Distortion'].default_value = 1.2
    ad = t.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 6; mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 5; mr.inputs['From Max'].default_value = 15; ra = t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].color = srgb('#c08a5c'); ra.color_ramp.elements[1].color = srgb('#fbefe0'); e = ra.color_ramp.elements.new(.5); e.color = srgb('#e6bd95')
    t.links.new(co.outputs['Object'], n.inputs['Vector']); t.links.new(co.outputs['Object'], se.inputs[0]); t.links.new(n.outputs[0], ad.inputs[0]); t.links.new(se.outputs['Z'], ad.inputs[2]); t.links.new(ad.outputs[0], mr.inputs['Value']); t.links.new(mr.outputs[0], ra.inputs[0]); t.links.new(ra.outputs[0], b.inputs['Base Color']); t.links.new(ra.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .3
    bm = bmesh.new(); L = 11.4; pier = [[bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in (k / seg * 2 * math.pi for k in range(seg))] for r, h in [(rr(1) - g - .02, 1), (rr(L) - g - .02, L)]]
    for i in range(seg): bm.faces.new((pier[0][i], pier[0][(i + 1) % seg], pier[1][(i + 1) % seg], pier[1][i]))
    bm.faces.new(pier[0][::-1]); bm.faces.new(pier[1]); cz.append(siatka('napój', bm, nap))
    per = mat('#1c0f0c', .12, 0, Specular_IOR_Level=.6); rnd = random.Random(4)
    for rzad in range(3):
        for k in range(14):
            if rzad == 2 and rnd.random() < .45: continue
            a = (k + rzad * .5 + rnd.uniform(-.15, .15)) / 14 * 2 * math.pi; h = 1.6 + rzad * 1.04 + rnd.uniform(-.12, .16); r = rr(h) - g - .5
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=.58); p = siatka('perła', bm, per, True, 180); p.location = (r * math.cos(a), r * math.sin(a), h); cz.append(p)
    sl = bpy.data.meshes.new('słomka'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=48, radius1=.55, radius2=.55, depth=19); o = siatka('słomka', bm, mat('#7A3FC0', .3)); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .07; o.matrix_world = Matrix.Translation((.9, .3, 11.2)) @ Matrix.Rotation(R(12), 4, 'Y'); cz.append(o)
    lod = mat('#ffffff', .03, 0, Transmission_Weight=1, IOR=1.31)
    for k, (a, q) in enumerate(((.4, 1.5), (2.4, 1.6), (4.3, 1.5))): cz.append(pudlo(1.7, 1.7, 1.7, lod, q * math.cos(a) - .3, q * math.sin(a), L - .95, .25, 30 * k)); cz[-1].rotation_euler = (R(12 * k), R(15 - 9 * k), R(33 * k))
    g_ = bpy.data.objects.new('herbata', None); bpy.context.collection.objects.link(g_)
    for o in cz: o.parent = g_
    g_.location = (x, y, z); g_.scale = (s, s, s); return g_

def losos_mat():
    m = mat('#ee7a52', .3, 0, Subsurface_Weight=.35, Subsurface_Scale=.2); t = m.node_tree; b = t.nodes['Principled BSDF']; co = t.nodes.new('ShaderNodeTexCoord'); w = t.nodes.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 1.15; w.inputs['Distortion'].default_value = 2.2; w.inputs['Detail'].default_value = 2; w.inputs['Detail Scale'].default_value = .8
    r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .5; r.color_ramp.elements[1].position = .97; r.color_ramp.elements[0].color = srgb('#ea6d45'); r.color_ramp.elements[1].color = srgb('#fbd0b6'); t.links.new(co.outputs['Object'], w.inputs['Vector']); t.links.new(w.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color']); return m
def rolka(x, y, z=0, ziarno=0, obrot=0, lezy=False):
    """Maki: nori, ziarna ryżu ściśnięte w środku, łosoś, awokado i ogórek"""
    rnd = random.Random(ziarno + 11); g = bpy.data.objects.new('maki', None); bpy.context.collection.objects.link(g); rn = 1.75; H = 2.3
    nori = szum(mat('#141a13', .5), 9, .55, .05); cz = [walec(rn, H, nori, faza=.07)]
    ryz = mat('#fbf2e0', .34, 0, Subsurface_Weight=.25, Subsurface_Scale=.1); cz.append(walec(rn - .1, .1, ryz, z=H - .05, faza=0))
    ga = bmesh.new(); bmesh.ops.create_icosphere(ga, subdivisions=3, radius=1)
    for v in ga.verts: v.co.y *= 1 - .22 * v.co.x ** 2; v.co.z *= 1 - .22 * v.co.x ** 2
    me = bpy.data.meshes.new('ziarno'); ga.to_mesh(me); ga.free(); me.materials.append(ryz)
    for p in me.polygons: p.use_smooth = True
    for k in range(520):
        a, d = rnd.random() * 6.283, math.sqrt(rnd.uniform(.16, 1)) * (rn - .33); o = bpy.data.objects.new('z', me); bpy.context.collection.objects.link(o); o.location = (d * math.cos(a), d * math.sin(a), H + .015 + rnd.uniform(0, .075)); q = rnd.uniform(.88, 1.1); o.scale = (.225 * q, .098 * q, .094 * q); o.rotation_euler = (rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), rnd.random() * 6.28); cz.append(o)
    awo = szum(mat('#a8c566', .32, 0, Subsurface_Weight=.25, Subsurface_Scale=.15), 1.4, .1, .02, ('#8fb350', '#cfdc8c')); og = szum(mat('#e6efc4', .25, 0, Subsurface_Weight=.3, Subsurface_Scale=.2), 2.4, .08, .02, ('#d9e7ae', '#f0f5da')); sk = mat('#4f7a35', .35)
    dr = lambda q: rnd.uniform(-q, q)
    for w, d, m, px, py, ob in ((1.24, 1.02, losos_mat(), -.42, .26, 12 + dr(8)), (.8, 1.0, awo, .64, .32, -6 + dr(8)), (1.24, .52, og, .12, -.58, 4 + dr(6)), (1.2, .12, sk, .14, -.88, 4)): cz.append(pudlo(w, d, .5, m, px + dr(.04), py + dr(.04), H - .24 + dr(.03), .05 if m is sk else .2, ob))
    for o in cz: o.parent = g
    g.location = (x, y, z); g.rotation_euler = (0, 0, R(obrot))
    if lezy: g.matrix_world = Matrix.Translation((x, y, z + rn)) @ Matrix.Rotation(R(obrot), 4, 'Z') @ Matrix.Rotation(R(90), 4, 'X') @ Matrix.Rotation(R(ziarno * 47), 4, 'Z') @ Matrix.Translation((0, 0, -H / 2))
    return g

def paleczki(x, y, z, obrot, m):
    for d, o in ((0, 0), (1.0, 3)):
        w = walec(.36, 23, m, faza=.05, r2=.2); w.matrix_world = Matrix.Translation((x + d, y, z + .37)) @ Matrix.Rotation(R(obrot + o), 4, 'Z') @ Matrix.Rotation(R(90.4), 4, 'Y')

def talerz(x, y, z, r, m):
    seg = 160; bm = bmesh.new(); prof = [(0, .35), (r * .62, .35), (r * .9, .75), (r, 1.15), (r + .06, 1.2), (r + .04, 1.08), (r * .9, .5), (r * .6, 0), (0, 0)]
    pier = [[bm.verts.new((q * math.cos(a), q * math.sin(a), h)) for a in (k / seg * 2 * math.pi for k in range(seg))] for q, h in prof[1:-1]]
    for a, b in zip(pier, pier[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(pier[0][::-1]); bm.faces.new(pier[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = siatka('talerz', bm, m, True, 60); o.location = (x, y, z); return o

SCENY = {}
def scena(f): SCENY[f.__name__] = f; return f
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sceny.py'), encoding='utf-8').read())
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[4:]: SCENY[n]()
