import { renderMarkdown } from "./markdown.js";
import { chat as askModel, hasModel, installedModels } from "./ollama.js";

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
let current = fresh("chat");
let running = null; // { chat, reply, abort }
let saveFailed = false;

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

function drawFrame() {
  document.body.dataset.mode = current.mode;
  $("input").placeholder = mode().placeholder;
  for (const b of $("modes").children) b.setAttribute("aria-pressed", String(b.dataset.mode === current.mode));
  $("send").textContent = running ? "Zatrzymaj" : "Wyślij";
  $("chats").replaceChildren(
    ...[...chats].sort((a, b) => b.updated - a.updated).map((c) => {
      const open = el("button", { type: "button", className: "open", textContent: c.title });
      if (c.id === current.id) open.setAttribute("aria-current", "true");
      open.onclick = () => show(c);
      const remove = el("button", { type: "button", className: "remove", textContent: "Usuń" });
      remove.setAttribute("aria-label", `Usuń rozmowę: ${c.title}`);
      remove.onclick = () => removeChat(c);
      return el("li", {}, open, remove);
    }),
  );
}

function fillReply(node, message) {
  const active = running?.reply === message;
  if (message.content) node.innerHTML = renderMarkdown(message.content);
  else if (active) node.innerHTML = `<div class="thinking">${slice()}<span>Yuzu myśli</span></div>`;
  else node.replaceChildren();
  if (message.note) node.append(el("p", { className: "note", textContent: message.note }));
}

function messageNode(message) {
  const mine = message.role === "user";
  const node = el("article", { className: mine ? "mine" : "reply" });
  node.setAttribute("aria-label", mine ? "Ty" : config.name);
  if (mine) node.textContent = message.content;
  else fillReply(node, message);
  return node;
}

function drawMessages() {
  if (current.messages.length) {
    $("messages").className = "";
    $("messages").replaceChildren(...current.messages.map(messageNode));
  } else {
    const ideas = mode().ideas.map((text) => {
      const b = el("button", { type: "button", textContent: text });
      b.onclick = () => send(text);
      return el("li", {}, b);
    });
    const art = el("div", { className: "art" });
    art.innerHTML = slice();
    $("messages").className = "empty";
    $("messages").replaceChildren(art, el("div", {}, el("h1", { textContent: mode().greeting }), el("ul", {}, ...ideas)));
  }
  toBottom();
}

const toBottom = () => ($("scroll").scrollTop = $("scroll").scrollHeight);
const nearBottom = () => $("scroll").scrollHeight - $("scroll").scrollTop - $("scroll").clientHeight < 80;

let queued = false;
function drawReplySoon() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (running?.chat !== current) return;
    const stick = nearBottom();
    fillReply($("messages").lastElementChild, running.reply);
    if (stick) toBottom();
  });
}

function notice(text, command) {
  $("notice").hidden = !text;
  $("notice").replaceChildren();
  if (!text) return;
  $("notice").append(el("p", { textContent: text }));
  if (command) {
    const copy = el("button", { type: "button", textContent: "Kopiuj" });
    copy.onclick = () => copyText(command, copy);
    $("notice").append(el("div", { className: "command" }, el("code", { textContent: command }), copy));
  }
}

async function checkModel() {
  if (saveFailed) return notice("Pamięć przeglądarki jest pełna. Usuń starsze rozmowy, żeby zapisywać nowe.");
  const wanted = mode().model;
  try {
    const names = await installedModels(config.ollama);
    if (wanted !== mode().model) return;
    if (hasModel(names, wanted)) notice("");
    else notice(`Tryb ${mode().label} potrzebuje modelu ${wanted}. Pobierz go w PowerShellu i wróć tutaj:`, `ollama pull ${wanted}`);
  } catch {
    notice("Ollama nie odpowiada. Uruchom ją z menu Start i wróć tutaj.");
  }
}

// --- Działania ---
function show(chat) {
  current = chat;
  closeMenu();
  drawFrame();
  drawMessages();
  checkModel();
  $("input").focus();
}

function removeChat(chat) {
  if (!confirm(`Usunąć rozmowę „${chat.title}”? Nie da się jej przywrócić.`)) return;
  if (running?.chat === chat) running.abort.abort();
  chats = chats.filter((c) => c !== chat);
  save();
  if (chat === current) show(fresh(chat.mode));
  else {
    drawFrame();
    checkModel();
  }
}

async function send(text) {
  text = text.trim();
  if (!text || running) return;
  const chat = current;
  if (!chats.includes(chat)) {
    chat.title = text.replace(/\s+/g, " ").slice(0, 60);
    chats.push(chat);
  }
  chat.messages.push({ role: "user", content: text });
  const history = chat.messages.filter((m) => m.content);
  const reply = { role: "assistant", content: "" };
  chat.messages.push(reply);
  chat.updated = Date.now();
  const run = (running = { chat, reply, abort: new AbortController() });
  save();
  drawFrame();
  drawMessages();
  try {
    for await (const piece of askModel(config.ollama, { mode: config.modes[chat.mode], memory: config.memory, messages: history, signal: run.abort.signal })) {
      reply.content += piece;
      drawReplySoon();
    }
    if (!reply.content) reply.note = "Model nic nie odpowiedział. Spróbuj zapytać inaczej.";
  } catch (error) {
    if (run.abort.signal.aborted) reply.note = "Zatrzymano.";
    else if (error instanceof TypeError) reply.note = "Połączenie z Ollamą się urwało. Sprawdź, czy działa, i wyślij wiadomość jeszcze raz.";
    else reply.note = `Ollama zgłosiła błąd: ${error.message}`;
  }
  running = null;
  save();
  drawFrame();
  if (chat === current) {
    const stick = nearBottom();
    fillReply($("messages").lastElementChild, reply);
    if (stick) toBottom();
  }
  checkModel();
}

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Skopiowano";
  } catch {
    button.textContent = "Zaznacz i skopiuj ręcznie";
  }
  setTimeout(() => (button.textContent = "Kopiuj"), 1500);
}

function closeMenu() {
  document.body.classList.remove("menu-open");
  $("menu").setAttribute("aria-expanded", "false");
}

function resize() {
  const input = $("input");
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 220)}px`;
}

function submit() {
  if (running) return;
  const text = $("input").value;
  if (!text.trim()) return;
  $("input").value = "";
  resize();
  send(text);
}

// --- Start ---
document.title = config.name;
$("brand-name").textContent = config.name;
$("logo").innerHTML = slice();
$("modes").append(
  ...Object.entries(config.modes).map(([key, m]) => {
    const b = el("button", { type: "button", textContent: m.label });
    b.dataset.mode = key;
    b.onclick = () => {
      if (running?.chat === current) return;
      current.mode = key;
      if (current.messages.length) save();
      drawFrame();
      if (!current.messages.length) drawMessages();
      checkModel();
    };
    return b;
  }),
);
$("new-chat").onclick = () => show(fresh(current.mode));
$("menu").onclick = () => $("menu").setAttribute("aria-expanded", String(document.body.classList.toggle("menu-open")));
$("shade").onclick = closeMenu;
$("input").oninput = resize;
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
$("messages").onclick = (e) => {
  const button = e.target.closest("[data-copy]");
  if (button) copyText(button.closest("figure").querySelector("pre").textContent, button);
};
addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());
addEventListener("focus", () => running || checkModel());
// Druga karta z Yuzu coś zapisała: wczytaj jej zmiany, zamiast je nadpisać.
addEventListener("storage", (e) => {
  if (e.key !== KEY || running) return;
  chats = load();
  const same = chats.find((c) => c.id === current.id);
  if (same) current = same;
  else if (current.messages.length) current = fresh(current.mode);
  drawFrame();
  drawMessages();
});
show(current);
