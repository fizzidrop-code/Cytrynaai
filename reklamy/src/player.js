// Odtwarzacz: start, powtórka, pasek czasu, pełny ekran i eksport do MP4.
import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import { W, H, clamp, canvas, loadFonts } from "./kit.js";
import { renderScore, RATE } from "./sound.js";

const FPS = 30;
const ICON = {
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
  again: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  full: '<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>',
  save: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const CSS = `
*{box-sizing:border-box;margin:0}html,body{height:100%;overflow:hidden;background:#0d0f0c;color:#e9ede2;font:500 15px/1.4 Figtree,system-ui,sans-serif}
body{display:grid;place-items:center}body.idle{cursor:none}
#film{display:block;width:min(100vw,177.778vh);height:auto;aspect-ratio:16/9}
#start{position:fixed;inset:0;display:grid;place-items:center;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
#start span{display:flex;align-items:center;gap:12px;padding:16px 28px 16px 22px;border-radius:16px;background:#f7c613;color:#2a2404;font-size:18px;font-weight:600}
#start:disabled{cursor:progress}#start:disabled span{background:#272d26;color:#aab3a6}
#bar{position:fixed;inset:auto 0 0;display:flex;align-items:center;gap:8px;padding:12px 16px;background:#151814;transition:transform .25s}
.idle #bar{transform:translateY(100%)}
#bar button{display:flex;align-items:center;gap:8px;height:36px;padding:0 10px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;cursor:pointer}
#bar button:hover{background:#323930}#bar button:disabled{color:#8f998c;cursor:default;background:none}
svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
#seek{flex:1;min-width:60px;accent-color:#f7c613}#clock{min-width:84px;text-align:center;font-variant-numeric:tabular-nums}
:focus-visible{outline:2px solid #f7c613;outline-offset:2px}`;

export async function run({ title, file, build, score, loud, blur = () => 1, length: LENGTH = 30 }) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }));
  document.title = title;
  await loadFonts();
  const film = await build();
  const view = film.out;
  view.id = "film";
  const mix = canvas(W, H), m = mix.getContext("2d", { alpha: false });
  // Rozmycie ruchu: średnia z kilku chwil w obrębie otwarcia migawki.
  const exact = (t) => {
    const n = blur(t);
    if (n <= 1) { film.draw(t); m.globalAlpha = 1; m.drawImage(view, 0, 0); return mix; }
    for (let i = 0; i < n; i++) {
      film.draw(clamp(t + ((i / n) * 0.5) / FPS, 0, LENGTH - 0.001));
      m.globalAlpha = 1 / (i + 1);
      m.drawImage(view, 0, 0);
    }
    m.globalAlpha = 1;
    return mix;
  };
  const sound = renderScore(score, LENGTH, loud);

  if (new URLSearchParams(location.search).has("render")) {
    window.frame = (i, q = 0.96) => exact(i / FPS).toDataURL("image/jpeg", q).split(",")[1];
    window.quick = (t) => (film.draw(t), view.toDataURL("image/jpeg", 0.85).split(",")[1]);
    window.wav = async () => {
      const b = await sound, n = b.length, d = new DataView(new ArrayBuffer(44 + n * 4));
      const str = (o, s) => [...s].forEach((ch, i) => d.setUint8(o + i, ch.charCodeAt(0)));
      str(0, "RIFF"); d.setUint32(4, 36 + n * 4, true); str(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true);
      d.setUint32(24, RATE, true); d.setUint32(28, RATE * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); str(36, "data"); d.setUint32(40, n * 4, true);
      const [l, r] = [b.getChannelData(0), b.getChannelData(1)];
      for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, clamp(l[i], -1, 1) * 32767, true); d.setInt16(46 + i * 4, clamp(r[i], -1, 1) * 32767, true); }
      let s = "";
      const u = new Uint8Array(d.buffer);
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
      return btoa(s);
    };
    window.seconds = LENGTH;
    window.ready = true;
    return;
  }

  film.draw(film.poster ?? 29);
  document.body.append(view);
  document.body.insertAdjacentHTML("beforeend", `<button id="start" disabled><span>Przygotowuję dźwięk…</span></button>
<div id="bar" hidden><button id="play" aria-label="Pauza">${icon("pause")}</button><button id="again" aria-label="Od początku">${icon("again")}</button>
<input id="seek" type="range" min="0" max="${LENGTH}" step="0.01" value="0" aria-label="Czas"><span id="clock"></span>
<button id="save">${icon("save")}<span>Zapisz MP4</span></button><button id="full" aria-label="Pełny ekran">${icon("full")}</button></div>`);
  const $ = (id) => document.getElementById(id);
  const buffer = await sound;
  const ac = new AudioContext();
  let node = null, began = 0, at = 0, playing = false, saving = false;
  const now = () => (playing ? clamp(ac.currentTime - began, 0, LENGTH) : at);
  const halt = () => { if (node) { node.onended = null; node.stop(); node = null; } };
  function play(from) {
    halt();
    ac.resume();
    if (from >= LENGTH - 0.05) from = 0;
    node = ac.createBufferSource();
    node.buffer = buffer;
    node.connect(ac.destination);
    began = ac.currentTime + 0.05 - from;
    node.start(ac.currentTime + 0.05, from);
    playing = true;
    paintButton();
    requestAnimationFrame(loop);
  }
  function pause() { at = now(); playing = false; halt(); paintButton(); wake(); }
  const paintButton = () => { $("play").innerHTML = icon(playing ? "pause" : "play"); $("play").setAttribute("aria-label", playing ? "Pauza" : "Odtwórz"); };
  const show = (t) => { $("seek").value = t; $("clock").textContent = `${t.toFixed(1)} / ${LENGTH} s`; };
  function loop() {
    if (!playing) return;
    const t = now();
    film.draw(Math.min(t, LENGTH - 0.001));
    show(t);
    if (t >= LENGTH) { at = LENGTH; playing = false; node = null; paintButton(); wake(); return; }
    requestAnimationFrame(loop);
  }
  let timer;
  function wake() {
    document.body.classList.remove("idle");
    clearTimeout(timer);
    timer = setTimeout(() => playing && document.body.classList.add("idle"), 1800);
  }
  const jump = (t) => { if (saving) return; at = clamp(t, 0, LENGTH); if (playing) play(at); else { film.draw(Math.min(at, LENGTH - 0.001)); show(at); } };
  addEventListener("pointermove", wake);
  $("start").disabled = false;
  $("start").firstElementChild.innerHTML = `${icon("play")}Odtwórz`;
  $("start").onclick = () => { $("start").remove(); $("bar").hidden = false; play(0); wake(); };
  $("play").onclick = () => (saving ? null : playing ? pause() : play(at));
  view.onclick = () => $("play").click();
  $("again").onclick = () => saving || play(0);
  $("seek").oninput = (e) => jump(+e.target.value);
  $("full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  addEventListener("keydown", (e) => {
    if (!$("bar") || $("bar").hidden || saving) return;
    if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); $("play").click(); }
    if (e.key === "f") $("full").click();
    if (e.key === "ArrowLeft" && e.target.id !== "seek") jump(now() - 2);
    if (e.key === "ArrowRight" && e.target.id !== "seek") jump(now() + 2);
  });
  $("save").onclick = async () => {
    if (saving) return;
    if (playing) pause();
    saving = true;
    const label = $("save").lastElementChild;
    for (const b of ["play", "again", "seek", "save"]) $(b).disabled = true;
    try {
      const blob = await exportFilm((p) => { label.textContent = `Zapisuję ${Math.round(p * 100)}%`; show(p * LENGTH); });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file + ".mp4" });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      label.textContent = "Zapisano";
    } catch (e) {
      console.error(e);
      label.textContent = "Nie udało się. Użyj Edge lub Chrome";
    }
    saving = false;
    for (const b of ["play", "again", "seek", "save"]) $(b).disabled = false;
  };

  async function exportFilm(progress) {
    const base = { width: W, height: H, bitrate: 18e6, framerate: FPS };
    let video, audio;
    for (const [codec, name] of [["avc1.640028", "avc"], ["avc1.4d0028", "avc"], ["vp09.00.40.08", "vp9"]])
      if (!video && (await VideoEncoder.isConfigSupported({ ...base, codec }).catch(() => ({}))).supported) video = { codec, name };
    for (const [codec, name] of [["mp4a.40.2", "aac"], ["opus", "opus"]])
      if (!audio && (await AudioEncoder.isConfigSupported({ codec, sampleRate: RATE, numberOfChannels: 2, bitrate: 192000 }).catch(() => ({}))).supported) audio = { codec, name };
    if (!video) throw new Error("Brak kodera wideo");
    const muxer = new Muxer({
      target: new ArrayBufferTarget(), fastStart: "in-memory",
      video: { codec: video.name, width: W, height: H, frameRate: FPS },
      ...(audio && { audio: { codec: audio.name, sampleRate: RATE, numberOfChannels: 2 } }),
    });
    let failed;
    const error = (e) => (failed = e);
    if (audio) {
      const enc = new AudioEncoder({ output: (c, meta) => muxer.addAudioChunk(c, meta), error });
      enc.configure({ codec: audio.codec, sampleRate: RATE, numberOfChannels: 2, bitrate: 192000 });
      const step = 4800, [l, r] = [buffer.getChannelData(0), buffer.getChannelData(1)];
      for (let i = 0; i < l.length; i += step) {
        const n = Math.min(step, l.length - i), data = new Float32Array(n * 2);
        data.set(l.subarray(i, i + n), 0);
        data.set(r.subarray(i, i + n), n);
        const chunk = new AudioData({ format: "f32-planar", sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: (i / RATE) * 1e6, data });
        enc.encode(chunk);
        chunk.close();
      }
      await enc.flush();
    }
    const enc = new VideoEncoder({ output: (c, meta) => muxer.addVideoChunk(c, meta), error });
    enc.configure({ ...base, codec: video.codec });
    const total = window.exportFrames ?? FPS * LENGTH;
    for (let i = 0; i < total; i++) {
      if (failed) throw failed;
      const f = new VideoFrame(exact(i / FPS), { timestamp: (i / FPS) * 1e6, duration: 1e6 / FPS });
      enc.encode(f, { keyFrame: i % 60 === 0 });
      f.close();
      progress(i / total);
      do await new Promise((ok) => setTimeout(ok)); while (enc.encodeQueueSize > 6);
    }
    await enc.flush();
    if (failed) throw failed;
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: "video/mp4" });
  }
}
