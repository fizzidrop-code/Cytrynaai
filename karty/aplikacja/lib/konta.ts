import type { Client } from '@libsql/client';
import { DZIEN, GODZINA, MINUTA } from './czas';
import { losowyKod, noweHaslo, pasuje, skrot, zahaszuj } from './losowe';
import type { Konto, Rola } from './typy';

export const WAZNOSC_SESJI = 30 * DZIEN, BEZCZYNNOSC = 8 * GODZINA, MAX_ZLYCH_PINOW = 5;

/** Ile prób z danym kluczem było w oknie czasu. Zwraca true, gdy za dużo */
export async function zaDuzoProb(db: Client, klucz: string, ile: number, okno: number, teraz = Date.now()) {
  const { rows } = await db.execute({ sql: 'SELECT COUNT(*) AS ile FROM proby WHERE klucz = ? AND czas > ?', args: [klucz, teraz - okno] });
  return Number(rows[0].ile) >= ile;
}
export async function zapiszProbe(db: Client, klucz: string, teraz = Date.now()) {
  await db.batch([{ sql: 'DELETE FROM proby WHERE czas < ?', args: [teraz - DZIEN] }, { sql: 'INSERT INTO proby VALUES (?, ?)', args: [klucz, teraz] }], 'write');
}

export const czystyLogin = (t: string) => t.trim().toLowerCase();

export async function dodajKonto(db: Client, k: { login: string; imie: string; rola: Rola; firmaId: number | null }, teraz = Date.now()) {
  const haslo = noweHaslo();
  await db.execute({ sql: 'INSERT INTO konta (firma_id, rola, login, imie, haslo, utworzono) VALUES (?, ?, ?, ?, ?, ?)', args: [k.firmaId, k.rola, czystyLogin(k.login), k.imie.trim(), await zahaszuj(haslo), teraz] });
  return haslo;
}
/** Nowe losowe hasło. Wylogowuje wszystkie urządzenia i kasuje PIN */
export async function zmienHasloNaNowe(db: Client, kontoId: number) {
  const haslo = noweHaslo();
  await db.batch([{ sql: 'UPDATE konta SET haslo = ?, pin = NULL WHERE id = ?', args: [await zahaszuj(haslo), kontoId] }, { sql: 'DELETE FROM sesje WHERE konto_id = ?', args: [kontoId] }], 'write');
  return haslo;
}
export async function wlaczKonto(db: Client, kontoId: number, aktywne: boolean) {
  await db.batch([{ sql: 'UPDATE konta SET aktywne = ? WHERE id = ?', args: [aktywne ? 1 : 0, kontoId] }, ...(aktywne ? [] : [{ sql: 'DELETE FROM sesje WHERE konto_id = ?', args: [kontoId] }])], 'write');
}

export async function zaloguj(db: Client, login: string, haslo: string, urzadzenie: string, ip: string, teraz = Date.now()): Promise<{ token: string } | { blad: string }> {
  const l = czystyLogin(login), kl = 'login:' + l, ki = 'ip:' + ip;
  if (await zaDuzoProb(db, kl, 10, 15 * MINUTA, teraz) || await zaDuzoProb(db, ki, 50, 15 * MINUTA, teraz)) return { blad: 'Za dużo prób. Spróbuj za 15 minut.' };
  const k = (await db.execute({ sql: 'SELECT id, haslo, aktywne FROM konta WHERE login = ?', args: [l] })).rows[0];
  if (!(await pasuje(haslo.trim(), k ? String(k.haslo) : null)) || !k?.aktywne) { await zapiszProbe(db, kl, teraz); await zapiszProbe(db, ki, teraz); return { blad: 'Zły login albo hasło.' }; }
  const token = losowyKod() + losowyKod();
  await db.batch([
    { sql: 'DELETE FROM sesje WHERE wygasa < ?', args: [teraz] },
    { sql: 'DELETE FROM proby WHERE klucz = ?', args: [kl] },
    { sql: 'INSERT INTO sesje (token, konto_id, urzadzenie, utworzono, aktywnosc, wygasa) VALUES (?, ?, ?, ?, ?, ?)', args: [skrot(token), Number(k.id), urzadzenie.slice(0, 60), teraz, teraz, teraz + WAZNOSC_SESJI] },
  ], 'write');
  return { token };
}

export type Sesja = { id: number; konto: Konto; zablokowana: boolean };
/** Zablokowana sesja po 8 godzinach przerwy czeka na PIN. Administrator loguje się wtedy od nowa hasłem */
export async function sprawdzSesje(db: Client, token: string | undefined, teraz = Date.now()): Promise<Sesja | null> {
  if (!token) return null;
  const r = (await db.execute({ sql: `SELECT s.id AS sid, s.aktywnosc, k.* FROM sesje s JOIN konta k ON k.id = s.konto_id LEFT JOIN firmy f ON f.id = k.firma_id
    WHERE s.token = ? AND s.wygasa > ? AND k.aktywne = 1`, args: [skrot(token), teraz] })).rows[0];
  if (!r) return null;
  const konto: Konto = { id: Number(r.id), firma_id: r.firma_id === null ? null : Number(r.firma_id), rola: r.rola as Rola, login: String(r.login), imie: String(r.imie), maPin: r.pin !== null };
  const przerwa = teraz - Number(r.aktywnosc);
  if (przerwa > BEZCZYNNOSC) { if (konto.rola === 'admin' || !konto.maPin) return null; return { id: Number(r.sid), konto, zablokowana: true }; }
  if (przerwa > 5 * MINUTA) await db.execute({ sql: 'UPDATE sesje SET aktywnosc = ? WHERE id = ?', args: [teraz, Number(r.sid)] });
  return { id: Number(r.sid), konto, zablokowana: false };
}

export const dobryPin = (p: string) => /^\d{4,6}$/.test(p) && !/^(\d)\1+$/.test(p) && !'0123456789'.includes(p);
export async function ustawPin(db: Client, kontoId: number, pin: string) { await db.execute({ sql: 'UPDATE konta SET pin = ? WHERE id = ?', args: [await zahaszuj(pin), kontoId] }); }

/** Po pięciu złych PIN-ach sesja znika i trzeba podać hasło */
export async function odblokuj(db: Client, sesjaId: number, pin: string, teraz = Date.now()): Promise<'ok' | 'zly' | 'wylogowana'> {
  // Próba jest liczona przed sprawdzeniem, żeby wiele zapytań naraz nie ominęło limitu
  const p = await db.execute({ sql: 'UPDATE sesje SET zle_piny = zle_piny + 1 WHERE id = ? AND zle_piny < ?', args: [sesjaId, MAX_ZLYCH_PINOW] });
  const r = p.rowsAffected ? (await db.execute({ sql: 'SELECT k.pin, s.zle_piny FROM sesje s JOIN konta k ON k.id = s.konto_id WHERE s.id = ?', args: [sesjaId] })).rows[0] : null;
  if (r && await pasuje(pin, r.pin === null ? null : String(r.pin))) { await db.execute({ sql: 'UPDATE sesje SET zle_piny = 0, aktywnosc = ? WHERE id = ?', args: [teraz, sesjaId] }); return 'ok'; }
  if (r && Number(r.zle_piny) < MAX_ZLYCH_PINOW) return 'zly';
  await db.execute({ sql: 'DELETE FROM sesje WHERE id = ?', args: [sesjaId] });
  return 'wylogowana';
}
