import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { Karta } from '@/components/Karta';
import { Guzik, Kopiuj, Obsluga, Odswiezaj } from '@/components/Klienckie';
import { Mini } from '@/components/Mini';
import { KodQR } from '@/components/Telefon';
import { baza } from '@/lib/baza';
import { firmaPoId, jestObsluga, kartaPoKodzie, stanDlaObslugi } from '@/lib/karty';
import { adres, ciastkoKarty, kodQR, sesja } from '@/lib/serwer';
import { skrot } from '@/lib/losowe';
import { mala, odmiana, pieczatek } from '@/lib/wyglad';
import { usunMojaKarte } from '../../akcje';
export const metadata = { title: 'Karta' };
/** Jeden adres, dwa widoki: karta dla klienta i klawisz dla zalogowanej obsługi tej firmy */
export default async function Strona({ params }: { params: Promise<{ kod: string }> }) {
  const db = await baza(), { kod } = await params, karta = await kartaPoKodzie(db, kod); if (!karta) notFound();
  const firma = (await firmaPoId(db, karta.firma_id))!, f = { ...firma, prog: karta.prog }, s = await sesja(), moja = (await cookies()).get(ciastkoKarty(f.id))?.value;
  const mojaKarta = !!moja && (await db.execute({ sql: 'SELECT 1 FROM karty WHERE id = ? AND odzysk = ?', args: [karta.id, skrot(moja)] })).rows.length > 0;
  if (s && jestObsluga(s.konto, f.id)) {
    if (s.zablokowana || !s.konto.maPin) redirect(`/pin?dalej=/k/${kod}`);
    return <Mini><header className="mi-g"><span>{f.nazwa}</span><span>{s.konto.imie}</span></header><h1 className="ukryty">Karta {karta.numer}</h1>
      <Obsluga kod={kod} firma={f} stan={await stanDlaObslugi(db, s.konto, karta)} />
      <div className="mi-d"><span className="nr">Karta {karta.numer}</span><a href="/obsluga">Następna karta</a></div></Mini>;
  }
  if (s && s.konto.rola !== 'admin' && !mojaKarta) return <Mini><h1>To karta innej firmy</h1><p>Twoje konto nie ma do niej dostępu.</p><p><a href="/obsluga">Wróć</a></p></Mini>;
  const n = karta.pieczatki, pelna = n >= f.prog, a = await adres();
  return <Mini klasa="kl"><Odswiezaj /><h1 className="ukryty">Karta {f.nazwa}</h1><Karta f={f} n={n} />
    <div className={pelna && f.aktywna ? 'kl-i pelna' : 'kl-i'} role="status">{!f.aktywna ? <b>Ta karta jest teraz wyłączona.</b> : pelna ? <><b>Nagroda czeka: {mala(f.nagroda)}</b><span>Pokaż kod przy kasie i odbierz ją.</span></>
      : <><b>{n === 0 && karta.nagrody > 0 ? 'Nagroda odebrana. Zbierasz od nowa.' : `Do nagrody: ${pieczatek(f.prog - n)}`}</b><span>Pokaż kod przy kasie. Nowa pieczątka pojawi się tu sama.</span></>}
      {karta.nagrody > 0 && !!f.aktywna && <span>Masz już za sobą {odmiana(karta.nagrody, ['odebraną nagrodę', 'odebrane nagrody', 'odebranych nagród'])}.</span>}</div>
    <div className="kl-q"><KodQR svg={await kodQR(`${a}/k/${kod}`)} opis="Twój kod QR do pokazania przy kasie" /></div>
    {mojaKarta && <div className="kl-o">
      <section className="kl-w"><h2>Portfel w telefonie</h2><ul><li>Apple Wallet<span>Jeszcze niedostępne</span></li><li>Google Wallet<span>Jeszcze niedostępne</span></li></ul></section>
      <details><summary>Karta na ekranie telefonu</summary><p>iPhone: naciśnij przycisk Udostępnij, potem „Do ekranu początkowego”.</p><p>Android: otwórz menu z trzema kropkami, potem „Dodaj do ekranu głównego”.</p></details>
      <details><summary>Kod na wypadek zmiany telefonu</summary><p>Zapisz go w notatkach albo zrób zrzut ekranu. Na nowym telefonie wpiszesz go na stronie <b>{a.replace(/^https?:\/\//, '')}/odzyskaj</b>.</p><p className="odzysk">{moja}</p><Kopiuj tekst={moja!} /><p>Nie pokazuj go nikomu. Kto go zna, może też usunąć kartę.</p></details>
      <details><summary>Usuń kartę i dane</summary><p>{n ? 'Stracisz zebrane pieczątki. ' : ''}Tego nie da się cofnąć.</p><form action={usunMojaKarte.bind(null, f.id)}><Guzik className="guzik grozny">Usuń kartę na zawsze</Guzik></form></details></div>}
    <div className="mi-d"><span className="nr">{f.nazwa}, {karta.numer}</span><a href="/prywatnosc">Prywatność</a>{!s && <a href={`/logowanie?dalej=/k/${kod}`}>Logowanie obsługi</a>}</div></Mini>;
}
