import { Naglowek, nrStrony, RamaFirmy, Strony } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { DZIEN, kiedy } from '@/lib/czas';
import { wymagajPanelu } from '@/lib/serwer';
import { odmiana } from '@/lib/wyglad';
const NA = 12;
export default async function Strona({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ g?: string; q?: string; s?: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id), sp = await searchParams, db = await baza(), dawno = Date.now() - 30 * DZIEN;
  const q = String(sp.q ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), g = ['nagroda', 'dawno', 'nowi'].includes(String(sp.g)) ? String(sp.g) : '', strona = nrStrony(sp.s);
  const WARUNKI: Record<string, [string, number[]]> = { '': ['1', []], nagroda: ['pieczatki >= prog', []], dawno: ['ostatnio < ?', [dawno]], nowi: ['utworzono >= ?', [dawno]] };
  const ile = async (w: string, a: (string | number)[]) => Number((await db.execute({ sql: `SELECT COUNT(*) AS n FROM karty WHERE firma_id = ? AND ${w}`, args: [f.id, ...a] })).rows[0].n);
  const [wszyscy, nagroda, nDawno, nowi] = await Promise.all(['', 'nagroda', 'dawno', 'nowi'].map(k => ile(...WARUNKI[k])));
  const w = `${WARUNKI[g][0]} AND numer LIKE ?`, a = [...WARUNKI[g][1], `%${q}%`], razem = await ile(w, a);
  const { rows } = await db.execute({ sql: `SELECT id, numer, pieczatki, prog, nagrody, utworzono, ostatnio FROM karty WHERE firma_id = ? AND ${w} ORDER BY ostatnio DESC, id DESC LIMIT ${NA} OFFSET ?`, args: [f.id, ...a, (strona - 1) * NA] });
  const link = (x: Record<string, string | number>) => { const u = new URLSearchParams(Object.entries({ g, q, ...x }).filter(([, v]) => v).map(([k, v]) => [k, String(v)])); return `/panel/${f.id}${u.size ? '?' + u : ''}`; };
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Klienci" o={odmiana(wszyscy, ['karta', 'karty', 'kart'])}><form className="pn-sz" role="search">{g && <input type="hidden" name="g" value={g} />}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg><input name="q" type="search" defaultValue={q} placeholder="Numer karty" aria-label="Szukaj po numerze karty" enterKeyHint="search" />{q && <a href={link({ q: '', s: '' })}>Wyczyść</a>}</form></Naglowek>
    <div className="pn-gr">{([['', 'Wszyscy', wszyscy], ['nagroda', 'Nagroda do odbioru', nagroda], ['dawno', 'Dawno nie byli', nDawno], ['nowi', 'Nowi klienci', nowi]] as const).map(([k, t, n]) => <a key={k} href={link({ g: k, s: '' })} data-g={k} aria-current={g === k ? 'true' : undefined}>{t} <em>{n}</em></a>)}</div>
    {rows.length ? <div className="pn-wy kl"><table><thead><tr><th>Karta</th><th>Ostatnia wizyta</th><th>Pieczątki</th><th className="p">Nagrody</th></tr></thead><tbody>{rows.map(k => { const n = Number(k.pieczatki), prog = Number(k.prog); return <tr key={Number(k.id)}><td><a href={`/panel/${f.id}/historia?k=${k.numer}`}><b>{String(k.numer)}</b></a><small>od {kiedy(Number(k.utworzono))}</small></td><td>{kiedy(Number(k.ostatnio))}</td><td><span className="pn-po"><span className="pn-kr" aria-hidden="true">{Array.from({ length: prog }, (_, i) => <i key={i} className={i < n ? 'j' : ''} />)}</span>{n >= prog ? <span className="pelna">Nagroda czeka</span> : <span>{n} z {prog}</span>}</span></td><td className="p">{Number(k.nagrody)}</td></tr>; })}</tbody></table><Strony strona={strona} razem={razem} na={NA} link={s => link({ s })} /></div>
      : <p className="pn-pusto">{wszyscy ? 'Nikt tu nie pasuje.' : 'Nikt nie ma jeszcze karty. Wydrukuj plakat i postaw go przy kasie.'}</p>}</RamaFirmy>;
}
