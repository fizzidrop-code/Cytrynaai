// Film 2: FOUR MODES. ONE AI. 120 BPM, takt = 2 s: cięcia w 4, 10, 16, 22 i 26 sekundzie wypadają na mocnych uderzeniach.
import { THREE, V, W, H, E, FRUIT, info, clamp, lerp, seg, inOut, rng, curve, stage, studio, fruit, slice, resetSlice, ripen, panel, slab, cutout, loadImage, texture, liveSky, liveTimer, liveChat, flatSlice } from "./kit.js";
import { run } from "./player.js";
import chatWeb from "./img/light-chat-web.webp";
import chatCode from "./img/light-chat-code.webp";
import chatArt from "./img/light-chat-art.webp";
import chatChat from "./img/light-chat-chat.webp";
import strona from "./img/strona.webp";
import program from "./img/program.webp";

const B = 0.5, INK = "#1e2a21";
const BG = { start: "#fdfefb", web: "#f08c1a", code: "#a6d45a", art: "#c4404d", chat: "#f7c613", end: "#fdfefb" };

async function build() {
  const k = stage({ tone: THREE.NeutralToneMapping, exposure: 1, shadows: true });
  const { c } = k;
  const img = Object.fromEntries(await Promise.all(Object.entries({ chatWeb, chatCode, chatArt, chatChat, strona, program }).map(async ([n, u]) => [n, await loadImage(u)])));
  const env = studio(k.renderer, [
    [[0, 9, 2], [12, 8], "#ffffff", 3.2],
    [[-8, 2, 5], [4, 8], "#ffffff", 2.4],
    [[8, 3, 2], [3, 8], "#fff4dd", 2],
  ], "#8a8a86");
  // Jedna scena: kolorowe tło, miękki cień na niewidocznej podłodze
  function scene(floor = -3.2, wall = null, dark = 0.16) {
    const s = new THREE.Scene();
    s.environment = env;
    s.environmentIntensity = 0.95;
    const fill = new THREE.DirectionalLight("#fff", 1);
    fill.position.set(2, 1, 12);
    s.add(fill);
    const sun = new THREE.DirectionalLight("#fff", 1.9);
    sun.position.set(-4, 9, 13);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 50 });
    sun.shadow.radius = 9;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    s.add(sun);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: dark }));
    f.receiveShadow = true;
    if (wall === null) { f.rotation.x = -Math.PI / 2; f.position.y = floor; } else f.position.z = wall;
    s.add(f);
    s.userData.floor = f;
    return s;
  }
  const order = ["web", "code", "art", "chat"];

  // 0–4 s
  const S1 = scene(-3.4);
  const logo1 = slice("chat");
  S1.add(logo1);
  const balls = order.map((m) => { const f = fruit(m); S1.add(f); return f; });

  // 4–10 s: strona z klocków
  const S2 = scene(null, -1.6, 0.15);
  const page = new THREE.Group();
  S2.add(page);
  const ps = info.strona, pt = texture(img.strona), size = ps.size;
  const cream = slab(12.8, size[1] / 100, { color: "#ffe08a", metalness: 0, roughness: 0.6, radius: 0.18 });
  const blank = new THREE.Mesh(new THREE.PlaneGeometry(12.7, size[1] / 100 - 0.1), new THREE.MeshBasicMaterial({ color: "#ffe08a", toneMapped: false }));
  page.add(cream, blank);
  const pad = ([x, y, w, h], a) => [Math.max(0, x - a), Math.max(0, y - a), Math.min(w + 2 * a, 1280 - Math.max(0, x - a)), Math.min(h + 2 * a, size[1] - Math.max(0, y - a))];
  const blocks = [
    [ps.header, 0, [0, 5, 3]], [pad(ps.h1, 10), 0.25, [-9, 1, 4]], [pad(ps.p, 6), 0.5, [8, 2, 3]], [pad(ps.button, 6), 0.75, [6, -4, 5]], [[ps.cup[0], ps.cup[1], ps.cup[2], ps.cup[3] - 3], 1, [0, -9, 4]], [ps.info, 1.5, [0, -8, 2]],
  ].map(([r, at, from]) => {
    const g = new THREE.Group(), solid = r === ps.info, front = solid ? panel(pt, r, { size, radius: 10 }) : cutout(img.strona, r, size);
    const home = front.userData.home.clone();
    front.position.set(0, 0, 0.002);
    const [w, h] = front.userData.size;
    const body = slab(w - 0.08, h - 0.08, { color: "#1c2350", metalness: 0, roughness: 0.6, radius: 0.08, depth: 0.12 });
    g.add(front);
    if (solid) g.add(body);
    page.add(g);
    return { g, home, at, from, body, solid, h };
  });
  const app2 = new THREE.Group();
  app2.add(slab(12.8, 8, { color: "#e9ecdf", metalness: 0 }), panel(texture(img.chatWeb)));
  S2.add(app2);
  const orange = [slice("web"), fruit("web"), slice("web")];
  S2.add(...orange);

  // 10–16 s: linie kodu układają się w program
  const S3 = scene(null, -2.2, 0.14);
  const board = new THREE.Group();
  S3.add(board);
  const fr = info["chat-code"].figure, ct = texture(img.chatCode);
  const X0 = fr[0], Y0 = fr[1] + 42, LINE = 23.1, COUNT = 19, BW = fr[2], BH = 42 + COUNT * LINE + 10;
  const bodyC = slab((BW / 100) * 1.6, (BH / 100) * 1.6, { color: "#f5f7ee", metalness: 0, roughness: 0.5, radius: 0.2, depth: 0.22 });
  board.add(bodyC);
  const rc = rng(77);
  const lines = Array.from({ length: COUNT + 1 }, (_, i) => {
    const r = i === 0 ? [X0 + 2, fr[1] + 2, BW - 4, 38] : [X0 + 6, Y0 + (i - 1) * LINE, BW - 12, LINE];
    const m = cutout(img.chatCode, r, [1280, 800], 62.5);
    m.userData.home.set((r[0] + r[2] / 2 - X0 - BW / 2) / 62.5, (fr[1] + BH / 2 - r[1] - r[3] / 2) / 62.5, 0.02);
    board.add(m);
    return { m, turn: i * 0.42, far: 7 + rc() * 2 };
  });
  const timer = liveTimer(img.program, [149, 34, 502, 541]);
  const face = panel(timer.tex, [0, 0, 502, 541], { size: [502, 541], radius: 13, unit: 69 });
  face.position.set(0, 0, -0.31);
  face.rotation.y = Math.PI;
  board.add(face);
  const app3 = new THREE.Group();
  app3.add(slab(12.8, 8, { color: "#e9ecdf", metalness: 0 }), panel(ct));
  S3.add(app3);
  const limes = [fruit("code"), slice("code"), slice("code")];
  S3.add(...limes);

  // 16–22 s: płynna rzeźba; jedna gładka powierzchnia, która zmienia kształt na każdym takcie
  const S4 = scene(null, -9, 0.16);
  const COLS = 220, ROWS = 140;
  const skin = new THREE.SphereGeometry(1, COLS, ROWS), dirs = skin.attributes.position.clone();
  skin.setAttribute("color", new THREE.BufferAttribute(new Float32Array(dirs.count * 3), 3));
  const form = new THREE.Mesh(skin, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.35, iridescenceIOR: 1.35, side: THREE.DoubleSide }));
  form.castShadow = form.receiveShadow = true;
  form.frustumCulled = false;
  const art = new THREE.Group();
  art.add(form);
  S4.add(art);
  const ramp = ["#a81f3a", "#e8434f", "#ff7d6b", "#ffb27a", "#ffd84d"].map((x) => new THREE.Color(x));
  // r(kierunek, kąt, czas): kropla, kwiat z dziewięciu płatków, wir, korona
  const forms = [
    (x, y, z, a, t) => 2.05 + 0.3 * Math.sin(2.1 * x + t * 2.2) * Math.cos(2.4 * y - t * 1.7) + 0.24 * Math.sin(3.1 * z + 2 * x + t * 2.6),
    (x, y, z, a, t) => { const s = 1 - y * y, w = 0.5 + 0.5 * Math.cos(9 * (a + y * 0.7 + t * 0.35)); return 1.25 + 1.55 * s * (0.35 + 0.65 * w ** 1.4) + 0.12 * Math.sin(t * 5 + y * 6); },
    (x, y, z, a, t) => 2.15 + 0.4 * Math.sin(6 * a + 7.5 * y + t * 2.4) * (1 - y ** 4) + 0.18 * Math.sin(12 * a - 9 * y - t * 3) * (1 - y * y),
    (x, y, z, a, t) => { const p = Math.max(0, Math.sin(5 * a + 1.4 * Math.sin(t)) * Math.sin(4.2 * Math.acos(y) + t * 1.2)); return 1.75 + 1.7 * p ** 2.6 * (1 - y ** 6); },
  ];
  const cA = new THREE.Color();
  function sculpt(n, mix, t, birth) {
    const p = skin.attributes.position, col = skin.attributes.color, prev = forms[Math.max(0, n - 1)], next = forms[n];
    for (let i = 0; i < p.count; i++) {
      const x = dirs.getX(i), y = dirs.getY(i), z = dirs.getZ(i), a = Math.atan2(z, x);
      // Zmiana przechodzi falą z góry na dół
      const e = n ? E.soft(clamp(mix * 1.7 - (0.5 - y * 0.5) * 0.7)) : 1;
      const r = lerp(prev(x, y, z, a, t), next(x, y, z, a, t), e) + (n ? Math.sin(e * Math.PI) * 0.35 : 0);
      p.setXYZ(i, x * r * birth, y * r * birth, z * r * birth);
      const h = clamp((r - 1.3) / 1.7) * 3.999, k0 = Math.floor(h);
      cA.copy(ramp[k0]).lerp(ramp[k0 + 1], h - k0);
      col.setXYZ(i, cA.r, cA.g, cA.b);
    }
    p.needsUpdate = col.needsUpdate = true;
    skin.computeVertexNormals();
    // Zszycie pierwszej i ostatniej kolumny, żeby nie było widać szwu
    const nr = skin.attributes.normal, u = V(0, 0, 0), w = V(0, 0, 0);
    for (let y = 0; y <= ROWS; y++) {
      const a = y * (COLS + 1), b = a + COLS;
      u.fromBufferAttribute(nr, a).add(w.fromBufferAttribute(nr, b)).normalize();
      nr.setXYZ(a, u.x, u.y, u.z);
      nr.setXYZ(b, u.x, u.y, u.z);
    }
  }
  // Perły na pięciu przechylonych orbitach
  const PEARLS = 200, pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1 }), PEARLS);
  for (let i = 0; i < PEARLS; i++) pearls.setColorAt(i, new THREE.Color(["#ffd84d", "#ffe9df", "#ff9f7a"][i % 3]));
  pearls.castShadow = true;
  pearls.frustumCulled = false;
  art.add(pearls);
  const skyT = liveSky(720, 1050);
  const app4 = new THREE.Group(), f4 = info["chat-art"].frame;
  const live4 = panel(skyT.tex, [0, 0, f4[2], f4[3]], { size: [f4[2], f4[3]] });
  live4.position.set((f4[0] + f4[2] / 2 - 640) / 100, (400 - f4[1] - f4[3] / 2) / 100, 0.01);
  app4.add(slab(12.8, 8, { color: "#e9ecdf", metalness: 0 }), panel(texture(img.chatArt)), live4);
  S4.add(app4);
  const dummy = new THREE.Object3D();

  // 22–26 s: rozmowa
  const S5 = scene(null, -1.8, 0.13);
  const cs = info["chat-chat"], talk = liveChat(img.chatChat, "chat", "light");
  const ask = new THREE.Group();
  const bub = panel(talk.tex, cs.bubble, { radius: 18, unit: 56 });
  bub.position.set(0, 0, 0.005);
  ask.add(slab(...bub.userData.size.map((v) => v - 0.05), { radius: 0.3, color: "#eff2e5", metalness: 0, depth: 0.16 }), bub);
  const tr = [cs.text[0] - 34, cs.text[1] - 26, cs.text[2] + 62, cs.text[3] + 40];
  const card = new THREE.Group();
  const words = panel(talk.tex, tr, { radius: 22, unit: 72 });
  words.position.set(0, 0, 0.005);
  card.add(slab(...words.userData.size.map((v) => v - 0.05), { radius: 0.28, color: "#fdfefb", metalness: 0, depth: 0.2 }), words);
  const think = slice("chat", { glow: 0.2 });
  S5.add(ask, card, think);

  // 26–30 s: zderzenie i logo
  const S6 = scene(-3.4, null, 0.14);
  const four = order.map((m) => { const f = fruit(m); S6.add(f); return f; });
  const logo6 = slice("chat");
  S6.add(logo6);
  const DR = 160, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1 }), DR);
  drops.castShadow = true;
  drops.frustumCulled = false;
  const rd = rng(12), drop = Array.from({ length: DR }, (_, i) => {
    drops.setColorAt(i, new THREE.Color(["#ff9f2e", "#8cc04a", "#f0605f", "#ffc91f"][i % 4]));
    const a = rd() * 6.283, v = 4 + rd() * 11;
    return [Math.cos(a) * v, Math.sin(a) * v * 0.75 + 2.5, (rd() - 0.25) * 9, 0.05 + rd() * 0.16];
  });
  S6.add(drops);

  const place = (o, x, y, z, s, rx = 0, ry = 0, rz = 0) => {
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.setScalar(Math.max(0.0001, s));
  };
  // Wielki napis trybu; rysowany przed 3D, więc obiekty przechodzą przed nim
  const title = (str, x, y, size, t, a, b, color, align = "left") => k.text(str, x, y, { size, weight: 700, color, align, p: t - a + 0.17, q: seg(t, b - 0.35, b, E.lin), stagger: 0.032, dur: 0.6, spacing: -0.045, punch: true });

  function intro(t) {
    k.fill(BG.start);
    k.text("Yuzu", W / 2, 1010, { size: 560, weight: 700, color: INK, p: t + 0.35, stagger: 0.09, dur: 0.6, spacing: -0.055, punch: true, q: seg(t, 3.4, 3.9, E.lin) });
    const a = seg(t, -0.25, 0.7, E.back);
    place(logo1, 0, 1.15, 0, 1.55 * a, 0.1, 0.35 * Math.sin(t * 1.6), -0.2 + t * 0.5);
    ripen(logo1, t * 1.6, 0.05, 0.4);
    const zoom = seg(t, 3.3, 4, E.in);
    balls.forEach((b, i) => {
      const q = E.back(clamp((t - 0.35 - i * B) / 0.8));
      const an = i * (Math.PI / 2) + t * 1.15 + 1.35 * E.io(clamp((t - 2.4) / 1.4)) * 2, r = 4.6;
      const x = Math.cos(an) * r, z = Math.sin(an) * 2.6, y = 0.9 + Math.sin(an) * -0.9;
      const hero = i === 0 ? zoom : 0;
      place(b, lerp(x, 0, hero), lerp(y, 0.6, hero), lerp(z, 11.2, hero), 0.78 * q, t * 1.4 + i, t * 0.9, 0.4);
    });
    k.look(0, 0.9, 12.6 - 0.2 * t, 0, 0.35, 0);
    k.draw(S1);
  }

  function webs(t) {
    const q = t - 4;
    k.fill(BG.web);
    title("Strony", 96, 930, 250, q, 0.05, 5.8, "#fff6dc");
    const inApp = seg(q, 3.45, 4.15, E.io), out = seg(q, 5.4, 6, E.in);
    const s = seg(q, -0.1, 0.55, E.back);
    const ry = curve(q, [[0, -0.42], [2.9, -0.26], [3.5, -0.12], [6, 0.05]])[0], rx = curve(q, [[0, -0.14], [3, -0.06], [3.6, 0], [6, 0]])[0];
    // Gotowa strona zmniejsza się i ląduje w panelu Wynik prawdziwej aplikacji
    const f = info["chat-web"].frame, scale = lerp(0.56, f[2] / 1280, inApp);
    page.visible = inApp < 1;
    page.position.set(lerp(3.35, 4, inApp), lerp(0.2 + (1 - s) * 9, 0.6, inApp), lerp(0, 0.4, inApp));
    page.rotation.set(rx, ry, (1 - s) * 0.35);
    page.scale.setScalar(scale * (1 - 0.3 * inApp));
    for (const { g, home, at, from, body, solid, h } of blocks) {
      const p = clamp((q - at + 0.3) / 0.62), e = E.back(p);
      g.visible = p > 0;
      g.position.set(home.x + from[0] * (1 - e), home.y + from[1] * (1 - e), 0.04 + from[2] * (1 - e) + (1 - seg(q, 2, 2.6, E.io)) * 0.35);
      g.rotation.set((1 - e) * 1.4, (1 - e) * -1.2, (1 - e) * 0.5);
      if (solid) {
        // Panel menu rozkłada się jak skrzydełko, więc nie przecina kartki
        const a = (1 - e) * 1.4;
        g.rotation.set(a, 0, 0);
        g.position.z += Math.abs(Math.sin(a)) * h * 0.5;
      }
      body.visible = q < 2.55;
    }
    app2.visible = inApp > 0.02;
    place(app2, 3.35, 0.1 + (1 - E.back(clamp((q - 3.6) / 0.8))) * -11, -0.35, 0.62, 0, -0.26 + 0.08 * (q - 4), 0.02);
    page.visible = q < 3.95;
    place(orange[0], -5.15 + q * 0.2, 1.7, 0.4, 1.55 * seg(q, 0.05, 0.7, E.back), 0.15, 0.35, -q * 1.1);
    place(orange[1], -2.75 + 0.06 * q, 0.55 + 0.2 * Math.sin(q * 2), 1.4, 0.72 * seg(q, 0.3, 0.95, E.back), q, q * 0.7, 0.4);
    place(orange[2], 7.2, -3.3, 2.2, 0.9 * seg(q, 0.55, 1.2, E.back), -0.5, -0.5, q * 0.9);
    const hit = seg(q, 3, 3.5, E.out);
    k.look(lerp(-0.6, 0.1, q / 6), 0, 14.2 - hit * 1 + out * -1, 0.1, 0, 0, 0.02 * (1 - hit));
    k.draw(S2);
  }

  function code(t) {
    const q = t - 10;
    k.fill(BG.code);
    title("Programy", W - 96, 930, 220, q, 0.05, 5.8, "#1f4420", "right");
    const flip = seg(q, 2.85, 3.5, E.io), shrink = seg(q, 4.4, 5, E.io);
    lines.forEach(({ m, turn, far }, i) => {
      // Linie nadlatują po wspólnej spirali i miękko siadają na swoim miejscu
      const at = i * 0.11 - 0.6, p = clamp((q - at) / 0.95), e = E.io(p), a = turn + (1 - e) * 3.4, d = Math.sin((1 - e) * Math.PI * 0.5) * far;
      m.visible = p > 0 && flip < 0.42;
      m.position.copy(m.userData.home);
      m.position.x += Math.cos(a) * d * 1.1 + 5 * (1 - e);
      m.position.y += Math.sin(a) * d * 0.55;
      m.position.z += Math.sin((1 - e) * Math.PI) * 2.6;
      m.rotation.set(0, (1 - e) * -1.3, Math.sin(a) * (1 - e) * 0.35);
      m.scale.setScalar(lerp(0.55, 1, e));
      m.material.opacity = clamp(p * 4);
    });
    timer.update(q - 3);
    const pop = seg(q, -0.1, 0.5, E.back), kick = Math.exp(-Math.max(0, q - 3.5) * 7) * (q > 3.5 ? 1 : 0);
    board.position.set(lerp(-3.8, -4.5, shrink), lerp(0.1 - (1 - pop) * 9, 0.2, shrink), 0.8 + Math.sin(flip * Math.PI) * 2.2);
    board.rotation.set(0.06, 0.45 - flip * (Math.PI + 0.25) - 0.2 * shrink, 0);
    board.scale.setScalar((1 + 0.05 * kick) * lerp(0.7, 0.62, shrink));
    const slide = seg(q, 4.35, 5.1, E.back);
    app3.visible = slide > 0;
    place(app3, 3.1 + (1 - slide) * 14, 1.05, -1.2, 0.62, 0, -0.26, 0);
    place(limes[0], 2.6, 1.35 + 0.2 * Math.sin(q * 2.2), 0.8, 1.6 * seg(q, 0.05, 0.7, E.back) * (1 - seg(q, 4.2, 4.5, E.in)), q * 0.8, q * 1.1, 0.3);
    place(limes[1], 5.7, 0.9, 1.2, 1.05 * seg(q, 0.4, 1, E.back) * (1 - seg(q, 4.2, 4.5, E.in)), 0.2, -0.5, Math.floor(q * 4) * (Math.PI / 4.5) + E.back((q * 4) % 1) * (Math.PI / 4.5));
    place(limes[2], 0.2, -1.1, 1.8, 0.5 * seg(q, 0.7, 1.3, E.back), 0.3, 0.5, -q * 1.4);
    k.look(lerp(0.8, -0.3, q / 6), 0.2, 14 - 0.12 * q, 0, 0, 0);
    k.draw(S3);
  }

  function arts(t) {
    const q = t - 16;
    k.fill(BG.art);
    k.light(W * 0.5, H * 0.45, 900, "#ff9a8c", 0.55, "lighter");
    title("Grafika", 96, 290, 235, q, 0.05, 5.8, "#ffd9d2");
    title("i animacja", W - 96, 965, 235, q, 0.2, 5.8, "#ffd9d2", "right");
    const seat = seg(q, 4.55, 5.2, E.io);
    const step = clamp(q / 1.5, 0, 3.0001), n = Math.min(3, Math.floor(step)), local = q - n * 1.5;
    const birth = seg(q, -0.25, 0.75, E.back), beat = 1 + 0.05 * Math.exp(-(q % 0.5) * 9);
    sculpt(n, seg(local, 0, 0.8, E.lin), q, birth * beat);
    for (let i = 0; i < PEARLS; i++) {
      const o = i % 5, j = Math.floor(i / 5), a = (j / 40) * 6.283 + q * (0.9 + o * 0.16) * (o % 2 ? -1 : 1), R = 3.35 + o * 0.24;
      dummy.position.set(Math.cos(a) * R, Math.sin(a * 2 + q) * 0.18, Math.sin(a) * R).applyAxisAngle(V(1, 0, 0), 0.5 + o * 0.62).applyAxisAngle(V(0, 0, 1), o * 0.9 + q * 0.12);
      const open = E.back(clamp((q - 0.25 - (j / 40) * 0.8) / 0.7));
      dummy.scale.setScalar((0.028 + 0.075 * (0.5 + 0.5 * Math.sin(a * 2 + q * 3)) ** 3) * open + 0.0001);
      dummy.updateMatrix();
      pearls.setMatrixAt(i, dummy.matrix);
    }
    pearls.instanceMatrix.needsUpdate = true;
    const f = live4.position;
    art.position.set(lerp(0, 0.4 + f.x * 0.9, seat), lerp(0.1, f.y * 0.9 + 0.1, seat), lerp(0, 1, seat));
    art.scale.setScalar(lerp(1, 0.5, seat));
    art.rotation.set(0.25 * Math.sin(q * 0.9), curve(q, [[0, -0.5], [1.5, 0.3], [3, 0.9], [4.5, 0.2], [6, -0.25]])[0], 0);
    app4.visible = q > 4.4;
    skyT.update(q);
    place(app4, 0.4, 0.05 - (1 - seg(q, 4.5, 5.25, E.back)) * 12, -1.5, 0.9, 0, -0.12, 0);
    k.look(0, 0, curve(q, [[0, 11.5], [1.5, 13.4], [3, 12.2], [4.5, 13.6], [6, 13]])[0], 0, 0, 0, 0.05 * Math.sin(q));
    k.draw(S4, 0.12);
  }

  function talks(t) {
    const q = t - 22;
    k.fill(BG.chat);
    title("Rozmowa", 96, 296, 240, q, 0.05, 3.9, "#6b5200");
    const p1 = seg(q, 0.15, 0.75, E.back), up1 = seg(q, 0.95, 1.5, E.io), p2 = seg(q, 1.05, 1.7, E.back);
    place(ask, lerp(2.2, 3.7, up1), lerp(-0.6, 1.12, up1) - (1 - p1) * 2, 0.8, p1 * lerp(1.12, 0.86, up1), 0, -0.12, (1 - p1) * -0.3);
    ask.visible = p1 > 0;
    place(think, lerp(-4.6, -5.1, up1), lerp(-1.5, -1.2, up1), 1, lerp(1.7, 1.45, up1) * seg(q, 0.4, 1, E.back), 0.1, 0.4, -0.2 + q * 0.4);
    ripen(think, q * 1.3, 0.02, 0.75);
    talk.update(clamp((q - 1.3) / 2));
    card.visible = p2 > 0;
    place(card, 2.05, -1.62 - (1 - p2) * 6, 0.3, 0.82 * lerp(0.8, 1, p2), 0, 0.1, (1 - p2) * 0.2);
    k.look(lerp(-0.5, 0.4, q / 4), 0, 14 - q * 0.12, 0, 0, 0);
    k.draw(S5);
  }

  function finale(t) {
    const q = t - 26, hit = 1;
    k.fill(BG.end);
    const p = seg(q, 0, hit, E.in), done = q >= hit, u = q - hit;
    four.forEach((f, i) => {
      const a = i * (Math.PI / 2) + 0.785 + p * 3.2, r = 7.2 * (1 - p) + 0.35;
      f.visible = !done;
      place(f, Math.cos(a) * r, 0.2 + 1.35 * p + Math.sin(a) * r * 0.55, Math.sin(a) * 1.2 * (1 - p), 1.15 * (1 - p * 0.25) * seg(q, -0.2, 0.3, E.back), q * 5, q * 4 + i, 0);
    });
    logo6.visible = drops.visible = done;
    S6.userData.floor.visible = u < 0.9;
    S6.userData.floor.material.opacity = 0.14 * (1 - seg(u, 0.3, 0.9, E.soft));
    if (done) {
      const s = E.back(clamp(u / 0.9));
      place(logo6, 0, 1.95, 0, 1.32 * lerp(0.4, 1, s), 0.08, 0.28 * Math.sin(u * 1.5), -0.2 + (1 - s) * 3);
      ripen(logo6, u, 0.04, 0.4);
      drop.forEach(([x, y, z, s0], i) => {
        const d = (1 - Math.exp(-u * 2.6)) / 2.6;
        dummy.position.set(x * d, 1.6 + y * d - 3.4 * u * u, z * d);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s0 * (1 - seg(u, 0.3, 0.95, E.soft)) + 0.0001);
        dummy.updateMatrix();
        drops.setMatrixAt(i, dummy.matrix);
      });
      drops.instanceMatrix.needsUpdate = true;
    }
    k.look(0, 0, 13 - 0.15 * q, 0, 0, 0);
    k.draw(S6);
    k.text("CZTERY TRYBY.", W / 2, 630, { size: 82, weight: 600, color: INK, p: u - 0.45, stagger: 0.018, dur: 0.55, spacing: -0.02 });
    k.text("NIEOGRANICZONE MOŻLIWOŚCI.", W / 2, 728, { size: 82, weight: 600, color: INK, p: u - 0.8, stagger: 0.012, dur: 0.55, spacing: -0.02 });
    k.text("YUZU AI", W / 2, 950, { size: 210, weight: 700, color: INK, p: u - 1.25, stagger: 0.045, dur: 0.6, spacing: -0.045, punch: true });
  }

  // Przejście: plasterek następnego trybu rośnie, aż jego kolor wypełni kadr
  const CUTS = [[10, "code"], [16, "art"], [22, "chat"], [26, "end"]];
  function wipe(t) {
    for (const [at, mode] of CUTS) {
      const p = clamp((t - at + 0.42) / 0.42);
      if (p <= 0 || p >= 1) continue;
      const m = mode === "end" ? "chat" : mode;
      flatSlice(c, W / 2, H / 2, 1750 * E.in(clamp(p * 1.15)), m, p * 2.2);
      c.fillStyle = BG[mode];
      c.beginPath();
      c.arc(W / 2, H / 2, 1250 * E.in(clamp((p - 0.3) / 0.7)), 0, 7);
      c.fill();
    }
  }

  return {
    out: k.out,
    poster: 29.4,
    draw(t) {
      if (t < 4) intro(t);
      else if (t < 10) webs(t);
      else if (t < 16) code(t);
      else if (t < 22) arts(t);
      else if (t < 26) talks(t);
      else finale(t);
      wipe(t);
      k.grain(t, 0.035);
    },
  };
}

function score(s) {
  s.echoTime(B * 0.75);
  // e-moll, house: Em9 Cmaj7 G D
  const chords = [[52, 59, 62, 66, 67], [48, 55, 59, 64, 67], [43, 55, 59, 62, 66], [50, 57, 61, 64, 66]];
  const root = [40, 36, 31, 38];
  for (let bar = 0; bar < 14; bar++) {
    const t = bar * 2, n = bar % 4, full = bar >= 2;
    // Akordy na synkopach
    for (const b of [0, 0.75, 1.5, 2.5, 3.25]) chords[n].forEach((m, i) => s.pluck(t + b * B, m + 12, bar < 2 ? 0.045 : 0.06, { decay: 0.2, cut: full ? 3200 : 1200 + bar * 800, type: "sawtooth", pan: (i - 2) / 5, wet: 0.2, dly: 0.12 }));
    s.pad(t, 2, chords[n], 0.022, { cut: 900, open: 1700, attack: 0.1, release: 0.2 });
    for (let b = 0; b < 4; b++) {
      const at = t + b * B;
      if (bar === 12 && b >= 2) continue;
      if (bar < 13) s.kick(at, full ? 0.85 : 0.6);
      if (full && b % 2) s.clap(at, 0.3);
      s.hat(at + B / 2, full ? 0.13 : 0.07, 0.07);
      if (full) for (const h of [0, 0.25, 0.75]) s.hat(at + h * B, 0.035, 0.025, -0.2);
    }
    if (full) for (const [b, l, o] of [[0.5, 0.4, 0], [1, 0.3, 0], [1.5, 0.4, 12], [2.25, 0.3, 0], [2.75, 0.3, 0], [3.5, 0.4, 7]]) if (bar < 12) s.bass(t + b * B, l * B, root[n] + o, 0.3, 620);
    // Mała melodia, inna barwa w każdym trybie
    if (full && bar < 13) [[0, 83], [0.75, 81], [1.5, 78], [2, 79], [2.75, 78], [3.5, 74]].forEach(([b, m]) => (bar >= 8 && bar < 11 ? s.bell(t + b * B, m, 0.05, { decay: 0.6 }) : s.pluck(t + b * B, m, 0.06, { decay: 0.28, cut: 4200, pan: 0.25 })));
  }
  for (let i = 0; i < 4; i++) s.pop(0.5 + i * B, 300 + i * 90, 0.25, (i - 1.5) / 2);
  s.riser(2.4, 4, 0.13); s.boom(4, 0.6);
  for (const at of [10, 16, 22]) { s.whoosh(at - 0.05, 0.8, 0.36, -0.4, 0.4, 5000); s.boom(at, 0.45); }
  [4, 4.25, 4.5, 4.75, 5, 5.5].forEach((t, i) => { s.pop(t, 240 + i * 45, 0.24, (i % 2) - 0.5); s.tick(t, 0.06, 1800); });
  s.whoosh(7.6, 0.8, 0.24, 0.6, -0.2); s.pop(7.9, 420, 0.22);
  for (let i = 0; i < 20; i++) s.tick(10.2 + i * 0.125, 0.07, 1500 + (i * 377) % 1300, Math.sin(i * 2) * 0.6);
  s.whoosh(13.15, 0.6, 0.3, -0.8, 0.8); s.bell(13.5, 83, 0.09, { decay: 1 }); s.bell(13.5, 88, 0.07, { decay: 1 });
  s.whoosh(14.6, 0.6, 0.2, 0.9, 0.2);
  for (const t of [17.5, 19, 20.5]) s.whoosh(t + 0.3, 0.9, 0.24, -0.6, 0.6, 2400);
  s.pop(22.2, 380, 0.25, 0.4); s.pop(23.1, 520, 0.22, -0.2);
  for (let i = 0; i < 14; i++) s.tick(23.35 + i * 0.13, 0.035, 2600, 0.2);
  // Finał: ucieczka w górę i uderzenie w 27 s
  s.whoosh(26, 0.6, 0.3); s.riser(26, 27, 0.17);
  s.boom(27, 1); s.clap(27, 0.35);
  s.pad(27, 2.2, [40, 52, 59, 62, 66, 71], 0.05, { cut: 2600, open: 900, attack: 0.02, release: 0.6 });
  s.bass(27, 1.6, 28, 0.3, 500);
  [76, 78, 83, 88].forEach((n, i) => s.bell(27 + i * B / 2, n, 0.09, { pan: i / 4 - 0.4 }));
  s.kick(27.5, 0.6); s.kick(28.25, 0.85); s.clap(28.25, 0.28); s.bell(28.25, 95, 0.05); s.bell(28.25, 83, 0.09);
}

run({ title: "Yuzu: four modes, one AI", file: "YUZU_AD_02", build, score, loud: 0.17, blur: (t) => [4, 10, 16, 22, 26].some((c) => t > c - 0.32 && t < c + 0.12) ? 12 : ([[0, 0.7], [3.2, 6.6], [7.3, 8.2], [9.5, 13.8], [14.3, 15.3], [15.5, 17], [17.5, 18.2], [20.4, 23.8], [25.5, 28]].some(([a, b]) => t >= a && t <= b) ? 3 : 1) });
