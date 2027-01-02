/** Zakłada bazę, konto administratora i trzy wymyślone firmy. Uruchomiony drugi raz niczego nie nadpisuje */
import { readFileSync } from 'node:fs';
import { baza } from '../lib/baza';
import { dodajKonto } from '../lib/konta';
import { losowyKod } from '../lib/losowe';
import { wczytajEnv } from './env';

wczytajEnv(); const db = await baza();
if (Number((await db.execute('SELECT COUNT(*) AS n FROM konta')).rows[0].n)) console.log('Baza jest już gotowa. Zapomniane hasło zmienisz komendą: npm run nowe-haslo -- LOGIN');
else {
  const dane: [string, string][] = [['admin', await dodajKonto(db, { login: 'admin', imie: 'Administrator', rola: 'admin', firmaId: null })]];
  const obraz = async (n: string, typ: string) => { const id = losowyKod(); await db.execute({ sql: 'INSERT INTO pliki VALUES (?, ?, ?)', args: [id, typ, new Uint8Array(readFileSync(new URL(`./demo/${n}`, import.meta.url)))] }); return id; };
  if (!process.argv.includes('--bez-demo')) for (const [id, nazwa, branza, nagroda, prog, limit, tlo, tekst, znak, ikona, czcionka] of [
    ['kulka', 'Kulka', 'Bubble tea', 'Darmowa bubble tea', 10, 5, '#E9DDF7', '#3A1D5C', '#7A3FC0', 'kubek', 'fredoka'],
    ['rolek', 'Osiem Rolek', 'Sushi', 'Darmowy zestaw maki', 8, 3, '#14161F', '#F5F1E8', '#E5484D', 'rolka', 'dela'],
    ['spokoj', 'Spokój', 'Masaże', 'Darmowy masaż 30 min', 6, 1, '#E3EAE1', '#24382F', '#527562', 'listek', 'marcellus'],
  ] as const) {
    const r = await db.execute({ sql: `INSERT INTO firmy (kod, nazwa, branza, nagroda, prog, limit_dzienny, tlo, tekst, znak, ikona, czcionka, logo, zdjecie, zdjecie_cale, utworzono) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`,
      args: [losowyKod(), nazwa, branza, nagroda, prog, limit, tlo, tekst, znak, ikona, czcionka, await obraz(`logo_${id}.png`, 'image/png'), await obraz(id === 'spokoj' ? 'k_masaz.webp' : `k_${id}.webp`, 'image/webp'), Date.now()] });
    const firmaId = Number(r.lastInsertRowid);
    for (const [rola, imie] of [['wlasciciel', 'Szef'], ['pracownik', 'Ola']] as const) { const login = `${id}-${imie.toLowerCase()}`; dane.push([login, await dodajKonto(db, { login, imie, rola, firmaId })]); }
  }
  console.log('\nKonta do logowania. Zapisz je teraz, hasła nie pokażą się drugi raz:\n'); for (const [l, h] of dane) console.log(`  ${l.padEnd(14)} ${h}`); console.log();
}
db.close();
