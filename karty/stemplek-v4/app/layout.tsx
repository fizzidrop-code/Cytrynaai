import type { Metadata, Viewport } from 'next';
import { MARKA } from '@/lib/marka';
import './fonty.css';
import './globals.css';
export const metadata: Metadata = { title: { default: `${MARKA}: karta stałego klienta w telefonie`, template: `%s | ${MARKA}` }, description: 'Projektujemy cyfrowe karty stałego klienta dla lokalnych firm. Klient ma kartę w telefonie, a pracownik dodaje pieczątkę jednym kliknięciem.', formatDetection: { telephone: false } };
export const viewport: Viewport = { themeColor: '#E4E7E9' };
export default function Uklad({ children }: { children: React.ReactNode }) { return <html lang="pl"><body>{children}</body></html>; }
