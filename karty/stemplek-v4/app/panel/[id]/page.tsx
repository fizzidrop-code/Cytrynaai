import Link from 'next/link';
import { RamaFirmy } from '@/components/Panel';
import { Naglowek, nrStrony, Strony } from '@/components/PanelCzesci';
import { Kropki } from '@/components/Dane';
import { Ikona } from '@/components/Ikona';
import { Obsluga } from '@/components/Klienckie';
import { baza } from '@/lib/baza';
import { dataDnia, DZIEN, kiedy } from '@/lib/czas';
import { kartaPoKodzie, stanDlaObslugi } from '@/lib/karty';
import { wymagajPanelu } from '@/lib/serwer';
import { odmiana } from '@/lib/wyglad';
const NA = 12;
export default async function Strona({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ g?: string; q?: string; s?: string; k?: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id), sp = await searchParams, db = await baza(), dawno = Date.now() - 30 * DZIEN;
  const q = String(sp.q ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), g = ['nagroda', 'dawno', 'nowi'].includes(String(sp.g)) ? String(sp.g) : '', strona = nrStrony(sp.s);
  const WARUNKI: Record<string, [string, number[]]> = { '': ['1', []], nagroda: ['pieczatki >= prog', []], dawno: ['ostatnio < ?', [dawno]], nowi: ['utworzono >= ?', [dawno]] };
  const ile = async (w: string, a: (string | number)[]) => Number((await db.execute({ sql: `SELECT COUNT(*) AS n FROM karty WHERE firma_id = ? AND ${w}`, args: [f.id, ...a] })).rows[0].n);
  const [wszyscy, nagroda, nDawno, nowi] = await Promise.all(['', 'nagroda', 'dawno', 'nowi'].map(k => ile(...WARUNKI[k])));
  const w = `${WARUNKI[g][0]} AND numer LIKE ?`, a = [...WARUNKI[g][1], `%${q}%`], razem = await ile(w, a);
  const { rows } = await db.execute({ sql: `SELECT id, kod, numer, pieczatki, prog, nagrody, utworzono, ostatnio FROM karty WHERE firma_id = ? AND ${w} ORDER BY ostatnio DESC, id DESC LIMIT ${NA} OFFSET ?`, args: [f.id, ...a, (strona - 1) * NA] });
  // Wybrana karta z boku. Domyślnie pierwsza z listy, zawsze tylko z tej firmy
  const k = String(sp.k ?? rows[0]?.kod ?? ''), karta = k ? await kartaPoKodzie(db, k) : null, wyb = karta?.firma_id === f.id ? karta : null;
  const link = (x: Record<string, string | number>) => { const u = new URLSearchParams(Object.entries({ g, q, ...x }).filter(([, v]) => v).map(([k, v]) => [k, String(v)])); return `/panel/${f.id}${u.size ? '?' + u : ''}`; };
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Klienci" o={odmiana(wszyscy, ['karta', 'karty', 'kart'])}><form className="pn-sz" role="search"><Ikona n="szukaj" />{g && <input type="hidden" name="g" value={g} />}<input name="q" type="search" defaultValue={q} placeholder="Numer karty" aria-label="Szukaj po numerze karty" /></form></Naglowek>
    <div className="pn-fi">{([['', 'Wszyscy', wszyscy], ['nagroda', 'Nagroda do odbioru', nagroda], ['dawno', 'Dawno nie byli', nDawno], ['nowi', 'Nowi klienci', nowi]] as const).map(([k, t, n]) => <a key={k} href={link({ g: k, s: '' })} aria-current={g === k ? 'true' : undefined}>{t} <em>{n}</em></a>)}</div>
    {rows.length ? <div className={sp.k ? 'pn-dwa' : 'pn-dwa sam'}><div><ul className="pn-ka">{rows.map(r => <li key={Number(r.id)}><Link scroll={false} href={link({ k: String(r.kod), s: strona > 1 ? strona : '' })} aria-current={wyb?.id === Number(r.id) ? 'true' : undefined}><b className="nr">{String(r.numer)}</b><Kropki n={Number(r.pieczatki)} z={Number(r.prog)} /><span className="pn-ki">{kiedy(Number(r.ostatnio))}</span></Link></li>)}</ul><Strony strona={strona} razem={razem} na={NA} link={s => link({ s })} /></div>
      {wyb && <Obsluga key={wyb.id} kod={wyb.kod} firma={f} stan={await stanDlaObslugi(db, konto, wyb)} wPanelu={{ numer: wyb.numer, od: dataDnia(wyb.utworzono), historia: `/panel/${f.id}/historia?k=${wyb.numer}`, moze: konto.rola === 'wlasciciel' && konto.maPin, przewin: !!sp.k }} />}</div>
      : <p className="pn-pusto">{wszyscy ? 'Nikt tu nie pasuje.' : 'Nikt nie ma jeszcze karty. Wydrukuj plakat i postaw go przy kasie.'}</p>}</RamaFirmy>;
}
