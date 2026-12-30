// Wspólny silnik reklam: scena 3D, owoce, ekrany Yuzu, typografia. Każda klatka zależy tylko od czasu.
import * as THREE from "three";
import bric from "../../app/fonts/bricolage-grotesque-latin-wght-normal.woff2";
import bricExt from "../../app/fonts/bricolage-grotesque-latin-ext-wght-normal.woff2";
import fig from "../../app/fonts/figtree-latin-wght-normal.woff2";
import figExt from "../../app/fonts/figtree-latin-ext-wght-normal.woff2";
import skySource from "./demo/grafika.html";
import info from "./img/info.json";
export { THREE, info };

export const W = 1920, H = 1080;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Kolory z app/style.css
export const FRUIT = {
  web: { rind: "#f08c1a", flesh: "#ffc476", name: "Strony" },
  code: { rind: "#3f7f3a", flesh: "#bfdf8b", name: "Programy" },
  art: { rind: "#c4404d", flesh: "#ffaea6", name: "Grafika i animacja" },
  chat: { rind: "#f7c613", flesh: "#ffe27a", name: "Rozmowa" },
};
// Miąższ w 3D: głębszy odcień, bo światło i tak go rozjaśnia.
const JUICE = { web: "#ff9f2e", code: "#9ccc4a", art: "#ff6f6c", chat: "#ffc91f" };
export const MODES = ["web", "code", "art", "chat"];

// --- Matematyka ---
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, p) => a + (b - a) * p;
export const E = {
  lin: (p) => p,
  out: (p) => 1 - (1 - p) ** 4,
  in: (p) => p ** 3,
  io: (p) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2),
  soft: (p) => p * p * (3 - 2 * p),
  expo: (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p)),
  // Sprężyna: lekko przestrzela i siada.
  back: (p) => (p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(9.5 * p)),
};
export const seg = (t, a, b, ease = E.out) => ease(clamp((t - a) / (b - a)));
export const inOut = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d, E.in));
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Płynna krzywa przez klucze [czas, liczby...]; prędkość jest ciągła, więc kamera nie szarpie.
export function curve(t, keys) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (t > keys[i + 1][0]) i++;
  const [k0, k1] = [keys[i], keys[i + 1]];
  const h = k1[0] - k0[0], u = (t - k0[0]) / h, u2 = u * u, u3 = u2 * u;
  const slope = (j, c) => {
    if (j === 0 || j === n - 1) return 0;
    const [a, b, d] = [keys[j - 1], keys[j], keys[j + 1]];
    const l = (b[c] - a[c]) / (b[0] - a[0]), r = (d[c] - b[c]) / (d[0] - b[0]);
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  };
  return k0.slice(1).map((v, c) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * slope(i, c + 1) + (-2 * u3 + 3 * u2) * k1[c + 1] + (u3 - u2) * h * slope(i + 1, c + 1));
}

// --- Zasoby ---
export async function loadFonts() {
  const ext = { unicodeRange: "U+0100-02FF, U+1E00-1EFF, U+20A0-20CF" };
  const faces = [["Bricolage", bric, {}], ["Bricolage", bricExt, ext], ["Figtree", fig, {}], ["Figtree", figExt, ext]].map(([name, url, more]) => new FontFace(name, `url(${url})`, { weight: "200 900", ...more }));
  for (const f of faces) document.fonts.add(await f.load());
}
export const loadImage = (url) =>
  new Promise((ok, bad) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = bad;
    i.src = url;
  });
export const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

const from = skySource.indexOf("const random"), to = skySource.indexOf("const canvas =");
// Ten sam kod, który widać w oknie Yuzu.
export const sky = new Function(skySource.slice(from, to) + "return sky;")();

export function texture(source) {
  const t = new THREE.Texture(source);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
// Wycina element z jednolitego tła zrzutu (z zachowaniem miękkich krawędzi), żeby leciały same litery, a nie prostokąty.
export function cutout(image, [x, y, w, h], size, unit = 100) {
  const s = image.width / size[0], pw = Math.round(w * s), ph = Math.round(h * s);
  const cv = document.createElement("canvas");
  cv.width = pw;
  cv.height = ph;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(image, Math.round(x * s), Math.round(y * s), pw, ph, 0, 0, pw, ph);
  const src = cx.getImageData(0, 0, pw, ph).data, out = new Uint8Array(pw * ph * 4);
  const bg = [...src.slice(0, 3)]; // tło to kolor narożnika
  for (let row = 0; row < ph; row++)
    for (let col = 0; col < pw; col++) {
      const i = (row * pw + col) * 4, o = ((ph - 1 - row) * pw + col) * 4;
      const far = Math.max(...bg.map((v, n) => Math.abs(src[i + n] - v)));
      const a = clamp((far - 5) / 60);
      for (let n = 0; n < 3; n++) out[o + n] = a ? clamp((src[i + n] - bg[n] * (1 - a)) / a, 0, 255) : bg[n];
      out[o + 3] = a * 255;
    }
  const t = new THREE.DataTexture(out, pw, ph);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / unit, h / unit), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide });
  m.castShadow = true;
  m.renderOrder = 2;
  m.userData.size = [w / unit, h / unit];
  m.userData.home = V((x + w / 2 - size[0] / 2) / unit, (size[1] / 2 - y - h / 2) / unit, 0);
  return m;
}
// Ruchomy ekran: draw(ctx, w, h, t) maluje go przed klatką.
export function live(w, h, draw) {
  const c = canvas(w, h);
  const ctx = c.getContext("2d");
  const tex = texture(c);
  let last = null;
  return { tex, update(t) { if (t === last) return; last = t; draw(ctx, w, h, t); tex.needsUpdate = true; } };
}
export const liveSky = (w = 640, h = 933) => live(w, h, (c, w, h, t) => sky(c, w, h, t));
export function liveTimer(image, crop = [70, 60, 660, 680]) {
  const [, , dw] = info.program.dial;
  const k = 1.5;
  return live(crop[2] * k, crop[3] * k, (c, w, h, t) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(image, crop[0] * k, crop[1] * k, w, h, 0, 0, w, h);
    c.setTransform(k, 0, 0, k, -crop[0] * k, -crop[1] * k);
    const [x, y, s] = info.program.dial;
    const left = 1044 - t * 9; // przyspieszony zegar
    c.strokeStyle = "#b8ec6a";
    c.lineWidth = 18;
    c.lineCap = "round";
    c.beginPath();
    c.arc(x + dw / 2, y + s / 2, 155, -Math.PI / 2, -Math.PI / 2 + (left / 1500) * Math.PI * 2);
    c.stroke();
    c.fillStyle = "#eaf6dc";
    c.font = "600 76px Figtree";
    c.fontVariantNumeric = "tabular-nums";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const n = Math.max(0, Math.floor(left)), two = (v) => String(v).padStart(2, "0");
    c.fillText(`${two(Math.floor(n / 60))}:${two(n % 60)}`, x + dw / 2, y + s / 2 + 4);
  });
}
// Prawdziwy ekran odpowiedzi, odsłaniany tak, jak pisze go Yuzu: linia po linii, na końcu Wynik.
export function liveChat(image, mode, theme) {
  const r = info[`chat-${mode}`];
  const bg = theme === "dark" ? { page: "#151814", side: "#1b1f1a" } : { page: "#fdfefb", side: "#f5f7ee" };
  return live(1920, 1200, (c, w, h, p) => {
    c.drawImage(image, 0, 0, w, h);
    c.save();
    c.scale(1.5, 1.5);
    const cy = r.composer[1];
    if (mode === "chat") {
      const [x, y, tw, th] = r.text;
      const line = 26, done = p * (th / line + 1);
      const row = Math.floor(done);
      c.fillStyle = bg.page;
      c.fillRect(x - 4, y + (row + 1) * line, tw + 8, cy - 8 - y - (row + 1) * line);
      c.fillRect(x - 4 + tw * (done - row), y + row * line, tw, line);
      if (p < 1) c.fillRect(x - 10, y + th + 1, 90, 36);
    } else {
      const [x, y, fw] = r.figure;
      const line = 23.1, top = y + 42, rows = (cy - top) / line, done = p * 1.25 * rows, row = Math.floor(done);
      c.fillStyle = bg.side;
      if (done < rows) {
        const ly = top + row * line;
        c.fillRect(x + 1, Math.min(ly + line, cy - 2), fw - 2, Math.max(0, cy - 2 - ly - line));
        c.fillRect(x + 14 + fw * (done - row), ly, fw * (1 - done + row) - 15, Math.min(line, cy - 2 - ly));
      }
    }
    c.restore();
  });
}

// --- Tekstury skórki i miąższu ---
function dimples(seed = 5) {
  const c = canvas(2048, 1024), x = c.getContext("2d"), r = rng(seed);
  x.scale(2, 2);
  x.fillStyle = "#b8b8b8";
  x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9000; i++) {
    const v = r(), py = Math.acos(1 - 2 * r()) / Math.PI * 512, px = r() * 1024;
    const s = 1 + r() * 2, wide = Math.min(4, 1 / Math.max(0.12, Math.sin((py / 512) * Math.PI)));
    for (const off of [0, -1024, 1024]) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, s);
      g.addColorStop(0, `rgba(40,40,40,${0.35 + v * 0.45})`);
      g.addColorStop(1, "rgba(150,150,150,0)");
      x.save();
      x.translate(px + off, py);
      x.scale(wide, 1);
      x.fillStyle = g;
      x.fillRect(-s, -s, 2 * s, 2 * s);
      x.restore();
    }
  }
  return c;
}
// Soczyste komórki: kropelki ułożone promieniście, jak w prawdziwym cytrusie.
function pulp(kind) {
  const n = 1024, c = canvas(n, n), x = c.getContext("2d"), r = rng(21);
  x.fillStyle = kind === "bump" ? "#4a4a4a" : "#dcdcdc";
  x.fillRect(0, 0, n, n);
  x.translate(n / 2, n / 2);
  for (let i = 0; i < 3600; i++) {
    const a = r() * Math.PI * 2, d = (0.1 + 0.66 * Math.sqrt(r())) * (n / 2), len = 16 + r() * 34, wid = 3.5 + r() * 5;
    x.save();
    x.rotate(a);
    x.translate(d, 0);
    const g = x.createRadialGradient(len * 0.2, -wid * 0.3, 0, 0, 0, len);
    const top = kind === "bump" ? 255 : 255, low = kind === "bump" ? 60 : 196;
    g.addColorStop(0, `rgba(${top},${top},${top},.75)`);
    g.addColorStop(0.9, `rgba(${low},${low},${low},.35)`);
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(0, 0, len, wid, 0, 0, 7);
    x.fill();
    x.restore();
  }
  return c;
}
let maps;
function fruitMaps() {
  if (maps) return maps;
  const data = (c) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const color = data(pulp("color"));
  color.colorSpace = THREE.SRGBColorSpace;
  return (maps = { skin: data(dimples()), bump: data(pulp("bump")), color });
}

// --- Owoce. Proporcje plasterka są z funkcji slice() w app/app.js ---
let segmentGeo;
function segments() {
  if (segmentGeo) return segmentGeo;
  const rad = Math.PI / 180, k = 1 / 48, list = [];
  for (let i = 0; i < 9; i++) {
    const a = 40 * i - 90, b = a + 40;
    const s = new THREE.Shape();
    const pt = (r, d) => [r * k * Math.cos(d * rad), -r * k * Math.sin(d * rad)];
    s.moveTo(...pt(8.4, (a + b) / 2));
    s.lineTo(...pt(34.6, a + 5.4));
    for (let j = 1; j <= 12; j++) s.lineTo(...pt(34.6, lerp(a + 5.4, b - 5.4, j / 12)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.036, bevelSegments: 4, curveSegments: 4 });
    g.translate(0, 0, -0.065);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let j = 0; j < p.count; j++) uv.setXY(j, (p.getX(j) + p.getZ(j) + 1) / 2, (p.getY(j) + p.getZ(j) + 1) / 2); // przesunięcie o z: bez smug na bokach
    const mid = (a + b) / 2;
    const c = V(23 * k * Math.cos(mid * rad), -23 * k * Math.sin(mid * rad), 0);
    g.translate(-c.x, -c.y, 0);
    list.push({ g, c });
  }
  return (segmentGeo = list);
}
export function fleshMaterial(color, glow = 0.18) {
  const m = fruitMaps();
  return new THREE.MeshPhysicalMaterial({ color, map: m.color, bumpMap: m.bump, bumpScale: 2.2, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.16, emissive: color, emissiveIntensity: glow, emissiveMap: m.color });
}
export const skinMaterial = (color) => new THREE.MeshPhysicalMaterial({ color, bumpMap: fruitMaps().skin, bumpScale: 2.4, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.32 });

// Plasterek: group.userData = { segs, rind, pith }
export function slice(mode, { glow = 0.18 } = {}) {
  const { rind } = FRUIT[mode];
  const g = new THREE.Group();
  const profile = [[0.86, -0.1], [0.875, -0.14], [0.93, -0.15], [0.98, -0.11], [1, -0.05], [1, 0.05], [0.98, 0.11], [0.93, 0.15], [0.875, 0.14], [0.86, 0.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const ring = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(36), 128), skinMaterial(rind));
  ring.geometry.rotateX(Math.PI / 2);
  const pith = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.2, 96), new THREE.MeshStandardMaterial({ color: "#efead6", roughness: 0.8, emissive: "#fdfbef", emissiveIntensity: glow * 0.12 }));
  pith.geometry.rotateX(Math.PI / 2);
  const segs = segments().map(({ g: geo, c }) => {
    const m = new THREE.Mesh(geo, fleshMaterial(JUICE[mode], glow));
    m.userData.home = c;
    m.position.copy(c);
    return m;
  });
  g.add(ring, pith, ...segs);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.userData = { segs, rind: ring, pith };
  return g;
}
export function resetSlice(s) {
  for (const m of s.userData.segs) {
    m.position.copy(m.userData.home);
    m.rotation.set(0, 0, 0);
    m.scale.setScalar(1);
  }
}
// Kolejne cząstki dojrzewają, jak przy „Yuzu myśli”.
export function ripen(s, t, low = 0.05, high = 0.75) {
  s.userData.segs.forEach((m, i) => {
    const p = (((t - i * 0.15) / 1.35) % 1 + 1) % 1;
    m.material.emissiveIntensity = lerp(low, high, p < 0.25 ? p * 4 : 1 - (p - 0.25) / 0.75);
  });
}
// Cały owoc z dwóch połówek; każda ma prawdziwy przekrój.
export function fruit(mode) {
  const { rind } = FRUIT[mode];
  const g = new THREE.Group();
  // Jedna kula podzielona na pół po policzeniu normalnych, żeby na łączeniu nie było szwu.
  const whole = new THREE.SphereGeometry(1, 160, 96);
  {
    const p = whole.attributes.position, nrm = whole.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const pole = Math.exp(-(1 - Math.abs(y)) * 60), a = Math.atan2(z, x);
      const r = 1 + 0.01 * Math.sin(a * 5 + y * 2) * (1 - y * y) - 0.05 * pole;
      p.setXYZ(i, x * r, y * r * 0.95, z * r);
      const tilt = 0.55 * pole * Math.sign(y), n = V(x - x * tilt * 3 * Math.sign(y), y, z - z * tilt * 3 * Math.sign(y)).normalize();
      nrm.setXYZ(i, n.x, n.y, n.z);
    }
  }
  const half = whole.index.count / 2;
  const halves = [0, 1].map((side) => {
    const h = new THREE.Group();
    const geo = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(whole.attributes)) geo.setAttribute(name, attr);
    geo.setIndex(new THREE.BufferAttribute(whole.index.array.slice(side * half, (side + 1) * half), 1));
    const dome = new THREE.Mesh(geo, skinMaterial(rind));
    const face = slice(mode);
    face.scale.set(0.965, 0.965, 0.4);
    face.rotation.x = side ? -Math.PI / 2 : Math.PI / 2;
    h.add(dome, face);
    h.userData = { dome, face };
    dome.castShadow = true;
    return h;
  });
  const nub = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12), new THREE.MeshStandardMaterial({ color: "#5d6b2c", roughness: 0.8 }));
  nub.scale.y = 0.4;
  nub.position.y = 0.9;
  halves[0].add(nub);
  g.add(...halves);
  g.userData = { halves };
  return g;
}

// --- Ekrany. Jednostka to 100 px aplikacji, środek okna leży w (0, 0) ---
export function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
// Wycinek obrazu o wymiarach size, w pikselach aplikacji.
export function panel(tex, rect = [0, 0, 1280, 800], { size = [1280, 800], radius = 12, unit = 100 } = {}) {
  const [rx, ry, rw, rh] = rect, w = rw / unit, h = rh / unit;
  const geo = new THREE.ShapeGeometry(roundRect(w, h, Math.min(radius / unit, w / 2, h / 2)), 10);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (rx + p.getX(i) * unit + rw / 2) / size[0], 1 - (ry + rh / 2 - p.getY(i) * unit) / size[1]);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, side: THREE.DoubleSide }));
  m.userData.home = V((rx + rw / 2 - size[0] / 2) / unit, (size[1] / 2 - ry - rh / 2) / unit, 0);
  m.userData.size = [w, h];
  m.position.copy(m.userData.home);
  return m;
}
// Cienka obudowa pod ekran, łapie światło na krawędzi.
export function slab(w, h, { radius = 0.14, depth = 0.1, color = "#20251f", roughness = 0.35, metalness = 0.6 } = {}) {
  const g = new THREE.ExtrudeGeometry(roundRect(w, h, radius), { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 });
  g.translate(0, 0, -depth - 0.036);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function device(tex, options) {
  const g = new THREE.Group(), p = panel(tex);
  g.add(slab(12.8, 8, options), p);
  g.userData.screen = p;
  return g;
}

// --- Światło ---
export function studio(renderer, boxes, ambient = "#000") {
  const s = new THREE.Scene();
  s.background = new THREE.Color(ambient);
  for (const [pos, size, color, power] of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const gen = new THREE.PMREMGenerator(renderer);
  return gen.fromScene(s, 0.02).texture;
}
let dotTex;
export function points(n, color, size, blend = THREE.AdditiveBlending) {
  if (!dotTex) {
    const c = canvas(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.25, "rgba(255,255,255,.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    dotTex = new THREE.CanvasTexture(c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: dotTex, color, size, transparent: true, depthWrite: false, blending: blend }));
  m.frustumCulled = false;
  m.userData.place = (fn) => {
    const a = geo.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      fn(i, v);
      a.setXYZ(i, v.x, v.y, v.z);
    }
    a.needsUpdate = true;
  };
  return m;
}
export const fade = (o, a) => {
  o.visible = a > 0.003;
  o.traverse((m) => {
    if (!m.material) return;
    m.material.transparent = true;
    m.material.opacity = a;
  });
};

// --- Płótno końcowe ---
export function stage({ alpha = true, exposure = 1, shadows = false, tone = THREE.ACESFilmicToneMapping } = {}) {
  const out = canvas(W, H), c = out.getContext("2d", { alpha: false });
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = tone;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap; // jedyny tryb z regulowaną miękkością cienia
  const cam = new THREE.PerspectiveCamera(35, W / H, 0.05, 400);
  const small = canvas(480, 270), s = small.getContext("2d");
  const noise = canvas(256, 256), n = noise.getContext("2d"), d = n.createImageData(256, 256), r = rng(3);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = 128 + (r() - 0.5) * 150;
    d.data[i + 3] = 255;
  }
  n.putImageData(d, 0, 0);
  const k = {
    out, c, renderer, cam,
    look(px, py, pz, tx, ty, tz, roll = 0, fov = 35) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
      cam.position.set(px, py, pz);
      cam.up.set(Math.sin(roll), Math.cos(roll), 0);
      cam.lookAt(tx, ty, tz);
      cam.updateMatrixWorld();
    },
    shade: 0, // winieta kładziona przed napisami, żeby nie gasiła liter
    draw(scene, bloom = 0) {
      renderer.render(scene, cam);
      c.drawImage(renderer.domElement, 0, 0);
      if (!bloom) return void (k.shade && k.vignette(k.shade));
      s.globalCompositeOperation = "copy";
      s.filter = "brightness(.72) contrast(2.1) blur(9px)";
      s.drawImage(renderer.domElement, 0, 0, 480, 270);
      s.filter = "none";
      c.save();
      c.globalCompositeOperation = "screen";
      c.globalAlpha = bloom;
      c.imageSmoothingQuality = "high";
      c.drawImage(small, 0, 0, W, H);
      c.restore();
      if (k.shade) k.vignette(k.shade);
    },
    fill(color) {
      c.globalAlpha = 1;
      c.fillStyle = color;
      c.fillRect(0, 0, W, H);
    },
    light(x, y, r, color, a = 1, mode = "screen") {
      if (a <= 0) return;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(0.35, color + "66");
      g.addColorStop(1, color + "00");
      c.save();
      c.globalCompositeOperation = mode;
      c.globalAlpha = a;
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.restore();
    },
    vignette(a, color = "0,0,0") {
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.12);
      g.addColorStop(0, `rgba(${color},0)`);
      g.addColorStop(1, `rgba(${color},${a})`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    },
    grain(t, a = 0.05) {
      const r = rng(Math.round(t * 30) + 11), ox = Math.floor(r() * 256), oy = Math.floor(r() * 256);
      c.save();
      c.globalCompositeOperation = "overlay";
      c.globalAlpha = a;
      for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) c.drawImage(noise, x, y);
      c.restore();
    },
    project(v) {
      const p = v.clone().project(cam);
      return [(p.x + 1) * W / 2, (1 - p.y) * H / 2, p.z];
    },
    // Napis na zmiennym kroju: litera wyostrza się, tężeje od cienkiej do docelowej grubości i siada na linii.
    // punch: mocniejszy wariant, litery wyskakują zza krawędzi. p to czas od startu, q znikanie 0..1.
    text(str, x, y, { size = 100, weight = 600, font = "Bricolage", color = "#fff", align = "center", spacing = -0.03, p = 9, q = 0, stagger = 0.028, dur = 0.75, punch = false } = {}) {
      if (p <= 0 || q >= 1) return;
      c.save();
      c.font = `${weight} ${size}px ${font}`;
      c.letterSpacing = `${spacing * size}px`;
      c.textBaseline = "alphabetic";
      const width = c.measureText(str).width - spacing * size;
      const left = align === "center" ? x - width / 2 : align === "right" ? x - width : x;
      const spots = [...str].map((ch, i) => c.measureText(str.slice(0, i + 1)).width - c.measureText(ch).width);
      const wide = [...str].map((ch) => c.measureText(ch).width - spacing * size);
      c.letterSpacing = "0px";
      if (punch) {
        c.beginPath();
        c.rect(left - size, y - size * 1.02, width + size * 2, size * 1.34);
        c.clip();
      }
      c.fillStyle = color;
      c.textAlign = "center";
      const fresh = p < stagger * str.length + dur * 1.3;
      [...str].forEach((ch, i) => {
        if (ch === " ") return;
        const raw = clamp((p - i * stagger) / (dur * 1.25));
        if (raw <= 0) return;
        const a = punch ? 1 - Math.exp(-7 * raw) * Math.cos(6.2 * raw) * (raw >= 1 ? 0 : 1) : E.expo(raw);
        const gone = E.soft(clamp(q * 1.35 - (i / str.length) * 0.35));
        if (gone >= 1) return;
        c.save();
        c.translate(left + spots[i] + wide[i] / 2 + (punch ? 0 : (i - str.length / 2) * (1 - a) * size * 0.05), y + (1 - a) * size * (punch ? 1.1 : 0.34) - gone * size * 0.22);
        if (punch) c.rotate((1 - a) * 0.16);
        if (fresh) c.font = `${Math.round(lerp(220, weight, clamp(E.out(raw))))} ${size}px ${font}`;
        c.globalAlpha = (punch ? 1 : clamp(raw * 3.2)) * (1 - gone);
        const soft = (punch ? 0 : (1 - a) * size * 0.11) + gone * size * 0.1;
        if (soft > 0.4) c.filter = `blur(${soft.toFixed(1)}px)`;
        c.fillText(ch, 0, 0);
        c.restore();
      });
      c.restore();
    },
  };
  return k;
}
// Płaski plasterek z logo do przejść 2D.
export function flatSlice(c, x, y, r, mode, spin = 0) {
  const { rind, flesh } = FRUIT[mode], k = r / 48, rad = Math.PI / 180;
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.scale(k, k);
  const disc = (s, color) => { c.fillStyle = color; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); };
  disc(48, rind);
  disc(42, "#fdfefb");
  c.fillStyle = c.strokeStyle = flesh;
  c.lineWidth = 3;
  c.lineJoin = "round";
  for (let i = 0; i < 9; i++) {
    const a = 40 * i - 90;
    c.beginPath();
    c.moveTo(8 * Math.cos((a + 20) * rad), 8 * Math.sin((a + 20) * rad));
    c.arc(0, 0, 35, (a + 5) * rad, (a + 35) * rad);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}
