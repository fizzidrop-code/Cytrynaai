import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { otworzBaze } from '../lib/baza';
import { firmaPoId } from '../lib/karty';
import { dodajKonto, sprawdzSesje, zaloguj } from '../lib/konta';
import { losowyKod } from '../lib/losowe';

export async function swiat() {
  const db = await otworzBaze('file:' + join(mkdtempSync(join(tmpdir(), 'stempelek-')), 't.db'));
  const firma = async (nazwa: string, prog = 3, limit = 0) => {
    const r = await db.execute({ sql: `INSERT INTO firmy (kod, nazwa, branza, nagroda, prog, limit_dzienny, tlo, tekst, znak, ikona, czcionka, utworzono) VALUES (?, ?, 'test', 'nagroda', ?, ?, '#fff', '#000', '#000', 'kawa', 'host', 0)`, args: [losowyKod(), nazwa, prog, limit] });
    return (await firmaPoId(db, Number(r.lastInsertRowid)))!;
  };
  const A = await firma('A'), B = await firma('B');
  const osoba = async (login: string, rola: 'admin' | 'wlasciciel' | 'pracownik', firmaId: number | null) => {
    const haslo = await dodajKonto(db, { login, imie: login, rola, firmaId });
    const z = await zaloguj(db, login, haslo, 'test', '1'); if (!('token' in z)) throw new Error(z.blad);
    return { haslo, token: z.token, konto: (await sprawdzSesje(db, z.token))!.konto };
  };
  return { db, A, B, firma, osoba };
}
