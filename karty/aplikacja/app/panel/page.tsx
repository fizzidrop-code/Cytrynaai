import { redirect } from 'next/navigation';
import { Naglowek, RamaAdmina } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { wymagajKonta } from '@/lib/serwer';
export default async function Strona() {
  const konto = await wymagajKonta('/panel'); if (konto.rola === 'pracownik') redirect('/obsluga'); if (konto.rola === 'wlasciciel') redirect(`/panel/${konto.firma_id}`);
  const { rows } = await (await baza()).execute(`SELECT f.id, f.nazwa, f.branza, f.aktywna, f.znak, (SELECT COUNT(*) FROM karty WHERE firma_id = f.id) AS klienci,
    (SELECT COUNT(*) FROM historia WHERE firma_id = f.id AND typ = 'dodaj' AND cofnieta = 0) AS pieczatki, (SELECT COUNT(*) FROM historia WHERE firma_id = f.id AND typ = 'nagroda') AS nagrody FROM firmy f ORDER BY f.nazwa`);
  return <RamaAdmina konto={konto}><Naglowek t="Firmy" o="Karty, które prowadzisz"><a className="guzik" href="/panel/nowa">Dodaj firmę</a></Naglowek>
    {rows.length ? <div className="pn-wy"><table><thead><tr><th>Firma</th><th className="p">Karty</th><th className="p">Pieczątki</th><th className="p">Nagrody</th></tr></thead><tbody>{rows.map(f => <tr key={Number(f.id)}><td><a className="pn-os" href={`/panel/${f.id}`}><span className="pn-kw" style={{ background: String(f.znak) }} /><span><b>{String(f.nazwa)}</b><small>{String(f.branza)}{f.aktywna ? '' : ', wyłączona'}</small></span></a></td><td className="p">{Number(f.klienci)}</td><td className="p">{Number(f.pieczatki)}</td><td className="p">{Number(f.nagrody)}</td></tr>)}</tbody></table></div> : <p className="pn-pusto">Nie masz jeszcze żadnej firmy. Dodaj pierwszą, a karta i plakat powstaną od razu.</p>}</RamaAdmina>;
}
