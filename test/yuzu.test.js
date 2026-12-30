import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { highlight } from "../app/highlight.js";
import { renderMarkdown } from "../app/markdown.js";
import { pageFrom } from "../app/page.js";
import { hasModel, readLines } from "../app/ollama.js";
import { insertAt, isSilent } from "../app/voice.js";

test("HTML od modelu nigdy nie staje się znacznikami", () => {
  for (const text of ["<img src=x onerror=alert(1)>", "```<b>\n<script>x</script>\n```", "`<i>`", "# <b>x</b>", "- <b>x", "a|b\n-|-\n<b>|x", "> <b>"])
    assert.doesNotMatch(renderMarkdown(text), /<(img|script|b|i)\b/);
  assert.doesNotMatch(renderMarkdown("[x](javascript:alert(1))"), /<a/);
  assert.doesNotMatch(renderMarkdown('[x](https://a.pl/"onclick="x)'), /"onclick/);
});

test("formatowanie", () => {
  assert.equal(renderMarkdown("**a** i *b* i `**c**`"), "<p><strong>a</strong> i <em>b</em> i <code>**c**</code></p>");
  assert.equal(renderMarkdown("2 * 3 * 4"), "<p>2 * 3 * 4</p>");
  assert.equal(renderMarkdown("1. a\n   - b\n2. c"), "<ol><li>a<ul><li>b</li></ul></li><li>c</li></ol>");
  assert.equal(renderMarkdown("2. a"), '<ol start="2"><li>a</li></ol>');
  assert.match(renderMarkdown("Tabela:\n|a|b|\n|-|-|\n|1|2|"), /<p>Tabela:<\/p>.*<td>1<\/td><td>2<\/td>/);
});

test("niedomknięty blok kodu działa w trakcie pisania", () => {
  assert.match(renderMarkdown("Oto:\n```python\nprint(1)"), /<span>python<\/span>.*<code>.*print.*<\/code><\/pre><\/figure>$/);
});

test("każdy początek odpowiedzi da się narysować", () => {
  const full = "# T\n\n1. a\n\n   ```js\n   x\n   ```\n\n2. b\n- c\n\n|a|b|\n|--|--|\n|1|2|\n\n> q\n> - z\n\n---\n[l](https://x.pl) **b";
  for (let i = 0; i <= full.length; i++) renderMarkdown(full.slice(0, i));
});

test("strumień pocięty w środku litery i linii", async () => {
  const bytes = new TextEncoder().encode('{"t":"żółć"}\n{"t":"ok"}');
  const stream = new ReadableStream({ start(c) { for (const b of bytes) c.enqueue(new Uint8Array([b])); c.close(); } });
  const out = [];
  for await (const line of readLines(stream)) out.push(line.t);
  assert.deepEqual(out, ["żółć", "ok"]);
});

test("wykrywanie modeli", () => {
  assert.ok(hasModel(["qwen3:8b"], "qwen3:8b"));
  assert.ok(hasModel(["bielik:latest"], "bielik"));
  assert.ok(!hasModel(["qwen3:14b"], "qwen3:8b"));
});

test("skrypty Windows są w ASCII", () => {
  for (const f of ["app/server.ps1", "Yuzu.bat"]) assert.match(readFileSync(new URL(`../${f}`, import.meta.url), "latin1"), /^[\x00-\x7f]*$/);
});

test("kolorowanie kodu niczego nie gubi i zawsze escapuje", () => {
  const samples = ['# "x" <b>\nprint("a<b", 1.5)', "const a = `x${1}`; // <i>\nfoo(a)", "SELECT * FROM t -- <b>", '<a href="x">it\'s</a><!-- <b> -->', "a { color: #fff; margin: 4px }", '"""niedomknięte <b>'];
  const plain = (html) => html.replace(/<\/?span[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  for (const code of samples)
    for (const lang of ["python", "js", "sql", "html", "css", "nieznany", ""]) {
      const html = highlight(code, lang);
      assert.equal(plain(html), code);
      assert.doesNotMatch(html, /<(?!\/?span)/);
    }
  assert.match(highlight("if x: # tak", "python"), /t-keyword">if<.*t-comment"># tak</);
});

const block = (lang, code) => `\`\`\`${lang}\n${code}\n\`\`\`\n`;

test("wynik powstaje tylko z tego, co da się pokazać", () => {
  assert.equal(pageFrom("zwykły tekst"), null);
  assert.equal(pageFrom(block("python", "print(1)") + block("js", "x()") + block("css", "a {}")), null);
  assert.match(pageFrom(block("html", "<h1>a</h1>")), /^<!DOCTYPE html>[^]*<h1>a<\/h1>/);
  assert.match(pageFrom(block("svg", "<svg></svg>")), /<svg><\/svg>/);
  assert.match(pageFrom(block("", "<!doctype html><p>a")), /<p>a/);
});

test("cała strona wygrywa z fragmentem", () => {
  const full = "<!DOCTYPE html><html><head><style>p{}</style></head><body><p>a</p></body></html>";
  assert.equal(pageFrom(block("html", full) + block("html", `<button>${"b".repeat(300)}</button>`) + block("css", "p { color: red }")), full);
});

test("osobne pliki CSS i JS trafiają do strony", () => {
  const html = '<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head><body><p>a</p><script src="script.js"></script></body></html>';
  const page = pageFrom(block("html", html) + block("css", "p { color: red }") + block("js", 'const a = "$&";') + block("js", 'const e = require("express");'));
  assert.match(page, /color: red[^]*<\/head>[^]*const a = "\$&";[^]*<\/body>/);
  assert.doesNotMatch(page, /style\.css|script\.js|express/);
  assert.match(pageFrom(block("html", '<script src="https://unpkg.com/three"></script>')), /unpkg\.com\/three/);
});

test("kod React nie zamyka znacznika script", () => {
  const page = pageFrom(block("jsx", 'export default function App() { return "</script><b>"; }'));
  assert.doesNotMatch(page, /<\/script><b>/);
});

test("dyktowany tekst trafia w miejsce kursora", () => {
  assert.deepEqual(insertAt("", 0, 0, " Cześć. "), { value: "Cześć.", caret: 6 });
  assert.deepEqual(insertAt("Zrób stronę", 11, 11, "kawiarni"), { value: "Zrób stronę kawiarni", caret: 20 });
  assert.deepEqual(insertAt("Zrób teraz", 5, 5, "to"), { value: "Zrób to teraz", caret: 7 });
  assert.deepEqual(insertAt("a XX, b", 2, 4, "c"), { value: "a c, b", caret: 3 });
});

test("cisza nie idzie do rozpoznawania", () => {
  assert.equal(isSilent(new Float32Array(16000)), true);
  assert.equal(isSilent(Float32Array.from({ length: 16000 }, (_, i) => (i > 12000 ? 0.1 * Math.sin(i / 5) : 0))), false);
});
