import { renderMarkdown } from "./markdown.js";
import { icon } from "./icons.js";
import { chat as askModel, hasModel, installedModels, isLoaded, warmUp } from "./ollama.js";
import { previewChat } from "./preview.js";
import { pageFrom } from "./page.js";
import { createVoice, insertAt } from "./voice.js";

const config = window.YUZU;
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

// --- Plaster yuzu: logo i wskaźnik myślenia ---
function slice() {
  const count = 9;
  const point = (r, deg) => `${(50 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(50 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
  let segments = "";
  for (let i = 0; i < count; i++) {
    const a = (360 / count) * i - 90;
    const b = a + 360 / count;
    segments += `<path class="seg s${i}" d="M${point(8, (a + b) / 2)}L${point(35, a + 5)}A35 35 0 0 1 ${point(35, b - 5)}Z"/>`;
  }
  return `<svg class="slice" viewBox="0 0 100 100" aria-hidden="true"><circle class="rind" cx="50" cy="50" r="48"/><circle class="pith" cx="50" cy="50" r="42"/>${segments}</svg>`;
}

// --- Zapisane rozmowy ---
const KEY = "yuzu.chats";
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
};
const fresh = (mode) => ({ id: crypto.randomUUID(), title: "", mode, messages: [], updated: Date.now() });

let chats = load();
let current = fresh(Object.keys(config.modes)[0]);
let running = null; // { chat, reply, abort }
let saveFailed = false;
// Bez połączenia Yuzu pokazuje przykładowe odpowiedzi.
let connected = localStorage.getItem("yuzu.connected") === "yes";

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(chats));
    saveFailed = false;
  } catch {
    saveFailed = true;
  }
}

// --- Rysowanie ---
const mode = () => config.modes[current.mode];

function iconButton(name, label, onclick) {
  const b = el("button", { type: "button", className: "icon-button", title: label, innerHTML: icon(name), onclick });
  b.setAttribute("aria-label", label);
  return b;
}

const DAY = 86_400_000;
function groupOf(time) {
  const today = new Date().setHours(0, 0, 0, 0);
  if (time >= today) return "Dzisiaj";
  if (time >= today - DAY) return "Wczoraj";
  if (time >= today - 7 * DAY) return "Ostatnie 7 dni";
  return "Starsze";
}

function chatRow(c) {
  const open = el("button", { type: "button", className: "open", textContent: c.title, title: c.title, onclick: () => show(c) });
  if (c === current) open.setAttribute("aria-current", "true");
  const row = el("li", {}, open);
  row.append(
    iconButton("edit", `Zmień nazwę: ${c.title}`, () => renameChat(c, row)),
    iconButton("trash", `Usuń: ${c.title}`, () => removeChat(c)),
  );
  return row;
}

function drawChats() {
  const query = $("search").value.trim().toLowerCase();
  const found = chats
    .filter((c) => !query || c.title.toLowerCase().includes(query) || c.messages.some((m) => m.content.toLowerCase().includes(query)))
    .sort((a, b) => b.updated - a.updated);
  const groups = new Map();
  for (const c of found) {
    const name = groupOf(c.updated);
    if (!groups.has(name)) groups.set(name, el("ul"));
    groups.get(name).append(chatRow(c));
  }
  $("chats").replaceChildren(...[...groups].flatMap(([name, list]) => [el("h2", { textContent: name }), list]));
  if (!found.length) $("chats").append(el("p", { textContent: query ? "Nie ma takiej rozmowy." : "Tu pojawią się Twoje rozmowy. Zostają na tym komputerze." }));
}

function drawFrame() {
  const busy = running?.chat === current;
  document.body.dataset.mode = current.mode;
  document.body.classList.toggle("empty", !current.messages.length);
  $("title").textContent = current.title;
  $("preview").hidden = connected;
  $("connect").disabled = Boolean(running);
  $("greeting").textContent = mode().greeting;
  $("input").placeholder = mode().placeholder;
  for (const b of $("modes").children) {
    b.setAttribute("aria-pressed", String(b.dataset.mode === current.mode));
    b.disabled = busy;
  }
  const label = running ? "Zatrzymaj odpowiedź" : "Wyślij";
  $("send").innerHTML = icon(running ? "stop" : "send");
  $("send").title = label;
  $("send").setAttribute("aria-label", label);
  $("send").classList.toggle("stop", Boolean(running));
  updateSend();
  $("ideas").replaceChildren(
    ...(current.messages.length ? [] : mode().ideas).map((text) => el("li", {}, el("button", { type: "button", textContent: text, onclick: () => send(text) }))),
  );
  drawChats();
}

const updateSend = () => ($("send").disabled = !running && !$("input").value.trim());

function fillReply(node, message) {
  const live = running?.reply === message;
  const text = el("div", { className: live ? "text live" : "text" });
  if (message.content) text.innerHTML = renderMarkdown(message.content);
  else if (live) text.innerHTML = `<div class="thinking">${slice()}<span>${running.loading ? "Wczytuję model do pamięci" : "Yuzu myśli"}</span></div>`;
  if (message.note) text.append(el("p", { className: "note", textContent: message.note }));
  node.replaceChildren(text);
  if (live) return;
  const actions = el("div", { className: "message-actions" });
  if (message.content) actions.append(iconButton("copy", "Kopiuj odpowiedź", (e) => copyText(message.content, e.currentTarget)));
  const page = pageFrom(message.content);
  if (page) actions.prepend(el("button", { type: "button", className: "show-result", innerHTML: `${icon("play")}Pokaż wynik`, onclick: () => showResult(page) }));
  if (message === current.messages.at(-1)) actions.append(iconButton("again", "Odpowiedz jeszcze raz", () => retry()));
  node.append(actions);
}

function messageNode(message) {
  const mine = message.role === "user";
  const node = el("article", { className: mine ? "mine" : "reply" });
  node.setAttribute("aria-label", mine ? "Ty" : config.name);
  if (mine) {
    node.append(
      el("div", { className: "bubble", textContent: message.content }),
      el(
        "div",
        { className: "message-actions" },
        iconButton("copy", "Kopiuj wiadomość", (e) => copyText(message.content, e.currentTarget)),
        iconButton("edit", "Popraw wiadomość", () => editMessage(message, node)),
      ),
    );
  } else fillReply(node, message);
  return node;
}

function drawMessages() {
  $("messages").replaceChildren(...current.messages.map(messageNode));
  toBottom();
}

const scroller = $("scroll");
const toBottom = () => {
  scroller.scrollTop = scroller.scrollHeight;
  updateToBottom();
};
const nearBottom = () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
const updateToBottom = () => ($("to-bottom").hidden = !current.messages.length || nearBottom());

function drawReply() {
  const stick = nearBottom();
  fillReply($("messages").lastElementChild, current.messages.at(-1));
  if (stick) toBottom();
  else updateToBottom();
}

let queued = false;
function drawReplySoon() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (running?.chat === current) drawReply();
  });
}

function notice(text, command) {
  $("notice").hidden = !text;
  $("notice").replaceChildren();
  if (!text) return;
  $("notice").append(el("p", { textContent: text }));
  if (command)
    $("notice").append(el("div", { className: "command" }, el("code", { textContent: command }), iconButton("copy", "Kopiuj polecenie", (e) => copyText(command, e.currentTarget))));
}

function setConnected(value) {
  if (running) return;
  connected = value;
  localStorage.setItem("yuzu.connected", value ? "yes" : "no");
  drawFrame();
  checkModel();
  $("input").focus();
}

// Model wczytuje się od razu po otwarciu okna i zmianie trybu, a nie dopiero przy pierwszej wiadomości.
let warming = null; // { model, abort }
function warm(model) {
  if (config.preload === false || running || warming?.model === model) return;
  warming?.abort.abort();
  const mine = (warming = { model, abort: new AbortController() });
  warmUp(config.ollama, { model, memory: config.memory, signal: mine.abort.signal }).catch(() => {
    if (warming === mine) warming = null; // prawdziwy błąd pokaże się przy wiadomości
  });
}

// Póki nie ma odpowiedzi, sprawdza, czy model jeszcze się wczytuje.
async function watchLoading(run, model) {
  while (running === run && !run.reply.content) {
    const loading = !(await isLoaded(config.ollama, model).catch(() => true));
    if (running !== run || run.reply.content) return;
    if (loading !== Boolean(run.loading)) {
      run.loading = loading;
      if (run.chat === current) drawReply();
    }
    if (!loading) return;
    await new Promise((done) => setTimeout(done, 1000));
  }
}

async function checkModel() {
  if (saveFailed) return notice("Pamięć aplikacji jest pełna. Usuń starsze rozmowy, żeby zapisywać nowe.");
  if (!connected) return notice("");
  const wanted = mode().model;
  try {
    const names = await installedModels(config.ollama);
    if (wanted !== mode().model || !connected) return;
    if (hasModel(names, wanted)) {
      notice("");
      warm(wanted);
    }
    else notice(`Tryb ${mode().label} potrzebuje modelu ${wanted}. Pobierz go w PowerShellu i wróć tutaj:`, `ollama pull ${wanted}`);
  } catch {
    if (!connected) return;
    notice("Ollama nie odpowiada. Uruchom ją z menu Start i wróć tutaj.");
    $("notice").append(el("button", { type: "button", className: "link", textContent: "Wróć do podglądu", onclick: () => setConnected(false) }));
  }
}

// --- Wynik: strona lub animacja z odpowiedzi, uruchomiona obok rozmowy ---
let result = null; // { page, frame }

function showResult(page) {
  // Bez allow-same-origin kod modelu nie widzi rozmów ani reszty Yuzu.
  const frame = el("iframe", { title: "Uruchomiony kod" });
  frame.setAttribute("sandbox", "allow-scripts allow-forms allow-modals allow-pointer-lock");
  frame.onload = () => frame.contentWindow.postMessage({ page }, "*");
  frame.src = "wynik.html";
  result = { page, frame };
  const stick = nearBottom(); // węższa rozmowa jest wyższa, więc dół by uciekł
  $("result-error").hidden = true;
  $("result").hidden = false;
  $("result-frame").replaceChildren(frame);
  if (stick) toBottom();
}

function closeResult() {
  result = null;
  $("result").hidden = true;
  $("result-frame").replaceChildren();
  setResultWide(false);
}

function setResultWide(wide) {
  const label = wide ? "Pokaż obok rozmowy" : "Powiększ wynik";
  document.body.classList.toggle("result-wide", wide);
  $("result-size").innerHTML = icon(wide ? "shrink" : "expand");
  $("result-size").title = label;
  $("result-size").setAttribute("aria-label", label);
}

function saveResult() {
  const url = URL.createObjectURL(new Blob([result.page], { type: "text/html" }));
  el("a", { href: url, download: "yuzu.html" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

addEventListener("message", (e) => {
  // Pokazujemy pierwszy błąd, kolejne to zwykle jego skutki.
  if (!result || e.source !== result.frame.contentWindow || typeof e.data?.error !== "string" || !$("result-error").hidden) return;
  $("result-error").firstElementChild.textContent = e.data.error;
  $("result-error").hidden = false;
});

// --- Rozmowy ---
function show(chat) {
  if (chat !== current) closeResult();
  current = chat;
  if (narrow.matches) setSidebar(false);
  drawFrame();
  drawMessages();
  checkModel();
  $("input").focus();
}

function renameChat(chat, row) {
  const input = el("input", { className: "rename", value: chat.title, maxLength: 80 });
  input.setAttribute("aria-label", "Nowa nazwa rozmowy");
  let finished = false;
  const finish = (keep) => {
    if (finished) return;
    finished = true;
    if (keep && input.value.trim()) {
      chat.title = input.value.trim();
      save();
    }
    drawFrame();
  };
  input.onblur = () => finish(true);
  input.onkeydown = (e) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") {
      e.stopPropagation();
      finish(false);
    }
  };
  row.replaceChildren(input);
  input.select();
}

function removeChat(chat) {
  const dialog = $("confirm");
  $("confirm-text").textContent = `„${chat.title}” zniknie na zawsze.`;
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue !== "delete") return;
    if (running?.chat === chat) running.abort.abort();
    chats = chats.filter((c) => c !== chat);
    save();
    if (chat === current) show(fresh(chat.mode));
    else {
      drawFrame();
      checkModel();
    }
  };
  dialog.showModal();
}

// --- Wiadomości ---
function send(text) {
  text = text.trim();
  if (!text || running) return;
  if (!chats.includes(current)) {
    current.title = text.replace(/\s+/g, " ").slice(0, 60);
    chats.push(current);
  }
  current.messages.push({ role: "user", content: text });
  answer(current);
}

function retry() {
  if (running) return;
  current.messages.pop();
  answer(current);
}

function editMessage(message, node) {
  if (running) return;
  const input = el("textarea", { value: message.content });
  input.setAttribute("aria-label", "Popraw wiadomość");
  const cancel = () => node.replaceWith(messageNode(message));
  const submit = () => {
    const text = input.value.trim();
    if (!text || running) return;
    current.messages.splice(current.messages.indexOf(message));
    send(text);
  };
  const form = el(
    "div",
    { className: "edit" },
    input,
    el("p", { textContent: "Wysłanie zastąpi dalszą część rozmowy." }),
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Anuluj", onclick: cancel }), el("button", { type: "button", className: "primary", textContent: "Wyślij", onclick: submit })),
  );
  input.onkeydown = (e) => {
    if (e.key === "Escape") cancel();
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  };
  input.oninput = () => grow(input, 320);
  node.replaceChildren(form);
  grow(input, 320);
  input.focus();
}

async function answer(chat) {
  // Przykładowe odpowiedzi nie trafiają do prawdziwego modelu.
  const history = chat.messages.filter((m) => m.content && !m.sample);
  const reply = { role: "assistant", content: "" };
  if (!connected) reply.sample = true;
  chat.messages.push(reply);
  chat.updated = Date.now();
  const run = (running = { chat, reply, abort: new AbortController() });
  save();
  drawFrame();
  drawMessages();
  try {
    const { signal } = run.abort;
    if (connected) watchLoading(run, config.modes[chat.mode].model);
    const pieces = connected
      ? askModel(config.ollama, { mode: config.modes[chat.mode], memory: config.memory, messages: history, signal })
      : previewChat(chat.mode, signal);
    for await (const piece of pieces) {
      reply.content += piece;
      drawReplySoon();
    }
    if (!reply.content) reply.note = "Model nic nie odpowiedział. Spróbuj zapytać inaczej.";
  } catch (error) {
    if (run.abort.signal.aborted) reply.note = "Zatrzymano.";
    else if (error instanceof TypeError) reply.note = "Połączenie z Ollamą się urwało. Sprawdź, czy działa, i spróbuj jeszcze raz.";
    else reply.note = `Ollama zgłosiła błąd: ${error.message}`;
  }
  running = null;
  save();
  drawFrame();
  if (chat === current) {
    drawReply();
    const page = !reply.note && pageFrom(reply.content);
    if (page) showResult(page);
  }
  checkModel();
}

async function copyText(text, button) {
  const before = button.innerHTML;
  if (button.dataset.done) return;
  button.dataset.done = "1";
  try {
    await navigator.clipboard.writeText(text);
    button.innerHTML = button.classList.contains("icon-button") ? icon("check") : "Skopiowano";
  } catch {
    notice("Nie udało się skopiować. Zaznacz tekst i naciśnij Ctrl+C.");
  }
  setTimeout(() => {
    button.innerHTML = before;
    delete button.dataset.done;
  }, 1500);
}

// --- Okno ---
const narrow = matchMedia("(max-width: 760px)");
const overlay = matchMedia("(max-width: 960px)"); // tu wynik zakrywa rozmowę
function setSidebar(open) {
  document.body.classList.toggle("side-open", open);
  if (!narrow.matches) localStorage.setItem("yuzu.sidebar", open ? "open" : "closed");
}
const restoreSidebar = () => document.body.classList.toggle("side-open", !narrow.matches && localStorage.getItem("yuzu.sidebar") !== "closed");

function grow(input, max) {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, max)}px`;
}

function submit() {
  const text = $("input").value;
  if (running || !text.trim()) return;
  voice.cancel();
  $("input").value = "";
  grow($("input"), 220);
  send(text);
}

function drawThemes() {
  const names = { light: "Jasny motyw", dark: "Ciemny motyw", auto: "Motyw jak w systemie" };
  $("themes").replaceChildren(
    ...Object.entries(names).map(([key, label]) => {
      const b = iconButton(key, label, () => {
        window.YUZU_THEME.set(key);
        drawThemes();
        $("themes").querySelector('[aria-pressed="true"]').focus();
      });
      b.setAttribute("aria-pressed", String(window.YUZU_THEME.get() === key));
      return b;
    }),
  );
}

// --- Mikrofon ---
let voiceState = "idle", voiceLoad = "";
function voiceNote(text) {
  $("voice").hidden = !text;
  $("voice").textContent = text;
}
function drawMic() {
  const on = voiceState === "listening", busy = voiceState === "writing";
  const label = on ? "Zakończ mówienie" : busy ? "Anuluj" : "Powiedz zamiast pisać";
  $("mic").innerHTML = icon(on ? "stop" : busy ? "close" : "mic");
  $("mic").title = label;
  $("mic").setAttribute("aria-label", label);
  $("mic").setAttribute("aria-pressed", String(on));
  const said = { asking: "Zezwól na mikrofon w okienku przeglądarki.", listening: "Słucham. Kliknij kwadrat, gdy skończysz.", writing: "Zamieniam na tekst." }[voiceState];
  voiceNote(said ? [said, voiceState !== "asking" && voiceLoad].filter(Boolean).join(" ") : "");
}
const voice = createVoice({
  model: config.voice?.model ?? "onnx-community/whisper-small",
  language: config.voice?.language ?? "polish",
  onState: (state) => {
    voiceState = state;
    drawMic();
  },
  onLevel: (level) => $("mic").style.setProperty("--level", level.toFixed(2)),
  onProgress: (loaded, total) => {
    voiceLoad = loaded < total ? `Pobieram rozpoznawanie mowy, tylko za pierwszym razem: ${Math.floor((loaded / total) * 100)}% z ${Math.round(total / 1e6)} MB.` : "";
    drawMic();
  },
  onText: (text) => {
    const input = $("input"), next = insertAt(input.value, input.selectionStart, input.selectionEnd, text);
    input.value = next.value;
    input.focus();
    input.setSelectionRange(next.caret, next.caret);
    input.oninput();
  },
  onProblem: voiceNote,
});

// --- Start ---
document.title = config.name;
$("brand-name").textContent = config.name;
$("logo").innerHTML = slice();
$("welcome-art").innerHTML = slice();
for (const node of document.querySelectorAll("[data-icon]")) node.innerHTML = icon(node.dataset.icon);
for (const node of document.querySelectorAll("[data-toggle-sidebar]")) node.onclick = () => setSidebar(!document.body.classList.contains("side-open"));
$("modes").append(
  ...Object.entries(config.modes).map(([key, m]) => {
    const b = el("button", { type: "button", textContent: m.label });
    b.dataset.mode = key;
    b.onclick = () => {
      current.mode = key;
      if (current.messages.length) save();
      drawFrame();
      checkModel();
      $("input").focus();
    };
    return b;
  }),
);
$("new-chat").onclick = () => show(fresh(current.mode));
drawMic();
$("mic").onclick = () => voice.toggle();
$("connect").onclick = () => setConnected(true);
$("result-again").onclick = () => showResult(result.page);
$("result-save").onclick = saveResult;
$("result-size").onclick = () => setResultWide(!document.body.classList.contains("result-wide"));
$("result-close").onclick = () => {
  closeResult();
  $("input").focus();
};
$("result-fix").onclick = () => {
  if (running) return;
  setResultWide(false);
  if (overlay.matches) closeResult();
  send(`Po uruchomieniu kodu pojawił się błąd: ${$("result-error").firstElementChild.textContent}\nPopraw go i podaj cały kod jeszcze raz.`);
};
$("search").oninput = drawChats;
$("to-bottom").onclick = toBottom;
scroller.onscroll = updateToBottom;
$("input").oninput = () => {
  grow($("input"), 220);
  updateSend();
};
$("input").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    submit();
  }
};
$("composer").onsubmit = (e) => {
  e.preventDefault();
  if (running) running.abort.abort();
  else submit();
};
$("composer").onclick = (e) => {
  if (e.target === e.currentTarget || e.target.className === "tools") $("input").focus();
};
$("messages").addEventListener("click", (e) => {
  const button = e.target.closest("[data-copy]");
  if (button) copyText(button.closest("figure").querySelector("pre").textContent, button);
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape") voice.cancel();
  if (e.key === "Escape" && narrow.matches) setSidebar(false);
});
addEventListener("focus", () => running || checkModel());
narrow.addEventListener("change", restoreSidebar);
// Drugie okno Yuzu coś zapisało: wczytaj jego zmiany, zamiast je nadpisać.
addEventListener("storage", (e) => {
  if (e.key !== KEY || running) return;
  chats = load();
  const same = chats.find((c) => c.id === current.id);
  if (same) current = same;
  else if (current.messages.length) {
    current = fresh(current.mode);
    closeResult();
  }
  drawFrame();
  drawMessages();
});
restoreSidebar();
setResultWide(false);
drawThemes();
show(current);
