import { readFileSync } from 'node:fs';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { beforeAll, expect, it } from 'vitest';
import { adresPubliczny } from '../lib/adres';
import type { Firma } from '../lib/typy';

process.env.BAZA_URL = 'file:' + join(mkdtempSync(join(tmpdir(), 'stempelek-')), 't.db');
let P: typeof import('../lib/plakat'); const url = 'https://karty.pl/d/AbCdEfGhIjKlMnOpQrStUv';
const firma = (x: Partial<Firma>) => ({ id: 1, kod: 'k', nazwa: 'Kulka', branza: 'Bubble tea', nagroda: 'Darmowa bubble tea', prog: 10, limit_dzienny: 5, tlo: '#E9DDF7', tekst: '#3A1D5C', znak: '#7A3FC0', ikona: 'kubek', czcionka: 'fredoka', logo: null, zdjecie: null, zdjecie_cale: 0, aktywna: 1, utworzono: 0, ...x }) as Firma;
beforeAll(async () => {
  P = await import('../lib/plakat'); const db = await (await import('../lib/baza')).baza();
  for (const n of ['k_kulka.webp', 'logo_kulka.png', 'k_rolek.webp', 'logo_rolek.png']) await db.execute({ sql: 'INSERT INTO pliki VALUES (?, ?, ?)', args: [n, 'x', new Uint8Array(readFileSync('skrypty/demo/' + n))] });
});
const czytaj = async (svg: string) => { const { data, info } = await sharp(Buffer.from(svg), { density: 200 }).resize(1240).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data; };

it('adresy lokalne, tymczasowe i bez https nie są gotowe do druku', () => {
  for (const a of [undefined, '', 'bzdura', 'http://karty.pl', 'http://localhost:3000', 'https://localhost', 'https://127.0.0.1', 'https://192.168.1.20:3000', 'https://10.0.0.5', 'https://172.20.1.1', 'https://[::1]', 'https://komputer', 'https://laptop.local', 'https://serwer.lan', 'https://a.home.arpa', 'https://abc.ngrok-free.app', 'https://x.trycloudflare.com', 'https://8.8.8.8']) expect(adresPubliczny(a), String(a)).toBe(false);
  for (const a of ['https://karty.pl', 'https://app.stempelek.pl/']) expect(adresPubliczny(a), a).toBe(true);
});
it('kod z plakatu daje się odczytać i prowadzi pod właściwy adres, także na próbnym', async () => {
  for (const f of [firma({ logo: 'logo_kulka.png', zdjecie: 'k_kulka.webp', zdjecie_cale: 1 }), firma({ nazwa: 'Osiem Rolek', czcionka: 'dela', ikona: 'rolka', tlo: '#14161F', tekst: '#F5F1E8', znak: '#E5484D', prog: 8, logo: 'logo_rolek.png', zdjecie: 'k_rolek.webp', zdjecie_cale: 1 }), firma({ nazwa: 'Kawiarnia pod Żółtą Gęślą i Ćmą, Łódź', nagroda: 'Darmowa kawa i ciasto dla dwóch osób', prog: 12, zdjecie: 'k_kulka.webp' })])
    for (const gotowy of [true, false]) expect(await czytaj(P.jakoSvg(await P.ulozPlakat(f, url, gotowy, 100)))).toBe(url);
}, 30_000);
it('liczba pustych pieczątek zgadza się z ustawieniami', async () => {
  for (const prog of [3, 7, 10, 12]) { const { elementy } = await P.ulozPlakat(firma({ prog }), url, true, 60); expect(elementy.filter(e => e.t === 'pole' && e.r && e.x > 0 && e.y > 100 && e.y < 210).length).toBe(prog * 2); }
});
it('PDF ma dokładnie A4, a dla drukarni 3 mm spadu z każdej strony', async () => {
  const p = await P.ulozPlakat(firma({}), url, true), box = (b: Buffer, n: string) => b.toString('latin1').match(new RegExp(`/${n} \\[([^\\]]+)`))?.[1].split(' ').map(x => Math.round(Number(x) / 72 * 25.4));
  const a = await P.jakoPdf(p, 'x', false), b = await P.jakoPdf(p, 'x', true); expect(a.subarray(0, 5).toString()).toBe('%PDF-'); expect(box(a, 'MediaBox')).toEqual([0, 0, 210, 297]); expect(box(b, 'MediaBox')).toEqual([0, 0, 216, 303]); expect(box(b, 'TrimBox')).toEqual([3, 3, 213, 300]);
  if (process.env.ZAPISZ) { const d = process.env.ZAPISZ; for (const [n, f, g] of [['a', firma({ logo: 'logo_kulka.png', zdjecie: 'k_kulka.webp', zdjecie_cale: 1 }), true], ['b', firma({ nazwa: 'Kawiarnia pod Żółtą Gęślą i Ćmą, Łódź', nagroda: 'Darmowa kawa i ciasto dla dwóch osób', prog: 12 }), true], ['c', firma({ nazwa: 'Osiem Rolek', czcionka: 'dela', ikona: 'rolka', tlo: '#14161F', tekst: '#F5F1E8', znak: '#E5484D', prog: 8, nagroda: 'Darmowy zestaw maki', logo: 'logo_rolek.png', zdjecie: 'k_rolek.webp', zdjecie_cale: 1 }), false]] as const) writeFileSync(`${d}/${n}.pdf`, await P.jakoPdf(await P.ulozPlakat(f, url, g), n, false)); }
});
