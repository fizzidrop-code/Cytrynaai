import { useId } from 'react';
import { CIECIA, projekt, rzedy, wycinek, zmiesc } from '@/lib/projekty';
import type { Wyglad } from '@/lib/typy';
import { jasny } from '@/lib/wyglad';

/** Wszystkie karty rysują się na polu 320 na 400, więc wyglądają tak samo na telefonie, w panelu i na stronie */
export type DaneKarty = { f: Wyglad; n: number };
type Pole = DaneKarty & { id: string; pelna: boolean; pismo: React.CSSProperties; k: number };
const UI = { fontFamily: "'Mona Sans', sans-serif" } as const;

function Napis({ t, x, y, s, szer, k, max = 1, odstep = 1.08, anchor, ...p }: { t: string; x: number; y: number; s: number; szer: number; k: number; max?: number; odstep?: number; anchor?: 'middle' | 'end' } & React.SVGProps<SVGTextElement>) {
  const z = zmiesc(t, s, szer, k, max);
  return <text x={x} y={y} fontSize={z.s} textAnchor={anchor} {...p}>{z.linie.map((l, i) => <tspan key={i} x={x} dy={i ? z.s * odstep : 0}>{l}</tspan>)}</text>;
}
const adresObrazu = (o: string) => (o.startsWith('blob:') ? o : `/plik/${o}`);
/** Nazwa firmy, a obok logo, jeśli jest wgrane */
function Nazwa({ f, x, y, s, szer, k, pismo, max, srodek }: { f: Wyglad; x: number; y: number; s: number; szer: number; k: number; pismo: React.CSSProperties; max?: number; srodek?: boolean }) {
  const L = s * 1.15;
  return <>{f.logo && <image href={adresObrazu(f.logo)} x={srodek ? x - szer / 2 : x} y={y - L * .8} width={L} height={L} preserveAspectRatio="xMidYMid meet" />}
    <Napis t={f.nazwa} x={f.logo && !srodek ? x + L + 8 : x} y={y} s={s} szer={f.logo ? szer - (srodek ? 2 : 1) * (L + 8) : szer} k={k} max={max} anchor={srodek ? 'middle' : undefined} style={pismo} /></>;
}
const Nagroda = ({ f, pelna, x, y, s, szer, k, pismo, max, anchor }: { f: Wyglad; pelna: boolean; x: number; y: number; s: number; szer: number; k: number; pismo: React.CSSProperties; max?: number; anchor?: 'middle' }) =>
  <><text x={x} y={y} fontSize="12.5" fontWeight="550" textAnchor={anchor} style={UI} opacity=".82">{pelna ? 'Do odbioru' : 'Nagroda'}</text><Napis t={f.nagroda} x={x} y={y + s * 1.12} s={s} szer={szer} k={k} max={max} anchor={anchor} style={pismo} /></>;
const nowa = (i: number, n: number) => (i === n - 1 ? 'ka-nowa' : undefined);

function Kawa({ f, n, pismo, pelna, k }: Pole) {
  const r = rzedy(f.prog), kol = Math.max(...r), b = Math.min(278 / kol, 246 / r.length), y0 = 206 - b * (r.length - 1) / 2; let i = -1;
  return <><Nazwa f={f} x={22} y={50} s={31} szer={196} k={k} pismo={pismo} /><text x="298" y="49" fontSize="22" textAnchor="end" style={pismo} fill={f.znak}>{n}/{f.prog}</text>
    {r.flatMap((ile, w) => Array.from({ length: ile }, (_, j) => { i++; const x = 160 + (j - (ile - 1) / 2) * b, y = y0 + w * b, R = b * .455, jest = i < n, z = i;
      return <g key={z}><circle cx={x} cy={y} r={R - 1} fill="none" stroke={f.znak} strokeWidth="1.5" opacity=".6" /><circle cx={x} cy={y} r={R * .84} fill="#000" opacity=".16" />
        {z === f.prog - 1 && !jest && <text x={x} y={y + 5.5} fontSize="16" fontWeight="650" textAnchor="middle" style={UI} fill={f.znak}>{f.prog}</text>}
        {jest && <g className={nowa(z, n)}><image href="/karty/latte.webp" x={x - R} y={y - R} width={2 * R} height={2 * R} transform={`rotate(${z * 47 % 90 - 45} ${x} ${y})`} /></g>}</g>; }))}
    <Nagroda f={f} pelna={pelna} x={22} y={350} s={22} szer={276} k={k} pismo={pismo} /></>;
}
function Kubek({ f, n, pismo, pelna, k, id }: Pole) {
  const X = 116, Y = 74, W = 226, H = 305, d = H * .965 / f.prog, dol = Y + H - 4;
  return <><Nazwa f={f} x={22} y={50} s={35} szer={276} k={k} pismo={pismo} />
    <image href="/karty/kubek_cien.webp" x={X} y={Y} width={W} height={H} opacity=".13" />
    <clipPath id={id}><rect className="ka-poziom" x={X} y="0" width={W} height="500" style={{ transform: `translateY(${n ? (pelna ? 0 : dol - n * d) : 400}px)` }} /></clipPath>
    <image href="/karty/kubek.webp" x={X} y={Y} width={W} height={H} clipPath={`url(#${id})`} />
    {Array.from({ length: f.prog }, (_, i) => { const y = dol - (i + .5) * d, jest = i < n, r = Math.min(9, d * .36); return <g key={i} className={jest ? nowa(i, n) : undefined}><circle cx="112" cy={y} r={r} fill={jest ? f.znak : 'none'} stroke={f.znak} strokeWidth="1.8" strokeOpacity={jest ? 1 : .55} /></g>; })}
    <text x="19" y="186" fontSize={n > 9 ? 74 : 104} style={{ ...pismo, letterSpacing: '-.05em' }} fill={f.znak}>{n}</text><text x="23" y="212" fontSize="19" style={pismo}>z {f.prog}</text>
    <Nagroda f={f} pelna={pelna} x={22} y={313} s={18} szer={82} k={k} max={3} pismo={pismo} /></>;
}
function Deska({ f, n, pismo, pelna, k }: Pole) {
  const kol = f.prog > 8 ? 3 : 2, r = Math.ceil(f.prog / kol), sz = kol === 3 ? 176 : 148, cx = sz / kol, cy = Math.min(352 / r, 92), w = Math.min(cx * .98, cy * .98), y0 = 200 - cy * (r - 1) / 2, px = 20 + sz + 18;
  return <><rect x="20" y="20" width={sz} height="360" rx="7" fill="#17191D" /><rect x="20" y="20" width={sz} height="1.2" fill="#fff" opacity=".25" />
    {Array.from({ length: f.prog }, (_, i) => { const x = 20 + cx * (i % kol + .5), y = y0 + Math.floor(i / kol) * cy, m = i % 8;
      return <g key={i}><ellipse cx={x} cy={y} rx={w * .43} ry={w * .36} fill="none" stroke="#fff" strokeOpacity=".34" strokeWidth="1.3" />
        {i < n && <g className={nowa(i, n)}><ellipse cx={x + 1} cy={y + w * .07} rx={w * .46} ry={w * .38} fill="#000" opacity=".5" /><svg x={x - w / 2} y={y - w / 2} width={w} height={w} viewBox={`${m * 220} 0 220 220`}><image href="/karty/maki.webp" width="1760" height="220" /></svg></g>}</g>; })}
    <Nazwa f={f} x={px} y={46} s={23} szer={302 - px} k={k} max={3} pismo={pismo} />
    <text x={px - 3} y="262" fontSize={n > 9 ? 60 : 92} style={{ ...pismo, letterSpacing: '-.05em' }} fill={f.znak}>{n}</text><text x={px} y="288" fontSize="17" style={pismo}>z {f.prog}</text>
    <Nagroda f={f} pelna={pelna} x={px} y={328} s={15} szer={304 - px} k={k} max={3} pismo={pismo} /></>;
}
function Pizza({ f, n, pismo, pelna, k, id }: Pole) {
  const D = 286, X = 160 - D * .4985, Y = 200 - D * .479, S = D / 900, cx = 455, cy = 455;
  return <><Nazwa f={f} x={22} y={51} s={33} szer={196} k={k} pismo={pismo} /><text x="298" y="50" fontSize="23" textAnchor="end" style={pismo} fill={f.znak}>{n}/{f.prog}</text>
    <image href="/karty/pizza_cien.webp" x={X} y={Y} width={D} height={D} opacity=".26" />
    {f.prog !== CIECIA.length && <path d={Array.from({ length: f.prog }, (_, i) => wycinek(i, f.prog, cx, cy, 395)).join('')} transform={`translate(${X} ${Y}) scale(${S})`} fill="none" stroke={f.tlo} strokeWidth="9" />}
    {Array.from({ length: n }, (_, i) => <g key={i} className={nowa(i, n)}><clipPath id={`${id}${i}`}><path d={wycinek(i, f.prog, cx, cy, 520)} /></clipPath><g transform={`translate(${X} ${Y}) scale(${S})`}><image href="/karty/pizza.webp" width="900" height="900" clipPath={`url(#${id}${i})`} /></g></g>)}
    <Nagroda f={f} pelna={pelna} x={22} y={358} s={20} szer={276} k={k} pismo={pismo} /></>;
}
function Barber({ f, n, pismo, pelna, k, id }: Pole) {
  const kol = f.prog <= 4 ? f.prog : f.prog <= 10 ? Math.ceil(f.prog / 2) : 6, r = Math.ceil(f.prog / kol), sz = 276 / kol, s = Math.min(78, sz * 1.35), w = r === 1 ? 0 : 80;
  return <><image href={f.zdjecie ? adresObrazu(f.zdjecie) : '/karty/barber.webp'} x="0" y="0" width="320" height="138" preserveAspectRatio="xMidYMid slice" /><rect width="320" height="138" fill={`url(#${id})`} />
    <linearGradient id={id} x2="0" y2="1"><stop offset=".2" stopColor={f.tlo} stopOpacity=".1" /><stop offset="1" stopColor={f.tlo} stopOpacity=".92" /></linearGradient>
    <Nazwa f={f} x={22} y={124} s={54} szer={276} k={k} pismo={pismo} />
    <clipPath id={`${id}p`}><rect y="138" width="320" height="9" /></clipPath><g clipPath={`url(#${id}p)`}><rect y="138" width="320" height="9" fill={f.tekst} />{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${i * 24 - 12} 150l16-14h8l-16 14z`} fill={i % 2 ? f.znak : '#3D63A8'} />)}</g>
    {Array.from({ length: f.prog }, (_, i) => { const x = 22 + sz * (i % kol + .5), y = (r === 1 ? 262 : 222) + Math.floor(i / kol) * w, jest = i < n;
      return <g key={i}><text x={x} y={y} fontSize={s} textAnchor="middle" style={pismo} opacity={jest ? .3 : 1}>{i + 1}</text>{jest && <g className={nowa(i, n)}><path d={`M${x - sz * .44} ${y - s * .1}L${x + sz * .44} ${y - s * .62}`} stroke={f.znak} strokeWidth="6.5" strokeLinecap="square" /></g>}</g>; })}
    <Nagroda f={f} pelna={pelna} x={22} y={347} s={27} szer={276} k={k} pismo={pismo} /></>;
}
function Paleta({ f, n, pismo, pelna, k, id }: Pole) {
  const kol = f.prog <= 4 ? f.prog : f.prog <= 8 ? Math.ceil(f.prog / 2) : f.prog === 9 ? 3 : f.prog === 10 ? 5 : 4, r = Math.ceil(f.prog / kol), g = 7, w = (276 - 2 * 13 - g * (kol - 1)) / kol, h = (216 - 2 * 13 - g * (r - 1)) / r;
  return <><Nazwa f={f} x={22} y={60} s={46} szer={210} k={k} pismo={pismo} /><text x="298" y="59" fontSize="25" textAnchor="end" style={pismo} fill={f.znak}>{n}/{f.prog}</text>
    <rect x="22" y="88" width="276" height="216" rx="12" fill="#151116" /><rect x="22.700" y="88.700" width="274.600" height="214.600" rx="11.300" fill="none" stroke="#fff" strokeOpacity=".22" />
    {Array.from({ length: f.prog }, (_, i) => { const x = 35 + (i % kol) * (w + g), y = 101 + Math.floor(i / kol) * (h + g);
      return <g key={i}><rect x={x} y={y} width={w} height={h} rx="5" fill="#2B242D" /><path d={`M${x + 4} ${y + 1}h${w - 8}`} stroke="#000" strokeWidth="2" opacity=".6" />
        {i < n && <g className={nowa(i, n)}><clipPath id={`${id}${i}`}><rect x={x} y={y} width={w} height={h} rx="5" /></clipPath><g clipPath={`url(#${id}${i})`}><svg x={x} y={y} width={w} height={h} viewBox={`${i * 160 + 2} 2 156 206`} preserveAspectRatio="xMidYMid slice"><image href="/karty/cienie.webp" width="1920" height="210" /></svg></g></g>}</g>; })}
    <Nagroda f={f} pelna={pelna} x={22} y={340} s={27} szer={276} k={k} pismo={pismo} /></>;
}
function Kregi({ f, n, pismo, pelna, k, id }: Pole) {
  const r0 = 52, d = Math.min(18, 84 / f.prog), cy = 204;
  return <>{Array.from({ length: f.prog }, (_, i) => f.prog - 1 - i).map(i => { const r = r0 + d * (i + .72), jest = i < n;
    return <circle key={i} className={jest ? nowa(i, n) : undefined} cx="160" cy={cy} r={r} fill="none" stroke={f.znak} strokeWidth={jest ? d * .58 : 1.2} opacity={jest ? 1 - i / f.prog * .55 : .5} />; })}
    <clipPath id={id}><circle cx="160" cy={cy} r={r0} /></clipPath><image href={f.zdjecie ? adresObrazu(f.zdjecie) : '/karty/masaz.webp'} x={160 - r0} y={cy - r0} width={2 * r0} height={2 * r0} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
    <Nazwa f={f} x={22} y={50} s={35} szer={190} k={k} pismo={pismo} /><text x="298" y="49" fontSize="24" textAnchor="end" style={pismo} fill={f.znak}>{n} z {f.prog}</text>
    <Nagroda f={f} pelna={pelna} x={22} y={354} s={23} szer={276} k={k} pismo={pismo} /></>;
}
const UKLADY: Record<string, (p: Pole) => React.ReactNode> = { kawa: Kawa, kubek: Kubek, sushi: Deska, pizza: Pizza, barber: Barber, cienie: Paleta, kregi: Kregi };

export function Karta({ f, n: ile, ozdoba }: DaneKarty & { ozdoba?: boolean }) {
  const p = projekt(f.projekt), Uklad = UKLADY[f.projekt] ?? Kawa, n = Math.max(0, Math.min(ile, f.prog)), id = 'k' + useId().replace(/\W/g, '');
  return <svg className="ka" viewBox="0 0 320 400" style={{ background: f.tlo, color: f.tekst }} fill="currentColor" {...(ozdoba ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Karta ${f.nazwa}: ${n} z ${f.prog} pieczątek. Nagroda: ${f.nagroda}` })}>
    <Uklad f={f} n={n} id={id} k={p.k} pelna={n >= f.prog} pismo={{ fontFamily: `'${p.pismo}', 'Mona Sans', sans-serif`, fontWeight: p.waga }} /></svg>;
}
/** Kolor napisu na pieczątkach i przyciskach w barwie firmy */
export const naZnaku = (k: string) => (jasny(k) ? '#17191c' : '#fff');
