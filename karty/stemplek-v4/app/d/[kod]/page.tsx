import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { Karta } from '@/components/Karta';
import { Guzik } from '@/components/Klienckie';
import { Mini } from '@/components/Mini';
import { baza } from '@/lib/baza';
import { firmaPoKodzie, kartaPoOdzysku } from '@/lib/karty';
import { MARKA } from '@/lib/marka';
import { ciastkoKarty } from '@/lib/serwer';
import { mala, pieczatek } from '@/lib/wyglad';
import { nowaKarta } from '../../akcje';
type P = { params: Promise<{ kod: string }> };
export async function generateMetadata({ params }: P) { const f = await firmaPoKodzie(await baza(), (await params).kod); return { title: { absolute: f ? `${f.nazwa}: karta stałego klienta` : MARKA } }; }
/** Strona z plakatu */
export default async function Strona({ params }: P) {
  const db = await baza(), { kod } = await params, f = await firmaPoKodzie(db, kod); if (!f) notFound();
  const moja = (await cookies()).get(ciastkoKarty(f.id))?.value, stara = moja ? await kartaPoOdzysku(db, moja) : null; if (stara) redirect(`/k/${stara.kod}`);
  if (!f.aktywna) return <Mini><h1>{f.nazwa}</h1><p>Ta karta stałego klienta jest teraz wyłączona.</p></Mini>;
  return <Mini klasa="kl"><div><h1>Zbierz {pieczatek(f.prog)}</h1><p>Nagroda: {mala(f.nagroda)}. Bez aplikacji i bez podawania danych.</p></div>
    <form action={nowaKarta.bind(null, kod)}><Guzik className="guzik glowny">Załóż kartę</Guzik></form><Karta f={f} n={0} ozdoba />
    <div className="mi-d"><a href="/odzyskaj">Mam już kartę z innego telefonu</a><a href="/prywatnosc">Prywatność</a></div></Mini>;
}
