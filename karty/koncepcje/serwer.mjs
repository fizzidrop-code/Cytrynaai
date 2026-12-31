// Mały serwer do podglądu, bez instalowania czegokolwiek. Uruchom: node serwer.mjs
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const FOLDER = dirname(fileURLToPath(import.meta.url)), PORT = Number(process.env.PORT) || 4180;
const TYPY = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  try {
    const sciezka = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let plik = normalize(join(FOLDER, sciezka));
    if (plik !== FOLDER && !plik.startsWith(FOLDER.endsWith(sep) ? FOLDER : FOLDER + sep)) throw 0;
    if ((await stat(plik)).isDirectory()) {
      if (!sciezka.endsWith('/')) return res.writeHead(302, { Location: sciezka + '/' }).end();
      plik = join(plik, 'index.html');
    }
    const typ = TYPY[extname(plik)]; if (!typ) throw 0;
    const tresc = await readFile(plik);
    res.writeHead(200, { 'Content-Type': typ, 'Cache-Control': 'no-cache' }).end(tresc);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Nie ma takiej strony'); }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Wszystkie razem:     http://localhost:${PORT}/`);
  for (const [k, n] of [['d', 'D Minimal Studio'], ['e', 'E Digital Product'], ['f', 'F Modern Editorial']]) console.log(`${n.padEnd(20)} http://localhost:${PORT}/${k}/`);
});
