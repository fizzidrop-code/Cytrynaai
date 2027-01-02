import { IKONY, type Ikona as NazwaIkony } from '@/lib/ikony';
import type { Wyglad } from '@/lib/typy';
import { CZCIONKI, jasny, mala, miejsca, odmiana, pieczatek } from '@/lib/wyglad';

export const Ikona = ({ n, w = 24, gr = 2 }: { n: string; w?: number; gr?: number }) =>
  <svg width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: IKONY[n as NazwaIkony] ?? '' }} />;

/** Plik z bazy, świeżo wybrany z dysku albo leżący w folderze public */
const plik = (s: string) => (/^(blob:|\/)/.test(s) ? s : `/plik/${s}`);
export function Pieczatki({ f, n }: { f: Wyglad; n: number }) {
  const puste = jasny(f.tlo) ? 'rgb(255 255 255/.5)' : 'rgb(0 0 0/.3)', naZnaku = jasny(f.znak) ? '#1b1a17' : '#fff';
  const ik = (nazwa: string, w: number, kolor: string) => <g transform={`scale(${w / 24}) translate(-12 -12)`} fill="none" stroke={kolor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: IKONY[nazwa as NazwaIkony] ?? '' }} />;
  return <svg viewBox="0 0 378 150" role="img" aria-label={`${n} z ${f.prog} pieczątek`}>{miejsca(f.prog).map(({ x, y, r }, k) =>
    <g key={k} transform={`translate(${x} ${y})`}><>{f.ikona === 'rolka' ? <rect x={-r + .7} y={-r + .7} width={2 * r - 1.4} height={2 * r - 1.4} rx="8.5" fill={puste} stroke={f.tekst} strokeOpacity=".5" strokeWidth="1.4" /> : <circle r={r - .7} fill={puste} stroke={f.tekst} strokeOpacity=".5" strokeWidth="1.4" />}{k === f.prog - 1 && <g opacity=".7">{ik('prezent', r * .96, f.tekst)}</g>}</>
      {k < n && <g className="odbita" style={{ ['--k' as string]: k }}>{f.ikona === 'rolka' ? <rect x={-r} y={-r} width={2 * r} height={2 * r} rx="9" fill={f.znak} /> : <circle r={r} fill={f.znak} />}{ik(f.ikona, r * 1.08, naZnaku)}</g>}</g>)}</svg>;
}
export const Logo = ({ f }: { f: Wyglad }) => {
  const c = CZCIONKI[f.czcionka] ?? CZCIONKI.host;
  return <span className="ka-lg">{f.logo ? <img src={plik(f.logo)} alt="" /> : <i style={{ background: f.znak, color: jasny(f.znak) ? '#1b1a17' : '#fff' }}><Ikona n={f.ikona} /></i>}
    <b style={{ font: c.css, ['--px' as string]: Math.min(c.px, 400 / Math.max(f.nazwa.length, 1)) }}>{f.nazwa}</b></span>;
};
export const Zdjecie = ({ f }: { f: Wyglad }) => f.zdjecie
  ? <div className={f.zdjecie_cale ? 'ka-zd cale' : 'ka-zd'}><img src={plik(f.zdjecie)} alt="" /></div> : null;
const Pole = ({ e, w, p }: { e: string; w: string | number; p?: boolean }) => <div className={p ? 'p' : ''}><small>{e}</small><span>{w}</span></div>;

/** Karta klienta. Wszystkie wymiary liczą się od szerokości karty, więc wygląda tak samo na telefonie i w podglądzie */
export function Karta({ f, n, qr, android }: { f: Wyglad; n: number; qr: string; android?: boolean }) {
  const pelna = n >= f.prog, pasek = <div className="ka-ps"><Zdjecie f={f} />{pelna ? <div className="ka-na"><b style={{ font: (CZCIONKI[f.czcionka] ?? CZCIONKI.host).css }}>{f.nagroda}</b><span>Komplet. Pokaż kartę przy kasie</span></div> : <Pieczatki f={f} n={n} />}</div>;
  const kod = <div className="ka-qr"><span dangerouslySetInnerHTML={{ __html: qr }} /></div>;
  const styl = { '--tlo': f.tlo, '--tekst': f.tekst } as React.CSSProperties;
  return <div className={android ? 'ka and' : 'ka'} style={styl}><div>
    {android ? <><div className="ka-g"><Logo f={f} /></div><p className="ka-t">Karta stałego klienta</p>
      <div className="ka-p"><Pole e="Pieczątki" w={`${n} z ${f.prog}`} /><Pole e="Nagroda" w={pelna ? 'Do odbioru' : `brakuje ${f.prog - n}`} p /></div>{kod}{pasek}</>
      : <><div className="ka-g"><Logo f={f} /><Pole e="Pieczątki" w={`${n} z ${f.prog}`} p /></div>{pasek}
        <div className="ka-p"><Pole e="Nagroda" w={f.nagroda} /><Pole e={pelna ? 'Stan' : 'Brakuje'} w={pelna ? 'Do odbioru' : f.prog - n} p /></div>{kod}</>}
  </div></div>;
}

/** Karta razem z informacją pod nią. Ten sam widok ma klient na telefonie i administrator w podglądzie */
export function KartaKlienta({ f, n, nagrody, qr, android, aktywna = true }: { f: Wyglad; n: number; nagrody: number; qr: string; android?: boolean; aktywna?: boolean }) {
  const pelna = n >= f.prog, brakuje = `${pieczatek(Math.max(f.prog - n, 0))}`;
  return <div className="kk"><Karta f={f} n={Math.min(n, f.prog)} qr={qr} android={android} />
    <div className={pelna && aktywna ? 'kk-i komplet' : 'kk-i'} role="status" style={{ '--tlo': f.znak, '--tekst': jasny(f.znak) ? '#1b1a17' : '#fff' } as React.CSSProperties}>
      {!aktywna ? <b>Ta karta jest teraz wyłączona.</b> : pelna ? <><b>Nagroda czeka: {mala(f.nagroda)}</b><span>Pokaż kartę przy kasie i&nbsp;odbierz ją.</span></>
        : <><b>{n === 0 && nagrody > 0 ? 'Nagroda odebrana. Zbierasz od nowa.' : `Do nagrody: ${brakuje}`}</b><span>Pokaż ten kod przy kasie. Nowa pieczątka pojawi się tu sama.</span></>}
      {nagrody > 0 && aktywna && <span>Masz już za sobą {odmiana(nagrody, ['odebraną nagrodę', 'odebrane nagrody', 'odebranych nagród'])}.</span>}</div></div>;
}
