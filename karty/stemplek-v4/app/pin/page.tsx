import { redirect } from 'next/navigation';
import { Formularz, Guzik } from '@/components/Klienckie';
import { Mini } from '@/components/Mini';
import { Marka } from '@/components/Znak';
import { bezpiecznaSciezka, sesja } from '@/lib/serwer';
import { podajPin, wyloguj } from '../akcje';
export const metadata = { title: 'PIN' };
export default async function Strona({ searchParams }: { searchParams: Promise<{ dalej?: string }> }) {
  const s = await sesja(), dalej = bezpiecznaSciezka((await searchParams).dalej); if (!s) redirect('/logowanie');
  const nowy = !s.konto.maPin; if (s.konto.rola === 'admin' || (!nowy && !s.zablokowana)) redirect(dalej || '/panel');
  return <Mini><Marka /><h1>{nowy ? 'Ustaw swój PIN' : `Cześć, ${s.konto.imie}`}</h1><p>{nowy ? 'Od 4 do 6 cyfr. Wpiszesz go tylko po przerwie dłuższej niż 8 godzin, zamiast całego hasła.' : 'Od ostatniego użycia minęło ponad 8 godzin. Wpisz swój PIN.'}</p>
    <Formularz akcja={podajPin} guzik={nowy ? 'Zapisz PIN' : 'Odblokuj'} dalej={dalej}><div className="pole"><label htmlFor="pin">PIN</label><input id="pin" name="pin" type="password" inputMode="numeric" pattern="[0-9]{4,6}" maxLength={6} autoComplete="off" autoFocus required /></div></Formularz>
    <form action={wyloguj}><Guzik className="link">Zaloguj się na inne konto</Guzik></form></Mini>;
}
