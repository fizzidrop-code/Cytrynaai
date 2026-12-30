// Film 3: YOUR AI. YOUR COMPUTER. 80 BPM, takt = 3 s. Jeden komputer, dużo ciszy, jedno źródło światła.
import { THREE, V, W, H, E, MODES, FRUIT, info, clamp, lerp, seg, inOut, rng, curve, stage, studio, slice, resetSlice, ripen, panel, slab, points, roundRect, loadImage, texture, liveSky, liveTimer, liveChat } from "./kit.js";
import { run } from "./player.js";
import startChat from "./img/dark-start-chat.webp";
import chatChat from "./img/dark-chat-chat.webp";
import strona from "./img/strona.webp";
import program from "./img/program.webp";

const INK = "#f1f3ea";
const DO = { web: "Tworzy", code: "Programuje", art: "Rysuje", chat: "Rozmawia" };

async function build() {
  const k = stage({ exposure: 1.3 });
  const { c } = k;
  k.shade = 0.55;
  const [startI, chatI, stronaI, programI] = await Promise.all([startChat, chatChat, strona, program].map(loadImage));
  const S = new THREE.Scene();
  S.environment = studio(k.renderer, [
    [[0, 7, -5], [14, 0.9], "#fff6e2", 16],
    [[-9, 3, 1], [0.7, 9], "#ffffff", 10],
    [[9, 2, 3], [0.5, 7], "#ffe2a0", 7],
  ], "#010101");

  // --- Komputer ---
  const LW = 6.6, LD = 4.5;
  function laptop() {
    const g = new THREE.Group();
    const metal = new THREE.MeshPhysicalMaterial({ color: "#5b5e5c", metalness: 1, roughness: 0.34, clearcoat: 0.25, clearcoatRoughness: 0.5 });
    const body = (depth, mat) => {
      const geo = new THREE.ExtrudeGeometry(roundRect(LW, LD, 0.28), { depth, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 5, curveSegments: 20 });
      geo.rotateX(-Math.PI / 2);
      return new THREE.Mesh(geo, mat);
    };
    // Podświetlenie świeci w szczelinach między klawiszami
    const wellMat = new THREE.MeshStandardMaterial({ color: "#0c0d0c", roughness: 0.7, emissive: "#ffc94a", emissiveIntensity: 0 });
    const base = body(0.14, metal);
    base.position.y = 0.05;
    g.add(base);
    const top = 0.232;
    const well = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(5.9, 2.2, 0.08)), wellMat);
    well.rotation.x = -Math.PI / 2;
    well.position.set(0, top - 0.005, -0.72);
    g.add(well);
    const keyGeo = new THREE.ExtrudeGeometry(roundRect(0.34, 0.34, 0.05), { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
    keyGeo.rotateX(-Math.PI / 2);
    const keyMat = new THREE.MeshStandardMaterial({ color: "#1a1c1a", roughness: 0.6 });
    const keys = new THREE.InstancedMesh(keyGeo, keyMat, 14 * 5 + 1), o = new THREE.Object3D();
    let n = 0;
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 14; i++) {
        const space = r === 4 && i >= 4 && i <= 8;
        o.position.set((i - 6.5) * 0.415, top, -1.55 + r * 0.415);
        o.scale.set(space ? 0.0001 : 1, 1, 1);
        o.updateMatrix();
        keys.setMatrixAt(n++, o.matrix);
      }
    o.position.set(-0.207, top, -1.55 + 4 * 0.415);
    o.scale.set(5.9, 1, 1);
    o.updateMatrix();
    keys.setMatrixAt(n, o.matrix);
    g.add(keys);
    const pad = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(2.3, 1.25, 0.09)), new THREE.MeshPhysicalMaterial({ color: "#4b4e4c", metalness: 1, roughness: 0.22 }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, top + 0.001, 1.28);
    g.add(pad);
    const lid = new THREE.Group();
    lid.position.set(0, 0.24, -LD / 2 + 0.03);
    const shell = body(0.06, metal);
    shell.position.set(0, 0.035, LD / 2 - 0.03);
    lid.add(shell);
    const bezel = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(LW - 0.08, LD - 0.08, 0.26), 12), new THREE.MeshPhysicalMaterial({ color: "#040504", roughness: 0.7 }));
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(0, -0.002, LD / 2 - 0.03);
    lid.add(bezel);
    const screen = panel(texture(startI));
    screen.scale.setScalar(6.25 / 12.8);
    screen.rotation.x = Math.PI / 2;
    screen.position.set(0, -0.006, LD / 2 - 0.02);
    lid.add(screen);
    g.add(lid);
    // Plasterek na klapie, jak znak na obudowie
    const badge = slice("chat", { glow: 0 });
    badge.scale.set(0.34, 0.34, 0.03);
    badge.rotation.x = -Math.PI / 2;
    badge.position.set(0, 0.135, LD / 2 - 0.03);
    lid.add(badge);
    g.userData = { lid, screen, wellMat };
    return g;
  }
  const real = laptop(), ghost = laptop(), under = new THREE.Group();
  under.add(ghost);
  under.scale.y = -1;
  S.add(real, under);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: "#030403", toneMapped: false, transparent: true, opacity: 0.84 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.002;
  S.add(floor);

  const glow = new THREE.PointLight("#ffd35c", 0, 18);
  S.add(glow);
  const front = new THREE.DirectionalLight("#fff4dc", 0.5);
  front.position.set(-3, 6, 7);
  S.add(front);

  // --- Strumień światła i logo ---
  const logo = slice("chat", { glow: 0.3 });
  S.add(logo);
  const beamTex = (() => {
    const b = Object.assign(document.createElement("canvas"), { width: 256, height: 256 }), x = b.getContext("2d");
    for (let y = 0; y < 256; y++) {
      const g = x.createLinearGradient(0, 0, 256, 0), v = Math.sin((y / 255) * Math.PI) ** 0.8 * (y / 255) ** 0.6;
      g.addColorStop(0, "rgba(255,210,90,0)");
      g.addColorStop(0.5, `rgba(255,220,120,${v})`);
      g.addColorStop(1, "rgba(255,210,90,0)");
      x.fillStyle = g;
      x.fillRect(0, y, 256, 1);
    }
    return new THREE.CanvasTexture(b);
  })();
  const beams = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    S.add(m);
    return m;
  });
  const FL = 900, flow = points(FL, "#ffd76a", 0.055), rf = rng(5);
  S.add(flow);
  const seeds = Array.from({ length: FL }, () => [rf(), rf() - 0.5, rf(), rf() * 6.283, rf()]);
  const AIR = 160, air = points(AIR, "#cfd3c4", 0.03), airs = Array.from({ length: AIR }, () => [(rf() - 0.5) * 16, rf() * 7, (rf() - 0.5) * 9, rf() * 6]);
  S.add(air);

  // --- Granica: krąg i kopuła wokół komputera ---
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0045, 10, 240), new THREE.MeshBasicMaterial({ color: "#ffd45e", transparent: true }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  S.add(ring);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { a: { value: 0 }, h: { value: 0 } },
      vertexShader: "varying vec3 n,v;varying float y;void main(){y=position.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
      fragmentShader: "uniform float a,h;varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(n,v)),3.2);float s=smoothstep(.05,0.,abs(y-h))*.5;float m=step(y,h);gl_FragColor=vec4(vec3(1.,.82,.36)*(f*.75*m+s*m),1.)*a;}",
    }),
  );
  S.add(dome);

  // --- Cztery szklane sceny ---
  const skyT = liveSky(720, 1050), timerT = liveTimer(programI, [149, 34, 502, 732]), talk = liveChat(chatI, "chat", "dark");
  const cs = info["chat-chat"].text;
  const panes = MODES.map((mode, i) => {
    const g = new THREE.Group();
    const p = mode === "web" ? panel(texture(stronaI), [140, 0, 1000, 820], { size: info.strona.size, unit: 270, radius: 26 })
      : mode === "code" ? panel(timerT.tex, [0, 60, 502, 610], { size: [502, 732], unit: 200, radius: 18 })
      : mode === "art" ? panel(skyT.tex, [0, 0, 502, 732], { size: [502, 732], unit: 240, radius: 22 })
      : panel(talk.tex, [cs[0] - 34, 40, cs[2] + 62, 430], { unit: 215, radius: 18 });
    p.position.set(0, 0, 0.01);
    const [w, h] = p.userData.size;
    const glass = slab(w + 0.12, h + 0.12, { radius: 0.12, depth: 0.05, color: "#8d918c", roughness: 0.15, metalness: 0.9 });
    const s = slice(mode, { glow: 0.35 });
    s.scale.setScalar(0.42);
    s.position.set(-w / 2 + 0.05, h / 2 - 0.02, 0.35);
    const li = new THREE.PointLight(FRUIT[mode].rind, 0, 7);
    li.position.set(0, 0, 1.4);
    g.add(glass, p, s, li);
    S.add(g);
    return { g, p, s, li, glass, i };
  });

  const setLaptop = (lid, on, keysOn, alpha) => {
    for (const l of [real, ghost]) {
      l.visible = alpha > 0.002;
      const u = l.userData;
      u.lid.rotation.x = -lid;
      u.screen.material.opacity = on;
      u.screen.visible = on > 0.002 && lid > 0.02;
      u.wellMat.emissiveIntensity = keysOn;
    }
  };

  // --- Napisy, każdy z własnym ruchem ---
  const glyphs = (str, x, y, size, color, each, spacing = 0) => {
    c.save();
    c.font = `600 ${size}px Bricolage`;
    c.textBaseline = "alphabetic";
    c.textAlign = "center";
    const ws = [...str].map((ch) => c.measureText(ch).width), total = ws.reduce((a, b) => a + b, 0) + spacing * (str.length - 1);
    let at = x - total / 2;
    [...str].forEach((ch, i) => {
      c.save();
      c.fillStyle = color;
      each(ch, i, at + ws[i] / 2, y, ws[i]);
      c.restore();
      at += ws[i] + spacing;
    });
    c.restore();
    return total;
  };
  const TY = 216, TS = 168;
  function local(q, off) {
    // Litery z daleka zbiegają się w jedno miejsce
    const p = E.out(clamp(q / 0.95));
    glyphs("LOKALNIE", W / 2, TY, TS, INK, (ch, i, x, y) => {
      c.globalAlpha = clamp(q * 3) * (1 - off);
      c.fillText(ch, x + (i - 3.5) * 240 * (1 - p), y - off * 40);
    }, -4);
  }
  function hidden(q, off) {
    // Najpierw kropki jak w haśle, potem litery
    glyphs("PRYWATNIE", W / 2, TY, TS, INK, (ch, i, x, y) => {
      const a = clamp((q - i * 0.03) / 0.25), r = E.io(clamp((q - 0.34 - i * 0.05) / 0.32));
      c.globalAlpha = a * (1 - off);
      if (r < 0.5) {
        c.fillStyle = "#f7c613";
        c.beginPath();
        c.ellipse(x, y - TS * 0.34 - off * 40, 25 * E.back(a) * (1 - r), 25 * E.back(a), 0, 0, 7);
        c.fill();
      } else {
        c.translate(x, y - off * 40);
        c.scale(r * 2 - 1, 1);
        c.fillText(ch, 0, 0);
      }
    }, -2);
  }
  function rolling(q, off) {
    // Licznik opłat przewija się i staje na słowach
    const digits = "0123456789";
    glyphs("BEZ ABONAMENTU", W / 2, TY, TS * 0.93, INK, (ch, i, x, y, w) => {
      if (ch === " ") return;
      const p = E.out(clamp((q - i * 0.028) / 0.85)), turns = 5, pos = p * turns, n = Math.floor(pos), f = pos - n;
      c.beginPath();
      c.rect(x - w, y - TS * 0.78, w * 2, TS * 0.98);
      c.clip();
      for (const [s, dy] of [[n, -f], [n + 1, 1 - f]]) {
        if (s > turns) continue;
        c.globalAlpha = clamp(q * 6) * (1 - off) * E.soft(clamp(1.08 - Math.abs(dy)));
        c.fillStyle = s === turns ? INK : "#8f998c";
        c.fillText(s === turns ? ch : digits[(i * 7 + s * 3) % 10], x, y + dy * TS - off * 40);
      }
    }, -3);
  }
  function erased(q, off) {
    // Klucz znika pod światłem, zostają słowa
    const key = "sk-9f3Kx7QbZ2mV8Lr5TyW1", bar = lerp(330, W - 330, E.io(clamp((q - 0.22) / 0.72)));
    const type = Math.floor(clamp(q / 0.2) * key.length);
    c.save();
    c.beginPath();
    c.rect(bar, 0, W, H);
    c.clip();
    c.globalAlpha = 0.75;
    c.font = '500 92px "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace';
    c.textAlign = "center";
    c.fillStyle = "#8f998c";
    c.fillText(key.slice(0, type), W / 2, TY - 16);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(0, 0, bar, H);
    c.clip();
    glyphs("BEZ KLUCZA API", W / 2, TY, TS * 0.98, INK, (ch, i, x, y) => {
      c.globalAlpha = 1 - off;
      c.fillText(ch, x, y - off * 40);
    }, -2);
    c.restore();
    const a = inOut(q, 0.16, 0.3, 0.88, 1.05);
    k.light(bar, TY - 55, 240, "#ffd45e", a * 0.8);
    c.globalAlpha = a;
    c.fillStyle = "#fff3cf";
    c.fillRect(bar - 2, TY - 165, 4, 210);
    c.globalAlpha = 1;
  }

  function draw(t) {
    k.fill("#030403");
    const lid = curve(t, [[0, 0], [3.1, 0], [5.9, 1.88], [24.6, 1.88], [26, 0.02]])[0];
    const gone = seg(t, 24.9, 26.2, E.soft), on = seg(t, 4.5, 6.2, E.soft) * (1 - seg(t, 24.4, 25.2, E.soft));
    const flowOn = inOut(t, 6, 7.6, 10.4, 12.2);
    const away = seg(t, 17.6, 18.6, E.io) * (1 - seg(t, 23.6, 24.8, E.io)); // komputer schodzi w tło pod szklanymi scenami
    setLaptop(lid, on * (1 - 0.9 * away), 0.9 * on * (1 - away), 1 - gone);
    // Światło wędruje po metalu, zanim cokolwiek się wydarzy
    S.environmentRotation.set(0, curve(t, [[0, -1.5], [3, 0.35], [6, 0.1], [12, 0.25], [18, -0.2], [30, 0.2]])[0], 0);
    S.environmentIntensity = curve(t, [[0, 0], [0.7, 0.5], [3, 1], [6, 0.8], [17.5, 0.75], [18.6, 0.28], [23.6, 0.28], [24.8, 0.7], [26.2, 1], [30, 1]])[0];
    front.intensity = 0.12 + 0.35 * seg(t, 3, 6, E.soft) + 1.6 * gone;
    real.position.z = ghost.position.z = -9 * away;
    glow.position.set(0, 2.9, 1.6);
    glow.intensity = 15 * on * (1 - away) + 16 * flowOn;
    floor.material.opacity = 0.84 + 0.16 * gone;

    // Logo tworzy się nad klawiaturą, potem wraca do ekranu, na końcu zostaje samo
    resetSlice(logo);
    const make = clamp((t - 7.2) / 2.2), end = seg(t, 25, 27, E.io), back1 = seg(t, 11.3, 12.1, E.in);
    logo.visible = (t > 7.1 && t < 12.1) || t > 24.9;
    if (t < 13) {
      logo.position.set(0, lerp(5.1, 2.3, back1), lerp(0.2, -2.2, back1));
      logo.scale.setScalar(1.12 * (1 - back1) + 0.0001);
      logo.rotation.set(0.05, 0.35 * Math.sin((t - 7) * 0.8) + (1 - E.out(make)) * 2.2, -0.2);
      const u = logo.userData;
      u.rind.visible = make > 0.5;
      u.rind.scale.setScalar(lerp(1.6, 1, seg(make, 0.5, 0.85, E.out)));
      u.pith.visible = make > 0.5;
      u.pith.scale.setScalar(seg(make, 0.5, 0.85, E.out) + 0.001);
      u.segs.forEach((m, i) => {
        const p = E.out(clamp((make - i * 0.055) / 0.45));
        m.position.multiplyScalar(1 + (1 - p) * 2.2);
        m.position.y -= (1 - p) * 3.4;
        m.rotation.set((1 - p) * 4, (1 - p) * 3, 0);
        m.scale.setScalar(p + 0.0001);
        m.material.emissiveIntensity = 0.18 + (1 - p) * 1.4;
      });
      if (make >= 1) ripen(logo, t * 0.7, 0.12, 0.5);
    } else {
      logo.userData.rind.visible = logo.userData.pith.visible = true;
      logo.userData.rind.scale.setScalar(1);
      logo.userData.pith.scale.setScalar(1);
      logo.position.set(0, lerp(2.2, 3.9, end), lerp(-1.2, 0, end));
      logo.scale.setScalar(lerp(0.001, 1.5, end));
      logo.rotation.set(0.06, 0.32 * Math.sin((t - 27.4) * 0.7) + (1 - end) * 3, -0.2);
      ripen(logo, t * 0.6, 0.1, 0.42);
    }
    beams.forEach((b, i) => {
      b.visible = flowOn > 0.01;
      const sway = Math.sin(t * 0.7 + i * 1.7);
      b.position.set((i - 2) * 0.35 + sway * 0.12, 2.6, -0.7 + i * 0.12);
      b.scale.set(1.7 + 0.5 * sway + (i === 2 ? 1.6 : 0), 5.4, 1);
      b.rotation.z = (i - 2) * -0.05;
      b.material.opacity = flowOn * (0.15 + 0.05 * sway);
    });
    flow.visible = flowOn > 0.01;
    flow.material.opacity = flowOn;
    flow.userData.place((i, v) => {
      const [p0, x, sp, ph, z] = seeds[i], p = (p0 + t * (0.16 + sp * 0.2)) % 1, narrow = 1 - 0.8 * E.soft(p);
      v.set(x * 5 * narrow + Math.sin(ph + t * 1.3 + p * 5) * 0.16, 0.4 + p * 4.7, -1.4 + z * 1.6 * narrow + p * 1.1);
    });
    air.material.opacity = 0.45 * seg(t, 3, 6) * (1 - gone);
    air.userData.place((i, v) => { const [x, y, z, p] = airs[i]; v.set(x + Math.sin(t * 0.2 + p) * 0.5, (y + t * 0.05) % 7, z); });

    // Krąg i kopuła podczas słów
    const rq = t - 12, dq = t - 13.5;
    ring.visible = t > 12 && t < 18.3;
    ring.scale.setScalar(lerp(16, 4.9, E.out(clamp(rq / 1.1))));
    ring.material.opacity = seg(t, 12, 12.4) * (1 - seg(t, 17.6, 18.2));
    dome.visible = dq > 0 && t < 18.3;
    dome.scale.set(4.9, 4.55, 4.9);
    dome.material.uniforms.a.value = 0.55 * (1 - seg(t, 17.4, 18.1)) * (1 - 0.45 * seg(t, 15, 15.6));
    dome.material.uniforms.h.value = 1.02 * E.io(clamp(dq / 1.2));

    // Szklane sceny
    skyT.update(t);
    timerT.update(t - 19);
    talk.update(clamp((t - 22.2) / 1.1));
    panes.forEach(({ g, s, li }, i) => {
      const q = t - 18 - i * 1.5, focus = E.io(clamp((q + 0.35) / 0.7)) * (1 - E.io(clamp((q - 1.2) / 0.7)));
      const rise = seg(t, 17.7 + i * 0.12, 18.6 + i * 0.12, E.out), fall = seg(t, 23.7 + i * 0.05, 24.6 + i * 0.05, E.in);
      g.visible = rise > 0 && fall < 1;
      const x = (i - 1.5) * 4.7;
      g.position.set(lerp(x, 0, fall), lerp(1.2, 3.5, rise) - fall * 1.3, lerp(-3, 1.2, rise) + focus * 1.4 - Math.abs(i - 1.5) * 0.3 - fall * 3);
      g.rotation.set(0, -0.24 * (i - 1.5) * (1 - focus) + Math.sin(t * 0.6 + i) * 0.04, 0);
      g.scale.setScalar((0.86 + 0.16 * focus) * lerp(0.6, 1, rise) * (1 - fall) + 0.0001);
      const lit = lerp(0.17, 1, focus) * rise;
      panes[i].p.material.color.setScalar(lit);
      li.intensity = 9 * focus;
      ripen(s, t, 0.05, 0.15 + 0.6 * focus);
      s.rotation.set(0, 0.4, t * (0.3 + focus * 0.4));
    });

    const px = clamp((t - 18 - 0.4) / 1.5, 0, 3), step = Math.min(3, Math.floor(px)), slide = clamp(step + E.io(px - step), 0, 3);
    if (t < 17.6 || t > 24.7) {
      // Pierwsze ujęcie sunie przy krawędzi, potem szeroki plan
      const cut = t < 3;
      const v = cut
        ? curve(t, [[0, 4.6, 0.75, 3.6, 2, 0.15, 1], [3, 1.6, 1.15, 5.4, 0.6, 0.15, 0.4]])
        : curve(t, [[3, -6.4, 3.6, 9.6, 0, 1.2, 0], [4.6, -4.4, 3.2, 12, 0, 1.75, 0], [6, -3, 2.9, 12.8, 0, 1.9, 0], [9, 0, 3, 14, 0, 2.95, 0], [11.6, 2.2, 3, 13.6, 0, 2.95, 0], [12.4, 2.9, 3.6, 12.8, 0, 2.55, 0], [17.6, -3.4, 3.9, 12.6, 0, 2.55, 0], [24.7, 0, 3.4, 13.5, 0, 2.7, 0], [27.4, 0, 2.45, 15.6, 0, 2.45, 0], [30, 0, 2.45, 16.2, 0, 2.45, 0]]);
      k.look(...v);
    } else {
      const p = seg(t, 17.6, 18.5, E.io), r = seg(t, 23.6, 24.7, E.io), x = (slide - 1.5) * 4.7;
      const mid = [x * 0.9, 3.4, 10.2, x, 3.05, 0], a = [-3.4, 3.9, 12.6, 0, 2.55, 0], b = [0, 3.4, 13.5, 0, 2.7, 0];
      k.look(...mid.map((v, i) => lerp(lerp(a[i], v, p), b[i], r)));
    }
    k.draw(S, 0.5 - 0.3 * away);
    if (on > 0 && t < 13) {
      const [x, y] = k.project(V(0, 2.2, -2));
      k.light(x, y, 900, "#f7c613", 0.16 * on);
    }
    // Napisy
    k.text("Yuzu", W - 150, 960, { size: 120, align: "right", color: INK, p: t - 9, q: seg(t, 11.2, 11.7, E.lin), stagger: 0.07, dur: 0.9 });
    const say = [local, hidden, rolling, erased];
    const n = Math.floor((t - 12) / 1.5);
    if (t >= 12 && n < 4) say[n](t - 12 - n * 1.5, seg(t - 12 - n * 1.5, 1.3, 1.5, E.in));
    MODES.forEach((m, i) => {
      const q = t - 18 - i * 1.5;
      if (q > 0.1 && q < 1.6) k.text(DO[m], W / 2, 992, { size: 104, color: INK, p: q - 0.15, q: seg(q, 1.25, 1.55, E.lin), stagger: 0.02, dur: 0.5 });
    });
    k.text("SZTUCZNA INTELIGENCJA.", W / 2, 800, { size: 104, color: INK, p: t - 26.4, stagger: 0.022, dur: 1, spacing: -0.02 });
    k.text("BEZPOŚREDNIO U CIEBIE.", W / 2, 922, { size: 104, color: "#f7c613", p: t - 27.3, stagger: 0.022, dur: 1, spacing: -0.02 });
    k.grain(t, 0.06);
    const dark = 1 - seg(t, 0, 0.6, E.soft);
    if (dark > 0) { c.globalAlpha = dark; c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  return { out: k.out, poster: 29, draw };
}

function score(s) {
  s.echoTime(0.5625);
  const B = 0.75;
  // Am9 Fmaj9 C G, fortepian i jeden długi oddech
  const prog = [[45, 57, 60, 64, 71], [41, 57, 60, 64, 67], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69], [41, 57, 60, 64, 69], [43, 55, 59, 62, 67], [45, 57, 60, 64, 71], [41, 57, 60, 64, 67], [48, 55, 60, 64, 67], [48, 55, 60, 64, 72]];
  s.drone(0, 6, 33, 0.09);
  s.whoosh(1.6, 3, 0.09, -0.8, 0.8, 1400);
  prog.forEach((ch, bar) => {
    const t = bar * 3;
    s.pad(t, 3, ch, [0.018, 0.026, 0.036, 0.036, 0.034, 0.034, 0.042, 0.042, 0.036, 0.03][bar], { cut: 350 + bar * 70, open: 600 + bar * 110, attack: 1.2, release: 1.1 });
    const pat = bar < 2 ? [[0, 4], [2, 3]] : [[0, 1], [0.5, 3], [1, 4], [1.5, 2], [2, 3], [2.5, 4], [3, 2], [3.5, 3]];
    if (bar < 9) pat.forEach(([b, i]) => s.keys(t + b * B, ch[i] + (bar < 2 ? 12 : b % 1 ? 12 : 0), bar < 2 ? 0.1 : 0.085, 2.6, (i - 2) / 6));
    if (bar >= 2 && bar < 9) s.sub(t, 3, ch[0] - 12, 0.22);
    // Serce bije cicho od połowy filmu
    if (bar >= 4 && bar < 8) for (const b of [0, 2]) s.kick(t + b * B, 0.42);
    if (bar >= 6 && bar < 8) for (let h = 0; h < 8; h++) s.shaker(t + h * B / 2, h % 2 ? 0.05 : 0.022);
  });
  [[2, 76], [2.75, 79], [3.5, 83]].forEach(([b, n]) => s.keys(b * 3, n, 0.09, 3));
  s.tick(3.1, 0.12, 900); s.whoosh(5, 2.2, 0.1, 0, 0, 1800); s.boom(6, 0.4);
  s.riser(6.4, 9, 0.05);
  for (let i = 0; i < 9; i++) s.bell(7.35 + i * 0.121, 72 + [0, 4, 7, 9, 12, 16, 19, 21, 24][i], 0.035, { decay: 1.6, pan: (i - 4) / 6 });
  s.boom(9, 0.32); s.bell(9, 84, 0.06);
  // Słowa
  s.whoosh(12.15, 0.9, 0.2, -0.9, 0.9, 2600); s.boom(12, 0.4);
  for (let i = 0; i < 9; i++) s.tick(13.5 + i * 0.03, 0.05, 900, (i - 4) / 6), s.tick(13.95 + i * 0.05, 0.07, 1900 + i * 70, (i - 4) / 6);
  for (let i = 0; i < 26; i++) s.tick(15 + 0.85 * (1 - (1 - i / 26) ** 0.45), 0.06, 1500 - i * 18, (i % 5) / 6 - 0.3);
  s.bell(15.85, 88, 0.06);
  for (let i = 0; i < 10; i++) s.tick(16.5 + i * 0.02, 0.04, 2500);
  s.whoosh(17.15, 0.9, 0.24, -0.9, 0.9, 5200); s.bell(17.4, 91, 0.05);
  s.boom(18, 0.45);
  [18, 19.5, 21, 22.5].forEach((t, i) => { s.whoosh(t + 0.05, 0.7, 0.1, 0.5, -0.5, 1800); s.bell(t + 0.1, [76, 79, 84, 88][i], 0.07, { decay: 2.2 }); });
  s.whoosh(24.7, 2, 0.16, 0, 0, 1600); s.tick(25.95, 0.14, 700);
  s.boom(27, 0.55);
  [72, 76, 79, 84].forEach((n, i) => s.keys(27 + i * B / 2, n, 0.12, 3));
  s.keys(28.5, 88, 0.07, 2.5);
}

run({ title: "Yuzu: your AI, your computer", file: "YUZU_AD_04", build, score, loud: 0.195, blur: (t) => ((t > 7 && t < 9.4) || (t > 11.2 && t < 13.2) || (t > 17.6 && t < 18.7) || (t > 18.7 && t < 23.6 && (t - 18.4) % 1.5 > 0.35 && (t - 18.4) % 1.5 < 1.15) || (t > 23.6 && t < 27) ? 3 : 1) });
