import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from 'fontkit';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import sharp from 'sharp';
import { baza } from './baza';
import { IKONY } from './ikony';
import type { Firma } from './typy';
import { jasny, miejsca, mala, pieczatek } from './wyglad';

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
const PLIKI: Record<string, [string, number | null]> = { host: ['host-grotesk', 600], tekst: ['inter', 450], gruby: ['inter', 600], fredoka: ['fredoka', 600], dela: ['dela-gothic-one', null], marcellus: ['marcellus', null] };
const pamiec = new Map<string, Font[]>();
function kroj(n: string): Font[] {
  let f = pamiec.get(n); if (f) return f;
  const [plik, waga] = PLIKI[n] ?? PLIKI.host;
  f = ['latin', 'latin-ext'].map(z => { const p = fontkit.create(readFileSync(join(process.cwd(), 'public/wspolne/fonty', `${plik}-${z}-${waga ? 'wght' : '400'}-normal.woff2`))) as Font; return waga ? p.getVariation!({ wght: waga }) : p; });
  pamiec.set(n, f); return f;
}
/** Krój, w którym jest każda litera napisu. Gdy brakuje choć jednej, cały napis dostaje krój podstawowy */
const pewny = (n: string, t: string) => ([...t].every(c => kroj(n).some(f => f.hasGlyphForCodePoint(c.codePointAt(0)!))) ? n : 'host');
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
  const LH = 20, logo = await plik(f.logo); let lx = M;
  if (logo) {
    const o = await sharp(logo).rotate().trim().toBuffer().catch(() => logo), { data, info } = await sharp(o).resize({ width: px(56), height: px(LH), fit: 'inside', withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    const s = Math.min(56 / info.width, LH / info.height), w = info.width * s, h = info.height * s; e.push({ t: 'obraz', x: M, y: M + (LH - h) / 2, w, h, dane: data, typ: 'image/png' }); lx += w + 6;
  } else {
    e.push({ t: 'pole', x: M, y: M, w: LH, h: LH, r: LH / 2, kolor: f.znak }, ...ikona(f.ikona, M + LH / 2, M + LH / 2, LH * .58, jasny(f.znak) ? '#1b1a17' : '#ffffff')); lx += LH + 6;
  }
  const nk = pewny(f.czcionka, f.nazwa), nz = dopasuj(nk, f.nazwa, 13.5, W - M - lx, 1); napis(nk, nz.linie.join(' '), nz.mm, lx, M + LH / 2 + nz.mm * .35, f.tekst);

  // Obietnica: liczby i nagroda prosto z ustawień firmy
  const tytul = `Zbierz ${pieczatek(f.prog)}`, tk = pewny(f.czcionka, tytul), tz = dopasuj(tk, tytul, 25, W - 2 * M, 2); let y = M + LH + 11;
  for (const l of tz.linie) { y += tz.mm * 1.04; napis(tk, l, tz.mm, M, y - tz.mm * .2, f.tekst); }
  const nag = dopasuj('tekst', `Nagroda: ${mala(f.nagroda)}`, 9, W - 2 * M, 2); y += 3; for (const l of nag.linie) { y += nag.mm * 1.25; napis('tekst', l, nag.mm, M, y, f.tekst); }

  // Pas ze zdjęciem i pustymi pieczątkami, w proporcjach karty
  const QH = 62, qy = H - M - QH, ph = Math.min(W * 150 / 378, qy - 11 - (y + 10)), py = qy - 13 - ph, zdj = await plik(f.zdjecie); let wydruk: number | null = null;
  const SW = W + 2 * SPAD;
  if (zdj) {
    const obr = sharp(zdj).rotate(), { width, height } = await obr.metadata(), cale = !!f.zdjecie_cale, zx = cale ? 0 : .42, zw = Math.round(px(SW) * (1 - zx)), zh = px(ph);
    wydruk = Math.round(dpi / Math.max(zw / width, zh / height));
    const foto = await obr.resize(zw, zh, { fit: 'cover' }).toBuffer();
    const zanik = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${zw}" height="${zh}"><defs><linearGradient id="g"><stop offset="0" stop-color="${f.tlo}"/><stop offset="1" stop-color="${f.tlo}" stop-opacity="0"/></linearGradient></defs><rect width="${Math.round(zw * .7)}" height="${zh}" fill="url(#g)"/></svg>`);
    const pas = await sharp({ create: { width: px(SW), height: zh, channels: 3, background: f.tlo } }).composite([{ input: cale ? foto : await sharp(foto).composite([{ input: zanik }]).png().toBuffer(), left: px(SW) - zw, top: 0 }]).jpeg({ quality: 93, chromaSubsampling: '4:4:4' }).toBuffer();
    e.push({ t: 'obraz', x: -SPAD, y: py, w: SW, h: ph, dane: pas, typ: 'image/jpeg' });
  }
  const s = ph / 150 * .94, puste = mieszaj(f.tlo, jasny(f.tlo) ? '#ffffff' : '#000000', jasny(f.tlo) ? .5 : .3), obwod = mieszaj(f.tlo, f.tekst, .5), x0 = M - 15 * s;
  for (const [k, p] of miejsca(f.prog).entries()) {
    const r = p.r * s, cx = x0 + p.x * s, cy = py + ph / 2 + (p.y - 75) * s, g = 1.4 * s, rr = f.ikona === 'rolka' ? 9 * s : r;
    e.push({ t: 'pole', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, r: rr, kolor: obwod }, { t: 'pole', x: cx - r + g, y: cy - r + g, w: 2 * (r - g), h: 2 * (r - g), r: rr - g, kolor: puste });
    if (k === f.prog - 1) e.push(...ikona('prezent', cx, cy, r * .96, mieszaj(f.tlo, f.tekst, .75)));
  }

  // Kod QR z przepisowym białym marginesem czterech pól
  const q = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules, pole = QH / (q.size + 8); let d = '';
  for (let r = 0; r < q.size; r++) for (let k = 0; k < q.size; k++) if (q.get(r, k)) { let n = 1; while (k + n < q.size && q.get(r, k + n)) n++; d += `M${k} ${r}h${n}v1h${-n}z`; k += n - 1; }
  e.push({ t: 'pole', x: M, y: qy, w: QH, h: QH, r: 4, kolor: '#ffffff' }, { t: 'ksztalt', d, m: [pole, 0, 0, pole, M + 4 * pole, qy + 4 * pole], kolor: '#000000' });
  const tx = M + QH + 11, linie = ['Zeskanuj kod aparatem', 'i\u00a0załóż kartę'], male = ['Bez aplikacji', 'i\u00a0bez podawania danych'];
  let ty = qy + (QH - linie.length * 11.2 - male.length * 8.4 - 3) / 2; for (const l of linie) { ty += 11.2; napis('gruby', l, 9, tx, ty - 2.6, f.tekst); } ty += 3; for (const l of male) { ty += 8.4; napis('tekst', l, 6.4, tx, ty - 2, f.tekst); }

  if (!gotowy) {
    const t = 'PRÓBNY', zn = zloz('gruby', t, 58), k = Math.SQRT1_2, sz = zn.szer / 2;
    for (const z of zn.znaki) if (z.d) { const a = z.x - sz; e.push({ t: 'ksztalt', d: z.d, m: [z.s * k, -z.s * k, -z.s * k, -z.s * k, W / 2 + 28 + a * k, 130 - a * k], kolor: '#c4262e', krycie: .34 }); }
    e.push({ t: 'pole', x: -SPAD, y: -SPAD, w: SW, h: 12 + SPAD, kolor: '#c4262e' }); napis('gruby', 'Próbny plakat. Nie drukuj. Kod działa tylko w sieci, w której jest ten komputer.', 4.5, M, 7.6, '#ffffff');
  }
  return { elementy: e, dpi: wydruk };
}
const mieszaj = (a: string, b: string, ile: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - ile) + parseInt(b.slice(i, i + 2), 16) * ile).toString(16).padStart(2, '0')).join('');
/** Ikony składają się tylko ze ścieżek, kół i prostokątów */
function ikona(n: string, cx: number, cy: number, w: number, kolor: string): Rysunek[] {
  const s = w / 24, a = (t: string, k: string, z = 0) => Number(t.match(new RegExp(`\\b${k}="([^"]+)"`))?.[1] ?? z);
  return [...(IKONY[n as keyof typeof IKONY] ?? '').matchAll(/<(path|circle|rect)([^>]*)>/g)].map(([, t, at]) => {
    let d = at.match(/\bd="([^"]+)"/)?.[1] ?? '';
    if (t === 'circle') { const r = a(at, 'r'); d = `M${a(at, 'cx') - r} ${a(at, 'cy')}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`; }
    if (t === 'rect') { const [x, y, sz, h, r] = ['x', 'y', 'width', 'height', 'rx'].map(k => a(at, k)); d = `M${x + r} ${y}h${sz - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(sz - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`; }
    return { t: 'ksztalt', d, m: [s, 0, 0, s, cx - w / 2, cy - w / 2], obrys: kolor, grubosc: 2 } as Rysunek;
  });
}

export function jakoSvg({ elementy }: Plakat) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${elementy.map(e => e.t === 'pole' ? `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.r ?? 0}" fill="${e.kolor}"/>`
    : e.t === 'obraz' ? `<image x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" preserveAspectRatio="none" href="data:${e.typ};base64,${e.dane.toString('base64')}"/>`
    : `<path d="${e.d}" transform="matrix(${e.m.join(' ')})" ${e.obrys ? `fill="none" stroke="${e.obrys}" stroke-width="${e.grubosc}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${e.kolor}"`}${e.krycie ? ` opacity="${e.krycie}"` : ''}/>`).join('')}</svg>`;
}
/** spad: 3 mm zapasu z każdej strony dla drukarni. Bez spadu to zwykła kartka A4 */
export function jakoPdf({ elementy }: Plakat, tytul: string, spad: boolean): Promise<Buffer> {
  const mm = 72 / 25.4, b = spad ? SPAD : 0, size: [number, number] = [(W + 2 * b) * mm, (H + 2 * b) * mm];
  const p = new PDFDocument({ size, margin: 0, autoFirstPage: false, info: { Title: tytul, Creator: 'Stempelek' } }), czesci: Buffer[] = [];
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
