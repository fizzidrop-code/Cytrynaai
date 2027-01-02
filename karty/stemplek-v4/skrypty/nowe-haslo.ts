import { baza } from '../lib/baza';
import { czystyLogin, zmienHasloNaNowe } from '../lib/konta';
import { wczytajEnv } from './env';
wczytajEnv(); const db = await baza(), login = czystyLogin(process.argv[2] ?? '');
const k = (await db.execute({ sql: 'SELECT id FROM konta WHERE login = ?', args: [login] })).rows[0];
if (!k) { console.error('Podaj istniejący login, na przykład: npm run nowe-haslo -- admin'); process.exitCode = 1; } else console.log(`Nowe hasło dla ${login}: ${await zmienHasloNaNowe(db, Number(k.id))}`);
db.close();
