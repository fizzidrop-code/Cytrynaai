// Uruchamia prawdziwe Yuzu i zapisuje jego ekrany oraz położenie elementów.
// Ollamę udajemy, żeby treść odpowiedzi była za każdym razem ta sama.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
const { chromium } = createRequire(import.meta.url)("playwright");

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.join(here, "../../app");
const img = path.join(here, "img");
const demo = (name) => fs.readFileSync(path.join(here, "demo", name), "utf8").trim();
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const server = http.createServer((q, r) => {
  const name = q.url === "/" ? "index.html" : q.url.split("?")[0].slice(1);
  const file = name === "yuzu.config.js" ? path.join(app, "..", name) : path.join(app, name);
  if (!fs.existsSync(file)) return r.writeHead(404).end();
  r.setHeader("content-type", TYPES[path.extname(file)] ?? "");
  r.end(fs.readFileSync(file));
});
await new Promise((ok) => server.listen(0, ok));

const fence = (code) => "```html\n" + code + "\n```\n\n";
const CHATS = {
  web: ["Zrób stronę małej kawiarni z menu i godzinami", fence(demo("strona.html")) + "Gotowe: strona kawiarni **Rano** z menu i godzinami. Kolory zmienisz na początku stylów."],
  code: ["Napisz licznik skupienia z kółkiem i pauzą", fence(demo("program.html")) + "Licznik odlicza 25 minut. Czas rundy zmienisz w `FULL`."],
  art: ["Zrób animację nocnego nieba ze spadającymi gwiazdami", fence(demo("grafika.html")) + "Tempo gwiazd zmienisz w `time * 0.55`."],
  chat: ["Wytłumacz mi czarne dziury jak dziesięciolatkowi", "Wyobraź sobie **trampolinę**, na której leży kula do kręgli. Materiał się ugina, więc każda kulka obok stacza się w jej stronę.\n\nCzarna dziura ugina przestrzeń tak mocno, że nawet światło nie umie się z niej wydostać. Dlatego jest czarna.\n\n- **Powstaje**, gdy zapada się ogromna gwiazda\n- **Nie odkurza** kosmosu, łapie tylko to, co podleci za blisko\n- **Słońce** się w nią nie zmieni, jest za małe\n\nChcesz wiedzieć, co by się stało, gdyby ktoś do niej wpadł?"],
};
let reply = "";
const browser = await chromium.launch();
const info = {};
const files = [];
async function shot(target, name) {
  await target.screenshot({ path: path.join(img, name + ".png") });
  files.push(name);
}
const fontCss = (family, file) => `@font-face{font-family:${family};src:url(data:font/woff2;base64,${fs.readFileSync(file).toString("base64")});font-weight:300 900;`;
const caprasimo = path.join(here, "../node_modules/@fontsource/caprasimo/files/caprasimo-latin");
const FONTS =
  fontCss("Caprasimo", caprasimo + "-400-normal.woff2") + "}" + fontCss("Caprasimo", caprasimo + "-ext-400-normal.woff2") + "unicode-range:U+0100-02FF}" +
  fontCss("Figtree", path.join(app, "fonts/figtree-latin-wght-normal.woff2")) + "}" + fontCss("Figtree", path.join(app, "fonts/figtree-latin-ext-wght-normal.woff2")) + "unicode-range:U+0100-02FF}";

async function context(options) {
  const ctx = await browser.newContext(options);
  await ctx.route("https://fonts.googleapis.com/**", (r) => r.fulfill({ contentType: "text/css", body: FONTS }));
  await ctx.route("http://127.0.0.1:11434/**", (r) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (r.request().url().endsWith("tags")) return r.fulfill({ headers, json: { models: [{ name: "qwen3:8b" }, { name: "qwen2.5-coder:7b" }] } });
    if (r.request().method() !== "POST") return r.fulfill({ headers, status: 204 });
    r.fulfill({ headers, body: JSON.stringify({ message: { content: reply } }) + "\n" });
  });
  return ctx;
}

for (const theme of ["dark", "light"]) {
  const ctx = await context({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, colorScheme: theme });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem("yuzu.connected", "yes"));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForTimeout(500);
  const rects = () =>
    page.evaluate(() => {
      const out = {};
      const pick = { sidebar: "#sidebar", composer: "#composer", modes: "#modes", art: "#welcome-art", greeting: "#greeting", ideas: "#ideas", figure: ".reply:last-child figure", bubble: ".mine:last-of-type .bubble, .bubble", text: ".reply:last-child .text", frame: "#result-frame", input: "#input", header: "header" };
      for (const [k, s] of Object.entries(pick)) {
        const r = document.querySelector(s)?.getBoundingClientRect();
        if (r?.width) out[k] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10);
      }
      return out;
    });
  for (const [mode, [prompt, answer]] of Object.entries(CHATS)) {
    await page.click("#new-chat");
    await page.click(`#modes [data-mode=${mode}]`);
    await page.mouse.move(700, 790);
    await page.waitForTimeout(500);
    await shot(page, `${theme}-start-${mode}`);
    info[`start-${mode}`] = await rects();
    reply = answer;
    await page.fill("#input", prompt);
    await page.click("#send");
    await page.waitForTimeout(1500);
    await page.evaluate(() => (document.querySelector("#scroll").scrollTop = 0, document.activeElement.blur()));
    await page.mouse.move(700, 790);
    await page.waitForTimeout(400);
    await shot(page, `${theme}-chat-${mode}`);
    info[`chat-${mode}`] = await rects();
    if (theme === "dark" && mode === "code") {
      const box = await page.locator(".reply figure").last().boundingBox();
      info.codeWidth = box.width;
    }
  }
  await ctx.close();
}

// Same wyniki, w dużej rozdzielczości.
const ctx = await context({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
const page = await ctx.newPage();
const open = async (name) => {
  await page.setContent(demo(name));
  await page.waitForTimeout(700);
};
await open("strona.html");
await page.addStyleTag({ content: ".sun{animation:none!important}" });
await page.screenshot({ path: path.join(img, "strona.png"), fullPage: true });
files.push("strona");
info.strona = await page.evaluate(() => {
  const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; };
  return { size: [1280, document.documentElement.scrollHeight], header: r("header"), h1: r("h1"), p: r(".hero p"), button: r(".button"), cup: r(".cup"), info: r(".info") };
});
await page.setViewportSize({ width: 800, height: 800 });
await open("program.html");
await page.addStyleTag({ content: FONTS + "#ring,#time{visibility:hidden}" });
await page.waitForTimeout(300);
await shot(page, "program");
info.program = await page.evaluate(() => { const b = document.querySelector(".dial").getBoundingClientRect(); return { dial: [b.x, b.y, b.width, b.height] }; });
await ctx.close();
await browser.close();
server.close();

for (const f of files) {
  const src = path.join(img, f + ".png");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-c:v", "libwebp", "-quality", "88", path.join(img, f + ".webp")]);
  fs.unlinkSync(src);
}
fs.writeFileSync(path.join(img, "info.json"), JSON.stringify(info, null, 1));
console.log(files.length, "obrazów");
