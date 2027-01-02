import { Formularz } from '@/components/Klienckie';
import { Marka } from '@/components/Marka';
import { odzyskaj } from '../akcje';
export const metadata = { title: 'Odzyskaj kartę' };
export default function Strona() { return <main className="waska"><Marka /><h1>Odzyskaj kartę</h1><p>Wpisz kod, który karta pokazuje w części „Kod na wypadek zmiany telefonu”. Jeśli stary telefon nadal działa, znajdziesz go tam.</p>
  <Formularz akcja={odzyskaj} guzik="Pokaż moją kartę"><div className="pole"><label htmlFor="kod">Kod karty</label><input id="kod" name="kod" placeholder="ABCD-EFGH-JKMN-PQRS" autoComplete="off" autoCapitalize="characters" spellCheck={false} required /></div></Formularz></main>; }
