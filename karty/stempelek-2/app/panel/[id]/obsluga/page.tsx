import { noweHasloKonta, noweKonto, odlaczUrzadzenie, przelaczKonto } from '@/app/akcje';
import { Formularz, Guzik, ResetHasla } from '@/components/Klienckie';
import { Naglowek, RamaFirmy } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { DZIEN, kiedy } from '@/lib/czas';
import { wymagajPanelu } from '@/lib/serwer';
import { pieczatek } from '@/lib/wyglad';
export default async function Strona({ params }: { params: Promise<{ id: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/obsluga'), db = await baza(), admin = konto.rola === 'admin';
  const { rows } = await db.execute({ sql: `SELECT id, imie, login, rola, aktywne, (SELECT COUNT(*) FROM historia WHERE konto_id = konta.id AND typ = 'dodaj' AND cofnieta = 0 AND czas > ?) AS ile FROM konta WHERE firma_id = ? ORDER BY rola DESC, imie`, args: [Date.now() - 30 * DZIEN, f.id] });
  const sesje = (await db.execute({ sql: 'SELECT s.id, s.konto_id, s.urzadzenie, s.aktywnosc FROM sesje s JOIN konta k ON k.id = s.konto_id WHERE k.firma_id = ? AND s.wygasa > ? ORDER BY s.aktywnosc DESC', args: [f.id, Date.now()] })).rows;
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Obsługa" o="Każda osoba ma własne konto" />
    <div className="pn-dwa"><ul className="pn-li zal">{rows.map(k => { const id = Number(k.id), wl = !!k.aktywne, moge = admin || k.rola === 'pracownik'; return <li key={id} className={wl ? '' : 'wyl'}><span className="pn-zn" aria-hidden="true"><b>{String(k.imie).charAt(0).toUpperCase()}</b></span><div><b>{String(k.imie)}{k.rola === 'wlasciciel' && ' (właściciel)'}</b><small>Login: {String(k.login)}. {pieczatek(Number(k.ile))} przez 30 dni</small>
      {moge && sesje.filter(s => s.konto_id === k.id).map(s => <form key={Number(s.id)} className="urz" action={odlaczUrzadzenie.bind(null, f.id, id, Number(s.id))}><small>{String(s.urzadzenie)}, {kiedy(Number(s.aktywnosc))}</small><Guzik className="link">Odłącz</Guzik></form>)}
      {admin && <div className="urz"><ResetHasla akcja={noweHasloKonta.bind(null, f.id, id)} /></div>}</div>
      {moge && <form action={przelaczKonto.bind(null, f.id, id, !wl)}><Guzik className="prz" role="switch" aria-checked={wl} aria-label={`Konto ${k.imie}`}><i /></Guzik></form>}</li>; })}{!rows.length && <li>Nie ma jeszcze żadnego konta.</li>}</ul>
    {admin ? <section className="pn-no"><h2>Nowe konto</h2><Formularz akcja={noweKonto.bind(null, f.id)} guzik="Dodaj konto" className="pn-fo"><div className="pole"><label htmlFor="imie">Imię</label><input id="imie" name="imie" maxLength={40} required autoComplete="off" /></div><div className="pole"><label htmlFor="login">Login</label><input id="login" name="login" maxLength={60} required autoComplete="off" autoCapitalize="none" spellCheck={false} /></div><div className="pole"><label htmlFor="rola">Rola</label><select id="rola" name="rola"><option value="pracownik">Pracownik: tylko pieczątki</option><option value="wlasciciel">Właściciel: pieczątki i panel</option></select></div></Formularz></section> : <p className="pn-nota">Gdy ktoś odejdzie albo zgubi telefon, wyłącz konto. Wyloguje to wszystkie jego urządzenia od razu.</p>}</div></RamaFirmy>;
}
