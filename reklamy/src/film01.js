// Film 1: AI LIVES HERE. 96 BPM, takt = 2,5 s, więc sceny zmieniają się równo na taktach.
import { THREE, V, W, H, E, FRUIT, MODES, info, clamp, lerp, seg, inOut, rng, curve, stage, studio, fruit, slice, resetSlice, ripen, panel, slab, roundRect, points, fade, loadImage, texture, liveSky, liveTimer, liveChat } from "./kit.js";
import { run } from "./player.js";
import startWeb from "./img/dark-start-web.webp";
import startCode from "./img/dark-start-code.webp";
import startArt from "./img/dark-start-art.webp";
import startChat from "./img/dark-start-chat.webp";
import chatWeb from "./img/dark-chat-web.webp";
import chatCode from "./img/dark-chat-code.webp";
import chatArt from "./img/dark-chat-art.webp";
import chatChat from "./img/dark-chat-chat.webp";
import strona from "./img/strona.webp";
import program from "./img/program.webp";

const B = 0.625;
const INK = "#e9ede2";
const LINES = { web: "Tworzy strony", code: "Pisze programy", art: "Rysuje i animuje", chat: "Rozmawia" };

async function build() {
  const k = stage({ exposure: 1.05 });
  const { c } = k;
  k.shade = 0.5;
  const img = Object.fromEntries(await Promise.all(Object.entries({ startWeb, startCode, startArt, startChat, chatWeb, chatCode, chatArt, chatChat, strona, program }).map(async ([n, u]) => [n, await loadImage(u)])));
  const env = studio(k.renderer, [
    [[-6, 5, 3], [3, 9], "#fff1cf", 9],
    [[7, 1, -3], [2, 10], "#ffd98a", 12],
    [[0, 8, -2], [9, 2], "#ffffff", 6],
    [[2, -7, 5], [8, 2], "#7d9468", 1.5],
  ], "#050604");
  const scene = () => {
    const s = new THREE.Scene();
    s.environment = env;
    return s;
  };

  // A i B: owoc, rozpad, interfejs
  const A = scene();
  A.environmentIntensity = 0.35;
  const yuzu = fruit("chat");
  A.add(yuzu);
  const key = new THREE.DirectionalLight("#fff0c8", 3), rim = new THREE.PointLight("#ffcf5a", 60, 30), core = new THREE.PointLight("#ffd84a", 0, 12);
  rim.position.set(-3.5, 2.5, -3);
  A.add(key, rim, core);
  const motes = points(420, "#ffdf8a", 0.05);
  A.add(motes);
  const rm = rng(4), mote = Array.from({ length: 420 }, () => [rm() * 6.283, 1.9 + rm() * 6, (rm() - 0.5) * 6, 0.05 + rm() * 0.25, rm()]);

  const burst = slice("chat", { glow: 0.3 });
  A.add(burst);
  const sparks = points(1500, "#ffd550", 0.045);
  A.add(sparks);
  const rs = rng(8);
  const homes = info["start-chat"], start = texture(img.startChat);
  // Interfejs rozłożony na warstwy, które istnieją w aplikacji
  const app = new THREE.Group();
  A.add(app);
  const base = slab(12.8, 8, { color: "#151814" });
  app.add(base);
  const sheet = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(12.8, 8, 0.12), 10), new THREE.MeshBasicMaterial({ color: "#151814", toneMapped: false }));
  app.add(sheet);
  const cut = ([x, y, w, h], a = 0, b = 0) => [x - a, y - b, w + 2 * a, h + 2 * b];
  const idea = (i) => [homes.ideas[0], homes.ideas[1] + i * 42.4, homes.ideas[2], 42];
  const rects = [homes.sidebar, homes.header, cut(homes.art, 6, 6), cut(homes.greeting, 10, 2), homes.composer, idea(0), idea(1), idea(2)];
  const parts = rects.map((r, i) => {
    const p = panel(start, r, { radius: i === 4 ? 20 : i < 2 ? 12 : 4 });
    p.userData.home.z = 0.012 + i * 0.002;
    app.add(p);
    return p;
  });
  const spark = Array.from({ length: 1500 }, () => {
    const a = rs() * 6.283, z = rs() * 2 - 1, q = Math.sqrt(1 - z * z), v = 2 + rs() * 5;
    const r = rects[Math.floor(rs() * rects.length)], e = rs() * 2 * (r[2] + r[3]);
    const [x, y] = e < r[2] ? [r[0] + e, r[1]] : e < r[2] + r[3] ? [r[0] + r[2], r[1] + e - r[2]] : e < 2 * r[2] + r[3] ? [r[0] + e - r[2] - r[3], r[1] + r[3]] : [r[0], r[1] + e - 2 * r[2] - r[3]];
    return { dir: V(Math.cos(a) * q * v, Math.sin(a) * q * v, z * v * 0.8), to: V((x - 640) / 100, (400 - y) / 100, 0.05), d: rs() * 0.45 };
  });
  const mark = slice("chat", { glow: 0.2 });
  A.add(mark);

  // C: cztery stacje na trasie kamery
  const C = scene();
  C.environmentIntensity = 0.75;
  C.fog = new THREE.Fog("#0d0f0c", 14, 34);
  const ck = new THREE.DirectionalLight("#ffffff", 1.6);
  ck.position.set(-3, 6, 8);
  C.add(ck);
  const starts = [img.startWeb, img.startCode, img.startArt, img.startChat];
  const stations = MODES.map((mode, i) => {
    const side = i % 2 ? -1 : 1, g = new THREE.Group();
    g.position.set(side * 1.2, 0, -i * 17);
    const s = slice(mode, { glow: 0.22 });
    s.scale.setScalar(1.75);
    s.position.set(-side * 3.3, 0.55, 1.4);
    s.rotation.y = side * 0.42;
    const screen = new THREE.Group();
    screen.add(slab(12.8, 8, { color: "#23291f" }), panel(texture(starts[i])));
    screen.scale.setScalar(0.62);
    screen.position.set(side * 2.5, 0.25, -1.3);
    screen.rotation.y = -side * 0.42;
    const light = new THREE.PointLight(FRUIT[mode].rind, 38, 16);
    light.position.set(-side * 1.5, 1.5, 4);
    const orbs = new THREE.Group();
    for (let j = 0; j < 9; j++) orbs.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshPhysicalMaterial({ color: FRUIT[mode].flesh, roughness: 0.15, clearcoat: 1 })));
    s.add(orbs);
    g.add(s, screen, light);
    C.add(g);
    return { mode, side, g, s, orbs, screen };
  });
  const rail = MODES.flatMap((mode, i) => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 0.9), new THREE.MeshBasicMaterial({ color: FRUIT[mode].rind }), 40);
    const o = new THREE.Object3D();
    for (let j = 0; j < 40; j++) {
      o.position.set((j % 2 ? 1 : -1) * 7.5, j % 4 < 2 ? -3.1 : 4.2, 9 - i * 17 - Math.floor(j / 4) * 1.7);
      o.updateMatrix();
      m.setMatrixAt(j, o.matrix);
    }
    C.add(m);
    return m;
  });

  // D: zbliżenia na działające Yuzu
  const D = scene();
  D.environmentIntensity = 0.5;
  const dk = new THREE.DirectionalLight("#fff", 1.4);
  dk.position.set(-4, 5, 6);
  D.add(dk);
  const chats = { web: liveChat(img.chatWeb, "web", "dark"), code: liveChat(img.chatCode, "code", "dark"), art: liveChat(img.chatArt, "art", "dark"), chat: liveChat(img.chatChat, "chat", "dark") };
  const skyTex = liveSky(720, 1050), timer = liveTimer(img.program, [149, 34, 502, 732]);
  const page = texture(img.strona);
  const shots = MODES.map((mode) => {
    const g = new THREE.Group();
    g.add(slab(12.8, 8, { color: "#23291f" }), panel(chats[mode].tex));
    let out = null, back = null;
    if (mode !== "chat") {
      const f = info[`chat-${mode}`].frame;
      const cover = panel(texture(Object.assign(document.createElement("canvas"), { width: 4, height: 4 })), f, { radius: 12 });
      cover.material = new THREE.MeshBasicMaterial({ color: "#1b1f1a", toneMapped: false });
      cover.position.z = 0.01;
      out = mode === "web" ? panel(chats.web.tex, f) : panel(mode === "code" ? timer.tex : skyTex.tex, [0, 0, f[2], f[3]], { size: [f[2], f[3]] });
      out.userData.home = cover.userData.home.clone();
      back = slab(f[2] / 100, f[3] / 100, { radius: 0.12, depth: 0.05, color: FRUIT[mode].rind });
      g.add(cover, out, back);
    }
    g.visible = false;
    D.add(g);
    return { mode, g, out, back };
  });

  // E: wszystko wraca do logo
  const F = scene();
  F.environmentIntensity = 0.8;
  const fk = new THREE.DirectionalLight("#fff3d6", 2.2);
  fk.position.set(-3, 4, 6);
  F.add(fk);
  const minis = MODES.map((mode, i) => {
    const g = new THREE.Group();
    g.add(slab(12.8, 8, { color: "#23291f" }), panel(texture([img.chatWeb, img.chatCode, img.chatArt, img.chatChat][i])));
    const s = slice(mode, { glow: 0.25 });
    F.add(g, s);
    return { g, s };
  });
  const logo = slice("chat", { glow: 0.22 });
  F.add(logo);
  const dust = points(500, "#ffdf8a", 0.05);
  F.add(dust);

  const backdrop = (color, a, x = W / 2, y = H / 2, r = 1000) => {
    k.fill("#0b0d0a");
    k.light(x, y, r, color, a, "lighter");
  };

  function sceneA(t) {
    backdrop("#4a3a08", 0.55 * seg(t, 0.2, 3, E.soft) + 0.2 * inOut(t, 4.4, 5, 5.1, 6.4), t < 7.5 ? W / 2 : lerp(W / 2, 560, seg(t, 7.4, 8.4)));
    const open = seg(t, 4.35, 5, E.in), go = seg(t, 5, 6.1, E.expo);
    yuzu.visible = t < 6.2;
    yuzu.scale.setScalar(1.55);
    yuzu.rotation.set(0.22 - 0.1 * open, 0.5 + t * 0.28, -0.2);
    const [top, low] = yuzu.userData.halves;
    top.position.y = open * 0.13 + go * 5;
    low.position.y = -open * 0.13 - go * 5;
    top.rotation.set(go * 0.8, 0, go * 0.5);
    low.rotation.set(-go * 0.7, 0, go * 0.4);
    const a = curve(t, [[0, -2.6], [2.6, -1.35], [5, -1], [7.4, -0.4]])[0];
    key.position.set(Math.sin(a) * 6, 3.2, Math.cos(a) * 6);
    key.intensity = 0.3 + 2.1 * seg(t, 0.2, 2.6, E.soft);
    rim.intensity = 60 * seg(t, 0, 1.6, E.soft) * (1 - 0.7 * seg(t, 6, 8));
    core.intensity = 45 * open * (1 - seg(t, 5.2, 7, E.soft));
    motes.visible = t < 8;
    motes.material.opacity = 0.85 * seg(t, 0.6, 2.8, E.soft) * (1 - seg(t, 6.4, 8, E.lin));
    motes.userData.place((i, v) => {
      const [p, r, y, s, z] = mote[i], q = r * (1 - 0.35 * seg(t, 1, 5, E.soft)) + go * 5 * z;
      v.set(Math.cos(p + t * s) * q, y + Math.sin(t * 0.5 + p) * 0.3, Math.sin(p + t * s) * q);
    });

    // Dziewięć cząstek rozlatuje się i zamienia w warstwy interfejsu
    burst.visible = t > 4.98 && t < 7.4;
    burst.scale.setScalar(1.5);
    burst.userData.rind.visible = burst.userData.pith.visible = t < 5.28;
    burst.userData.rind.scale.setScalar(1 + seg(t, 5, 5.3, E.in) * 0.4);
    burst.userData.pith.scale.setScalar(1 - seg(t, 5.05, 5.28, E.in));
    const set = seg(t, 6.9, 7.5, E.out);
    burst.userData.segs.forEach((m, i) => {
      const u = t - 5.05 - i * 0.03, part = parts[Math.min(i, 7)];
      const fly = E.out(clamp(u / 1.1)), land = E.io(clamp((u - 0.75) / 1));
      const h = m.userData.home;
      m.position.set(lerp(h.x * (1 + fly * 2.6), part.userData.home.x / 1.5, land), lerp(h.y * (1 + fly * 2.1), part.userData.home.y / 1.5, land), lerp(fly * 1.2 * (1 + (i % 3)), 0.12, land));
      m.rotation.set(fly * (1.5 + i * 0.3) * (1 - land), fly * (2 + (i % 4)) * (1 - land), 0);
      const z = 1 - seg(u, 1.35, 1.8, E.io);
      m.scale.set(z, z, z);
    });
    const born = seg(t, 5.9, 6.9, E.out);
    app.visible = t > 5.9;
    base.scale.set(born, born, 1);
    sheet.scale.copy(base.scale);
    parts.forEach((p, i) => {
      const q = clamp((t - 6.35 - i * 0.055) / 0.75), s = E.out(q);
      p.visible = q > 0;
      p.scale.set(lerp(0.2, 1, s), lerp(0.2, 1, s), 1);
      p.material.opacity = clamp(q * 3);
      p.position.copy(p.userData.home);
      p.position.z += (1 - s) * 2.4 + (1 - set) * (0.25 + i * 0.12);
    });
    sparks.visible = t > 5 && t < 7.7;
    sparks.material.opacity = 1 - seg(t, 6.9, 7.7, E.soft);
    sparks.userData.place((i, v) => {
      const { dir, to, d } = spark[i], u = t - 5, out = E.out(clamp(u / 1.3)), p = E.io(clamp((u - 0.5 - d) / 1.2));
      v.copy(dir).multiplyScalar(out).lerp(to, p);
    });
    // 7,5 s: okno odjeżdża w prawo, z lewej staje logo i nazwa
    const move = seg(t, 7.1, 8.2, E.io), dive = seg(t, 9.35, 10, E.in);
    app.position.set(move * 4.9, 0, -move * 3.4);
    app.rotation.set(0, -0.42 * move * (1 - dive), 0);
    const mk = seg(t, 7.5, 8.5, E.back);
    mark.visible = t > 7.5;
    mark.scale.setScalar(1.05 * mk + 0.0001);
    mark.position.set(-3.7, 1.25, 0.6);
    mark.rotation.set(0.12 * Math.sin(t), (1 - mk) * 4 + 0.32 * Math.sin(t * 0.9), -0.2 + (1 - mk) * 2);
    ripen(mark, t * 0.8, 0.1, 0.45);
    const [x, y, z, tx, ty] = curve(t, [[0, 2.2, 1.1, 11, 0, 0], [3, 0.8, 0.5, 7.2, 0, 0], [5, 0, 0.1, 5.7, 0, 0], [6.2, -0.8, 0.5, 12.5, 0, 0], [7.4, 0, 0, 14.6, 0, 0], [9.3, 0.5, 0.05, 13.4, 0, 0]]);
    // Nurkujemy w pole wiadomości
    const zoom = Math.exp(lerp(Math.log(1), Math.log(0.012), dive));
    const ax = 4.9 + 1.28;
    k.look(lerp(x, ax, dive), lerp(y, -0.3, dive), -3.4 * dive + z * zoom, lerp(tx, ax, dive), lerp(ty, -0.3, dive), -3.4 * dive - 0.01);
    k.draw(A, 0.6);
    if (t > 4.3) k.light(W / 2, H / 2, 420 + 900 * go, "#ffe07a", 0.8 * open * (1 - seg(t, 5, 6, E.out)));
    k.text("Yuzu", 566, 700, { size: 210, weight: 600, color: INK, p: t - 7.7, q: seg(t, 9.2, 9.65, E.lin), stagger: 0.07, spacing: -0.045 });
    k.text("AI, które mieszka na Twoim komputerze", 566, 776, { size: 34, weight: 500, font: "Figtree", spacing: 0, color: "#c9d0c0", p: t - 8, q: seg(t, 9.15, 9.6, E.lin), stagger: 0.012 });
  }

  function sceneC(t) {
    const u = (t - 10) / (3 * B), i = Math.min(3, Math.floor(u)), f = u - i;
    // Kamera zwalnia przy stacji i przyspiesza między nimi
    const travel = i + 0.13 * f + 0.87 * E.in(clamp((f - 0.62) / 0.38)) * (i < 3 ? 1 : 0) + (i === 0 ? -0.4 * (1 - seg(t, 10, 10.6)) : 0);
    const end = seg(t, 17.05, 17.5, E.in);
    const z = 10.6 - travel * 17, sway = Math.sin(travel * Math.PI) * 0.8;
    k.look(sway, 0.55, z - end * 12, sway * 0.4, 0.15, z - 11, Math.sin(travel * Math.PI) * -0.03, 38 + 10 * Math.sin(Math.PI * clamp((f - 0.55) / 0.45)) * (i < 3 ? 1 : 0));
    C.fog.color.set("#0b0d0a");
    backdrop(FRUIT[MODES[i]].rind, 0.2 * (1 - clamp((f - 0.8) * 5)), W / 2, H * 0.5, 1100);
    stations.forEach(({ mode, side, g, s, orbs, screen }, j) => {
      g.visible = Math.abs(j - travel) < 1.7;
      if (!g.visible) return;
      const q = t - 10 - j * 3 * B, enter = E.back(clamp((q + 0.25) / 1));
      resetSlice(s);
      // Ekran rozchyla się jak drzwi, zanim kamera przeleci obok
      const door = j < 3 ? seg(q, 1.2, 1.7, E.io) : 0;
      screen.position.x = side * (2.5 + door * 5.5 + (1 - seg(q, -0.35, 0.35, E.io)) * 4);
      screen.rotation.y = -side * (0.42 + door * 0.7);
      s.position.x = -side * (3.3 + door * 1.6);
      s.rotation.set(0, side * 0.42 + (1 - enter) * 2.4, q * 0.15);
      orbs.visible = mode === "art";
      const segs = s.userData.segs;
      if (mode === "web") {
        // Cząstki układają się w siatkę strony i wracają
        const p = seg(q, 0.35, 0.8, E.io) * (1 - seg(q, 1.25, 1.65, E.io));
        segs.forEach((m, n) => {
          m.position.lerp(V(((n % 3) - 1) * 0.6, (1 - Math.floor(n / 3)) * 0.56, 0.5), p);
          m.rotation.z = p * (((20 + 40 * n + 180) % 360) - 180) * (Math.PI / 180);
          m.scale.setScalar(1 - 0.22 * p);
        });
        s.userData.pith.scale.setScalar(1);
      } else if (mode === "code") {
        // Krok po kroku, jak kolejne linie programu
        segs.forEach((m, n) => {
          const p = Math.sin(Math.PI * clamp((q - 0.3 - n * 0.13) / 0.32));
          m.position.multiplyScalar(1 + p * 0.38);
          m.position.z += p * 0.45;
          m.material.emissiveIntensity = 0.15 + p * 0.8;
        });
      } else if (mode === "art") {
        const p = seg(q, 0.25, 0.95, E.back) * (1 - seg(q, 1.45, 1.8, E.io));
        segs.forEach((m, n) => {
          const an = (Math.PI * 2 * n) / 9 + p * 1.2;
          m.position.multiplyScalar(1 + p * 0.35).applyAxisAngle(V(0, 0, 1), p * 1.2);
          m.rotation.z = p * 1.2;
          m.position.z += p * 0.35 + Math.sin(an * 2 + t * 5) * 0.12 * p;
        });
        orbs.children.forEach((o, n) => {
          const an = (n / 9) * 6.283 - t * 2.6;
          o.position.set(Math.cos(an) * 1.45, Math.sin(an) * 1.14, 0.3 + Math.sin(an * 3) * 0.3);
          o.scale.setScalar(p + 0.001);
        });
      } else ripen(s, t * 1.6, 0.1, 0.9);
    });
    k.draw(C, 0.6);
    MODES.forEach((mode, j) => {
      const q = t - 10 - j * 3 * B;
      if (q < 0 || q > 1.9) return;
      const side = stations[j].side;
      k.text(FRUIT[mode].name, side > 0 ? 130 : W - 130, 960, { size: mode === "art" ? 124 : 150, align: side > 0 ? "left" : "right", color: INK, p: q - 0.1, q: seg(q, 1.35, 1.7, E.lin), stagger: 0.022, dur: 0.6 });
    });
  }

  // [pozycja x y z, cel x y z] na początku i końcu ujęcia
  const CAMS = {
    web: [[-3.6, -1.6, 6.2, -0.9, 0.9, 0], [3.2, -0.5, 8.6, 1.3, 0, 0.6]],
    code: [[-4.6, 3.6, 4.6, -1.6, 0.5, 0], [0.4, 1.2, 9.2, 1.4, 0, 0.6]],
    art: [[-4.4, 1.4, 5.6, -1.2, 0.9, 0], [2.2, -0.7, 10.6, 2.35, -0.55, 0.6]],
    chat: [[-2.4, 2.9, 5.8, 0.9, 1.5, 0], [0.9, 0.9, 8.4, 1.3, 0.75, 0]],
  };
  function sceneD(t) {
    const u = (t - 17.5) / (3 * B), i = Math.min(3, Math.floor(u)), f = u - i, q = f * 3 * B;
    const mode = MODES[i], shot = shots[i];
    backdrop(FRUIT[mode].rind, 0.26, W * 0.7, H * 0.4, 1200);
    shots.forEach((s, j) => (s.g.visible = j === i));
    chats[mode].update(clamp(0.1 + (0.9 * q) / (mode === "chat" ? 1.3 : 0.8)));
    if (mode === "art") skyTex.update(t);
    if (mode === "code") timer.update(q);
    if (shot.out) {
      const lift = seg(q, 0.62, 1.35, E.back);
      shot.out.visible = shot.back.visible = q > 0.62;
      shot.out.position.copy(shot.out.userData.home);
      shot.out.position.z = 0.05 + lift * 1.15;
      shot.out.scale.setScalar(lerp(0.75, 1, clamp(lift)));
      shot.back.position.copy(shot.out.position);
      shot.back.scale.copy(shot.out.scale);
    }
    const [a, b] = CAMS[mode], p = lerp(E.io(clamp(q / 1.6)), f, 0.35);
    const v = a.map((x, n) => lerp(x, b[n], p));
    k.look(...v, lerp(-0.05, 0.03, f));
    k.draw(D, 0.32);
    // Ciemny dół pod napis
    const g = c.createLinearGradient(0, H * 0.62, 0, H * 0.93);
    g.addColorStop(0, "rgba(11,13,10,0)");
    g.addColorStop(1, "rgba(11,13,10,.97)");
    c.fillStyle = g;
    c.fillRect(0, H * 0.62, W, H * 0.38);
    k.text(LINES[mode], 130, 980, { size: 116, align: "left", color: INK, p: q - 0.02, stagger: 0.018, dur: 0.5 });
  }

  const rd = rng(31), dusty = Array.from({ length: 500 }, () => [rd() * 6.283, 1.2 + rd() * 7, (rd() - 0.5) * 7, rd()]);
  function sceneE(t) {
    const q = t - 25, pull = seg(q, 0.1, 1.25, E.in), done = q >= 1.25;
    backdrop("#5a4508", 0.35 + 0.5 * seg(q, 1.2, 2.2), W / 2, 400, 1000);
    minis.forEach(({ g, s }, i) => {
      const a = (i / 4) * 6.283 + 0.6 + q * 0.7 + pull * 3.4, r = 5.6 * (1 - pull);
      g.visible = s.visible = !done;
      g.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.5, Math.sin(a) * r * 0.7 - 2);
      g.rotation.set(0.1, -Math.cos(a) * 0.5, pull * 1.5);
      g.scale.setScalar(0.36 * (1 - pull) + 0.001);
      s.position.set(Math.cos(a + 0.78) * r * 0.75, Math.sin(a + 0.78) * r * 0.42, Math.sin(a + 0.78) * r * 0.6 + 0.6);
      s.rotation.set(0.3, q * 1.5 + i, a);
      s.scale.setScalar(0.85 * (1 - pull * 0.6));
    });
    const L = seg(q, 1.25, 2.3, E.back);
    logo.visible = done;
    logo.scale.setScalar(1.62 * lerp(0.35, 1, L));
    logo.position.set(0, 1.25, 0);
    logo.rotation.set(0.16 * Math.sin(q * 0.8), (1 - clamp(L)) * 3 + 0.3 * Math.sin(q * 0.75 - 1), -0.2 + (1 - L) * 1.6);
    if (done) ripen(logo, q * 0.75, 0.12, 0.5);
    dust.material.opacity = 0.7;
    dust.userData.place((i, v) => {
      const [a, r, y, z] = dusty[i], d = q < 1.25 ? r * (1 - pull) : r * E.out(clamp((q - 1.25) / 2.6));
      v.set(Math.cos(a + q * 0.12) * d, 1.25 * (done ? 1 : 0) + y * (d / r), Math.sin(a + q * 0.12) * d - 1);
    });
    k.look(0, 0, 13.5 - 0.35 * q, 0, 0, 0);
    k.draw(F, 0.6);
    if (done) k.light(W / 2, 340, 900, "#ffe07a", 0.55 * (1 - seg(q, 1.25, 2.1)));
    k.text("YUZU AI", W / 2, 800, { size: 190, color: INK, p: q - 1.55, stagger: 0.05, dur: 0.8, spacing: -0.03 });
    k.text("Twoje AI. Twój komputer. Twoje zasady.", W / 2, 900, { size: 52, weight: 500, font: "Figtree", spacing: 0, color: "#d3d9ca", p: q - 2.3, stagger: 0.014, dur: 0.7 });
  }

  return {
    out: k.out,
    poster: 28.5,
    draw(t) {
      if (t < 10) sceneA(t);
      else if (t < 17.5) sceneC(t);
      else if (t < 25) sceneD(t);
      else sceneE(t);
      k.grain(t, 0.07);
      const black = 1 - seg(t, 0, 0.5, E.soft);
      if (black > 0) { c.globalAlpha = black; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    },
  };
}

function score(s) {
  s.echoTime(B * 0.75);
  // d-moll: ciemno na początku, F-dur na końcu
  s.drone(0, 5, 38, 0.13);
  s.pad(0.4, 4.4, [50, 57, 62, 65], 0.035, { cut: 300, open: 1400, attack: 2 });
  [0.8, 1.7, 2.5, 3.1, 3.7].forEach((t, i) => s.bell(t, [81, 86, 77, 84, 89][i], 0.045, { pan: [-0.5, 0.4, -0.2, 0.6, 0][i], decay: 2.4 }));
  s.riser(2.6, 5, 0.13);
  s.boom(5, 0.85);
  s.whoosh(5.05, 1.4, 0.3);
  const chords = [[46, 53, 58, 62, 65], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [50, 57, 62, 65, 69]];
  const root = [34, 29, 36, 38];
  for (let bar = 2; bar < 10; bar++) {
    const t = bar * 2.5, n = (bar - 2) % 4;
    s.pad(t, 2.5, chords[n], bar < 4 ? 0.036 : 0.044, { cut: bar < 4 ? 700 : 1100, open: 1900, attack: 0.25, release: 0.4 });
    if (bar >= 4) for (const [b, l] of [[0, 0.75], [0.75, 0.5], [1.5, 0.5], [2.25, 0.25], [2.5, 0.75], [3.5, 0.4]]) s.bass(t + b * B, l * B, root[n], 0.24, 420);
    else s.sub(t, 2.5, root[n] + 0, 0.26);
    const arp = [0, 2, 1, 3, 2, 4, 3, 1];
    for (let j = 0; j < 16; j++) if (bar >= 3) s.pluck(t + j * B / 4, chords[n][arp[j % 8]] + 12, 0.05 + 0.025 * (j % 4 === 0), { pan: Math.sin(j) * 0.5, cut: 1500 + bar * 180, decay: 0.24 });
    for (let b = 0; b < 4; b++) {
      if (bar >= 4) s.kick(t + b * B, 0.75);
      if (bar >= 4 && b % 2) s.clap(t + b * B, 0.2);
      if (bar >= 4) for (let h = 0; h < 4; h++) s.hat(t + (b + h / 4) * B, h === 2 ? 0.08 : 0.03);
    }
  }
  for (let i = 0; i < 9; i++) s.tick(6.1 + i * 0.075, 0.05, 1500 + i * 160, (i - 4) / 6);
  s.bell(7.5, 77, 0.1); s.bell(7.5, 84, 0.07); s.boom(7.5, 0.4);
  s.whoosh(10, 1, 0.34, 0, 0);
  for (const i of [1, 2, 3]) s.whoosh(10 + i * 3 * B - 0.05, 0.75, 0.26, i % 2 ? -0.8 : 0.8, i % 2 ? 0.8 : -0.8);
  for (let n = 0; n < 9; n++) s.tick(12.18 + n * 0.13, 0.07, 1200 + n * 120);
  s.whoosh(17.5, 0.9, 0.32, 0, 0); s.boom(17.5, 0.5);
  for (const i of [0, 1, 2]) {
    const t = 17.5 + i * 3 * B;
    for (let n = 0; n < 11; n++) s.tick(t + 0.04 + n * 0.055, 0.028, 2300 + (n * 577) % 900, 0.3 - (n % 3) * 0.3);
    s.pop(t + 0.68, 340 + i * 60, 0.2, 0.3);
    if (i) s.whoosh(t, 0.45, 0.18);
  }
  s.whoosh(17.5 + 9 * B, 0.45, 0.18); s.pop(23.2, 520, 0.15); s.pop(23.9, 620, 0.12);
  // Finał
  s.pad(25, 1.2, [46, 53, 58, 62], 0.04, { cut: 1600, open: 300, attack: 0.1, release: 0.1 });
  s.riser(25, 26.25, 0.15);
  s.boom(26.25, 0.95);
  s.pad(26.25, 3, [41, 53, 57, 60, 65, 69], 0.055, { cut: 2200, open: 700, attack: 0.05, release: 0.6 });
  s.sub(26.25, 3.4, 29, 0.32);
  [77, 81, 84, 89].forEach((n, i) => s.bell(26.25 + i * B / 2, n, 0.085, { pan: i / 4 - 0.4, decay: 2.6 }));
  s.bell(27.3, 93, 0.04);
}

run({ title: "Yuzu: AI lives here", file: "YUZU_AD_01", build, score, loud: 0.19, blur: (t) => { const f = (t - 10) % (3 * B); return (t > 9.65 && t < 10.1) || (t > 10 && t < 17.5 && f > 1.05) ? 12 : (t > 4.9 && t < 8.3) || (t > 9.3 && t < 10.3) || (t > 10 && t < 17.5 && f > 1.05) || (t > 25.3 && t < 27.2) ? 4 : t > 10 && t < 25 && f < 0.5 ? 2 : 1; } });
