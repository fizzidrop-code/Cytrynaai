import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { Karta } from '@/components/Karta';
import { Guzik } from '@/components/Klienckie';
import { baza } from '@/lib/baza';
import { firmaPoKodzie, kartaPoOdzysku } from '@/lib/karty';
import { adres, ciastkoKarty, kodQR } from '@/lib/serwer';
import { pieczatek } from '@/lib/wyglad';
import { nowaKarta } from '../../akcje';
type P = { params: Promise<{ kod: string }> };
export async function generateMetadata({ params }: P) { const f = await firmaPoKodzie(await baza(), (await params).kod); return { title: { absolute: f ? `${f.nazwa}: karta stałego klienta` : 'Stempelek' } }; }
/** Strona z plakatu */
export default async function Strona({ params }: P) {
  const db = await baza(), { kod } = await params, f = await firmaPoKodzie(db, kod); if (!f) notFound();
  const moja = (await cookies()).get(ciastkoKarty(f.id))?.value, stara = moja ? await kartaPoOdzysku(db, moja) : null; if (stara) redirect(`/k/${stara.kod}`);
  if (!f.aktywna) return <main className="waska"><h1>{f.nazwa}</h1><p>Ta karta stałego klienta jest teraz wyłączona.</p></main>;
  return <main className="klient"><h1>Zbierz {pieczatek(f.prog)}</h1><p>Nagroda: {f.nagroda.charAt(0).toLowerCase() + f.nagroda.slice(1)}. Bez aplikacji i bez podawania danych.</p>
    <form action={nowaKarta.bind(null, kod)}><Guzik>Załóż kartę</Guzik></form>
    <div className="nowa" aria-hidden="true"><Karta f={f} n={0} qr={await kodQR(`${await adres()}/d/${f.kod}`)} /></div>
    <p className="drobne"><a href="/odzyskaj">Mam już kartę z innego telefonu</a><a href="/prywatnosc">Prywatność</a></p></main>;
}
