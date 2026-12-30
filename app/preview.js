// Podgląd: przykładowe odpowiedzi bez AI. Ma ten sam kształt co chat() z ollama.js,
// więc aplikacja nie musi wiedzieć, z którym z nich rozmawia.
const SAMPLES = {
  chat: `To jest **przykładowa odpowiedź**. Yuzu działa teraz w podglądzie, więc nie czyta Twojej wiadomości.

Tak będą wyglądać prawdziwe odpowiedzi:

- krótkie listy, gdy jest co wypunktować
- **pogrubienia** przy najważniejszych rzeczach
- tabele, gdy coś porównujesz

| Tryb | Do czego |
|---|---|
| Rozmowa | pytania, pomysły, nauka |
| Kod | pisanie i poprawianie programów |

Gdy zechcesz porozmawiać naprawdę, kliknij **Połącz AI** u góry.`,
  code: `To jest **przykładowa odpowiedź**. Yuzu działa teraz w podglądzie, więc nie czyta Twojej wiadomości.

Tak będzie wyglądać kod:

\`\`\`python
import random

owoce = ["yuzu", "cytryna", "limonka"]

# Losuje jeden owoc
def losuj():
    return random.choice(owoce)

print("Dzisiaj:", losuj())
\`\`\`

Kod skopiujesz przyciskiem w rogu. Gdy zechcesz pisać naprawdę, kliknij **Połącz AI** u góry.`,
};

export async function* previewChat(modeName, signal) {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  await wait(900);
  for (const piece of (SAMPLES[modeName] ?? SAMPLES.chat).match(/\s*\S+/g)) {
    signal.throwIfAborted();
    yield piece;
    await wait(25);
  }
}
