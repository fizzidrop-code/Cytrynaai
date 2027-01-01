import { notFound } from 'next/navigation';
import { zapiszFirme } from '@/app/akcje';
import { EdytorFirmy } from '@/components/EdytorFirmy';
import { Naglowek, RamaFirmy } from '@/components/Panel';
import { adres, kodQR, wymagajPanelu } from '@/lib/serwer';
export default async function Strona({ params }: { params: Promise<{ id: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/karta'); if (konto.rola !== 'admin') notFound();
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Karta" o="Podgląd zmienia się, gdy wypełniasz pola" /><EdytorFirmy key={`${f.logo}${f.zdjecie}`} firma={f} qr={await kodQR(`${await adres()}/d/${f.kod}`)} akcja={zapiszFirme.bind(null, f.id)} /></RamaFirmy>;
}
