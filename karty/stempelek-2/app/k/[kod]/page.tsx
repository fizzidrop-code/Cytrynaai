import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { KartaKlienta } from '@/components/Karta';
import { Guzik, Kopiuj, Obsluga, Odswiezaj } from '@/components/Klienckie';
import { Marka } from '@/components/Marka';
import { baza } from '@/lib/baza';
import { firmaPoId, jestObsluga, kartaPoKodzie, stanDlaObslugi } from '@/lib/karty';
import { adres, ciastkoKarty, kodQR, sesja } from '@/lib/serwer';
import { skrot } from '@/lib/losowe';
import { usunMojaKarte } from '../../akcje';
export const metadata = { title: 'Karta' };
/** Jeden adres, dwa widoki: karta dla klienta i przyciski dla zalogowanej obsługi tej firmy */
export default async function Strona({ params }: { params: Promise<{ kod: string }> }) {
  const db = await baza(), { kod } = await params, karta = await kartaPoKodzie(db, kod); if (!karta) notFound();
  const firma = (await firmaPoId(db, karta.firma_id))!, f = { ...firma, prog: karta.prog }, s = await sesja(), moja = (await cookies()).get(ciastkoKarty(f.id))?.value;
  const mojaKarta = !!moja && (await db.execute({ sql: 'SELECT 1 FROM karty WHERE id = ? AND odzysk = ?', args: [karta.id, skrot(moja)] })).rows.length > 0;

  if (s && jestObsluga(s.konto, f.id)) {
    if (s.zablokowana || !s.konto.maPin) redirect(`/pin?dalej=/k/${kod}`);
    return <main className="obsluga" style={{ '--znak': f.znak } as React.CSSProperties}><header><span>{f.nazwa}</span><span>{s.konto.imie}</span></header>
      <h1>Karta {karta.numer}</h1><Obsluga kod={kod} nagroda={f.nagroda} stan={await stanDlaObslugi(db, s.konto, karta)} />
      <p className="drobne"><a href="/obsluga">Następna karta</a></p></main>;
  }
  if (s && s.konto.rola !== 'admin' && !mojaKarta) return <main className="waska"><Marka /><h1>To karta innej firmy</h1><p>Twoje konto nie ma do niej dostępu.</p><p><a href="/obsluga">Wróć</a></p></main>;

  return <main className="klient"><Odswiezaj /><h1 className="ukryty">Karta {f.nazwa}</h1>
    <KartaKlienta f={f} n={karta.pieczatki} nagrody={karta.nagrody} qr={await kodQR(`${await adres()}/k/${kod}`)} aktywna={!!f.aktywna} />
    {mojaKarta && <div className="opcje">
      <section className="wallet"><h2>Dodaj do telefonu</h2><ul><li>Apple Wallet<span>Jeszcze niedostępne</span></li><li>Google Wallet<span>Jeszcze niedostępne</span></li></ul></section>
      <details><summary>Karta na ekranie telefonu</summary><p>iPhone: naciśnij przycisk Udostępnij, potem „Do ekranu początkowego”.</p><p>Android: otwórz menu z trzema kropkami, potem „Dodaj do ekranu głównego”.</p></details>
      <details><summary>Kod na wypadek zmiany telefonu</summary><p>Zapisz go w notatkach albo zrób zrzut ekranu. Na nowym telefonie wpiszesz go na stronie <b>{(await adres()).replace(/^https?:\/\//, '')}/odzyskaj</b>.</p><p className="odzysk">{moja}</p><Kopiuj tekst={moja!} /><p>Nie pokazuj go nikomu. Kto go zna, może też usunąć kartę.</p></details>
      <details><summary>Usuń kartę i dane</summary><p>{karta.pieczatki ? 'Stracisz zebrane pieczątki. ' : ''}Tego nie da się cofnąć.</p><form action={usunMojaKarte.bind(null, f.id)}><Guzik className="guzik grozny">Usuń kartę na zawsze</Guzik></form></details></div>}
    <p className="drobne"><span>{f.nazwa}, karta {karta.numer}</span><a href="/prywatnosc">Prywatność</a>{!s && <a href={`/logowanie?dalej=/k/${kod}`}>Logowanie obsługi</a>}</p></main>;
}
