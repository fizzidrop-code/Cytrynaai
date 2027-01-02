import { Naglowek, RamaFirmy } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { DZIEN, dzien, ostatnieDni } from '@/lib/czas';
import { wymagajPanelu } from '@/lib/serwer';
import { odmiana, pieczatek } from '@/lib/wyglad';
export default async function Strona({ params }: { params: Promise<{ id: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/statystyki'), db = await baza(), od = Date.now() - 30 * DZIEN;
  const [k, h] = (await db.batch([{ sql: 'SELECT COUNT(*) AS n, SUM(utworzono >= ?) AS nowe, SUM(pieczatki >= prog) AS pelne FROM karty WHERE firma_id = ?', args: [od, f.id] }, { sql: `SELECT typ, czas FROM historia WHERE firma_id = ? AND cofnieta = 0 AND typ != 'cofnij' AND czas >= ?`, args: [f.id, od] }], 'read')).map(r => r.rows);
  const dodane = h.filter(x => x.typ === 'dodaj'), dni = ostatnieDni(14), licz = new Map<string, number>(); for (const x of dodane) { const d = dzien(Number(x.czas)); licz.set(d, (licz.get(d) ?? 0) + 1); }
  const max = Math.max(1, ...dni.map(d => licz.get(d.dzien) ?? 0));
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Statystyki" o="Ostatnie 30 dni" />
    <div className="pn-li3"><div><b>{Number(k[0].n)}</b><span>{Number(k[0].n) === 1 ? 'czynna karta' : 'czynnych kart'}</span><small>{odmiana(Number(k[0].nowe ?? 0), ['nowa', 'nowe', 'nowych'])}</small></div><div><b>{dodane.length}</b><span>dodanych pieczątek</span><small>{licz.get(dni[13].dzien) ?? 0} dzisiaj</small></div><div><b>{h.length - dodane.length}</b><span>wydanych nagród</span><small>{Number(k[0].pelne ?? 0)} do odbioru</small></div></div>
    <section className="pn-blok"><h2 className="pn-wt">Pieczątki dzień po dniu</h2><div className="pn-wk" role="list">{dni.map((d, i) => { const n = licz.get(d.dzien) ?? 0; return <div key={d.dzien} role="listitem" aria-label={`${d.dzien}: ${pieczatek(n)}`} className={i === 13 ? 'dz' : ''}><em>{n || ''}</em><i style={{ ['--v' as string]: n / max }} /><span>{d.nazwa}</span></div>; })}</div></section>
    <p className="pn-nota">Gdy klient usunie kartę, znika z liczby kart. Dodane pieczątki i wydane nagrody zostają w sumie.</p></RamaFirmy>;
}
