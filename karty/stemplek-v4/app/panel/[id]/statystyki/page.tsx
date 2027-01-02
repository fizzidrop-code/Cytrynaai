import { RamaFirmy } from '@/components/Panel';
import { Naglowek } from '@/components/PanelCzesci';
import { Slupki } from '@/components/Dane';
import { baza } from '@/lib/baza';
import { DZIEN, dzien, ostatnieDni } from '@/lib/czas';
import { wymagajPanelu } from '@/lib/serwer';
export default async function Strona({ params }: { params: Promise<{ id: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/statystyki'), db = await baza(), od = Date.now() - 30 * DZIEN;
  const [k, h] = (await db.batch([{ sql: 'SELECT COUNT(*) AS n, SUM(utworzono >= ?) AS nowe, SUM(pieczatki >= prog) AS pelne FROM karty WHERE firma_id = ?', args: [od, f.id] }, { sql: `SELECT typ, czas FROM historia WHERE firma_id = ? AND cofnieta = 0 AND typ != 'cofnij' AND czas >= ?`, args: [f.id, od] }], 'read')).map(r => r.rows);
  const dodane = h.filter(x => x.typ === 'dodaj'), dni = ostatnieDni(14), licz = new Map<string, number>(); for (const x of dodane) { const d = dzien(Number(x.czas)); licz.set(d, (licz.get(d) ?? 0) + 1); }
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Statystyki" o="Ostatnie 30 dni" />
    <dl className="pn-sl"><div><dt>Czynne karty<small>Nowe: {Number(k[0].nowe ?? 0)}</small></dt><dd>{Number(k[0].n)}</dd></div><div><dt>Dodane pieczątki<small>Dzisiaj: {licz.get(dni[13].dzien) ?? 0}</small></dt><dd>{dodane.length}</dd></div><div><dt>Wydane nagrody<small>Do odbioru: {Number(k[0].pelne ?? 0)}</small></dt><dd>{h.length - dodane.length}</dd></div></dl>
    <h2>Pieczątki dzień po dniu</h2><Slupki gesto dni={dni.map(d => ({ nazwa: d.nazwa, opis: d.dzien, n: licz.get(d.dzien) ?? 0 }))} />
    <p className="pn-nota">Gdy klient usunie kartę, znika z liczby kart. Dodane pieczątki i wydane nagrody zostają w sumie.</p></RamaFirmy>;
}
