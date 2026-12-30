// Mikrofon: nagrywa w oknie Yuzu i oddaje tekst. Nagranie nie opuszcza komputera.
const RATE = 16000;
const LIMIT = 5 * 60 * 1000;

// Cisza: model potrafi wtedy zmyślać całe zdania, więc w ogóle go nie pytamy.
export function isSilent(sound, rate = RATE) {
  const size = Math.round(rate / 10);
  for (let i = 0; i + size <= sound.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += sound[j] * sound[j];
    if (Math.sqrt(sum / size) > 0.006) return false;
  }
  return true;
}

// Wstawia dyktowany tekst w miejsce kursora i pilnuje spacji.
export function insertAt(value, start, end, spoken) {
  const before = value.slice(0, start), after = value.slice(end), text = spoken.trim();
  const left = text && before && !/\s$/.test(before) ? " " : "", right = text && after && !/^[\s.,!?;:]/.test(after) ? " " : "";
  const head = before + left + text;
  return { value: head + right + after, caret: head.length };
}

export const micProblem = (error) =>
  error?.name === "NotAllowedError"
    ? "Yuzu nie może używać mikrofonu. Kliknij ikonę obok adresu lub tytułu okna i zezwól na mikrofon. Sprawdź też w Windowsie: Ustawienia, Prywatność i zabezpieczenia, Mikrofon."
    : error?.name === "NotFoundError"
      ? "Nie widzę mikrofonu. Podłącz go i spróbuj jeszcze raz."
      : "Mikrofon nie działa. Może używa go inny program. Zamknij go i spróbuj jeszcze raz.";

// onState: "idle" | "asking" | "listening" | "writing"
export function createVoice({ model, language, onState, onLevel, onText, onProblem, onProgress }) {
  let worker = null, state = "idle", session = null, count = 0;
  const set = (next) => onState((state = next));

  function engine() {
    if (worker) return worker;
    worker = new Worker(new URL("./voice-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      if (data.type === "progress") return onProgress(data.loaded, data.total);
      if (data.type === "ready") return onProgress(1, 1);
      if (data.type === "text" && data.id === count && state === "writing") {
        set("idle");
        data.text.trim() ? onText(data.text) : onProblem("Nic nie usłyszałem. Powiedz to jeszcze raz, trochę głośniej.");
      }
      if (data.type === "error") {
        console.error(data.message);
        if (data.id !== undefined && data.id !== count) return;
        cancel();
        onProblem("Nie udało się włączyć rozpoznawania mowy. Za pierwszym razem potrzebny jest internet, żeby pobrać model. Sprawdź połączenie i spróbuj jeszcze raz.");
      }
    };
    worker.onerror = (e) => {
      console.error(e.message);
      worker = null;
      cancel();
      onProblem("Rozpoznawanie mowy nie działa. Odśwież okno klawiszem F5 i spróbuj jeszcze raz.");
    };
    return worker;
  }

  function release(s) {
    clearTimeout(s.timer);
    cancelAnimationFrame(s.frame);
    s.stream.getTracks().forEach((t) => t.stop());
    s.audio.close();
    onLevel(0);
  }

  async function start() {
    const mine = ++count;
    set("asking");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (error) {
      if (mine !== count) return;
      set("idle");
      return onProblem(micProblem(error));
    }
    if (mine !== count) return stream.getTracks().forEach((t) => t.stop());
    engine().postMessage({ model }); // model wczytuje się już w trakcie mówienia
    const audio = new AudioContext(), meter = audio.createAnalyser(), wave = new Float32Array((meter.fftSize = 1024));
    audio.createMediaStreamSource(stream).connect(meter);
    const recorder = new MediaRecorder(stream), parts = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const s = (session = { stream, audio, recorder, parts, timer: setTimeout(stop, LIMIT) });
    const watch = () => {
      meter.getFloatTimeDomainData(wave);
      onLevel(Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) * 9));
      s.frame = requestAnimationFrame(watch);
    };
    watch();
    recorder.start();
    set("listening");
  }

  async function stop() {
    if (state !== "listening") return;
    const s = session, id = count;
    session = null;
    set("writing");
    await new Promise((done) => ((s.recorder.onstop = done), s.recorder.stop()));
    release(s);
    try {
      const reader = new OfflineAudioContext(1, 1, RATE); // od razu przelicza na 16 kHz
      const sound = (await reader.decodeAudioData(await new Blob(s.parts).arrayBuffer())).getChannelData(0);
      if (id !== count) return;
      if (isSilent(sound)) {
        set("idle");
        return onProblem("Nic nie usłyszałem. Sprawdź, czy w Windowsie wybrany jest dobry mikrofon.");
      }
      engine().postMessage({ model, language, sound, id });
    } catch (error) {
      console.error(error);
      if (id !== count) return;
      set("idle");
      onProblem("Nagranie się nie zapisało. Powiedz to jeszcze raz.");
    }
  }

  function cancel() {
    count++;
    if (session) {
      const s = session;
      session = null;
      if (s.recorder.state !== "inactive") s.recorder.stop();
      release(s);
    }
    if (state !== "idle") set("idle");
  }

  return { toggle: () => (state === "idle" ? start() : state === "listening" ? stop() : cancel()), cancel, get state() { return state; } };
}
