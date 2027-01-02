import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMAT = [
  `CREATE TABLE IF NOT EXISTS pliki (id TEXT PRIMARY KEY, typ TEXT NOT NULL, dane BLOB NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS firmy (
    id INTEGER PRIMARY KEY, kod TEXT NOT NULL UNIQUE, nazwa TEXT NOT NULL, branza TEXT NOT NULL, nagroda TEXT NOT NULL,
    prog INTEGER NOT NULL CHECK (prog BETWEEN 3 AND 12), limit_dzienny INTEGER NOT NULL DEFAULT 5,
    tlo TEXT NOT NULL, tekst TEXT NOT NULL, znak TEXT NOT NULL, ikona TEXT NOT NULL, czcionka TEXT NOT NULL,
    logo TEXT REFERENCES pliki(id), zdjecie TEXT REFERENCES pliki(id), zdjecie_cale INTEGER NOT NULL DEFAULT 0,
    aktywna INTEGER NOT NULL DEFAULT 1, utworzono INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS konta (
    id INTEGER PRIMARY KEY, firma_id INTEGER REFERENCES firmy(id), rola TEXT NOT NULL CHECK (rola IN ('admin','wlasciciel','pracownik')),
    login TEXT NOT NULL UNIQUE, imie TEXT NOT NULL, haslo TEXT NOT NULL, pin TEXT, aktywne INTEGER NOT NULL DEFAULT 1, utworzono INTEGER NOT NULL,
    CHECK ((rola = 'admin') = (firma_id IS NULL)))`,
  `CREATE TABLE IF NOT EXISTS sesje (
    id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, konto_id INTEGER NOT NULL REFERENCES konta(id), urzadzenie TEXT NOT NULL,
    utworzono INTEGER NOT NULL, aktywnosc INTEGER NOT NULL, wygasa INTEGER NOT NULL, zle_piny INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS karty (
    id INTEGER PRIMARY KEY, kod TEXT NOT NULL UNIQUE, odzysk TEXT NOT NULL UNIQUE, numer TEXT NOT NULL, firma_id INTEGER NOT NULL REFERENCES firmy(id),
    pieczatki INTEGER NOT NULL DEFAULT 0 CHECK (pieczatki >= 0), nagrody INTEGER NOT NULL DEFAULT 0, wersja INTEGER NOT NULL DEFAULT 0,
    utworzono INTEGER NOT NULL, ostatnio INTEGER NOT NULL, prog INTEGER)`,
  `CREATE INDEX IF NOT EXISTS karty_firma ON karty (firma_id, ostatnio)`,
  // Po usunięciu karty przez klienta historia zostaje bez powiązania z kartą (karta_id i numer = NULL)
  `CREATE TABLE IF NOT EXISTS historia (
    id INTEGER PRIMARY KEY, firma_id INTEGER NOT NULL REFERENCES firmy(id), karta_id INTEGER REFERENCES karty(id), numer TEXT, konto_id INTEGER NOT NULL REFERENCES konta(id),
    typ TEXT NOT NULL CHECK (typ IN ('dodaj','cofnij','nagroda')), stan INTEGER NOT NULL, cofnieta INTEGER NOT NULL DEFAULT 0, czas INTEGER NOT NULL,
    prog INTEGER, wersja INTEGER, cofa INTEGER)`,
  `CREATE INDEX IF NOT EXISTS historia_firma ON historia (firma_id, czas)`,
  `CREATE INDEX IF NOT EXISTS historia_karta ON historia (karta_id, id)`,
  `CREATE TABLE IF NOT EXISTS zapytania (id INTEGER PRIMARY KEY, firma TEXT NOT NULL, imie TEXT NOT NULL, kontakt TEXT NOT NULL, wiadomosc TEXT NOT NULL, czas INTEGER NOT NULL, zalatwione INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS proby (klucz TEXT NOT NULL, czas INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS proby_klucz ON proby (klucz, czas)`,
];

/** Kolumny dodane po pierwszej wersji. Starsza baza dostaje je bez ruszania istniejących danych */
const NOWE_KOLUMNY: [string, string][] = [['karty', 'prog'], ['historia', 'prog'], ['historia', 'wersja'], ['historia', 'cofa']];
/** Ostatnia linia obrony: te zasady działają także wtedy, gdy ktoś pominie kod aplikacji */
const STRAZ = [
  // Jeden stan karty może dostać tylko jeden wpis, więc to samo kliknięcie nie zapisze się dwa razy
  `CREATE UNIQUE INDEX IF NOT EXISTS historia_raz ON historia (karta_id, wersja)`,
  `CREATE TRIGGER IF NOT EXISTS karty_zasady BEFORE UPDATE OF pieczatki, nagrody, wersja ON karty WHEN NEW.wersja != OLD.wersja + 1 OR NOT (
      (NEW.nagrody = OLD.nagrody AND NEW.pieczatki = OLD.pieczatki + 1 AND NEW.pieczatki <= NEW.prog)
      OR (NEW.nagrody = OLD.nagrody AND NEW.pieczatki = OLD.pieczatki - 1)
      OR (NEW.nagrody = OLD.nagrody + 1 AND NEW.pieczatki = 0 AND OLD.pieczatki >= OLD.prog)
      OR (NEW.nagrody = OLD.nagrody - 1 AND OLD.pieczatki = 0 AND NEW.pieczatki >= NEW.prog))
    BEGIN SELECT RAISE(ABORT, 'Niedozwolona zmiana karty'); END`,
  `CREATE TRIGGER IF NOT EXISTS historia_stala BEFORE UPDATE ON historia WHEN NEW.typ != OLD.typ OR NEW.stan != OLD.stan OR NEW.czas != OLD.czas OR NEW.konto_id != OLD.konto_id
      OR NEW.firma_id != OLD.firma_id OR NEW.cofnieta < OLD.cofnieta OR (NEW.karta_id IS NOT NULL AND NEW.karta_id IS NOT OLD.karta_id)
    BEGIN SELECT RAISE(ABORT, 'Historii nie można zmieniać'); END`,
  `CREATE TRIGGER IF NOT EXISTS historia_zostaje BEFORE DELETE ON historia BEGIN SELECT RAISE(ABORT, 'Historii nie można usuwać'); END`,
];

async function uzupelnij(db: Client, url: string) {
  const ma = async (t: string, k: string) => (await db.execute({ sql: 'SELECT 1 FROM pragma_table_info(?) WHERE name = ?', args: [t, k] })).rows.length > 0;
  const brak: [string, string][] = []; for (const [t, k] of NOWE_KOLUMNY) if (!(await ma(t, k))) brak.push([t, k]);
  if (brak.length) {
    // Najpierw kopia całej bazy obok oryginału. Gdy kopia się nie uda, niczego nie zmieniamy
    if (url.startsWith('file:')) { const kopia = `${url.slice(5)}.kopia-${Date.now()}.db`; await db.execute({ sql: 'VACUUM INTO ?', args: [kopia] }); console.log(`Aktualizuję bazę. Kopia sprzed zmiany: ${kopia}`); }
    await db.batch(brak.map(([t, k]) => `ALTER TABLE ${t} ADD COLUMN ${k} INTEGER`), 'write');
  }
  await db.batch([
    'UPDATE karty SET prog = (SELECT prog FROM firmy WHERE id = karty.firma_id) WHERE prog IS NULL',
    'UPDATE historia SET prog = (SELECT prog FROM firmy WHERE id = historia.firma_id) WHERE prog IS NULL',
    ...STRAZ,
  ], 'write');
}

export async function otworzBaze(url: string, token?: string): Promise<Client> {
  if (url.startsWith('file:')) mkdirSync(dirname(url.slice(5)), { recursive: true });
  const db = createClient({ url, authToken: token || undefined });
  if (url.startsWith('file:')) await db.execute('PRAGMA journal_mode = WAL');
  await db.batch(SCHEMAT, 'write');
  await uzupelnij(db, url);
  return db;
}

const g = globalThis as unknown as { bazaStempelka2?: Promise<Client> };
/** Jedno połączenie na cały serwer */
export function baza(): Promise<Client> {
  return (g.bazaStempelka2 ??= otworzBaze(process.env.BAZA_URL || 'file:dane/stempelek-2.db', process.env.BAZA_TOKEN).catch(e => { g.bazaStempelka2 = undefined; throw e; }));
}
