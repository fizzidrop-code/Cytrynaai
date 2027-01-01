import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: { default: 'Stempelek', template: '%s | Stempelek' }, icons: { icon: '/znak.svg' }, formatDetection: { telephone: false } };
export const viewport: Viewport = { themeColor: '#F1EDE5' };
export default function Uklad({ children }: { children: React.ReactNode }) {
  return <html lang="pl"><head><link rel="stylesheet" href="/wspolne/fonty.css" precedence="default" /></head><body>{children}</body></html>;
}
