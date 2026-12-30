import { codeBlocks } from "./markdown.js";

// Składa z odpowiedzi modelu jedną stronę, którą da się uruchomić w panelu Wynik.

const isDocument = (code) => /<!doctype html|<html[\s>]/i.test(code);
const inScript = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
const insertBefore = (html, tag, added) => {
  const at = html.toLowerCase().lastIndexOf(tag);
  return at < 0 ? null : html.slice(0, at) + added + html.slice(at);
};

const shell = (head, body) => `<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}
</head>
<body>
${body}
</body>
</html>`;

// Uruchamia komponent React: import i export zamieniamy na zwykłe funkcje.
function runReact(source) {
  if (!window.React || !window.ReactDOM || !window.Babel) throw new Error("React wczytuje się z internetu. Sprawdź połączenie i uruchom ponownie.");
  let mounted = false;
  const dom = { ...ReactDOM, createRoot: (...args) => ((mounted = true), ReactDOM.createRoot(...args)) };
  const require = (name) => {
    if (name === "react") return React;
    if (name.startsWith("react-dom")) return dom;
    if (/\.(css|scss)$/.test(name)) return {};
    throw new Error(`Panel Wynik nie ma biblioteki ${name}.`);
  };
  const { code } = Babel.transform(source, { filename: "App.tsx", presets: [["react", { runtime: "classic" }], "typescript"], plugins: ["transform-modules-commonjs"] });
  const exports = {};
  new Function("require", "exports", "React", "ReactDOM", `${code}\n;if (!exports.default && typeof App !== "undefined") exports.default = App;`)(require, exports, React, dom);
  if (!mounted && exports.default) ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(exports.default));
}

const CDN = "https://cdn.jsdelivr.net/npm/";
const reactPage = (source, css) =>
  shell(
    `<style>${css}</style>`,
    `<div id="root"></div>
<script src="${CDN}react@18.3.1/umd/react.production.min.js"></script>
<script src="${CDN}react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script src="${CDN}@babel/standalone@7.26.4/babel.min.js"></script>
<script>
${runReact}
runReact(${inScript(source)});
</script>`,
  );

function htmlPage(html, css, js) {
  // Osobne pliki nie istnieją w panelu, ich treść wklejamy z sąsiednich bloków.
  let page = html
    .replace(/<script\b[^>]*\bsrc=["'](?!https?:|\/\/|data:)[^"']*["'][^>]*>\s*<\/script>/gi, "")
    .replace(/<link\b(?=[^>]*stylesheet)[^>]*\bhref=["'](?!https?:|\/\/|data:)[^"']*["'][^>]*>/gi, "");
  const style = css && !/<style\b/i.test(page) ? `<style>\n${css}\n</style>\n` : "";
  const script = js && !/<script\b(?![^>]*\bsrc=)/i.test(page) ? `<script>\n${js}\n</script>\n` : "";
  if (!isDocument(page)) return shell(style, `${page}\n${script}`);
  if (style) page = insertBefore(page, "</head>", style) ?? insertBefore(page, "</body>", style) ?? page + style;
  if (script) page = insertBefore(page, "</body>", script) ?? page + script;
  return page;
}

export function pageFrom(markdown) {
  const blocks = codeBlocks(markdown).map(({ lang, code }) => ({
    code,
    lang: lang.toLowerCase() || (isDocument(code) ? "html" : /^\s*<svg[\s>]/i.test(code) ? "svg" : ""),
  }));
  const all = (...langs) => blocks.filter((b) => langs.includes(b.lang) && b.code.trim()).map((b) => b.code);
  const longest = (list) => list.reduce((a, b) => (b.length > a.length ? b : a), "");
  const css = all("css").join("\n");

  // Ostatnia cała strona wygrywa z fragmentami podanymi dla przykładu.
  const html = all("html");
  const page = html.findLast(isDocument) ?? longest(html);
  if (page) {
    const js = all("js", "javascript").filter((code) => !/\brequire\(|^\s*import\s/m.test(code));
    return htmlPage(page, css, js.join("\n"));
  }
  const react = longest(all("jsx", "tsx"));
  if (react) return reactPage(react, css);
  const svg = all("svg").at(-1);
  if (svg) return shell("<style>body { display: grid; place-items: center; min-height: 100vh; margin: 0; } svg { max-width: 100%; max-height: 100vh; }</style>", svg);
  return null;
}
