import { redirect } from 'next/navigation';
import { Formularz, Guzik, PoleCzytnika } from '@/components/Klienckie';
import { baza } from '@/lib/baza';
import { kiedy } from '@/lib/czas';
import { firmaPoId } from '@/lib/karty';
import { wymagajKonta } from '@/lib/serwer';
import { otworzKarte, wyloguj } from '../akcje';
export const metadata = { title: 'Obsługa' };
const CO = { dodaj: 'Dodana pieczątka', cofnij: 'Cofnięta pieczątka', nagroda: 'Wydana nagroda' };
export default async function Strona() {
  const k = await wymagajKonta('/obsluga'); if (k.rola === 'admin') redirect('/panel');
  const db = await baza(), f = (await firmaPoId(db, k.firma_id!))!;
  const { rows } = await db.execute({ sql: 'SELECT id, typ, numer, stan, czas FROM historia WHERE konto_id = ? ORDER BY id DESC LIMIT 8', args: [k.id] });
  return <main className="obsluga"><header><span>{f.nazwa}</span><span>{k.imie}</span></header><h1>Zeskanuj kartę klienta</h1>
    <p>Otwórz zwykły aparat w telefonie, skieruj go na kod klienta i dotknij linku. Przyciski pojawią się same.</p>
    <details open={false} className="czytnik"><summary>Mam czytnik kodów przy komputerze</summary><Formularz akcja={otworzKarte} guzik="Otwórz kartę"><div className="pole"><label htmlFor="kod">Kliknij w pole i zeskanuj kod</label><PoleCzytnika /></div></Formularz></details>
    <h2>Twoje ostatnie czynności</h2>{rows.length ? <ul className="ostatnie">{rows.map(r => <li key={Number(r.id)}><div><b>{CO[r.typ as keyof typeof CO]}</b><small>{r.numer ? `Karta ${r.numer}, ${r.stan} z ${f.prog}` : 'Karta usunięta'}</small></div><small>{kiedy(Number(r.czas))}</small></li>)}</ul> : <p>Tu pojawią się pieczątki, które dodasz.</p>}
    <div className="drobne">{k.rola === 'wlasciciel' && <a href="/panel">Panel firmy</a>}<form action={wyloguj}><Guzik className="link">Wyloguj</Guzik></form></div></main>;
}
