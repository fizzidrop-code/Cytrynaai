import { Ikona } from '@/components/Karta';
import { Naglowek, nrStrony, RamaFirmy, Strony } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { dzien, nazwaDnia, oGodzinie } from '@/lib/czas';
import { nazwaCzynnosci, TYPY } from '@/lib/czynnosci';
import { wymagajPanelu } from '@/lib/serwer';
const NA = 20;
export default async function Strona({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; k?: string; s?: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/historia'), sp = await searchParams, db = await baza(), t = TYPY.includes(String(sp.t)) ? String(sp.t) : '', nr = String(sp.k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), strona = nrStrony(sp.s);
  const razem = Number((await db.execute({ sql: `SELECT COUNT(*) AS n FROM historia WHERE firma_id = ? AND (? = '' OR typ = ?) AND (? = '' OR numer = ?)`, args: [f.id, t, t, nr, nr] })).rows[0].n);
  const { rows } = await db.execute({ sql: `SELECT h.*, k.imie, c.typ AS cofany FROM historia h JOIN konta k ON k.id = h.konto_id LEFT JOIN historia c ON c.id = h.cofa WHERE h.firma_id = ? AND (? = '' OR h.typ = ?) AND (? = '' OR h.numer = ?) ORDER BY h.id DESC LIMIT ${NA} OFFSET ?`, args: [f.id, t, t, nr, nr, (strona - 1) * NA] });
  const dni: (typeof rows)[] = []; for (const h of rows) { const o = dni.at(-1); if (o && dzien(Number(o[0].czas)) === dzien(Number(h.czas))) o.push(h); else dni.push([h]); }
  const link = (x: string, s = 1) => `/panel/${f.id}/historia?${new URLSearchParams({ ...(x && { t: x }), ...(nr && { k: nr }), ...(s > 1 && { s: String(s) }) })}`;
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Historia" o={nr ? `Tylko karta ${nr}` : 'Kto, kiedy i co zrobił'}>{nr && <a className="guzik lekki" href={`/panel/${f.id}/historia`}>Pokaż wszystkie karty</a>}</Naglowek><div className="pn-gr">{[['', 'Wszystko'], ['dodaj', 'Dodane'], ['cofnij', 'Cofnięte'], ['nagroda', 'Nagrody']].map(([k, n]) => <a key={k} href={link(k)} data-g={k} aria-current={t === k ? 'true' : undefined}>{n}</a>)}</div>
    {rows.length ? dni.map(d => <section key={dzien(Number(d[0].czas))} className="pn-dz"><h2>{nazwaDnia(Number(d[0].czas))}</h2><ul className="pn-li">{d.map(h => <li key={Number(h.id)} data-t={String(h.typ)}><span className="pn-zn">{h.typ === 'nagroda' ? <Ikona n="prezent" w={18} /> : <b>{h.typ === 'dodaj' ? '+1' : '−1'}</b>}</span><div><b>{nazwaCzynnosci(h.typ, h.cofany)}</b><small>{h.numer ? `Karta ${h.numer}` : 'Karta usunięta'}, {`${Number(h.stan)}\u00a0z\u00a0${Number(h.prog)}`}{h.cofnieta ? ', potem cofnięta' : ''}</small></div><div className="p"><b>{String(h.imie)}</b><small>{oGodzinie(Number(h.czas))}</small></div></li>)}</ul></section>) : <p className="pn-pusto">Nic tu jeszcze nie ma.</p>}<Strony strona={strona} razem={razem} na={NA} link={s => link(t, s)} /></RamaFirmy>;
}
