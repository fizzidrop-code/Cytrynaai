import { wyloguj } from '@/app/akcje';
import { Guzik } from './Klienckie';
import { Marka } from './Marka';
import { Nawigacja } from './Nawigacja';
import { Logo, Pieczatki, Zdjecie } from './Karta';
import type { Firma, Konto } from '@/lib/typy';
const Boczny = ({ gora, linki, konto, wroc, styl, wzor }: { styl?: React.CSSProperties; wzor?: React.ReactNode; gora: React.ReactNode; linki: [string, string, string][]; konto: Konto; wroc?: boolean }) => <aside style={styl}><div className="pn-fi">{gora}</div><Nawigacja linki={linki} />{wzor}<div className="pn-dol">{wroc && <a href="/panel">Lista firm</a>}{konto.rola === 'wlasciciel' && <a href="/obsluga">Skanowanie kart</a>}<form action={wyloguj}><Guzik className="link">Wyloguj</Guzik></form></div></aside>;
export const RamaAdmina = ({ konto, children }: { konto: Konto; children: React.ReactNode }) => <><Boczny konto={konto} gora={<Marka href="/panel" />} linki={[['/panel', 'Firmy', 'firmy'], ['/panel/zapytania', 'Zapytania', 'zapytania']]} /><main>{children}</main></>;
export const RamaFirmy = ({ konto, firma: f, children }: { konto: Konto; firma: Firma; children: React.ReactNode }) => { const p = `/panel/${f.id}`, styl = { '--z': f.znak } as React.CSSProperties;
  const wzor = <div className="pn-wz"><div className="ka" style={{ '--tlo': f.tlo, '--tekst': f.tekst } as React.CSSProperties}><div><div className="ka-g"><Logo f={f} /></div><div className="ka-ps"><Zdjecie f={f} /><Pieczatki f={f} n={Math.ceil(f.prog * .6)} /></div></div></div><p>Wzór karty</p></div>;
  return <><Boczny konto={konto} styl={styl} wzor={wzor} wroc={konto.rola === 'admin'} gora={<Logo f={f} />}
  linki={[[p, 'Klienci', 'klienci'], [`${p}/historia`, 'Historia', 'historia'], [`${p}/obsluga`, 'Obsługa', 'obsluga'], [`${p}/statystyki`, 'Statystyki', 'statystyki'], ...(konto.rola === 'admin' ? [[`${p}/karta`, 'Karta', 'karta'] as [string, string, string]] : []), [`/plakat/${f.id}`, 'Plakat', 'plakat']]} /><main style={styl}>{children}</main></>; };
export const Naglowek = ({ t, o, children }: { t: string; o: string; children?: React.ReactNode }) => <div className="pn-gl"><div><h1>{t}</h1><p>{o}</p></div>{children}</div>;
export function Strony({ strona, razem, na, link }: { strona: number; razem: number; na: number; link: (s: number) => string }) {
  return razem > na ? <div className="pn-str"><span>{(strona - 1) * na + 1} do {Math.min(strona * na, razem)} z {razem}</span>{strona > 1 && <a href={link(strona - 1)}>Poprzednie</a>}{strona * na < razem && <a href={link(strona + 1)}>Następne</a>}</div> : null;
}
export const nrStrony = (s: unknown) => Math.max(1, Math.floor(Number(s)) || 1);
