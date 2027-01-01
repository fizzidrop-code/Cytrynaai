// Zapisuje ekrany i plakaty jako PNG do folderu tekstur. Użycie: node ekrany.mjs <folder> [--d] [ekran…], na przykład ios.kulka.7
import { createRequire } from 'node:module'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const D = process.argv.includes('--d'); process.argv = process.argv.filter(a => a !== '--d'); // --d: karty ze zdjęciami z wersji D
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'czarny.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgYGAAAAAEAAH2FzhVAAAAAElFTkSuQmCC', 'base64')); // wygaszony ekran do ramek telefonów
const L = process.argv.slice(3).length ? process.argv.slice(3) : ['ios.kulka.1', 'ios.kulka.3', 'ios.kulka.6', 'ios.kulka.7', 'ios.kulka.9', 'ios.kulka.10', 'ios.rolek.5', 'ios.rolek.5.noc', 'ios.rolek.8', 'ios.spokoj.4', 'ios.spokoj.5', 'ios.spokoj.6', 'and.kulka.7', 'and.kulka.1', 'and.kulka.10', 'and.rolek.3', 'and.rolek.5', 'and.rolek.8', 'and.spokoj.4', 'and.spokoj.2', 'and.spokoj.6',
  'ob.kulka.6', 'ob.kulka.7', 'ob.kulka.7.krok', 'ob.rolek.5', 'ob.spokoj.4', 'ob.spokoj.4.krok', 'dodaj.kulka.0', 'dodaj.rolek.0', 'dodaj.spokoj.0', 'dodaj.spokoj.0.and', 'blokada.kulka.7', 'blokada.spokoj.5', 'plakat.kulka', 'plakat.rolek', 'plakat.spokoj'];
const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 3, viewport: { width: 900, height: 1060 } });
p.on('pageerror', e => console.log('BŁĄD', e.message));
for (const n of L) { await p.goto('about:blank'); await p.goto(pathToFileURL(path.join(import.meta.dirname, 'ekran.html')) + (D ? '?d' : '') + '#' + n); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  await p.locator('#x>*').screenshot({ path: path.join(out, n + '.png') }); }
await b.close();
