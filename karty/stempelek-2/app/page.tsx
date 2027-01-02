import type { Metadata } from 'next';
import { Glowna } from '@/components/strona/Glowna';
import { kodQR } from '@/lib/serwer';
import './strona.css';
export const metadata: Metadata = { title: { absolute: 'Stempelek: karty stałego klienta dla lokalnych firm' }, description: 'Projektujemy gotowe cyfrowe karty stałego klienta i plakaty z kodem QR dla lokalnych firm.' };
/** Kod na przykładowych kartach otwiera zwykły tekst, a nie czyjąś kartę */
export default async function Strona() { return <Glowna qr={await kodQR('To przykładowa karta Stempelek')} />; }
