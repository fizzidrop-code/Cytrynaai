import { baza } from '@/lib/baza';
import { GODZINA } from '@/lib/czas';
import { zaDuzoProb, zapiszProbe } from '@/lib/konta';
import { ip } from '@/lib/serwer';

export async function POST(r: Request) {
  const odp = (status: number, tekst: string) => Response.json({ tekst }, { status });
  // Przeglądarka nie wyśle JSON-a z obcej strony bez zgody serwera, więc inne typy odrzucamy
  if (!r.headers.get('content-type')?.startsWith('application/json')) return odp(415, 'Zły format.');
  const d = await r.json().catch(() => null) as Record<string, unknown> | null;
  const t = (n: string, max: number) => (typeof d?.[n] === 'string' ? (d[n] as string).trim().slice(0, max) : '');
  const firma = t('firma', 60), imie = t('imie', 60), kontakt = t('kontakt', 120), wiadomosc = t('wiadomosc', 3000);
  if (!firma || !imie || !(/^\S+@\S+\.\S{2,}$/.test(kontakt) || (/^[+\d\s()-]+$/.test(kontakt) && kontakt.replace(/\D/g, '').length >= 9))) return odp(400, 'Uzupełnij nazwę firmy, imię oraz e-mail albo telefon.');
  const db = await baza(), klucz = 'zapytanie:' + (await ip());
  if (await zaDuzoProb(db, klucz, 10, GODZINA)) return odp(429, 'Za dużo wiadomości. Spróbuj za godzinę.');
  await zapiszProbe(db, klucz);
  await db.execute({ sql: 'INSERT INTO zapytania (firma, imie, kontakt, wiadomosc, czas) VALUES (?, ?, ?, ?, ?)', args: [firma, imie, kontakt, wiadomosc, Date.now()] });
  return odp(200, 'Dziękujemy, wiadomość dotarła.');
}
