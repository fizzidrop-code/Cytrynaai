// Rozmowa z Ollamą na tym komputerze.
export async function installedModels(base) {
  const res = await fetch(`${base}/api/tags`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).models.map((m) => m.name);
}

export const hasModel = (names, wanted) => names.includes(wanted.includes(":") ? wanted : `${wanted}:latest`);

// Czy model jest już w pamięci, czy dopiero się wczytuje.
export async function isLoaded(base, model) {
  const res = await fetch(`${base}/api/ps`);
  return !res.ok || hasModel((await res.json()).models.map((m) => m.name), model);
}

// Zapytanie bez treści tylko wczytuje model. Pamięć musi być ta sama co w rozmowie, inaczej wczyta się drugi raz.
const KEEP = "15m";
export const warmUp = (base, { model, memory, signal }) =>
  fetch(`${base}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ model, stream: false, keep_alive: KEEP, options: { num_ctx: memory } }),
  });

// Ollama wysyła jeden obiekt JSON na linię; linia może przyjść w kawałkach.
export async function* readLines(stream) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
    const parts = buffer.split("\n");
    buffer = done ? "" : parts.pop();
    for (const part of parts) if (part.trim()) yield JSON.parse(part);
    if (done) return;
  }
}

export async function* chat(base, { mode, memory, messages, signal }) {
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      model: mode.model,
      messages: [{ role: "system", content: mode.character }, ...messages.map(({ role, content }) => ({ role, content }))],
      stream: true,
      think: false,
      keep_alive: KEEP,
      options: { num_ctx: memory, temperature: mode.temperature },
    }),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.error || `HTTP ${res.status}`);
  }
  for await (const event of readLines(res.body)) {
    if (event.error) throw new Error(event.error);
    if (event.message?.content) yield event.message.content;
  }
}
