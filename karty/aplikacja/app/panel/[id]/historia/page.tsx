import { Ikona } from '@/components/Karta';
import { Naglowek, nrStrony, RamaFirmy, Strony } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { kiedy } from '@/lib/czas';
import { wymagajPanelu } from '@/lib/serwer';
const NA = 20, CO = { dodaj: 'Dodana pieczątka', cofnij: 'Cofnięta pieczątka', nagroda: 'Wydana nagroda' } as const;
export default async function Strona({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; s?: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/historia'), sp = await searchParams, db = await baza(), t = String(sp.t) in CO ? String(sp.t) : '', strona = nrStrony(sp.s);
  const razem = Number((await db.execute({ sql: `SELECT COUNT(*) AS n FROM historia WHERE firma_id = ? AND (? = '' OR typ = ?)`, args: [f.id, t, t] })).rows[0].n);
  const { rows } = await db.execute({ sql: `SELECT h.*, k.imie FROM historia h JOIN konta k ON k.id = h.konto_id WHERE h.firma_id = ? AND (? = '' OR h.typ = ?) ORDER BY h.id DESC LIMIT ${NA} OFFSET ?`, args: [f.id, t, t, (strona - 1) * NA] });
  const link = (x: string, s = 1) => `/panel/${f.id}/historia?${new URLSearchParams({ ...(x && { t: x }), ...(s > 1 && { s: String(s) }) })}`;
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Historia" o="Kto, kiedy i co zrobił" /><div className="pn-gr">{[['', 'Wszystko'], ['dodaj', 'Dodane'], ['cofnij', 'Cofnięte'], ['nagroda', 'Nagrody']].map(([k, n]) => <a key={k} href={link(k)} data-g={k} aria-current={t === k ? 'true' : undefined}>{n}</a>)}</div>
    {rows.length ? <ul className="pn-li">{rows.map(h => <li key={Number(h.id)} data-t={String(h.typ)}><span className="pn-zn">{h.typ === 'nagroda' ? <Ikona n="prezent" w={18} /> : <b>{h.typ === 'dodaj' ? '+1' : '−1'}</b>}</span><div><b>{CO[h.typ as keyof typeof CO]}</b><small>{h.numer ? `Karta ${h.numer}` : 'Karta usunięta'}, {Number(h.stan)} z {f.prog}{h.cofnieta ? ', potem cofnięta' : ''}</small></div><div className="p"><b>{String(h.imie)}</b><small>{kiedy(Number(h.czas))}</small></div></li>)}</ul> : <p className="pn-pusto">Nic tu jeszcze nie ma.</p>}<Strony strona={strona} razem={razem} na={NA} link={s => link(t, s)} /></RamaFirmy>;
}
