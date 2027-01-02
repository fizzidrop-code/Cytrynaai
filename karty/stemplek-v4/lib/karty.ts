import type { Client } from '@libsql/client';
import { DZIEN, MINUTA, poczatekDnia } from './czas';
import { czystyKodOdzyskania, kodOdzyskania, losowyKod, numerKarty, skrot } from './losowe';
import type { Firma, Karta, Konto } from './typy';

export const CZAS_NA_COFNIECIE = 10 * MINUTA, CZAS_WLASCICIELA = DZIEN;
/** Dwa kliknięcia szybciej niż po tylu milisekundach to na pewno pomyłka */
export const ODSTEP = 1500;

const jeden = async <T>(db: Client, sql: string, args: (string | number | null)[]) => ((await db.execute({ sql, args })).rows[0] as unknown as T) ?? null;
export const firmaPoKodzie = (db: Client, kod: string) => jeden<Firma>(db, 'SELECT * FROM firmy WHERE kod = ?', [kod]);
export const firmaPoId = (db: Client, id: number) => jeden<Firma>(db, 'SELECT * FROM firmy WHERE id = ?', [id]);
const POLA = 'id, kod, numer, firma_id, pieczatki, nagrody, wersja, prog, utworzono, ostatnio';
export const kartaPoKodzie = (db: Client, kod: string) => jeden<Karta>(db, `SELECT ${POLA} FROM karty WHERE kod = ?`, [kod]);
export const kartaPoOdzysku = (db: Client, kod: string) => jeden<Karta>(db, `SELECT ${POLA} FROM karty WHERE odzysk = ?`, [skrot(czystyKodOdzyskania(kod))]);

export async function zalozKarte(db: Client, firma: Firma, teraz = Date.now()) {
  if (!firma.aktywna) throw new Error('Firma jest wyłączona');
  const kod = losowyKod(), odzysk = kodOdzyskania();
  await db.execute({ sql: 'INSERT INTO karty (kod, odzysk, numer, firma_id, utworzono, ostatnio, prog) VALUES (?, ?, ?, ?, ?, ?, (SELECT prog FROM firmy WHERE id = ?))', args: [kod, skrot(odzysk), numerKarty(), firma.id, teraz, teraz, firma.id] });
  return { kod, odzysk };
}

/** Usuwa kartę. W historii zostaje sama liczba pieczątek i nagród, bez związku z kartą */
export async function usunKarte(db: Client, odzysk: string) {
  const karta = await kartaPoOdzysku(db, odzysk);
  if (!karta) return false;
  await db.batch([
    { sql: 'UPDATE historia SET karta_id = NULL, numer = NULL WHERE karta_id = ?', args: [karta.id] },
    { sql: 'DELETE FROM karty WHERE id = ?', args: [karta.id] },
  ], 'write');
  return true;
}

/** Pieczątki dodaje tylko obsługa tej firmy. Administrator usługi też nie może */
export const jestObsluga = (k: Konto | null, firmaId: number): k is Konto => !!k && k.rola !== 'admin' && k.firma_id === firmaId;

type Wpis = { id: number; typ: 'dodaj' | 'nagroda'; konto_id: number; czas: number; prog: number };
async function ostatniWpis(db: Client, kartaId: number) {
  return jeden<Wpis>(db, `SELECT id, typ, konto_id, czas, prog FROM historia WHERE karta_id = ? AND typ != 'cofnij' AND cofnieta = 0 ORDER BY id DESC LIMIT 1`, [kartaId]);
}
/** Pracownik cofa tylko swoją ostatnią pieczątkę przez 10 minut. Właściciel przez dobę cofa ostatnią czynność każdej osoby, także nagrodę */
const daSieCofnac = (w: Wpis | null, konto: Konto, teraz: number): w is Wpis => !!w && (konto.rola === 'wlasciciel' ? teraz - w.czas <= CZAS_WLASCICIELA : w.typ === 'dodaj' && w.konto_id === konto.id && teraz - w.czas <= CZAS_NA_COFNIECIE);

export type Stan = { pieczatki: number; prog: number; nagrody: number; wersja: number; cofnij: 'dodaj' | 'nagroda' | null };
export async function stanDlaObslugi(db: Client, konto: Konto, karta: Karta, teraz = Date.now()): Promise<Stan> {
  const w = await ostatniWpis(db, karta.id);
  return { pieczatki: karta.pieczatki, prog: karta.prog, nagrody: karta.nagrody, wersja: karta.wersja, cofnij: daSieCofnac(w, konto, teraz) ? w.typ : null };
}

export type Akcja = 'dodaj' | 'cofnij' | 'nagroda';
export type Wynik = { ok: boolean; tekst: string; stan: Stan | null };

/**
 * Jedyne miejsce, w którym zmienia się liczba pieczątek.
 * `wersja` to numer stanu karty, który pracownik widział na ekranie. Każda zmiana podnosi go o 1, więc to samo kliknięcie wysłane dwa razy
 * (albo kliknięcia dwóch osób naraz) zmieni kartę tylko raz.
 */
export async function zmienKarte(db: Client, konto: Konto | null, kod: string, akcja: Akcja, wersja: number, teraz = Date.now()): Promise<Wynik> {
  const karta = await kartaPoKodzie(db, kod);
  // Ta sama odpowiedź dla nieistniejącej i cudzej karty: obcy pracownik nie dowie się nawet, że taka karta jest
  if (!karta || !jestObsluga(konto, karta.firma_id)) return { ok: false, tekst: 'Nie masz dostępu do tej karty.', stan: null };
  const firma = (await firmaPoId(db, karta.firma_id))!;
  const koniec = async (ok: boolean, tekst: string): Promise<Wynik> => ({ ok, tekst, stan: await stanDlaObslugi(db, konto, (await kartaPoKodzie(db, kod))!, teraz) });

  if (!firma.aktywna) return koniec(false, 'Karty tej firmy są wyłączone.');
  if (karta.wersja !== wersja) return koniec(false, 'Stan karty właśnie się zmienił. Sprawdź liczbę pieczątek.');
  const wpis = await ostatniWpis(db, karta.id);
  let nowe = karta.pieczatki, nagrody = karta.nagrody, cofany: number | null = null, prog: number | null = karta.prog;

  if (akcja === 'dodaj') {
    if (karta.pieczatki >= karta.prog) return koniec(false, 'Karta jest pełna. Najpierw wydaj nagrodę.');
    if (wpis?.typ === 'dodaj' && teraz - wpis.czas < ODSTEP) return koniec(false, 'Ta pieczątka jest już dodana.');
    if (firma.limit_dzienny > 0) {
      const { ile } = (await jeden<{ ile: number }>(db, `SELECT COUNT(*) AS ile FROM historia WHERE karta_id = ? AND typ = 'dodaj' AND cofnieta = 0 AND czas >= ?`, [karta.id, poczatekDnia(teraz)]))!;
      if (ile >= firma.limit_dzienny) return koniec(false, `Dzienny limit tej karty to ${firma.limit_dzienny}. Następna pieczątka jutro.`);
    }
    nowe++;
  } else if (akcja === 'cofnij') {
    if (!daSieCofnac(wpis, konto, teraz)) return koniec(false, konto.rola === 'wlasciciel' ? 'Nie ma czego cofnąć. Ostatnią czynność można cofnąć w ciągu doby.' : 'Możesz cofnąć tylko swoją ostatnią pieczątkę, do 10 minut. Resztę cofa właściciel.');
    cofany = wpis.id;
    if (wpis.typ === 'nagroda') {
      // Karta wraca dokładnie do stanu sprzed wydania nagrody
      nowe = (await jeden<{ stan: number }>(db, 'SELECT stan FROM historia WHERE karta_id = ? AND id < ? ORDER BY id DESC LIMIT 1', [karta.id, wpis.id]))!.stan; nagrody--; prog = wpis.prog;
    } else nowe--;
  } else if (akcja === 'nagroda') {
    if (karta.pieczatki < karta.prog) return koniec(false, `Karta nie jest pełna. Brakuje: ${karta.prog - karta.pieczatki}.`);
    nowe = 0; nagrody++;
  } else return koniec(false, 'Nieznana czynność.');

  // Rozpoczęta karta zachowuje swój próg. Nowa liczba pieczątek z ustawień firmy obowiązuje od pustej karty
  if (nowe === 0) prog = null;
  // Wszystko albo nic: wpis w historii powstaje tylko wtedy, gdy karta naprawdę się zmieniła
  const [zmiana] = await db.batch([
    { sql: `UPDATE karty SET pieczatki = ?, nagrody = ?, ostatnio = ?, prog = COALESCE(?, (SELECT prog FROM firmy WHERE id = karty.firma_id)), wersja = wersja + 1
      WHERE id = ? AND wersja = ? AND EXISTS (SELECT 1 FROM konta WHERE id = ? AND aktywne = 1)`, args: [nowe, nagrody, akcja === 'cofnij' ? karta.ostatnio : teraz, prog, karta.id, wersja, konto.id] },
    { sql: 'INSERT INTO historia (firma_id, karta_id, numer, konto_id, typ, stan, czas, prog, wersja, cofa) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1', args: [firma.id, karta.id, karta.numer, konto.id, akcja, nowe, teraz, karta.prog, wersja, cofany] },
    { sql: 'UPDATE historia SET cofnieta = 1 WHERE id = ? AND changes() = 1', args: [cofany] },
  ], 'write');
  if (!zmiana.rowsAffected) return koniec(false, 'Stan karty właśnie się zmienił. Sprawdź liczbę pieczątek.');
  return koniec(true, akcja === 'dodaj' ? (nowe >= karta.prog ? 'Pieczątka dodana. To już komplet.' : 'Pieczątka dodana.') : akcja === 'cofnij' ? (wpis?.typ === 'nagroda' ? 'Nagroda cofnięta. Pieczątki wróciły.' : 'Pieczątka cofnięta.') : 'Nagroda wydana. Karta zaczyna się od nowa.');
}
