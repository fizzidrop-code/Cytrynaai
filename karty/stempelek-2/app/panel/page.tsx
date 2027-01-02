import { redirect } from 'next/navigation';
import { Naglowek, RamaAdmina } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { dataDnia, kiedy } from '@/lib/czas';
import { wymagajKonta } from '@/lib/serwer';
export default async function Strona() {
  const konto = await wymagajKonta('/panel'); if (konto.rola === 'pracownik') redirect('/obsluga'); if (konto.rola === 'wlasciciel') redirect(`/panel/${konto.firma_id}`);
  const { rows } = await (await baza()).execute(`SELECT f.id, f.nazwa, f.branza, f.aktywna, f.znak, f.utworzono, (SELECT COUNT(*) FROM karty WHERE firma_id = f.id) AS klienci,
    (SELECT COUNT(*) FROM historia WHERE firma_id = f.id AND typ = 'dodaj' AND cofnieta = 0) AS pieczatki, (SELECT COUNT(*) FROM historia WHERE firma_id = f.id AND typ = 'nagroda' AND cofnieta = 0) AS nagrody,
    MAX(COALESCE((SELECT MAX(czas) FROM historia WHERE firma_id = f.id), 0), COALESCE((SELECT MAX(utworzono) FROM karty WHERE firma_id = f.id), 0)) AS ostatnio FROM firmy f ORDER BY f.nazwa`);
  return <RamaAdmina konto={konto}><Naglowek t="Firmy" o="Karty, które prowadzisz"><a className="guzik" href="/panel/nowa">Dodaj firmę</a></Naglowek>
    {rows.length ? <div className="pn-wy firmy"><table><thead><tr><th>Firma</th><th>Status</th><th className="p">Karty</th><th className="p">Pieczątki</th><th className="p">Nagrody</th><th>Ostatnia aktywność</th><th>Dodana</th><th><span className="ukryty">Szczegóły</span></th></tr></thead>
      <tbody>{rows.map(f => <tr key={Number(f.id)}><td><span className="pn-os"><span className="pn-kw" style={{ background: String(f.znak) }} /><span><b>{String(f.nazwa)}</b><small>{String(f.branza)}</small></span></span></td>
        <td><span className={f.aktywna ? 'pn-st' : 'pn-st wyl-st'}>{f.aktywna ? 'Działa' : 'Wyłączona'}</span></td><td className="p" data-n="Karty">{Number(f.klienci)}</td><td className="p" data-n="Pieczątki">{Number(f.pieczatki)}</td><td className="p" data-n="Nagrody">{Number(f.nagrody)}</td>
        <td data-n="Ostatnia aktywność">{Number(f.ostatnio) ? kiedy(Number(f.ostatnio)) : 'Jeszcze brak'}</td><td data-n="Dodana">{dataDnia(Number(f.utworzono))}</td><td className="p"><a className="pn-we" href={`/panel/${f.id}`} aria-label={`Szczegóły: ${f.nazwa}`}>Szczegóły</a></td></tr>)}</tbody></table></div> : <p className="pn-pusto">Nie masz jeszcze żadnej firmy. Dodaj pierwszą, a karta i plakat powstaną od razu.</p>}</RamaAdmina>;
}
