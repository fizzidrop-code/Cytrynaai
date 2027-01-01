import { createClient } from '@libsql/client';
import { exec } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { otworzBaze } from '../lib/baza';
import { kartaPoKodzie, zmienKarte } from '../lib/karty';
import { sprawdzSpojnosc } from '../lib/spojnosc';

it('baza z pierwszej wersji przechodzi aktualizację bez utraty danych, z kopią obok', async () => {
  const d = mkdtempSync(join(tmpdir(), 'stempelek-')), url = 'file:' + join(d, 's.db'), st = createClient({ url });
  // Tabele dokładnie takie jak w pierwszej wersji aplikacji
  for (const q of [
    `CREATE TABLE firmy (id INTEGER PRIMARY KEY, kod TEXT NOT NULL UNIQUE, nazwa TEXT NOT NULL, branza TEXT NOT NULL, nagroda TEXT NOT NULL, prog INTEGER NOT NULL, limit_dzienny INTEGER NOT NULL DEFAULT 5, tlo TEXT NOT NULL, tekst TEXT NOT NULL, znak TEXT NOT NULL, ikona TEXT NOT NULL, czcionka TEXT NOT NULL, logo TEXT, zdjecie TEXT, zdjecie_cale INTEGER NOT NULL DEFAULT 0, aktywna INTEGER NOT NULL DEFAULT 1, utworzono INTEGER NOT NULL)`,
    `CREATE TABLE konta (id INTEGER PRIMARY KEY, firma_id INTEGER, rola TEXT NOT NULL, login TEXT NOT NULL UNIQUE, imie TEXT NOT NULL, haslo TEXT NOT NULL, pin TEXT, aktywne INTEGER NOT NULL DEFAULT 1, utworzono INTEGER NOT NULL)`,
    `CREATE TABLE karty (id INTEGER PRIMARY KEY, kod TEXT NOT NULL UNIQUE, odzysk TEXT NOT NULL UNIQUE, numer TEXT NOT NULL, firma_id INTEGER NOT NULL, pieczatki INTEGER NOT NULL DEFAULT 0, nagrody INTEGER NOT NULL DEFAULT 0, wersja INTEGER NOT NULL DEFAULT 0, utworzono INTEGER NOT NULL, ostatnio INTEGER NOT NULL)`,
    `CREATE TABLE historia (id INTEGER PRIMARY KEY, firma_id INTEGER NOT NULL, karta_id INTEGER, numer TEXT, konto_id INTEGER NOT NULL, typ TEXT NOT NULL, stan INTEGER NOT NULL, cofnieta INTEGER NOT NULL DEFAULT 0, czas INTEGER NOT NULL)`,
    `INSERT INTO firmy VALUES (1, 'f', 'A', 'b', 'n', 4, 0, '#fff', '#000', '#000', 'kawa', 'host', NULL, NULL, 0, 1, 0)`, `INSERT INTO konta VALUES (1, 1, 'pracownik', 'ola', 'Ola', 'x', 'y', 1, 0)`,
    `INSERT INTO karty VALUES (1, 'kod', 'o', 'ABC234', 1, 2, 0, 4, 0, 30)`, `INSERT INTO historia VALUES (1, 1, 1, 'ABC234', 1, 'dodaj', 1, 0, 10), (2, 1, 1, 'ABC234', 1, 'dodaj', 2, 1, 20), (3, 1, 1, 'ABC234', 1, 'cofnij', 1, 0, 25), (4, 1, 1, 'ABC234', 1, 'dodaj', 2, 0, 30)`,
  ]) await st.execute(q);
  const przed = (await st.execute('SELECT id, karta_id, numer, typ, stan, cofnieta, czas FROM historia')).rows.map(r => ({ ...r })); st.close();
  const db = await otworzBaze(url); await otworzBaze(url);
  expect((await db.execute('SELECT id, karta_id, numer, typ, stan, cofnieta, czas FROM historia')).rows.map(r => ({ ...r }))).toEqual(przed);
  expect(await kartaPoKodzie(db, 'kod')).toMatchObject({ pieczatki: 2, prog: 4, wersja: 4 }); expect((await sprawdzSpojnosc(db)).niezgodne).toEqual([]);
  expect((await zmienKarte(db, { id: 1, firma_id: 1, rola: 'pracownik', login: 'ola', imie: 'Ola', maPin: true }, 'kod', 'dodaj', 4)).ok).toBe(true); expect((await sprawdzSpojnosc(db)).niezgodne).toEqual([]);
  const kopie = readdirSync(d).filter(p => p.includes('kopia')); expect(kopie).toHaveLength(1);
  expect((await createClient({ url: 'file:' + join(d, kopie[0]) }).execute('SELECT COUNT(*) AS n FROM historia')).rows[0].n).toBe(4);
});
it('dwa osobne programy naraz nie dodają dwóch pieczątek', async () => {
  const d = mkdtempSync(join(tmpdir(), 'stempelek-')), url = 'file:' + join(d, 's.db'), db = await otworzBaze(url);
  await db.batch([`INSERT INTO firmy (id, kod, nazwa, branza, nagroda, prog, limit_dzienny, tlo, tekst, znak, ikona, czcionka, utworzono) VALUES (1, 'f', 'A', 'b', 'n', 4, 0, '#fff', '#000', '#000', 'kawa', 'host', 0)`,
    `INSERT INTO konta (id, firma_id, rola, login, imie, haslo, utworzono) VALUES (1, 1, 'pracownik', 'ola', 'Ola', 'x', 0)`, `INSERT INTO karty (id, kod, odzysk, numer, firma_id, utworzono, ostatnio, prog) VALUES (1, 'kod', 'o', 'ABC234', 1, 0, 0, 4)`], 'write');
  const kod = `import('./lib/baza.ts').then(async b => { const { zmienKarte } = await import('./lib/karty.ts'); const db = await b.otworzBaze(process.argv[1]); await db.execute('PRAGMA busy_timeout = 5000'); const w = await Promise.all([1, 2, 3].map(() => zmienKarte(db, { id: 1, firma_id: 1, rola: 'pracownik' }, 'kod', 'dodaj', 0).catch(() => ({ ok: false })))); console.log('UDANE=' + w.filter(x => x.ok).length); })`;
  const w = await Promise.all([1, 2, 3].map(() => new Promise<string>(ok => { exec(`npx tsx -e "${kod.replaceAll('"', '\\"')}" "${url}"`, (_, o) => ok(o)); })));
  const ile = w.map(x => Number(x.match(/UDANE=(\d)/)?.[1])); expect(ile.every(Number.isInteger)).toBe(true); expect(ile.reduce((a, b) => a + b)).toBe(1);
  expect((await kartaPoKodzie(db, 'kod'))!.pieczatki).toBe(1);
}, 30_000);
