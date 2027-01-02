import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from 'fontkit';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import sharp, { type Sharp } from 'sharp';
import { baza } from './baza';
import { MARKA } from './marka';
import { projekt, rzedy } from './projekty';
import type { Firma } from './typy';
import { mala, pieczatek } from './wyglad';

/**
 * Plakat A4. Jeden układ w milimetrach, z którego powstaje i podgląd (SVG), i plik do druku (PDF), więc zawsze są takie same.
 * Litery są zamienione na krzywe: drukarnia nie potrzebuje czcionek, a polskie znaki się nie zgubią.
 */
const W = 210, H = 297, M = 16, SPAD = 3;
type Rysunek =
  | { t: 'pole'; x: number; y: number; w: number; h: number; r?: number; kolor: string }
  | { t: 'ksztalt'; d: string; m: [number, number, number, number, number, number]; kolor?: string; obrys?: string; grubosc?: number; krycie?: number }
  | { t: 'obraz'; x: number; y: number; w: number; h: number; dane: Buffer; typ: string };

type Font = ReturnType<typeof fontkit.create> & { getVariation?: (o: Record<string, number>) => Font; hasGlyphForCodePoint: (c: number) => boolean; unitsPerEm: number; layout: (t: string) => { glyphs: { path: { toSVG: () => string } }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] } };
// Nazwa pliku w public/fonty i ustawienia kroju zmiennego. Kroje kart zgadzają się z lib/projekty.ts
const PLIKI: Record<string, [string, string, Record<string, number>?]> = {
  tekst: ['mona-sans', 'wdth', { wght: 500, wdth: 100 }], gruby: ['mona-sans', 'wdth', { wght: 680, wdth: 100 }], 'Young Serif': ['young-serif', '400'], 'Baloo 2': ['baloo-2', 'wght', { wght: 800 }], 'Dela Gothic One': ['dela-gothic-one', '400'],
  'Alfa Slab One': ['alfa-slab-one', '400'], 'Big Shoulders': ['big-shoulders-display', 'wght', { wght: 800 }], 'Bodoni Moda': ['bodoni-moda', 'wght', { wght: 500 }], Marcellus: ['marcellus', '400'],
};
const pamiec = new Map<string, Font[]>();
function kroj(n: string): Font[] {
  let f = pamiec.get(n); if (f) return f;
  const [plik, os, ust] = PLIKI[n] ?? PLIKI.gruby;
  f = ['latin', 'latin-ext'].map(z => { const p = fontkit.create(readFileSync(join(process.cwd(), 'public/fonty', `${plik}-${z}-${os}-normal.woff2`))) as Font; return ust ? p.getVariation!(ust) : p; });
  pamiec.set(n, f); return f;
}
/** Krój, w którym jest każda litera napisu. Gdy brakuje choć jednej, cały napis dostaje krój podstawowy */
const pewny = (n: string, t: string) => ([...t].every(c => kroj(n).some(f => f.hasGlyphForCodePoint(c.codePointAt(0)!))) ? n : 'gruby');
function zloz(n: string, t: string, mm: number) {
  const f = kroj(n), w: { d: string; x: number; y: number; s: number }[] = []; let x = 0;
  for (const k of t.match(/[\u0100-\u02ff]+|[^\u0100-\u02ff]+/g) ?? []) {
    const z = f.find(a => [...k].every(c => a.hasGlyphForCodePoint(c.codePointAt(0)!))) ?? f[0], s = mm / z.unitsPerEm, { glyphs, positions } = z.layout(k);
    glyphs.forEach((g, i) => { w.push({ d: g.path.toSVG(), x: x + positions[i].xOffset * s, y: positions[i].yOffset * s, s }); x += positions[i].xAdvance * s; });
  }
  return { znaki: w, szer: x };
}
function lamTekst(n: string, t: string, mm: number, szer: number) {
  const linie: string[] = []; for (const s of t.split(' ')) { const o = linie.at(-1); if (o !== undefined && zloz(n, `${o} ${s}`, mm).szer <= szer) linie[linie.length - 1] = `${o} ${s}`; else linie.push(s); } return linie;
}
/** Zmniejsza napis, aż zmieści się w podanej liczbie linii */
function dopasuj(n: string, t: string, mm: number, szer: number, max: number) {
  for (let r = mm; ; r *= .96) { const l = lamTekst(n, t, r, szer); if ((l.length <= max && l.every(x => zloz(n, x, r).szer <= szer)) || r < 4) return { linie: l, mm: r }; }
}

async function plik(id: string | null) { if (!id) return null; const r = (await (await baza()).execute({ sql: 'SELECT dane FROM pliki WHERE id = ?', args: [id] })).rows[0]; return r ? Buffer.from(r.dane as ArrayBuffer) : null; }

export type Plakat = { elementy: Rysunek[]; dpi: number | null };
export async function ulozPlakat(f: Firma, url: string, gotowy: boolean, dpi = 300): Promise<Plakat> {
  const e: Rysunek[] = [], px = (mm: number) => Math.round(mm / 25.4 * dpi);
  const napis = (n: string, t: string, mm: number, x: number, y: number, kolor: string) => { for (const z of zloz(n, t, mm).znaki) if (z.d) e.push({ t: 'ksztalt', d: z.d, m: [z.s, 0, 0, -z.s, x + z.x, y - z.y], kolor }); };
  e.push({ t: 'pole', x: -SPAD, y: -SPAD, w: W + 2 * SPAD, h: H + 2 * SPAD, kolor: f.tlo });

  // Logo i nazwa
  const pr = projekt(f.projekt), LH = 20, logo = await plik(f.logo); let lx = M;
  if (logo) {
    const o = await sharp(logo).rotate().trim().toBuffer().catch(() => logo), { data, info } = await sharp(o).resize({ width: px(56), height: px(LH), fit: 'inside', withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    const s = Math.min(56 / info.width, LH / info.height), w = info.width * s, h = info.height * s; e.push({ t: 'obraz', x: M, y: M + (LH - h) / 2, w, h, dane: data, typ: 'image/png' }); lx += w + 6;
  }
  const nk = pewny(pr.pismo, f.nazwa), nz = dopasuj(nk, f.nazwa, 15, W - M - lx, 1); napis(nk, nz.linie.join(' '), nz.mm, lx, M + LH / 2 + nz.mm * .3, f.znak);

  // Obietnica: liczby i nagroda prosto z ustawień firmy
  const tytul = `Zbierz ${pieczatek(f.prog)}`, tk = pewny(pr.pismo, tytul), tz = dopasuj(tk, tytul, 29, W - 2 * M, 2); let y = M + LH + 6;
  for (const l of tz.linie) { y += tz.mm * 1.02; napis(tk, l, tz.mm, M, y - tz.mm * .18, f.tekst); }
  const nag = dopasuj('tekst', `Nagroda: ${mala(f.nagroda)}`, 9, W - 2 * M, 2); y += 2; for (const l of nag.linie) { y += nag.mm * 1.25; napis('tekst', l, nag.mm, M, y, f.tekst); }

  // To, co klient zbiera: produkt z karty, tylko duży
  const QH = 58, qy = H - M - QH, SW = W + 2 * SPAD, gora = y + 11, h = qy - 11 - gora, sy = gora + h / 2, zdj = pr.foto ? await plik(f.zdjecie) : null; let wydruk: number | null = null;
  const zasob = (n: string) => sharp(join(process.cwd(), 'public/karty', `${n}.webp`));
  const obraz = async (o: Sharp, x: number, yy: number, w: number, hh: number) => e.push({ t: 'obraz', x, y: yy, w, h: hh, dane: await o.resize({ width: Math.min(px(w), 1600), withoutEnlargement: true }).png().toBuffer(), typ: 'image/png' });
  const elipsa = (x: number, yy: number, rx: number, ry: number, kolor: string, krycie?: number) => e.push({ t: 'ksztalt', d: `M${-rx} 0a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`, m: [1, 0, 0, 1, x, yy], kolor, krycie });
  if (f.projekt === 'pizza') { const d = Math.min(h * 1.2, 150); await obraz(zasob('pizza'), W - d * .9, sy - d / 2, d, d); }
  else if (f.projekt === 'kubek') { 
    // Trzy kubki: coraz pełniejsze, tak jak na karcie
    const hh = Math.min(h, 84), w = hh * 700 / 944, g = (W - 2 * M - 3 * w) / 2, pas = (wys: number, k: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="700" height="944"><rect width="700" height="944" fill-opacity="${k}"/><rect y="${944 - wys}" width="700" height="${wys}"/></svg>`);
    for (const [i, ile] of [.35, .68, 1].entries()) { const cien = await sharp(await zasob('kubek_cien').resize(700, 944, { fit: 'fill' }).toBuffer()).composite([{ input: pas(0, .14), blend: 'dest-in' }]).png().toBuffer(), pelny = await zasob('kubek').composite([{ input: pas(Math.round(944 * ile), 0), blend: 'dest-in' }]).png().toBuffer(); await obraz(sharp(await sharp(cien).composite([{ input: pelny }]).png().toBuffer()), M + i * (w + g), sy - hh / 2, w, hh); }
  }
  else if (f.projekt === 'cienie') {
    const kol = f.prog <= 4 ? f.prog : f.prog === 9 ? 3 : Math.ceil(f.prog / 2), r = Math.ceil(f.prog / kol), g = 4, o = 7, w = (W - 2 * M - 2 * o - g * (kol - 1)) / kol, hh = (h - 2 * o - g * (r - 1)) / r;
    e.push({ t: 'pole', x: M, y: gora, w: W - 2 * M, h, r: 6, kolor: '#151116' });
    for (let i = 0; i < f.prog; i++) { const t = await zasob('cienie').extract({ left: i * 160 + 3, top: 3, width: 154, height: 204 }).png().toBuffer(); await obraz(sharp(await sharp(t).resize(Math.round(w * 12), Math.round(hh * 12), { fit: 'cover' }).toBuffer()), M + o + (i % kol) * (w + g), gora + o + Math.floor(i / kol) * (hh + g), w, hh); }
  } else if (f.projekt === 'sushi') {
    const r = f.prog > 6 ? 2 : 1, kol = Math.ceil(f.prog / r), c = Math.min((W - M - 8) / kol, (h - 12) / r), dw = W - M + SPAD; e.push({ t: 'pole', x: M, y: gora, w: dw + 10, h, r: 5, kolor: '#17191D' });
    for (let i = 0; i < f.prog; i++) { const x = M + 5 + c * (i % kol + .5), yy = sy + (Math.floor(i / kol) - (r - 1) / 2) * c, b = c * .98; elipsa(x + .6, yy + b * .07, b * .46, b * .38, '#000000', .5); await obraz(zasob('maki').extract({ left: (i % 8) * 220, top: 0, width: 220, height: 220 }), x - b / 2, yy - b / 2, b, b); }
  } else if (f.projekt === 'barber' || f.projekt === 'kregi') {
    const zrodlo = zdj ? sharp(zdj).rotate() : zasob(f.projekt === 'barber' ? 'barber' : 'masaz'), m = await zrodlo.metadata();
    if (f.projekt === 'barber') {
      const w = 148, x = W + SPAD - w; if (zdj) wydruk = Math.round(Math.min(m.width / w, m.height / h) * 25.4);
      await obraz(sharp(await zrodlo.resize(Math.round(w * 10), Math.round(h * 10), { fit: 'cover' }).toBuffer()), x, gora, w, h);
      const t = String(f.prog), l = dopasuj(tk, t, 62, W - w - M, 1); napis(tk, t, l.mm, M, sy + l.mm * .2, f.tekst); napis('gruby', f.prog < 5 ? 'wizyty' : 'wizyt', 8, M, sy + l.mm * .2 + 12, f.tekst);
    } else {
      const r = h * .27, cx = W / 2, d = Math.min(14, (h * .53 - r) / (f.prog + .2)), b = Math.round(px(2 * r)); if (zdj) wydruk = Math.round(Math.min(m.width, m.height) / (2 * r) * 25.4);
      for (let i = f.prog - 1; i >= 0; i--) { const R = r + d * (i + .72); e.push({ t: 'ksztalt', d: `M${-R} 0a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0z`, m: [1, 0, 0, 1, cx, sy], obrys: f.znak, grubosc: d * .58, krycie: 1 - i / f.prog * .6 }); }
      const kolo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${b}"><circle cx="${b / 2}" cy="${b / 2}" r="${b / 2}"/></svg>`);
      e.push({ t: 'obraz', x: cx - r, y: sy - r, w: 2 * r, h: 2 * r, dane: await sharp(await zrodlo.resize(b, b, { fit: 'cover' }).toBuffer()).composite([{ input: kolo, blend: 'dest-in' }]).png().toBuffer(), typ: 'image/png' });
    }
  } else {
    const r = rzedy(f.prog), b = Math.min((W - 2 * M + 8) / Math.max(...r), h / r.length * 1.06), y0 = sy - b * .97 * (r.length - 1) / 2; let i = 0;
    for (const [w, ile] of r.entries()) for (let k = 0; k < ile; k++, i++) { const t = await zasob('latte').rotate(i * 47 % 90 - 45, { background: '#00000000' }).extract(await srodek(i * 47 % 90 - 45)).png().toBuffer(), x = W / 2 + (k - (ile - 1) / 2) * b, yy = y0 + w * b * .97; await obraz(sharp(t), x - b * .47, yy - b * .47, b * .94, b * .94); }
  }

  // Kod QR z przepisowym białym marginesem czterech pól
  const q = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules, pole = QH / (q.size + 8); let d = '';
  for (let r = 0; r < q.size; r++) for (let k = 0; k < q.size; k++) if (q.get(r, k)) { let n = 1; while (k + n < q.size && q.get(r, k + n)) n++; d += `M${k} ${r}h${n}v1h${-n}z`; k += n - 1; }
  e.push({ t: 'pole', x: M, y: qy, w: QH, h: QH, r: 4, kolor: '#ffffff' }, { t: 'ksztalt', d, m: [pole, 0, 0, pole, M + 4 * pole, qy + 4 * pole], kolor: '#000000' });
  const tx = M + QH + 11, linie = ['Zeskanuj kod aparatem', 'i\u00a0załóż kartę'], male = ['Bez aplikacji', 'i\u00a0bez podawania danych'];
  let ty = qy + (QH - linie.length * 11.2 - male.length * 8.4 - 3) / 2; for (const l of linie) { ty += 11.2; napis('gruby', l, 9, tx, ty - 2.6, f.tekst); } ty += 3; for (const l of male) { ty += 8.4; napis('tekst', l, 6.4, tx, ty - 2, f.tekst); }

  if (!gotowy) {
    const t = 'PRÓBNY', zn = zloz('gruby', t, 58), k = Math.SQRT1_2, sz = zn.szer / 2;
    for (const z of zn.znaki) if (z.d) { const a = z.x - sz; e.push({ t: 'ksztalt', d: z.d, m: [z.s * k, -z.s * k, -z.s * k, -z.s * k, W / 2 + 28 + a * k, 130 - a * k], kolor: f.tekst, krycie: .26 }); }
    e.push({ t: 'pole', x: -SPAD, y: -SPAD, w: SW, h: 12 + SPAD, kolor: '#FFE03D' }); napis('gruby', 'Próbny plakat. Nie drukuj. Kod działa tylko w sieci, w której jest ten komputer.', 4.5, M, 7.6, '#17191C');
  }
  return { elementy: e, dpi: wydruk };
}
/** Obrócony obraz ma większe płótno, więc wycinamy z niego środek */
async function srodek(kat: number) { const { info } = await sharp(join(process.cwd(), 'public/karty/latte.webp')).rotate(kat, { background: '#00000000' }).toBuffer({ resolveWithObject: true }); return { left: Math.floor((info.width - 300) / 2), top: Math.floor((info.height - 300) / 2), width: 300, height: 300 }; }

export function jakoSvg({ elementy }: Plakat) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${elementy.map(e => e.t === 'pole' ? `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.r ?? 0}" fill="${e.kolor}"/>`
    : e.t === 'obraz' ? `<image x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="none" href="data:${e.typ};base64,${e.dane.toString('base64')}"/>`
    : `<path d="${e.d}" transform="matrix(${e.m.join(' ')})" ${e.obrys ? `fill="none" stroke="${e.obrys}" stroke-width="${e.grubosc}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${e.kolor}"`}${e.krycie ? ` opacity="${e.krycie}"` : ''}/>`).join('')}</svg>`;
}
/** spad: 3 mm zapasu z każdej strony dla drukarni. Bez spadu to zwykła kartka A4 */
export function jakoPdf({ elementy }: Plakat, tytul: string, spad: boolean): Promise<Buffer> {
  const mm = 72 / 25.4, b = spad ? SPAD : 0, size: [number, number] = [(W + 2 * b) * mm, (H + 2 * b) * mm];
  const p = new PDFDocument({ size, margin: 0, autoFirstPage: false, info: { Title: tytul, Creator: MARKA } }), czesci: Buffer[] = [];
  const gotowe = new Promise<Buffer>((ok, zle) => { p.on('data', c => czesci.push(c)); p.on('end', () => ok(Buffer.concat(czesci))); p.on('error', zle); });
  p.addPage(); if (spad) (p.page as unknown as { dictionary: { data: Record<string, unknown> } }).dictionary.data.TrimBox = [b * mm, b * mm, (W + b) * mm, (H + b) * mm];
  p.scale(mm).translate(b, b);
  for (const e of elementy) {
    p.save();
    if (e.t === 'pole') { if (e.r) p.roundedRect(e.x, e.y, e.w, e.h, e.r); else p.rect(e.x, e.y, e.w, e.h); p.fill(e.kolor); }
    else if (e.t === 'obraz') p.image(e.dane, e.x, e.y, { width: e.w, height: e.h });
    else { p.transform(...e.m).path(e.d); if (e.krycie) p.opacity(e.krycie); if (e.obrys) p.lineWidth(e.grubosc!).lineCap('round').lineJoin('round').stroke(e.obrys); else p.fill(e.kolor!); }
    p.restore();
  }
  p.end(); return gotowe;
}
