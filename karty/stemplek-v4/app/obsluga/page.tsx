import { redirect } from 'next/navigation';
import { Formularz, Guzik, PoleCzytnika } from '@/components/Klienckie';
import { Mini } from '@/components/Mini';
import { baza } from '@/lib/baza';
import { kiedy } from '@/lib/czas';
import { nazwaCzynnosci } from '@/lib/czynnosci';
import { firmaPoId } from '@/lib/karty';
import { wymagajKonta } from '@/lib/serwer';
import { otworzKarte, wyloguj } from '../akcje';
export const metadata = { title: 'Obsługa' };
export default async function Strona() {
  const k = await wymagajKonta('/obsluga'); if (k.rola === 'admin') redirect('/panel');
  const db = await baza(), f = (await firmaPoId(db, k.firma_id!))!;
  const { rows } = await db.execute({ sql: 'SELECT h.id, h.typ, h.numer, h.stan, h.prog, h.czas, h.cofnieta, c.typ AS cofany FROM historia h LEFT JOIN historia c ON c.id = h.cofa WHERE h.konto_id = ? ORDER BY h.id DESC LIMIT 8', args: [k.id] });
  return <Mini><header className="mi-g"><span>{f.nazwa}</span><span>{k.imie}</span></header><div><h1>Zeskanuj kartę klienta</h1></div>
    <p>Otwórz zwykły aparat w telefonie, skieruj go na kod klienta i dotknij linku. Klawisz „+1” pojawi się sam.</p>
    <details className="cz"><summary>Mam czytnik kodów przy komputerze</summary><Formularz akcja={otworzKarte} guzik="Otwórz kartę"><div className="pole"><label htmlFor="kod">Kliknij w pole i zeskanuj kod</label><PoleCzytnika /></div></Formularz></details>
    <section><h2>Twoje ostatnie czynności</h2>{rows.length ? <ul className="osl">{rows.map(r => <li key={Number(r.id)}><div><b>{nazwaCzynnosci(r.typ, r.cofany)}</b><small>{r.numer ? `Karta ${r.numer}, ${r.stan} z ${r.prog}${r.cofnieta ? ', potem cofnięta' : ''}` : 'Karta usunięta'}</small></div><small>{kiedy(Number(r.czas))}</small></li>)}</ul> : <p>Tu pojawią się pieczątki, które dodasz.</p>}</section>
    <div className="mi-d">{k.rola === 'wlasciciel' && <a href="/panel">Panel firmy</a>}<form action={wyloguj}><Guzik className="link">Wyloguj</Guzik></form></div></Mini>;
}
