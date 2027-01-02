/** Zakłada bazę, konto administratora i siedem wymyślonych firm. Uruchomiony drugi raz niczego nie nadpisuje */
import { baza } from '../lib/baza';
import { dodajKonto } from '../lib/konta';
import { losowyKod } from '../lib/losowe';
import { POKAZ } from '../lib/projekty';
import { wczytajEnv } from './env';

wczytajEnv(); const db = await baza();
if (Number((await db.execute('SELECT COUNT(*) AS n FROM konta')).rows[0].n)) console.log('Baza jest już gotowa. Zapomniane hasło zmienisz komendą: npm run nowe-haslo -- LOGIN');
else {
  const dane: [string, string][] = [['admin', await dodajKonto(db, { login: 'admin', imie: 'Administrator', rola: 'admin', firmaId: null })]];
  const ID = { kawa: 'ziarno', pizza: 'osemka', kubek: 'kulka', sushi: 'rolek', barber: 'brzytwa', cienie: 'puder', kregi: 'spokoj' } as Record<string, string>;
  if (!process.argv.includes('--bez-demo')) for (const f of POKAZ) {
    const id = ID[f.projekt], limit = { pizza: 3, sushi: 3 }[f.projekt] ?? (['barber', 'cienie', 'kregi'].includes(f.projekt) ? 1 : 5);
    const r = await db.execute({ sql: `INSERT INTO firmy (kod, nazwa, branza, nagroda, prog, limit_dzienny, tlo, tekst, znak, projekt, utworzono) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, args: [losowyKod(), f.nazwa, f.branza, f.nagroda, f.prog, limit, f.tlo, f.tekst, f.znak, f.projekt, Date.now()] });
    const firmaId = Number(r.lastInsertRowid);
    for (const [rola, imie] of [['wlasciciel', 'Szef'], ['pracownik', 'Ola']] as const) { const login = `${id}-${imie.toLowerCase()}`; dane.push([login, await dodajKonto(db, { login, imie, rola, firmaId })]); }
  }
  console.log('\nKonta do logowania. Zapisz je teraz, hasła nie pokażą się drugi raz:\n'); for (const [l, h] of dane) console.log(`  ${l.padEnd(14)} ${h}`); console.log();
}
db.close();
