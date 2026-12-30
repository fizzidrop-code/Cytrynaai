// Podgląd: przykładowe odpowiedzi bez AI. Ma ten sam kształt co chat() z ollama.js,
// więc aplikacja nie musi wiedzieć, z którym z nich rozmawia.
const SAMPLES = {
  web: `To jest **przykładowa strona**. Yuzu działa teraz w podglądzie, więc nie czyta Twojej wiadomości.

\`\`\`html
<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Lemoniada na rogu</title>
<style>
  body { margin: 0; padding: 48px 32px; background: #fff8e8; color: #3b2a14; font: 18px/1.6 Georgia, serif; }
  main { max-width: 480px; margin: auto; }
  h1 { margin: 0 0 8px; font-size: 40px; line-height: 1.1; }
  li { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #ead9b5; }
  ul { margin: 32px 0; padding: 0; }
  button { padding: 12px 24px; border: 0; border-radius: 8px; background: #3b2a14; color: #fff8e8; font: inherit; cursor: pointer; }
</style>
</head>
<body>
<main>
  <h1>Lemoniada na rogu</h1>
  <p>Wyciskana rano, sprzedawana do ostatniej szklanki.</p>
  <ul>
    <li><span>Cytryna i mięta</span><span>9 zł</span></li>
    <li><span>Yuzu z miodem</span><span>12 zł</span></li>
    <li><span>Grejpfrut i rozmaryn</span><span>11 zł</span></li>
  </ul>
  <button>Zamów szklankę</button>
</main>
<script>
  let count = 0;
  const button = document.querySelector("button");
  button.onclick = () => (button.textContent = "Zamówione szklanki: " + ++count);
</script>
</body>
</html>
\`\`\`

Strona działa w panelu **Wynik**, spróbuj kliknąć przycisk. Gdy zechcesz tworzyć naprawdę, kliknij **Połącz AI** u góry.`,
  art: `To jest **przykładowa animacja**. Yuzu działa teraz w podglądzie, więc nie czyta Twojej wiadomości.

\`\`\`html
<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Cytrusowy układ</title>
<style>
  body { margin: 0; overflow: hidden; background: #1d2433; }
  canvas { display: block; }
</style>
</head>
<body>
<canvas></canvas>
<script>
  const canvas = document.querySelector("canvas");
  const c = canvas.getContext("2d");
  const colors = ["#f7c613", "#f08c1a", "#ee7f80", "#8fc46a"];
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  addEventListener("resize", resize);
  resize();

  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  function draw(time) {
    const x = canvas.width / 2, y = canvas.height / 2;
    const size = Math.min(x, y);
    c.clearRect(0, 0, canvas.width, canvas.height);
    dot(x, y, size * 0.14, "#ffe27a");
    colors.forEach((color, i) => {
      const orbit = size * (0.32 + i * 0.18);
      for (let tail = 24; tail >= 0; tail--) {
        const angle = time / (900 + i * 500) + i * 2 - tail * 0.03;
        c.globalAlpha = 1 - tail / 25;
        dot(x + Math.cos(angle) * orbit, y + Math.sin(angle) * orbit, size * 0.05, color);
      }
      c.globalAlpha = 1;
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
</script>
</body>
</html>
\`\`\`

Animacja działa w panelu **Wynik**. Gdy zechcesz tworzyć naprawdę, kliknij **Połącz AI** u góry.`,
  chat: `To jest **przykładowa odpowiedź**. Yuzu działa teraz w podglądzie, więc nie czyta Twojej wiadomości.

Tak będą wyglądać prawdziwe odpowiedzi:

- krótkie listy, gdy jest co wypunktować
- **pogrubienia** przy najważniejszych rzeczach
- tabele, gdy coś porównujesz

| Tryb | Do czego |
|---|---|
| Strony | strony, które od razu widać obok |
| Programy | pisanie i poprawianie programów |
| Grafika i animacja | rysunki i ruch w kodzie |
| Rozmowa | pytania, pomysły, nauka |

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
