import { redirect } from 'next/navigation';
import { Formularz } from '@/components/Klienckie';
import { Marka } from '@/components/Marka';
import { bezpiecznaSciezka, sesja } from '@/lib/serwer';
import { logowanie } from '../akcje';
export const metadata = { title: 'Logowanie' };
export default async function Strona({ searchParams }: { searchParams: Promise<{ dalej?: string }> }) {
  const dalej = bezpiecznaSciezka((await searchParams).dalej); if (await sesja()) redirect(dalej || '/panel');
  return <main className="waska"><Marka /><h1>Logowanie dla firm</h1><p>Na tym urządzeniu logujesz się hasłem raz na 30 dni.</p>
    <Formularz akcja={logowanie} guzik="Zaloguj" dalej={dalej}>
      <div className="pole"><label htmlFor="login">Login</label><input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} required /></div>
      <div className="pole"><label htmlFor="haslo">Hasło</label><input id="haslo" name="haslo" type="password" autoComplete="current-password" required /></div></Formularz></main>;
}
