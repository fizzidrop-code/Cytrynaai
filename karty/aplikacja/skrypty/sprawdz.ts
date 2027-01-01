/** Sprawdza, czy liczniki na kartach zgadzają się z historią. Niczego nie zmienia */
import { baza } from '../lib/baza';
import { sprawdzSpojnosc } from '../lib/spojnosc';
import { wczytajEnv } from './env';
wczytajEnv(); const db = await baza(), { kart, niezgodne } = await sprawdzSpojnosc(db);
console.log(niezgodne.length ? `Niezgodne karty: ${niezgodne.length} z ${kart}` : `Wszystkie karty zgadzają się z historią. Sprawdzone: ${kart}.`);
if (niezgodne.length) { console.table(niezgodne); process.exitCode = 1; }
db.close();
