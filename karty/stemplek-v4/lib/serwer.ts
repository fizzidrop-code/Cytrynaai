import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import QRCode from 'qrcode';
import { baza } from './baza';
import { firmaPoId } from './karty';
import { sprawdzSesje } from './konta';
import type { Firma, Konto } from './typy';

/** Przeglądarka dzieli ciasteczka między portami tego samego adresu. Własne nazwy chronią logowanie i karty w starej wersji */
export const CIASTKO_SESJI = 'v4_sesja';
export const ROK = 365 * 24 * 3600;
export async function adres() {
  if (process.env.ADRES_STRONY) return process.env.ADRES_STRONY.replace(/\/+$/, '');
  const h = await headers(); return `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`;
}
export const ciastko = (maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge, secure: !!process.env.ADRES_STRONY?.startsWith('https:') });
export const ciastkoKarty = (firmaId: number) => `v4_karta_${firmaId}`;
export const ip = async () => (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'brak';
export const kodQR = (tekst: string) => QRCode.toString(tekst, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });

export const sesja = cache(async () => sprawdzSesje(await baza(), (await cookies()).get(CIASTKO_SESJI)?.value));
/** Tylko ścieżka w naszej aplikacji, żeby nikt nie podstawił adresu obcej strony */
export const bezpiecznaSciezka = (s: unknown) => (typeof s === 'string' && /^\/(?![/\\])[\w\-/]*$/.test(s) ? s : '');

/** Zalogowana osoba z odblokowaną sesją. W innym wypadku przenosi do logowania albo PIN-u */
export async function wymagajKonta(dalej: string): Promise<Konto> {
  const s = await sesja(), d = encodeURIComponent(dalej);
  if (!s) redirect(`/logowanie?dalej=${d}`);
  if (s.zablokowana || (s.konto.rola !== 'admin' && !s.konto.maPin)) redirect(`/pin?dalej=${d}`);
  return s.konto;
}
export async function wymagajAdmina(dalej: string) { const k = await wymagajKonta(dalej); if (k.rola !== 'admin') notFound(); return k; }
/** Panel firmy widzi administrator i właściciel tej jednej firmy */
export async function wymagajPanelu(id: string, widok = ''): Promise<{ konto: Konto; firma: Firma }> {
  const konto = await wymagajKonta(`/panel/${/^\d+$/.test(id) ? id : ''}${widok}`), nr = Number(id);
  if (!Number.isInteger(nr) || !(konto.rola === 'admin' || (konto.rola === 'wlasciciel' && konto.firma_id === nr))) notFound();
  const firma = await firmaPoId(await baza(), nr); if (!firma) notFound();
  return { konto, firma };
}
