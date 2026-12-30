// Film 3: FOUR MODES. ONE AI., wersja reżyserska. 120 BPM, 32 s. Jedna podróż kamery przez cztery światy Yuzu.
// Każda scena umie narysować się przed swoim początkiem i po końcu, dzięki czemu sąsiednie światy są w kadrze jednocześnie.
import { THREE, V, W, H, FRUIT, info, clamp, lerp, rng, curve, stage, studio, resetSlice, ripen, panel, slab, cutout, loadImage, texture, live, liveSky, flatSlice } from "./kit.js";
import { realFruit, juicySlice, leaf, juice, canopy, shade, closeUp } from "./fruits.js";
import { run } from "./player.js";
import chatWeb from "./img/light-chat-web.webp";
import chatArt from "./img/light-chat-art.webp";
import strona from "./img/strona.webp";

const INK = "#1e2a21", B = 0.5;
const BG = { start: "#fdfefb", web: "#f08c1a", code: "#a6d45a", art: "#c4404d", chat: "#f7c613" };
const PX = 540 / (14 * Math.tan((17.5 * Math.PI) / 180)); // piksele na jednostkę w płaszczyźnie z = 0 przy kamerze z = 14

// Krzywe ruchu: kamera rusza i staje bez szarpnięcia, obiekty wytracają prędkość długo
const glide = (p) => p * p * p * (p * (6 * p - 15) + 10);
const land = (p) => 1 - (1 - p) ** 5;
const leave = (p) => p * p * p;
const settle = (p) => (p >= 1 ? 1 : 1 - Math.exp(-6.4 * p) * (Math.cos(4.6 * p) + (6.4 / 4.6) * Math.sin(4.6 * p))); // startuje od zera, ledwie przestrzela
const at = (t, a, b, ease = glide) => ease(clamp((t - a) / (b - a)));
const float = (t, seed, a = 0.09) => a * (Math.sin(t * 0.9 + seed) * 0.6 + Math.sin(t * 0.53 + seed * 2.3) * 0.4);

async function build() {
  const k = stage({ tone: THREE.NeutralToneMapping, exposure: 1, shadows: true });
  const { c } = k;
  k.renderer.localClippingEnabled = true;
  const img = Object.fromEntries(await Promise.all(Object.entries({ chatWeb, chatArt, strona }).map(async ([n, u]) => [n, await loadImage(u)])));
  const pour = juice(k), branches = canopy();
  const env = studio(k.renderer, [
    [[0, 9, 2], [12, 8], "#ffffff", 3.2],
    [[-8, 2, 5], [4, 8], "#ffffff", 2.6],
    [[8, 3, 2], [3, 8], "#fff4dd", 2],
    [[0, -8, 3], [12, 5], "#fff6e8", 0.6],
  ], "#80807c");
  const buffer = Object.assign(document.createElement("canvas"), { width: W, height: H }), bx = buffer.getContext("2d");
  const keep = () => { bx.globalCompositeOperation = "copy"; bx.drawImage(k.out, 0, 0); };
  const reveal = (style, op, shape) => { bx.globalCompositeOperation = op; bx.fillStyle = style; shape(bx); bx.globalCompositeOperation = "source-over"; c.drawImage(buffer, 0, 0); };

  // Cień ma barwę tła i leży tuż przy obiekcie
  function scene(tone, wall = -1.1, alpha = 0.34) {
    const s = new THREE.Scene();
    s.environment = env;
    s.environmentIntensity = 0.9;
    const sun = new THREE.DirectionalLight("#fffaf0", 2.3);
    sun.position.set(-4, 7, 15);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 50 });
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    s.add(sun);
    if (tone) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShadowMaterial({ color: tone, opacity: alpha, depthWrite: false }));
      f.position.z = wall;
      f.receiveShadow = true;
      s.add(f);
    }
    return s;
  }
  const place = (o, x, y, z, s, rx = 0, ry = 0, rz = 0) => {
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.setScalar(Math.max(0.0001, s));
    o.visible = s > 0.0005;
  };
  const order = ["web", "code", "art", "chat"];

  // Napis: litery wyjeżdżają zza niewidocznej linii i tak samo znikają
  function rise(str, x, y, size, color, p, q = 0, { weight = 700, align = "left", spacing = -0.042, stagger = 0.026, dur = 0.95, font = "Bricolage" } = {}) {
    if (p <= 0 || q >= 1) return;
    c.save();
    c.font = `${weight} ${size}px ${font}`;
    c.letterSpacing = `${spacing * size}px`;
    c.textBaseline = "alphabetic";
    const width = c.measureText(str).width - spacing * size, left = align === "center" ? x - width / 2 : x;
    const spots = [...str].map((ch, i) => c.measureText(str.slice(0, i + 1)).width - c.measureText(ch).width);
    c.beginPath();
    c.rect(left - size, y - size * 1.08, width + size * 2, size * 1.4);
    c.clip();
    c.letterSpacing = "0px";
    c.fillStyle = color;
    [...str].forEach((ch, i) => {
      const e = land(clamp((p - i * stagger) / dur)), out = leave(clamp(q * 1.4 - (i / str.length) * 0.4));
      c.globalAlpha = clamp(e * 2.2) * (1 - out);
      c.fillText(ch, left + spots[i], y + (1 - e) * size * 1.15 - out * size * 1.1);
    });
    c.restore();
  }
  const title = (str, q, a, b, color, size = 168) => rise(str, 96, 206, size, color, q - a, clamp((q - b) / 0.6));

  // Żywe tło: światło, cień gałęzi i kilka drobin soku poza ostrością
  const rm = rng(41), motes = Array.from({ length: 16 }, () => [rm(), rm(), 5 + rm() * 15, rm() * 6.3, 0.4 + rm() * 0.6]);
  function backdrop(color, light, dark, t, x, y, flip, shift = 0, wake = 1) {
    k.fill(color);
    k.light(W * x, H * y, 1350, light, 0.62 * wake, "source-over");
    c.save();
    c.translate(shift, 0);
    shade(k, branches, t, 0.15 * wake, dark, flip);
    c.restore();
    c.save();
    for (const [u, v, r, ph, s] of motes) {
      const px = ((((u + t * 0.006 * s) * W + shift * 0.7) % W) + W) % W, py = (((v - t * 0.012 * s) % 1) + 1) % 1 * H;
      const g = c.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, light);
      g.addColorStop(0.6, light + "99");
      g.addColorStop(1, light + "00");
      c.globalAlpha = 0.5 * wake * (0.55 + 0.45 * Math.sin(t * 0.8 + ph));
      c.fillStyle = g;
      c.fillRect(px - r, py - r, r * 2, r * 2);
    }
    c.restore();
  }

  // --- 0–4 s: logo i cztery owoce na wspólnej orbicie ---
  const S1 = scene(null);
  const logo1 = juicySlice("chat"), balls = order.map((m) => realFruit(m));
  S1.add(logo1, ...balls);
  const AROUND = [[-4.7, 2.2, 0], [5.5, -1.75, 0.3], [4.8, 2.35, -0.3], [-5.5, -1.7, 0.3]];
  function intro(t) {
    k.fill(BG.start);
    k.light(W / 2, 400, 1150, "#ffeeb0", 0.75 * at(t, 0, 1.2), "source-over");
    const dive = at(t, 2.85, 4.1);
    c.save();
    c.translate(W / 2, 420);
    c.scale(1 + dive * 0.55, 1 + dive * 0.55);
    c.translate(-W / 2, -420);
    c.globalAlpha = 1;
    rise("Yuzu", W / 2, 990, 400, INK, t + 0.12, clamp((t - 3.05) / 0.75), { align: "center", spacing: -0.055, stagger: 0.07, dur: 1.1 });
    c.restore();
    const a = settle(clamp((t + 0.35) / 1.5));
    place(logo1, 0, 1.5 + float(t, 1, 0.05), 0, 1.62 * a, 0.1, (1 - a) * -2.6 + 0.3 * Math.sin(t * 0.9), -0.2 + t * 0.22);
    ripen(logo1, t * 1.1, 0.12, 0.4);
    balls.forEach((b, i) => {
      // Nadlatują po spirali i siadają na swoich miejscach wokół logo
      const e = land(clamp((t - 0.05 - i * 0.16) / 2)), sw = (1 - e) * 1.7 + 0.05 * Math.sin(t * 0.8 + i), r = 1 + (1 - e) * 1.5, [ax, ay, az] = AROUND[i];
      const hero = i === 0 ? dive : 0, x = (ax * Math.cos(sw) - ay * Math.sin(sw)) * r, y = (ax * Math.sin(sw) + ay * Math.cos(sw)) * r + float(t, i * 2, 0.09), z = az + (1 - e) * 3;
      place(b, lerp(x, 0.15, hero), lerp(y, 0.55, hero), lerp(z, 11.35, hero), lerp(0.88, 0.86, hero), 0.25 + 0.12 * Math.sin(t * 0.8 + i) + hero * 1.1, i * 1.3 + t * 0.55 + hero * 0.7, 0.16 * Math.sin(t * 0.7 + i * 2));
    });
    k.look(0, 0.55, 13.4 - 0.12 * t - dive * 0.5, 0, 0.35, 0);
    k.draw(S1);
  }

  // --- 4–10 s: Strony ---
  const S2 = scene("#9c4300");
  const page = new THREE.Group(), ps = info.strona, size = ps.size;
  S2.add(page);
  page.add(slab(12.8, size[1] / 100, { color: "#ffe08a", metalness: 0, roughness: 0.6, radius: 0.18 }));
  const blank = new THREE.Mesh(new THREE.PlaneGeometry(12.7, size[1] / 100 - 0.1), new THREE.MeshBasicMaterial({ color: "#ffe08a", toneMapped: false }));
  page.add(blank);
  const pad = ([x, y, w, h], a) => [Math.max(0, x - a), Math.max(0, y - a), Math.min(w + 2 * a, 1280 - Math.max(0, x - a)), Math.min(h + 2 * a, size[1] - Math.max(0, y - a))];
  const blocks = [
    [ps.header, 0.3, [0, 1.5]], [pad(ps.h1, 10), 0.5, [-2.6, 0]], [pad(ps.p, 6), 0.75, [2.6, 0]], [pad(ps.button, 6), 1, [0, -2]], [[ps.cup[0], ps.cup[1], ps.cup[2], ps.cup[3] - 3], 1.25, [0, -3.4]], [ps.info, 1.6, [0, -3.6]],
  ].map(([r, start, from]) => {
    const g = new THREE.Group(), solid = r === ps.info, front = solid ? panel(texture(img.strona), r, { size, radius: 10 }) : cutout(img.strona, r, size);
    const home = front.userData.home.clone();
    front.position.set(0, 0, 0.002);
    front.castShadow = false;
    front.material.transparent = true;
    g.add(front);
    page.add(g);
    return { g, front, home, start, from, solid };
  });
  const above0 = (m, z) => { m.position.z = z; return m; }; // ekran tuż nad obudową, żeby nie znikał pod skosem
  const app2 = new THREE.Group(), fr = info["chat-web"].frame;
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(fr[2] / 100, fr[3] / 100), new THREE.MeshBasicMaterial({ color: "#ffe08a", toneMapped: false, transparent: true }));
  const spot = [(fr[0] + fr[2] / 2 - 640) / 100, (400 - fr[1]) / 100];
  cover.position.set(spot[0], spot[1] - fr[3] / 200, 0.026);
  app2.add(slab(12.8, 8, { color: "#e9ecdf", metalness: 0 }), above0(panel(texture(img.chatWeb)), 0.02), cover);
  S2.add(app2);
  const orange = realFruit("web"), cutA = juicySlice("web");
  S2.add(orange, cutA);
  const AS = 0.86;
  // Rewers karty: ta sama strona ułożona pod wąski panel Wynik
  const tile = new THREE.Group(), tileFace = panel(texture(img.chatWeb), fr, { radius: 10 });
  tileFace.position.set(0, 0, 0.004);
  tile.add(slab(fr[2] / 100 - 0.03, fr[3] / 100 - 0.03, { color: "#ffe08a", metalness: 0, roughness: 0.6, radius: 0.1 }), tileFace);
  S2.add(tile);
  function webs(t, { bare = false, dx = 0 } = {}) {
    const q = t - 4;
    if (!bare) backdrop(BG.web, "#ffb545", "#8a3a00", t, 0.32, 0.3, false, -dx * PX * 0.8, at(q, 0, 1.4));
    const app = at(q, 2.75, 4.2), flip = app * Math.PI;
    c.save();
    c.translate(-dx * PX, 0);
    title("Strony", q, 0.1, 2.75, "#fff6dc");
    c.restore();
    const up = land(clamp((q + 0.4) / 1.5));
    const tx = spot[0] * AS, ty = (spot[1] - fr[3] / 200) * AS - 0.02, tall = lerp(6.04, (fr[3] / 100) * AS, app);
    page.position.set(lerp(2.75, tx, app), lerp(-0.62 - (1 - up) * 8.5, ty, app) + float(t, 3, 0.05) * (1 - app), lerp(0, -0.318, app) + Math.sin(app * Math.PI) * 2.6);
    page.rotation.set((1 - up) * -0.35, lerp(-0.2, 0, app) + flip, (1 - up) * 0.06 + Math.sin(app * Math.PI) * 0.06);
    page.scale.setScalar(tall / (size[1] / 100));
    const ry = page.rotation.y, back = Math.sin(ry) * (dx - page.position.x) + Math.cos(ry) * (13.6 - page.position.z) < 0;
    page.visible = !back;
    tile.visible = back;
    tile.position.copy(page.position);
    tile.rotation.set(0, page.rotation.y - Math.PI, page.rotation.z);
    tile.scale.setScalar(tall / (fr[3] / 100));
    for (const { g, front, home, start, from, solid } of blocks) {
      const e = land(clamp((q - start) / 1.05));
      g.visible = q > start;
      g.position.set(home.x + from[0] * (1 - e), home.y + from[1] * (1 - e), 0.05 + (1 - e) * (solid ? 0.6 : 1.8));
      g.rotation.set((1 - e) * (solid ? 0 : 0.35), 0, 0);
      front.material.opacity = clamp(e * 1.6);
    }
    page.children[0].castShadow = app < 0.6;
    app2.visible = app > 0;
    app2.position.set(0, -0.02 - (1 - app) * 7.6, -0.35 + (1 - app) * 1.2);
    app2.rotation.set((1 - app) * -0.5, 0, 0);
    app2.scale.setScalar(AS);
    const a = land(clamp((q + 0.25) / 1.7)), b = land(clamp((q + 0.05) / 1.7));
    place(cutA, lerp(-8.6, -4.75, a) - app * 2.4, lerp(-6.5, -0.65, a) + float(t, 5) - app * 2.35, 0.35, lerp(1.7, 1.25, app), 0.12, 0.42 + 0.12 * Math.sin(t * 0.7) - app * 0.2, 1.8 - a * 1.2 - q * 0.16);
    place(orange, lerp(-5, -2.75, b) + app * 9.6, lerp(-7.5, -2.45, b) + float(t, 9) - app * 0.35 - Math.sin(app * Math.PI) * 1.1, 0.9 + Math.sin(app * Math.PI) * 1.4, lerp(0.98, 0.88, app), 0.32 + 0.08 * Math.sin(t * 0.8), 0.4 + t * 0.28 + app * 1.6, -0.12 + 0.07 * Math.sin(t * 0.6));
    k.look(dx + lerp(-0.45, 0.25, at(q, -0.5, 6)), 0.12, 14 - 0.55 * at(q, 0, 3, glide) + 0.35 * app - 0.95 * at(q, 3.5, 7, (p) => p * p * (3 - 2 * p)), dx, 0, 0);
    k.draw(S2);
  }

  // --- 10–16 s: Programy. Fragment prawdziwego kodu licznika obok licznika, który z niego powstaje ---
  const S3 = scene("#3f7418");
  const T = { k: "#8a3a72", s: "#2f7336", n: "#9a5b00", c: "#1f5f8b", o: "#1e2a21" };
  const SRC = [
    [["o", "button.onclick = () "], ["k", "=>"], ["o", " {"]],
    [["o", "  running = !running;"]],
    [["o", "  button.textContent = running ? "], ["s", '"Pauza"'], ["o", " : "], ["s", '"Start"'], ["o", ";"]],
    [["o", "};"]],
    [],
    [["c", "setInterval"], ["o", "(() "], ["k", "=>"], ["o", " {"]],
    [["o", "  "], ["k", "if"], ["o", " (running && left > "], ["n", "0"], ["o", ") left--;"]],
    [["o", "  "], ["c", "draw"], ["o", "();"]],
    [["o", "}, "], ["n", "1000"], ["o", ");"]],
    [["c", "draw"], ["o", "();"]],
  ];
  const lens = SRC.map((l) => l.reduce((n, [, s]) => n + s.trimStart().length, 0)), all = lens.reduce((a, b) => a + b, 0);
  const typed = (q) => clamp((q - 0.55) / 2.5) * (all + 3);
  const code = live(1640, 1120, (x, w, h, q) => {
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.clearRect(0, 0, w, h);
    x.fillStyle = "#f5f7ee";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#e1e6d5";
    x.fillRect(0, 62, w, 1.5);
    x.font = "500 21px Figtree";
    x.textBaseline = "alphabetic";
    x.fillStyle = "#566257";
    x.fillText("html", 30, 39);
    x.textAlign = "right";
    x.fillText("Kopiuj", 790, 39);
    x.textAlign = "left";
    let left = typed(q), row = 0, cx = 0;
    SRC.forEach((line, i) => {
      const y = 113 + i * 46;
      let px = 78, some = left > 0;
      const mine = left;
      x.font = '500 23.5px "Cascadia Code", "DejaVu Sans Mono", Menlo, Consolas, monospace';
      const cw = x.measureText("M").width;
      if (mine > 0 && mine <= lens[i] && q < 3.3) { x.fillStyle = "#e9eedb"; x.fillRect(0, y - 31, w, 44); }
      x.fillStyle = mine > 0 ? "#8f998c" : "#c5ccb9";
      x.textAlign = "right";
      x.fillText(String(i + 1), 52, y);
      x.textAlign = "left";
      for (const [kind, s] of line) {
        const trimmed = s.trimStart(), lead = s.length - trimmed.length;
        px += lead * cw;
        x.fillStyle = T[kind];
        for (const ch of trimmed) {
          if (left <= 0) break;
          x.globalAlpha = clamp(left / 2.5);
          x.fillText(ch, px, y);
          x.globalAlpha = 1;
          px += cw;
          left--;
        }
      }
      if (some) { row = i; cx = px; }
    });
    if (q < 3.3 || q % 1 < 0.5) { x.fillStyle = "#56962b"; x.fillRect(cx + 2, 113 + row * 46 - 22, 2.5, 29); }
  });
  const editor = new THREE.Group(), codeFace = panel(code.tex, [0, 0, 820, 560], { size: [820, 560], radius: 18 });
  codeFace.position.set(0, 0, 0.005);
  editor.add(slab(8.16, 5.56, { color: "#f5f7ee", metalness: 0, roughness: 0.55, radius: 0.18, depth: 0.14 }), codeFace);
  const R0 = 155, DIAL = [260, 292];
  const clock = live(1040, 1240, (x, w, h, q) => {
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.fillStyle = "#10261a";
    x.fillRect(0, 0, w, h);
    x.textAlign = "center";
    x.textBaseline = "alphabetic";
    x.globalAlpha = at(q, 0.9, 1.7);
    x.fillStyle = "#a3c19b";
    x.font = "500 25px Figtree";
    x.fillText("Skupienie, runda 2 z 4", 260, 82);
    // Tarcza rysuje się razem z linią setInterval, potem licznik rusza
    x.globalAlpha = 1;
    x.lineWidth = 18;
    x.lineCap = "round";
    const draw = at(q, 1.35, 2.5), run = Math.max(0, q - 2.9), ticks = run * 2.5, whole = Math.floor(ticks), roll = glide(clamp((ticks - whole) / 0.62));
    if (draw > 0) {
      x.strokeStyle = "#24452f";
      x.beginPath();
      x.arc(...DIAL, R0, -Math.PI / 2, -Math.PI / 2 + draw * Math.PI * 2);
      x.stroke();
    }
    const on = at(q, 1.7, 3.1);
    if (on > 0) {
      x.strokeStyle = "#b8ec6a";
      x.beginPath();
      x.arc(...DIAL, R0, -Math.PI / 2, head(q) + 0.0001);
      x.stroke();
    }
    // Cyfry przewijają się jak w dobrym zegarku
    const fmt = (n) => { const l = 1044 - n; return String(Math.floor(l / 60)).padStart(2, "0") + ":" + String(l % 60).padStart(2, "0"); };
    const now = fmt(whole), next = fmt(whole + 1), show = at(q, 2.2, 3) * (1 - at(q, 5.05, 5.45));
    x.save();
    x.beginPath();
    x.rect(100, DIAL[1] - 46, 320, 80);
    x.clip();
    x.font = "600 82px Figtree";
    const spots = [-82, -36, 0, 36, 82];
    [...now].forEach((ch, i) => {
      const same = ch === next[i], y = DIAL[1] + 28 + (1 - show) * 70 * (1 + i * 0.1);
      x.globalAlpha = show * (same ? 1 : 1 - roll);
      x.fillStyle = "#eaf6dc";
      x.fillText(ch, DIAL[0] + spots[i], y - (same ? 0 : roll * 62));
      if (!same) { x.globalAlpha = show * roll; x.fillText(next[i], DIAL[0] + spots[i], y + (1 - roll) * 62); }
    });
    x.restore();
    const btn = settle(clamp((q - 1.5) / 0.9));
    if (btn > 0.01) {
      x.save();
      x.translate(260, 540);
      x.scale(btn, btn);
      x.fillStyle = "#b8ec6a";
      x.beginPath();
      x.roundRect(-72, -31, 144, 62, 17);
      x.fill();
      x.fillStyle = "#10261a";
      x.font = "600 25px Figtree";
      x.fillText("Pauza", 0, 9);
      x.restore();
    }
  });
  const head = (q) => -Math.PI / 2 + ((1044 - Math.max(0, q - 2.9) * 2.5 * 4) / 1500) * Math.PI * 2 * at(q, 1.7, 3.1);
  const dial = new THREE.Group(), dialFace = panel(clock.tex, [0, 0, 520, 620], { size: [520, 620], radius: 26 });
  dialFace.position.set(0, 0, 0.005);
  const roller = juicySlice("code");
  dial.add(slab(5.16, 6.16, { color: "#10261a", metalness: 0, roughness: 0.4, radius: 0.26, depth: 0.16 }), dialFace, roller);
  const lime = realFruit("code"), cutB = juicySlice("code");
  S3.add(editor, dial, lime, cutB);
  const ringAt = V(0, 0, 0);
  function codes(t, { dx = 0 } = {}) {
    const q = t - 10;
    backdrop(BG.code, "#dcf28e", "#2f6410", t, 0.68, 0.3, true, -dx * PX * 0.8);
    c.save();
    c.translate(-dx * PX, 0);
    title("Programy", q, 0.1, 5, "#1f4420");
    c.restore();
    code.update(q);
    clock.update(q);
    const a = land(clamp((q + 0.5) / 1.6)), b = land(clamp((q + 0.2) / 1.7)), zoom = at(q, 4.95, 6.35);
    place(editor, -2.68, -0.86 - (1 - a) * 1.4 + float(t, 2, 0.05), -(1 - a) * 3, 1, 0, 0.15 - 0.05 * Math.sin(t * 0.4), 0);
    place(dial, 4.68, -0.85 - (1 - b) * 2.6 + float(t, 6, 0.05), 0.45 - (1 - b) * 3, 0.86, 0, lerp(-0.2, 0, zoom), 0);
    // Limonka toczy się po obwodzie tarczy razem z czasem
    const h = head(q), s = at(q, 1.7, 2.3) * (1 - at(q, 4.9, 5.4));
    place(roller, Math.cos(h) * (R0 / 100), (310 - DIAL[1]) / 100 - Math.sin(h) * (R0 / 100), 0.2, 0.3 * s, 0, 0, -h * 5);
    place(lime, 5.7 + (1 - b) * 3, 2.75 + float(t, 4), -0.3, 0.92, 0.3 + 0.08 * Math.sin(t * 0.7), 0.6 + t * 0.3, 0.2 + 0.06 * Math.sin(t * 0.9));
    place(cutB, -7.05 - (1 - a) * 4, -3.5 + float(t, 8), -0.55, 1.05, 0.1, 0.4, t * 0.22);
    // Najazd w środek tarczy, w stałym tempie dla oka
    dial.updateMatrixWorld();
    ringAt.set(0, (310 - DIAL[1]) / 100, 0).applyMatrix4(dial.matrixWorld);
    const far = 14 - 0.4 * at(q, 0, 4), z = far * (1.5 / far) ** zoom, drift = lerp(-0.35, 0.35, at(q, -0.5, 6));
    k.look(dx + lerp(drift, ringAt.x, zoom), lerp(0.1, ringAt.y, zoom), z + ringAt.z * zoom, dx + lerp(0, ringAt.x, at(q, 4.95, 5.95)), lerp(0, ringAt.y, at(q, 4.95, 5.95)), 0);
    k.draw(S3);
    const [px, py] = k.project(ringAt), [ex] = k.project(V(1.46 * 0.86, 0, 0).add(ringAt));
    return [px, py, Math.abs(ex - px)];
  }

  // --- 16–22 s: Grafika i animacja. Szkic zamienia się w bryłę, a pąk w kwiat ---
  const S4 = scene("#6d0f22", -2.6, 0.3);
  const N = 126;
  const petal = (nx, ny) => {
    const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5, wide = 0.3 * Math.sin(Math.PI * (0.06 + 0.86 * v ** 0.85)) ** 0.75 * (1 - 0.12 * v);
      p.setXYZ(i, u * wide, v * (1 - 0.07 * u * u * v), u * u * wide * 0.55 + 0.2 * v * v - 0.24 * v ** 5);
      col.set([1, 1, 1].map((_, n) => lerp([0.9, 0.52, 0.45][n], [1, 0.98, 0.95][n], clamp(v * 1.25 - 0.05 * u * u))), i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  };
  const scan = new THREE.Plane(V(0, -1, 0), 0), above = new THREE.Plane(V(0, 1, 0), 0);
  const bloom = new THREE.InstancedMesh(petal(10, 18), new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4, emissive: "#ff5a48", emissiveIntensity: 0.2, clippingPlanes: [scan], clipShadows: true }), N);
  const LINE = 26, sketch = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: "#fff0ea", transparent: true, depthWrite: false, clippingPlanes: [above] }));
  const ramp = ["#ffd27a", "#ffa566", "#ff7a66", "#ee4659", "#c9243f"].map((x) => new THREE.Color(x)), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const f = (i / (N - 1)) ** 0.8 * 3.999, n = Math.floor(f);
    bloom.setColorAt(i, tmp.copy(ramp[n]).lerp(ramp[n + 1], f - n));
  }
  bloom.castShadow = bloom.receiveShadow = true;
  bloom.frustumCulled = sketch.frustumCulled = false;
  const flower = new THREE.Group();
  flower.add(bloom, sketch);
  S4.add(flower);
  const spin = new THREE.Object3D(), tilt = new THREE.Object3D(), petalM = new THREE.Object3D();
  spin.add(tilt);
  tilt.add(petalM);
  function open(o, t) {
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1), e = glide(clamp(o * 1.55 - (1 - f) * 0.55));
      spin.rotation.y = i * 2.39996;
      tilt.rotation.x = lerp(0.1 + 0.2 * f, 0.08 + 1.5 * f ** 0.85, e) + 0.018 * Math.sin(t * 1.6 + f * 9) * o;
      tilt.position.set(0, -0.32 * f * e, 0);
      petalM.position.set(0, 0, 0.02 + 0.22 * f);
      petalM.scale.setScalar(lerp(lerp(0.9, 1.45, f), lerp(0.62, 2.15, f ** 0.9), e));
      spin.updateMatrixWorld(true);
      bloom.setMatrixAt(i, petalM.matrixWorld);
    }
    bloom.instanceMatrix.needsUpdate = true;
  }
  {
    // Szkic: obrys i nerw każdego płatka w pozycji pąka
    open(0, 0);
    const pts = [], m = new THREE.Matrix4(), g = petal(2, 8).attributes.position, id = (r, k) => r * 3 + k, path = [];
    for (let r = 0; r < 8; r++) path.push([id(r, 0), id(r + 1, 0)], [id(r, 2), id(r + 1, 2)], [id(r, 1), id(r + 1, 1)]);
    path.push([id(0, 0), id(0, 1)], [id(0, 1), id(0, 2)]);
    for (let i = N - 1; i >= 0; i--) {
      bloom.getMatrixAt(i, m);
      for (const pair of path) for (const j of pair) pts.push(V(0, 0, 0).fromBufferAttribute(g, j).applyMatrix4(m));
    }
    sketch.geometry.setFromPoints(pts);
  }
  // Orbity: cząstki grejpfruta, listki i krople, każde we własnym obrocie
  const pieces = juicySlice("art").userData.segs, dropGeo = new THREE.SphereGeometry(1, 32, 20), dropMat = new THREE.MeshPhysicalMaterial({ color: "#ffb35c", roughness: 0.06, clearcoat: 1 }), dropMat2 = new THREE.MeshPhysicalMaterial({ color: "#ff5f62", roughness: 0.06, clearcoat: 1 });
  const moons = Array.from({ length: 14 }, (_, i) => {
    const kind = [0, 2, 1, 2][i % 4], o = kind === 0 ? pieces[i / 4] : kind === 1 ? leaf(0.62, 0.35, i) : new THREE.Mesh(dropGeo, i % 8 === 1 ? dropMat : dropMat2);
    o.castShadow = true;
    S4.add(o);
    return { o, kind, lane: i % 2, a: (Math.floor(i / 2) / 7) * 6.283 + (i % 2) * 0.4, s: kind === 0 ? 0.95 : kind === 1 ? 1 : 0.09 + ((i * 37) % 11) / 110 };
  });
  const skyT = liveSky(1004, 1464), app4 = new THREE.Group(), f4 = info["chat-art"].frame;
  const live4 = panel(skyT.tex, [0, 0, f4[2], f4[3]], { size: [f4[2], f4[3]] });
  live4.position.set((f4[0] + f4[2] / 2 - 640) / 100, (400 - f4[1] - f4[3] / 2) / 100, 0.028);
  app4.add(slab(12.8, 8, { color: "#e9ecdf", metalness: 0 }), above0(panel(texture(img.chatArt)), 0.02), live4);
  S4.add(app4);
  function arts(t, { push = 1, crane = 0 } = {}) {
    const q = t - 16;
    backdrop(BG.art, "#ff8a7c", "#5c0a1c", t, 0.5, 0.52, false);
    k.light(W * 0.5, H * 0.56, 620, "#ffc0a0", 0.3, "lighter");
    title("Grafika i animacja", q, 0.35, 4.75, "#ffe3dc", 150);
    const o = at(q, 1.55, 4), side = at(q, 3.35, 4.75), fill = at(q, 0.65, 2);
    const fx = lerp(0, -4.75, side), fy = lerp(-0.75, -1.05, side) + float(t, 2, 0.05);
    open(o, t);
    flower.position.set(fx, fy - lerp(1.35, 0, o), 0);
    flower.rotation.set(lerp(0.3, 1.02, o), t * 0.24 + o * 0.9, 0, "XYZ");
    flower.scale.setScalar(lerp(lerp(2.15, 1.42, o), 0.86, side) * lerp(0.85, 1, at(q, -0.6, 1)));
    const y = lerp(-4.2, 3.2, fill);
    scan.constant = y;
    above.constant = -y;
    sketch.visible = fill < 1;
    sketch.material.opacity = 0.5;
    sketch.geometry.setDrawRange(0, Math.floor(at(q, -0.5, 1.1, (p) => p) * N) * LINE * 2);
    moons.forEach(({ o: m, kind, lane, a, s }, i) => {
      const e = land(clamp((q - 1.5 - i * 0.05) / 1.9)), R = (lane ? 4.35 : 3.55) * lerp(0.25, 1, e) * lerp(1, 0.58, side), an = a + t * (lane ? -0.42 : 0.5) + (1 - e) * 1.6;
      const x = Math.cos(an) * R, z = Math.sin(an) * R * 0.8, yy = Math.sin(an) * R * (lane ? 0.3 : -0.26) + x * (lane ? 0.12 : -0.14);
      place(m, fx + x, fy + 0.05 + yy, z, s * e * lerp(1, 0.8, side), kind === 2 ? 0 : t * 0.7 + i, kind === 2 ? 0 : t * 0.5 + i * 2, kind === 2 ? 0 : i);
    });
    skyT.update(q);
    place(app4, 2.5 + (1 - side) * 13, -0.62 - (1 - side) * 1.5, -1.6 - (1 - side) * 1.5, side > 0 ? 0.8 : 0, 0, -0.1 - (1 - side) * 0.7, 0);
    k.look(lerp(-0.7, 0.6, at(q, -0.5, 6)), 0.15 - crane * 7, (14 - 0.7 * at(q, 0, 3.4) + 0.6 * side) * push, 0, -crane * 7, 0);
    k.draw(S4, 0.06);
  }

  // --- 22–28 s: Rozmowa. Pytanie się wpisuje, Yuzu myśli i odpowiada ---
  const S5 = scene("#946600");
  const ASK = "Wytłumacz mi czarne dziury jak dziesięciolatkowi";
  const SAY = [["Wyobraź sobie ", "*trampolinę,", " na której leży kula do kręgli. Materiał się ugina, więc każda kulka obok stacza się w jej stronę."], ["Czarna dziura ugina przestrzeń tak mocno, że nawet światło nie umie się z niej wydostać. Dlatego jest czarna."], ["Chcesz wiedzieć, co by się stało, gdyby ktoś do niej wpadł?"]];
  const CW = 1140, CH = 640;
  let words = null;
  const F = (w, s) => `${w} ${s}px Figtree`;
  const box = (x, a, b, w, h, r, color, line) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = color; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = 1.5; x.stroke(); } };
  const talk = live(CW * 2, CH * 2, (x, w, h, q) => {
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.textBaseline = "alphabetic";
    x.globalAlpha = 1;
    x.fillStyle = "#fdfefb";
    x.fillRect(0, 0, CW, CH);
    flatSlice(x, 46, 40, 17, "chat");
    x.fillStyle = INK;
    x.font = F(600, 27);
    x.fillText("Yuzu", 74, 49);
    if (!words) {
      words = [];
      let y = 214;
      for (const par of SAY) {
        let px = 112;
        for (const part of par) {
          const bold = part[0] === "*";
          x.font = F(bold ? 700 : 500, 29);
          for (const word of part.replace("*", "").split(/(?<= )/)) {
            const ww = x.measureText(word).width;
            if (px + x.measureText(word.trimEnd()).width > CW - 60) { px = 112; y += 42; }
            words.push([word, px, y, bold]);
            px += ww;
          }
        }
        y += 60;
      }
    }
    // Pole wpisywania jak w aplikacji
    const send = at(q, 1.95, 2.6), typing = clamp((q - 0.7) / 1.05) * ASK.length, sent = q > 1.95;
    x.save();
    x.shadowColor = "rgba(30,42,33,.10)";
    x.shadowBlur = 26;
    x.shadowOffsetY = 8;
    box(x, 48, 492, CW - 96, 124, 24, "#ffffff", null);
    x.restore();
    box(x, 48, 492, CW - 96, 124, 24, "#ffffff", q > 0.5 && !sent ? "#69746a" : "#e1e6d5");
    x.font = F(500, 23);
    let cx = 76;
    ["Strony", "Programy", "Grafika i animacja", "Rozmowa"].forEach((m, i) => {
      const ww = x.measureText(m).width;
      if (i === 3) box(x, cx - 14, 562, ww + 28, 40, 13, "#eff2e5");
      x.fillStyle = i === 3 ? INK : "#566257";
      x.fillText(m, cx, 590);
      cx += ww + 32;
    });
    const full = !sent && typing > 2, press = Math.exp(-(((q - 1.93) / 0.07) ** 2)) * 0.1;
    x.save();
    x.translate(CW - 88, 580);
    x.scale(1 - press, 1 - press);
    box(x, -24, -24, 48, 48, 15, full ? "#f7c613" : "#eff2e5");
    x.strokeStyle = full ? "#2a2404" : "#69746a";
    x.lineWidth = 3;
    x.lineCap = x.lineJoin = "round";
    x.beginPath();
    x.moveTo(0, 10); x.lineTo(0, -10); x.moveTo(-9, -1); x.lineTo(0, -10); x.lineTo(9, -1);
    x.stroke();
    x.restore();
    x.font = F(500, 29);
    const bw = x.measureText(ASK).width;
    if (!sent) {
      if (typing <= 0) { x.fillStyle = "#69746a"; x.fillText("Napisz do Yuzu", 76, 540); }
      let px = 76;
      x.fillStyle = INK;
      const s = ASK.slice(0, Math.floor(typing));
      x.fillText(s, px, 540);
      px += x.measureText(s).width;
      if (q > 0.35 && (typing > 0 && typing < ASK.length || q % 0.8 < 0.45)) { x.fillStyle = "#c99a00"; x.fillRect(px + 2, 515, 2.5, 32); }
    } else {
      x.globalAlpha = at(q, 2.4, 2.9);
      x.fillStyle = "#69746a";
      x.fillText("Napisz do Yuzu", 76, 540);
      x.globalAlpha = 1;
      // Pytanie wędruje z pola na swoje miejsce w rozmowie
      const bx2 = lerp(76, CW - 48 - bw - 26, send), by = lerp(540, 128, send);
      x.save();
      x.globalAlpha = clamp(send * 3);
      box(x, bx2 - 26, by - 41, bw + 52, 62, 24, "#eff2e5");
      x.restore();
      x.fillStyle = INK;
      x.fillText(ASK, bx2, by);
    }
    const flow = clamp((q - 3) / 1.75) * (words.length + 4);
    words.forEach(([word, px, y, bold], i) => {
      const e = land(clamp((flow - i) / 4));
      if (e <= 0) return;
      x.globalAlpha = e;
      x.fillStyle = INK;
      x.font = F(bold ? 700 : 500, 29);
      x.fillText(word, px, y + (1 - e) * 9);
    });
    x.globalAlpha = 1;
  });
  const chat = new THREE.Group(), chatFace = panel(talk.tex, [0, 0, CW, CH], { size: [CW, CH], radius: 28 });
  chatFace.position.set(0, 0, 0.005);
  chat.add(slab(CW / 100 - 0.04, CH / 100 - 0.04, { color: "#fdfefb", metalness: 0, roughness: 0.5, radius: 0.28, depth: 0.18 }), chatFace);
  const yuzu = realFruit("chat"), cutC = juicySlice("chat");
  S5.add(chat, yuzu, cutC);
  const chatPos = (t) => { const q = t - 22, up = land(clamp((q + 0.35) / 1.5)), away = at(q, 5.1, 6.6); return [1.45, -0.84 - (1 - up) * 8.5 + float(t, 3, 0.03) - away * 1.2, -away * 9, up, away]; };
  function chats(t, { bare = false } = {}) {
    const q = t - 22;
    if (!bare) backdrop(BG.chat, "#ffeb95", "#8a5c00", t, 0.66, 0.26, true, 0, at(q, 0, 1.4));
    title("Rozmowa", q, 0.1, 4.95, "#5c4600");
    talk.update(q);
    const [x, y, z, up, away] = chatPos(t);
    place(chat, x, y, z, 0.98, (1 - up) * -0.35, -0.05 + 0.02 * Math.sin(t * 0.5), 0);
    const a = land(clamp((q - 0.05) / 1.7));
    place(yuzu, -6.15 - (1 - a) * 3.4 - away * 4, -1.95 - (1 - a) * 3 + float(t, 1), 0.3 - away * 3, 1.16, 0.3 + 0.07 * Math.sin(t * 0.8), 0.3 + t * 0.26, -0.12 + 0.06 * Math.sin(t * 0.7));
    place(cutC, -7.4 - (1 - a) * 3 - away * 4, -3.9 - (1 - a) * 2 + float(t, 7), 0.8, 0.95, 0.1, 0.45, t * 0.2);
    view5(t);
    k.draw(S5);
  }
  const view5 = (t) => { const q = t - 22, h = at(q, 4.9, 6); k.look(lerp(lerp(-0.3, 0.3, at(q, -0.4, 5)), 0, h), 0.1 * (1 - h), 14 - 0.45 * at(q, 0.2, 4) * (1 - h), 0, 0, 0); };

  // --- Plasterek: myśli w oknie rozmowy, wylatuje przed kamerę i zostaje logo ---
  const S6 = scene(null), mark = juicySlice("chat", { glow: 0.2 });
  S6.add(mark);
  const four = order.map((m) => realFruit(m));
  S6.add(...four);
  c.font = "700 262px Bricolage";
  c.letterSpacing = `${-0.045 * 262}px`;
  const wordW = c.measureText("YUZU AI").width + 0.045 * 262;
  c.letterSpacing = "0px";
  const RAD = 1.2, GAP = 52, total = RAD * 2 * PX + GAP + wordW, markX = (W / 2 - total / 2 + RAD * PX - W / 2) / PX, wordX = W / 2 - total / 2 + RAD * 2 * PX + GAP;
  function hero(t) {
    const [cx, cy, cz] = chatPos(27.1), born = settle(clamp((t - 24.45) / 0.9));
    const [x, y, z, s] = curve(t, [[27.05, cx - 4.98, cy + 1.16, cz + 0.3, 0.3], [27.75, -2.4, 0.9, 4.6, 0.75], [28.45, 0, 0.12, 8.3, 1.3], [29.35, 0, 0.98, 1.2, 1.7], [30, -0.08, 0.95, 0, 1.66], [31, markX, 0.52, 0, RAD]]);
    const live0 = chatPos(Math.min(t, 27.05)), turn = at(t, 27.05, 29.7, (p) => 1 - (1 - p) ** 3 * (1 + 3 * p * 0.35));
    place(mark, x, y + (live0[1] - cy) * (t < 27.05 ? 1 : 0), z, s * born, 0.1 * at(t, 27.4, 29), turn * Math.PI * 4 + 0.22 * Math.sin(t * 0.8) * at(t, 28.5, 30), -t * 0.35 - turn * 0.6);
    ripen(mark, t * 1.25, 0.1, t < 25 ? 0.8 : lerp(0.8, 0.38, at(t, 25, 27)));
  }
  const HOME = [[-6.35, 2.75, -0.4], [6.35, 2.8, -0.4], [6.25, -2.95, 0.2], [-6.25, -3, 0.2]];
  function finale(t) {
    hero(t); // napis wychodzi zza plasterka, więc jego miejsce musi być znane wcześniej
    k.fill(BG.start);
    k.light(W / 2, 480, 1250, "#ffe9a0", 0.85, "source-over");
    const lift = at(t, 29.95, 31);
    rise("CZTERY TRYBY.", W / 2 - tagAll / 2, 790, 54, INK, t - 28.95, 0, { weight: 600, spacing: -0.012, stagger: 0.018 });
    rise("NIEOGRANICZONE MOŻLIWOŚCI.", W / 2 - tagAll / 2 + tagW, 790, 54, INK, t - 29.3, 0, { weight: 600, spacing: -0.012, stagger: 0.014 });
    if (lift > 0) {
      // Nazwa wysuwa się zza plasterka
      c.save();
      c.beginPath();
      c.rect(W / 2 + mark.position.x * PX, 200, W, 520);
      c.clip();
      c.font = "700 262px Bricolage";
      c.letterSpacing = `${-0.045 * 262}px`;
      c.fillStyle = INK;
      c.globalAlpha = clamp(lift * 3);
      c.fillText("YUZU AI", wordX - (1 - lift) * 620, 569);
      c.restore();
    }
  }
  c.font = "600 54px Bricolage";
  c.letterSpacing = "-0.648px";
  const tagW = c.measureText("CZTERY TRYBY. ").width, tagAll = tagW + c.measureText("NIEOGRANICZONE MOŻLIWOŚCI.").width;
  c.letterSpacing = "0px";
  function heroes(t) {
    four.forEach((f, i) => {
      const e = land(clamp((t - 28.35 - i * 0.1) / 1.9)), [x, y, z] = HOME[i], sw = (1 - e) * 1.1;
      const r = 1 + (1 - e) * 0.95, ca = Math.cos(sw), sa = Math.sin(sw);
      place(f, (x * ca - y * sa) * r, (x * sa + y * ca) * r + float(t, i * 2, 0.07), z + (1 - e) * 2, t < 28.3 ? 0 : 0.92, 0.32 + 0.07 * Math.sin(t * 0.8 + i), i + t * 0.3 + (1 - e) * 2, 0.12 * Math.sin(t * 0.6 + i));
    });
    if (t < 28) view5(t);
    else k.look(0, 0, 14, 0, 0, 0);
    hero(t);
    k.draw(S6);
  }

  // Owoc mijający obiektyw w czasie przejazdu
  const SN = scene(null), pass = realFruit("code");
  SN.add(pass);

  function draw(t) {
    if (t < 4.0) {
      intro(t);
      const p = clamp((t - 3.3) / 0.75);
      if (p > 0) pour(5, glide(p) * 0.5 + p * 0.5, t, BG.web, "#c25a00");
      if (t > 3.6) webs(t, { bare: true });
    } else if (t < 9.4) webs(t);
    else if (t < 10.6) {
      // Kamera jedzie w prawo: pomarańczowy świat odjeżdża, zielony nadjeżdża
      const p = at(t, 9.4, 10.6), D = 17.5;
      webs(t, { dx: D * p });
      keep();
      codes(t, { dx: -D * (1 - p) });
      const x = lerp(W + 380, -380, p), g = bx.createLinearGradient(x - 360, 0, x + 360, 0);
      for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0,0,0,${1 - glide(i / 8)})`);
      reveal(g, "destination-in", (b) => b.fillRect(0, 0, W, H));
      place(pass, lerp(6.4, -6.4, p), -0.9 + 0.5 * Math.sin(p * 3.14), 7.4, 1.05, 0.4, 2.4 - p * 2.6, 0.3 - p * 0.5);
      k.look(0, 0, 14, 0, 0, 0);
      closeUp(k, SN, 15);
    } else if (t < 15.25) codes(t);
    else if (t < 16.4) {
      // Wjazd przez tarczę licznika prosto do sceny grafiki
      const [x, y, r] = codes(t);
      keep();
      const p = at(t, 15.25, 16.4);
      arts(t, { push: lerp(1.75, 1, p) });
      const R = r * at(t, 15.3, 15.95);
      reveal("#000", "destination-out", (b) => { b.beginPath(); b.arc(x, y, R, 0, 7); b.fill(); });
    } else if (t < 22) {
      arts(t, { crane: leave(clamp((t - 21.1) / 0.95)) * 0.9 });
      const p = clamp((t - 21.25) / 0.75);
      if (p > 0) pour(6, glide(p) * 0.5 + p * 0.5, t, BG.chat, "#c88d00");
      if (t > 21.65) chats(t, { bare: true });
    } else if (t < 27.35) {
      chats(t);
      if (t > 24.4) heroes(t);
    } else if (t < 28.6) {
      // Plasterek zabiera ze sobą biel następnej sceny
      chats(t);
      keep();
      finale(t);
      hero(t);
      view5(t);
      if (t >= 28) k.look(0, 0, 14, 0, 0, 0);
      const [x, y] = k.project(mark.position), R = at(t, 27.4, 28.6) * 1750, g = bx.createRadialGradient(x, y, Math.max(0, R - 420), x, y, R + 1);
      g.addColorStop(0, "#000");
      g.addColorStop(1, "rgba(0,0,0,0)");
      reveal(g, "destination-out", (b) => b.fillRect(0, 0, W, H));
      heroes(t);
    } else {
      finale(t);
      heroes(t);
    }
    k.grain(t, 0.025);
  }
  return { out: k.out, poster: 31.6, draw };
}

function score(s) {
  s.echoTime(B * 0.75);
  // e-moll: Em9 Cmaj7 G D; ten sam motyw prowadzi przez wszystkie światy
  const chords = [[52, 59, 62, 66, 67], [48, 55, 59, 64, 67], [43, 55, 59, 62, 66], [50, 57, 61, 64, 66]], root = [40, 36, 31, 38];
  for (let bar = 0; bar < 14; bar++) {
    const t = bar * 2, n = bar % 4, full = bar >= 2, calm = bar >= 11;
    for (const b of [0, 0.75, 1.5, 2.5, 3.25]) chords[n].forEach((m, i) => s.pluck(t + b * B, m + 12, bar < 2 ? 0.04 : calm ? 0.04 : 0.055, { decay: 0.22, cut: full ? (calm ? 1900 : 2900) : 1200 + bar * 800, type: "sawtooth", pan: (i - 2) / 5, wet: 0.24, dly: 0.14 }));
    s.pad(t, 2, chords[n], 0.028, { cut: 900, open: 1700, attack: 0.15, release: 0.3 });
    for (let b = 0; b < 4; b++) {
      const x = t + b * B;
      if (bar === 13 && b >= 2) continue;
      s.kick(x, full ? (calm ? 0.6 : 0.8) : 0.5);
      if (full && b % 2) s.clap(x, calm ? 0.16 : 0.26);
      s.hat(x + B / 2, full ? 0.11 : 0.06, 0.07);
      if (full && !calm) for (const h of [0, 0.25, 0.75]) s.hat(x + h * B, 0.03, 0.025, -0.2);
    }
    if (full && bar < 13) for (const [b, l, o] of [[0.5, 0.4, 0], [1, 0.3, 0], [1.5, 0.4, 12], [2.25, 0.3, 0], [2.75, 0.3, 0], [3.5, 0.4, 7]]) s.bass(t + b * B, l * B, root[n] + o, 0.28, 600);
    if (full && bar < 13) [[0, 83], [0.75, 81], [1.5, 78], [2, 79], [2.75, 78], [3.5, 74]].forEach(([b, m]) => (bar >= 8 ? s.bell(t + b * B, m, 0.045, { decay: 0.7 }) : s.pluck(t + b * B, m, 0.05, { decay: 0.3, cut: 3800, pan: 0.25 })));
  }
  s.riser(2.8, 4, 0.1); s.whoosh(3.3, 1, 0.3, 0, 0, 1500); s.boom(4, 0.5);
  [4.3, 4.5, 4.75, 5, 5.25, 5.6].forEach((t, i) => s.pop(t + 0.15, 240 + i * 40, 0.13, (i % 2) - 0.5));
  s.whoosh(6.8, 1.3, 0.2, 0.5, 0, 2200); s.bell(8.1, 83, 0.05, { decay: 1.2 });
  s.whoosh(9.4, 1.2, 0.36, 0.9, -0.9, 3600); s.boom(10, 0.4);
  for (let i = 0; i < 36; i++) s.tick(10.55 + i * 0.069, 0.035, 1500 + ((i * 377) % 1100), Math.sin(i * 2) * 0.4);
  s.pop(11.6, 520, 0.14, 0.4); s.bell(12.9, 83, 0.07, { decay: 1 }); s.bell(12.9, 88, 0.05, { decay: 1 });
  for (let i = 0; i < 5; i++) s.tick(13 + i * 0.4, 0.05, 900, 0.4);
  s.riser(14.8, 16, 0.12); s.whoosh(15.1, 1.2, 0.34, 0.5, 0, 2600); s.boom(16, 0.45);
  s.whoosh(17.2, 2, 0.14, -0.6, 0.6, 1800);
  [78, 83, 86, 90].forEach((n, i) => s.bell(18.2 + i * 0.25, n, 0.05, { decay: 1.6, pan: i / 3 - 0.5 }));
  s.whoosh(19.4, 1.3, 0.18, 0.7, 0.1, 2200);
  s.whoosh(21.1, 1, 0.3, 0, 0, 1500); s.boom(22, 0.4);
  for (let i = 0; i < 24; i++) s.tick(22.72 + i * 0.044, 0.04, 1900 + ((i * 531) % 700), 0.15);
  s.pop(23.95, 520, 0.2, 0.4); s.whoosh(23.95, 0.6, 0.12, 0.2, 0.5, 2600);
  for (let i = 0; i < 16; i++) s.tick(25 + i * 0.11, 0.022, 2700, 0.1);
  // Finał: plasterek leci do kamery i siada jako logo
  s.riser(26.6, 28.4, 0.14); s.whoosh(27.1, 1.3, 0.3, -0.5, 0, 2000); s.whoosh(28.5, 1, 0.22, 0, 0, 1600);
  s.boom(28.5, 0.75);
  s.pad(28.5, 3, [40, 52, 59, 62, 66, 71], 0.05, { cut: 2600, open: 900, attack: 0.05, release: 0.8 });
  s.bass(28.5, 2, 28, 0.26, 500);
  [76, 78, 83, 88].forEach((n, i) => s.bell(28.5 + (i * B) / 2, n, 0.075, { pan: i / 4 - 0.4 }));
  s.whoosh(30, 0.9, 0.16, -0.4, 0.4, 2400); s.kick(30.5, 0.7); s.bell(30.5, 95, 0.045); s.bell(30.5, 83, 0.09, { decay: 2 });
}

const FAST = [[3.2, 4.4], [6.9, 8], [9.4, 10.6], [15.2, 16.4], [21.1, 22.6], [27.1, 29.2]];
run({ title: "Yuzu: cztery tryby, jedno AI", file: "YUZU_AD_03", build, score, loud: 0.17, length: 32, blur: (t) => (FAST.some(([a, b]) => t >= a && t <= b) ? 7 : 3) });
