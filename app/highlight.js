// Proste kolorowanie kodu. Każdy fragment jest escapowany, zanim trafi do HTML.
export const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const words = (s) => new Set(s.split(" "));
const KEYWORDS = words(
  "and as assert async await begin bool boolean break case catch char class const continue def default del do done double echo elif else end enum esac except export extends extern false False fi final finally float fn for foreach from func function global goto if impl implements import in include int interface is lambda let local long match mut namespace new nil None not null nullptr or package param pass private protected pub public raise return self short signed static string struct super switch template then this throw throws trait true True try type typedef typeof undefined union unsigned use using var virtual void volatile while with yield",
);
const SQL = words("select from where insert into values update set delete create table drop alter join left right inner outer on group by order having limit as and or not null primary key foreign references default distinct union all index view int integer text varchar boolean");

const STRING = `"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'`;
const REST = `(?<number>\\b(?:0x[\\da-fA-F]+|\\d[\\d_]*(?:\\.\\d+)?)\\b)|(?<word>[A-Za-z_$][\\w$]*)`;
const HASH = new RegExp(`(?<comment>#.*)|(?<string>"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|${STRING})|${REST}`, "g");
const SLASH = new RegExp(`(?<comment>\\/\\/.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$))|(?<string>\`(?:\\\\.|[^\`\\\\])*\`|${STRING})|${REST}`, "g");
const DASH = new RegExp(`(?<comment>--.*)|(?<string>${STRING})|${REST}`, "g");
const MARKUP = /(?<comment><!--[\s\S]*?(?:-->|$))|(?<string>(?<==)"[^"]*"|(?<==)'[^']*')|(?<keyword><\/?[A-Za-z][\w-]*|(?<=[\w"'/ ])\/?>)/g;
const CSS = /(?<comment>\/\*[\s\S]*?(?:\*\/|$))|(?<string>"[^"\n]*"|'[^'\n]*')|(?<call>--?[\w-]+(?=\s*:)|\b[a-z-]+(?=\s*:\s))|(?<keyword>@[\w-]+)|(?<number>#[\da-fA-F]{3,8}\b|\b\d*\.?\d+(?:px|rem|em|%|s|ms|vh|vw|fr|deg)?)/g;

const GROUPS = [
  [HASH, "python py bash sh shell zsh powershell ps1 ruby rb yaml yml toml ini r perl dockerfile makefile"],
  [SLASH, "javascript js jsx typescript ts tsx java kotlin kt c cpp c++ h csharp cs c# go rust rs swift php dart scala json json5 skript groovy"],
  [DASH, "sql lua mysql postgresql"],
  [MARKUP, "html xml svg vue"],
  [CSS, "css scss less"],
];
const RULES = new Map(GROUPS.flatMap(([rule, names]) => names.split(" ").map((name) => [name, rule])));

export function highlight(code, language = "") {
  const rule = RULES.get(language.toLowerCase());
  if (!rule) return escapeHtml(code);
  let html = "";
  let last = 0;
  for (const match of code.matchAll(rule)) {
    const text = match[0];
    let kind = Object.keys(match.groups).find((k) => match.groups[k] !== undefined);
    if (kind === "word") {
      const after = code.slice(match.index + text.length, match.index + text.length + 3);
      if (/^=[^=]/.test(after)) kind = ""; // nazwa argumentu, np. end="" w Pythonie
      else if (rule === DASH ? SQL.has(text.toLowerCase()) || KEYWORDS.has(text) : KEYWORDS.has(text)) kind = "keyword";
      else kind = /^\s*\(/.test(after) ? "call" : "";
    }
    html += escapeHtml(code.slice(last, match.index));
    html += kind ? `<span class="t-${kind}">${escapeHtml(text)}</span>` : escapeHtml(text);
    last = match.index + text.length;
  }
  return html + escapeHtml(code.slice(last));
}
