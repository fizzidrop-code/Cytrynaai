// Mały renderer Markdown. Cały tekst modelu jest najpierw escapowany.
export const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function inline(text) {
  // Dzielimy po `kodzie`, żeby gwiazdki w kodzie zostały nietknięte.
  return text
    .split(/(`[^`\n]+`)/)
    .map((part, i) => {
      if (i % 2) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      return part
        .split(/(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/)
        .map((p, j) => {
          if (j % 2) {
            const [, label, url] = p.match(/^\[([^\]]+)\]\((.+)\)$/);
            return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
          }
          return escapeHtml(p)
            .replace(/\*\*(\S(?:.*?\S)?)\*\*/g, "<strong>$1</strong>")
            .replace(/(^|[^*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?![*\w])/g, "$1<em>$2</em>");
        })
        .join("");
    })
    .join("");
}

const cells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
const FENCE = /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/;
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;

function list(items) {
  // items: [{ indent, ordered, start, lines }]
  let html = "";
  for (let i = 0; i < items.length; ) {
    const { indent, ordered, start } = items[i];
    const tag = ordered ? "ol" : "ul";
    html += ordered && start !== 1 ? `<ol start="${start}">` : `<${tag}>`;
    while (i < items.length && items[i].indent <= indent && items[i].ordered === ordered) {
      const own = items[i++].lines.map(inline).join("<br>");
      const nested = [];
      while (i < items.length && items[i].indent > indent) nested.push(items[i++]);
      html += `<li>${own}${nested.length ? list(nested) : ""}</li>`;
    }
    html += `</${tag}>`;
  }
  return html;
}

export function renderMarkdown(source) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  let html = "";
  let i = 0;
  const startsBlock = (n) =>
    FENCE.test(lines[n]) || ITEM.test(lines[n]) || HEADING.test(lines[n]) || RULE.test(lines[n]) || /^\s*>/.test(lines[n]) ||
    (lines[n].includes("|") && DIVIDER.test(lines[n + 1] ?? ""));

  while (i < lines.length) {
    const line = lines[i];
    let m;
    if (!line.trim()) {
      i++;
    } else if ((m = line.match(FENCE))) {
      const [, mark, lang] = m;
      const body = [];
      i++;
      while (i < lines.length && !(lines[i].trim().startsWith(mark) && !lines[i].trim().slice(mark.length).replaceAll(mark[0], ""))) body.push(lines[i++]);
      i++;
      html += `<figure class="code"><figcaption><span>${escapeHtml(lang || "tekst")}</span><button type="button" data-copy>Kopiuj</button></figcaption><pre><code>${escapeHtml(body.join("\n"))}</code></pre></figure>`;
    } else if ((m = line.match(HEADING))) {
      const level = Math.min(m[1].length + 1, 4);
      html += `<h${level}>${inline(m[2])}</h${level}>`;
      i++;
    } else if (RULE.test(line)) {
      html += "<hr>";
      i++;
    } else if (/^\s*>/.test(line)) {
      const body = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*> ?/, ""));
      html += `<blockquote>${renderMarkdown(body.join("\n"))}</blockquote>`;
    } else if (line.includes("|") && DIVIDER.test(lines[i + 1] ?? "")) {
      html += `<div class="table"><table><thead><tr>${cells(line).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`;
      i += 2;
      while (i < lines.length && lines[i].includes("|")) html += `<tr>${cells(lines[i++]).map((c) => `<td>${c}</td>`).join("")}</tr>`;
      html += "</tbody></table></div>";
    } else if (ITEM.test(line)) {
      const items = [];
      while (i < lines.length) {
        if ((m = lines[i].match(ITEM))) {
          items.push({ indent: m[1].length, ordered: /\d/.test(m[2]), start: parseInt(m[2], 10) || 1, lines: [m[3]] });
          i++;
        } else if (/^\s+\S/.test(lines[i]) && !FENCE.test(lines[i])) {
          items.at(-1).lines.push(lines[i++].trim());
        } else if (!lines[i].trim() && ITEM.test(lines[i + 1] ?? "")) {
          i++;
        } else break;
      }
      html += list(items);
    } else {
      const body = [lines[i++]];
      while (i < lines.length && lines[i].trim() && !startsBlock(i)) body.push(lines[i++]);
      html += `<p>${body.map(inline).join("<br>")}</p>`;
    }
  }
  return html;
}
