import { redirect } from 'next/navigation';
import { RamaAdmina } from '@/components/Panel';
import { Naglowek } from '@/components/PanelCzesci';
import { baza } from '@/lib/baza';
import { dataDnia, kiedy } from '@/lib/czas';
import { wymagajKonta } from '@/lib/serwer';
export default async function Strona() {
  const konto = await wymagajKonta('/panel'); if (konto.rola === 'pracownik') redirect('/obsluga'); if (konto.rola === 'wlasciciel') redirect(`/panel/${konto.firma_id}`);
  const { rows } = await (await baza()).execute(`SELECT f.id, f.nazwa, f.branza, f.aktywna, f.tlo, f.utworzono, (SELECT COUNT(*) FROM karty WHERE firma_id = f.id) AS klienci,
    (SELECT COUNT(*) FROM historia WHERE firma_id = f.id AND typ = 'dodaj' AND cofnieta = 0) AS pieczatki, (SELECT COUNT(*) FROM historia WHERE firma_id = f.id AND typ = 'nagroda' AND cofnieta = 0) AS nagrody,
    MAX(COALESCE((SELECT MAX(czas) FROM historia WHERE firma_id = f.id), 0), COALESCE((SELECT MAX(utworzono) FROM karty WHERE firma_id = f.id), 0)) AS ostatnio FROM firmy f ORDER BY f.nazwa`);
  return <RamaAdmina konto={konto}><Naglowek t="Firmy" o="Karty, które prowadzisz"><a className="guzik glowny" href="/panel/nowa">Dodaj firmę</a></Naglowek>
    {rows.length ? <table className="fi"><thead><tr><th>Firma</th><th>Stan</th><th className="p">Karty</th><th className="p">Pieczątki</th><th className="p">Nagrody</th><th>Ostatnia aktywność</th><th>Dodana</th></tr></thead>
      <tbody>{[...rows].sort((a, b) => String(a.nazwa).localeCompare(String(b.nazwa), 'pl')).map(f => <tr key={Number(f.id)}><td><a className="pn-nf" href={`/panel/${f.id}`}><span className="pn-kw" style={{ background: String(f.tlo) }} /><span><b>{String(f.nazwa)}</b><small>{String(f.branza)}</small></span></a></td>
        <td><span className={f.aktywna ? 'stan' : 'stan nie'}>{f.aktywna ? 'Działa' : 'Wyłączona'}</span></td><td className="p" data-n="Karty">{Number(f.klienci)}</td><td className="p" data-n="Pieczątki">{Number(f.pieczatki)}</td><td className="p" data-n="Nagrody">{Number(f.nagrody)}</td>
        <td data-n="Aktywność">{Number(f.ostatnio) ? kiedy(Number(f.ostatnio)) : 'Jeszcze brak'}</td><td data-n="Dodana">{dataDnia(Number(f.utworzono))}</td></tr>)}</tbody></table> : <p className="pn-pusto">Nie masz jeszcze żadnej firmy. Dodaj pierwszą, a karta i plakat powstaną od razu.</p>}</RamaAdmina>;
}
