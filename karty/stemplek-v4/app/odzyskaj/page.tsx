import { Formularz } from '@/components/Klienckie';
import { Mini } from '@/components/Mini';
import { Marka } from '@/components/Znak';
import { odzyskaj } from '../akcje';
export const metadata = { title: 'Odzyskaj kartę' };
export default function Strona() {
  return <Mini><Marka /><h1>Odzyskaj kartę</h1><p>Wpisz kod, który karta pokazuje w części „Kod na wypadek zmiany telefonu”.</p>
    <Formularz akcja={odzyskaj} guzik="Pokaż moją kartę"><div className="pole"><label htmlFor="kod">Kod karty</label><input id="kod" name="kod" placeholder="ABCD-EFGH-JKMN-PQRS" autoComplete="off" autoCapitalize="characters" spellCheck={false} required /></div></Formularz></Mini>;
}
