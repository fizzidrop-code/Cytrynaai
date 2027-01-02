import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { beforeAll, expect, it } from 'vitest';
import { adresPubliczny } from '../lib/adres';
import { POKAZ, PROJEKTY, type IdProjektu } from '../lib/projekty';
import type { Firma } from '../lib/typy';

process.env.BAZA_URL = 'file:' + join(mkdtempSync(join(tmpdir(), 'stemplek-v4-')), 't.db');
let P: typeof import('../lib/plakat'); const url = 'https://karty.pl/d/AbCdEfGhIjKlMnOpQrStUv';
const firma = (x: Partial<Firma>) => ({ id: 1, kod: 'k', nazwa: 'Kulka', branza: 'Bubble tea', nagroda: 'Darmowa bubble tea', prog: 10, limit_dzienny: 5, tlo: '#FFC2D1', tekst: '#4A1027', znak: '#D6336C', projekt: 'kubek', logo: null, zdjecie: null, aktywna: 1, utworzono: 0, ...x }) as Firma;
beforeAll(async () => {
  P = await import('../lib/plakat'); const db = await (await import('../lib/baza')).baza();
  await db.execute({ sql: 'INSERT INTO pliki VALUES (?, ?, ?)', args: ['zdj', 'x', new Uint8Array(await sharp('public/karty/barber.webp').toBuffer())] });
});
const czytaj = async (svg: string) => { const { data, info } = await sharp(Buffer.from(svg), { density: 200 }).resize(1240).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data; };

it('adresy lokalne, tymczasowe i bez https nie są gotowe do druku', () => {
  for (const a of [undefined, '', 'bzdura', 'http://karty.pl', 'http://localhost:3000', 'https://localhost', 'https://127.0.0.1', 'https://192.168.1.20:3000', 'https://10.0.0.5', 'https://172.20.1.1', 'https://[::1]', 'https://komputer', 'https://laptop.local', 'https://serwer.lan', 'https://a.home.arpa', 'https://abc.ngrok-free.app', 'https://x.trycloudflare.com', 'https://8.8.8.8']) expect(adresPubliczny(a), String(a)).toBe(false);
  for (const a of ['https://karty.pl', 'https://app.stempelek.pl/']) expect(adresPubliczny(a), a).toBe(true);
});
it('kod z plakatu daje się odczytać i prowadzi pod właściwy adres, także na próbnym', async () => {
  for (const p of Object.keys(PROJEKTY) as IdProjektu[]) for (const prog of [3, 12]) for (const gotowy of prog === 3 ? [true] : [true, false]) { const f = firma({ ...PROJEKTY[p], projekt: p, prog, nazwa: 'Żółta Gęś i Ćma, Łódź', nagroda: 'Darmowa kawa i ciasto dla dwóch osób', logo: 'zdj', zdjecie: 'zdj' }); expect(await czytaj(P.jakoSvg(await P.ulozPlakat(f, url, gotowy, 80))), p).toBe(url); }
}, 60_000);
it('plakat pokazuje tyle sztuk produktu, ile trzeba pieczątek', async () => {
  for (const projekt of ['kawa', 'sushi', 'cienie'] as const) for (const prog of [3, 7, 10, 12]) { const { elementy } = await P.ulozPlakat(firma({ projekt, prog }), url, true, 60); expect(elementy.filter(e => e.t === 'obraz').length, projekt).toBe(prog); }
}, 30_000);
it('PDF ma dokładnie A4, a dla drukarni 3 mm spadu z każdej strony', async () => {
  const p = await P.ulozPlakat(firma({}), url, true), box = (b: Buffer, n: string) => b.toString('latin1').match(new RegExp(`/${n} \\[([^\\]]+)`))?.[1].split(' ').map(x => Math.round(Number(x) / 72 * 25.4));
  const a = await P.jakoPdf(p, 'x', false), b = await P.jakoPdf(p, 'x', true); expect(a.subarray(0, 5).toString()).toBe('%PDF-'); expect(box(a, 'MediaBox')).toEqual([0, 0, 210, 297]); expect(box(b, 'MediaBox')).toEqual([0, 0, 216, 303]); expect(box(b, 'TrimBox')).toEqual([3, 3, 213, 300]);
  if (process.env.ZAPISZ) for (const f of POKAZ) writeFileSync(`${process.env.ZAPISZ}/${f.projekt}.pdf`, await P.jakoPdf(await P.ulozPlakat({ ...firma({}), ...f }, url, f.projekt !== 'kregi'), f.nazwa, false));
}, 60_000);
