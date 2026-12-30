// Muzyka i efekty liczone w Web Audio. Ta sama ścieżka gra w odtwarzaczu i trafia do MP4.
import { rng } from "./kit.js";
export const RATE = 48000;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export async function renderScore(score, seconds, loud = 0.15) {
  const ac = new OfflineAudioContext(2, RATE * seconds, RATE);
  const noise = ac.createBuffer(1, RATE * 4, RATE), r = rng(9), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
  const ir = ac.createBuffer(2, RATE * 3.6, RATE);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length;
      low += (r() * 2 - 1 - low) * (0.75 - 0.6 * k);
      d[i] = low * (1 - k) ** 3.2 * (i < 900 ? i / 900 : 1);
    }
  }
  const gain = (v, to) => {
    const g = ac.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const master = gain(1);
  const glue = ac.createDynamicsCompressor();
  glue.threshold.value = -16;
  glue.ratio.value = 2.5;
  glue.attack.value = 0.012;
  glue.release.value = 0.18;
  master.connect(glue).connect(ac.destination);
  const verb = ac.createConvolver();
  verb.buffer = ir;
  verb.connect(gain(0.9, master));
  const music = gain(1, master); // tę szynę ścisza stopa
  const echo = ac.createDelay(2), back = gain(0.38);
  echo.connect(back).connect(echo);
  echo.connect(gain(0.5, music));
  echo.connect(gain(0.35, verb));

  const out = (dest, v, pan = 0, wet = 0, dly = 0) => {
    const g = gain(v), p = ac.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(dest);
    if (wet) p.connect(gain(wet, verb));
    if (dly) p.connect(gain(dly, echo));
    return g;
  };
  const osc = (type, f, t, end, to, detune = 0) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    o.connect(to);
    o.start(Math.max(0, t));
    o.stop(end);
    return o;
  };
  const hiss = (t, end, to, off = 0) => {
    const b = ac.createBufferSource();
    b.buffer = noise;
    b.loop = true;
    b.connect(to);
    b.start(Math.max(0, t), off);
    b.stop(end);
  };
  const filter = (type, f, q, to) => {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(to);
    return b;
  };
  const hit = (g, t, v, a, d) => {
    g.gain.setValueAtTime(0, 0);
    g.gain.setValueAtTime(0, Math.max(0, t));
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  const s = {
    ac, midi, echoTime: (v) => (echo.delayTime.value = v),
    duck(t, depth = 0.45, back = 0.28) {
      music.gain.setTargetAtTime(depth, t, 0.004);
      music.gain.setTargetAtTime(1, t + 0.05, back / 3);
    },
    kick(t, v = 0.9, duck = true) {
      const g = out(master, 1);
      const e = gain(0, g);
      hit(e, t, v, 0.002, 0.32);
      const o = osc("sine", 50, t, t + 0.5, e);
      o.frequency.setValueAtTime(165, t);
      o.frequency.exponentialRampToValueAtTime(47, t + 0.09);
      const k = gain(0, g);
      hit(k, t, v * 0.25, 0.001, 0.012);
      hiss(t, t + 0.03, k);
      if (duck) s.duck(t);
    },
    clap(t, v = 0.3) {
      const e = gain(0, out(master, 1, 0, 0.25));
      const f = filter("bandpass", 1700, 0.9, e);
      for (const d of [0, 0.011, 0.023]) {
        e.gain.setValueAtTime(v, t + d);
        e.gain.exponentialRampToValueAtTime(v * 0.25, t + d + 0.01);
      }
      e.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      e.gain.setValueAtTime(0, 0);
      hiss(t, t + 0.25, f, 0.7);
    },
    hat(t, v = 0.1, len = 0.04, pan = 0.15) {
      const e = gain(0, out(master, 1, pan));
      hit(e, t, v, 0.001, len);
      hiss(t, t + len + 0.05, filter("highpass", 8200, 0.7, e), (t * 7) % 3);
    },
    shaker(t, v = 0.05) { s.hat(t, v, 0.07, -0.25); },
    bass(t, len, n, v = 0.3, cut = 500) {
      const e = gain(0, out(music, 1));
      e.gain.setValueAtTime(0, 0);
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(v, t + 0.012);
      e.gain.setValueAtTime(v, t + len * 0.75);
      e.gain.linearRampToValueAtTime(0, t + len);
      const f = filter("lowpass", cut, 3, e);
      f.frequency.setValueAtTime(cut * 2.2, t);
      f.frequency.exponentialRampToValueAtTime(cut * 0.6, t + len);
      osc("sawtooth", midi(n), t, t + len, f);
      osc("sine", midi(n), t, t + len, e);
    },
    sub(t, len, n, v = 0.35) {
      const e = gain(0, out(music, 1));
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(v, t + 0.12);
      e.gain.setValueAtTime(v, t + len - 0.2);
      e.gain.linearRampToValueAtTime(0, t + len);
      osc("sine", midi(n), t, t + len, e);
    },
    pad(t, len, notes, v = 0.06, { cut = 900, open = cut, attack = 0.8, release = 0.9 } = {}) {
      const e = gain(0, out(music, 1, 0, 0.5));
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(v, t + Math.min(attack, len * 0.6));
      e.gain.setValueAtTime(v, t + len - 0.05);
      e.gain.linearRampToValueAtTime(0, t + len + release);
      const f = filter("lowpass", cut, 0.8, e);
      f.frequency.setValueAtTime(cut, t);
      f.frequency.linearRampToValueAtTime(open, t + len);
      notes.forEach((n, i) => {
        for (const d of [-8, 7]) {
          const p = ac.createStereoPanner();
          p.pan.value = (d > 0 ? 1 : -1) * (0.25 + 0.12 * i);
          p.connect(f);
          osc("sawtooth", midi(n), t, t + len + release, p, d + i);
        }
      });
    },
    pluck(t, n, v = 0.12, { decay = 0.35, cut = 2600, type = "triangle", pan = 0, wet = 0.3, dly = 0.3 } = {}) {
      const e = gain(0, out(music, 1, pan, wet, dly));
      hit(e, t, v, 0.003, decay);
      const f = filter("lowpass", cut, 1.5, e);
      f.frequency.setValueAtTime(cut, t);
      f.frequency.exponentialRampToValueAtTime(400, t + decay);
      osc(type, midi(n), t, t + decay + 0.1, f);
      osc("sine", midi(n + 12), t, t + decay + 0.1, gain(0.25, f));
    },
    bell(t, n, v = 0.1, { decay = 1.8, pan = 0, wet = 0.7, ratio = 3.5, index = 1.2 } = {}) {
      const e = gain(0, out(master, 1, pan, wet, 0.2));
      hit(e, t, v, 0.002, decay);
      const o = osc("sine", midi(n), t, t + decay + 0.1, e);
      const m = gain(0);
      hit(m, t, midi(n) * index, 0.001, decay * 0.35);
      osc("sine", midi(n) * ratio, t, t + decay + 0.1, m);
      m.connect(o.frequency);
    },
    // Miękki fortepian: krótki filtr i harmoniczne.
    keys(t, n, v = 0.12, decay = 2.4, pan = 0) {
      const e = gain(0, out(music, 1, pan, 0.55));
      hit(e, t, v, 0.006, decay);
      const f = filter("lowpass", 1500, 0.5, e);
      [1, 0.42, 0.16, 0.07].forEach((a, i) => osc("sine", midi(n) * (i + 1) * (1 + 0.0004 * i * i), t, t + decay + 0.1, gain(a, f), (i % 2 ? 3 : -3)));
    },
    boom(t, v = 0.8) {
      const e = gain(0, out(master, 1, 0, 0.45));
      hit(e, t, v, 0.004, 1.5);
      const o = osc("sine", 60, t, t + 1.8, e);
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(32, t + 0.5);
      const k = gain(0, out(master, 1, 0, 0.8));
      hit(k, t, v * 0.22, 0.002, 0.5);
      hiss(t, t + 0.7, filter("lowpass", 1100, 0.6, k), 1.3);
    },
    // Szum z najgłośniejszym punktem dokładnie w t.
    whoosh(t, len = 0.8, v = 0.25, from = -0.7, to = 0.7, top = 3200) {
      const a = Math.max(0, t - len * 0.65), b = t + len * 0.35;
      const p = ac.createStereoPanner();
      p.pan.setValueAtTime(from, a);
      p.pan.linearRampToValueAtTime(to, b);
      p.connect(master);
      p.connect(gain(0.3, verb));
      const e = gain(0, p);
      e.gain.setValueAtTime(0.0001, a);
      e.gain.exponentialRampToValueAtTime(v, t);
      e.gain.exponentialRampToValueAtTime(0.0001, b);
      const f = filter("bandpass", 300, 1.1, e);
      f.frequency.setValueAtTime(260, a);
      f.frequency.exponentialRampToValueAtTime(top, t);
      f.frequency.exponentialRampToValueAtTime(500, b);
      hiss(a, b, f, 0.4);
    },
    riser(a, b, v = 0.16) {
      const e = gain(0, out(master, 1, 0, 0.35));
      e.gain.setValueAtTime(0.0001, a);
      e.gain.exponentialRampToValueAtTime(v, b - 0.03);
      e.gain.linearRampToValueAtTime(0, b);
      const f = filter("bandpass", 400, 1.6, e);
      f.frequency.setValueAtTime(300, a);
      f.frequency.exponentialRampToValueAtTime(7500, b);
      hiss(a, b, f, 2);
      const o = osc("sawtooth", 110, a, b, gain(0.16, f));
      o.frequency.setValueAtTime(110, a);
      o.frequency.exponentialRampToValueAtTime(880, b);
    },
    tick(t, v = 0.08, f = 2600, pan = 0) {
      const e = gain(0, out(master, 1, pan, 0.12));
      hit(e, t, v, 0.001, 0.035);
      osc("triangle", f, t, t + 0.06, e);
    },
    pop(t, f = 420, v = 0.2, pan = 0) {
      const e = gain(0, out(master, 1, pan, 0.2));
      hit(e, t, v, 0.003, 0.13);
      const o = osc("sine", f, t, t + 0.2, e);
      o.frequency.setValueAtTime(f * 0.6, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.07);
    },
    drone(a, b, n, v = 0.12) {
      const e = gain(0, out(master, 1, 0, 0.4));
      e.gain.setValueAtTime(0.0001, a);
      e.gain.linearRampToValueAtTime(v, a + (b - a) * 0.7);
      e.gain.linearRampToValueAtTime(0, b);
      const f = filter("lowpass", 160, 2, e);
      f.frequency.setValueAtTime(110, a);
      f.frequency.linearRampToValueAtTime(420, b);
      for (const d of [-9, 0, 8]) osc("sawtooth", midi(n), a, b, f, d);
    },
  };
  score(s);
  const buffer = await ac.startRendering();
  // Wspólna głośność: średnia energia do celu, szczyty miękko przycięte.
  let sum = 0;
  const chans = [0, 1].map((c) => buffer.getChannelData(c));
  for (const d of chans) for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
  const k = loud / Math.sqrt(sum / (chans[0].length * 2));
  const n = chans[0].length, tail = RATE * 0.6;
  for (const d of chans)
    for (let i = 0; i < n; i++) {
      const v = d[i] * k, a = Math.abs(v);
      const soft = a < 0.6 ? v : Math.sign(v) * (0.6 + 0.27 * Math.tanh((a - 0.6) / 0.27));
      d[i] = soft * Math.min(1, i / 200, (n - i) / tail);
    }
  return buffer;
}
