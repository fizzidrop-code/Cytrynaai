import { beforeEach, describe, expect, it } from 'vitest';
import { CZAS_NA_COFNIECIE, kartaPoKodzie, kartaPoOdzysku, usunKarte, zalozKarte, zmienKarte } from '../lib/karty';
import { DZIEN, poczatekDnia } from '../lib/czas';
import { sprawdzSpojnosc } from '../lib/spojnosc';
import type { Konto } from '../lib/typy';
import { swiat } from './pomoc';

let s: Awaited<ReturnType<typeof swiat>>, ola: Konto, marek: Konto, obcy: Konto, admin: Konto, szef: Konto, kod: string, odzysk: string, t: number;
beforeEach(async () => {
  s = await swiat();
  ola = (await s.osoba('ola', 'pracownik', s.A.id)).konto; marek = (await s.osoba('marek', 'pracownik', s.A.id)).konto;
  obcy = (await s.osoba('obcy', 'pracownik', s.B.id)).konto; admin = (await s.osoba('admin', 'admin', null)).konto; szef = (await s.osoba('szef', 'wlasciciel', s.A.id)).konto;
  ({ kod, odzysk } = await zalozKarte(s.db, s.A)); t = Date.parse('2027-01-15T12:00:00Z');
});
const stan = async () => (await kartaPoKodzie(s.db, kod))!;
/** Zwykłe kliknięcie: 5 sekund po poprzednim, na aktualnym stanie */
const klik = async (co: 'dodaj' | 'cofnij' | 'nagroda', kto: Konto | null = ola) => zmienKarte(s.db, kto, kod, co, (await stan()).wersja, t += 5000);
const historia = async () => (await s.db.execute('SELECT typ, konto_id, stan, cofnieta, czas, karta_id, numer FROM historia ORDER BY id')).rows;

describe('pieczątki', () => {
  it('dodaje po jednej i zapisuje, kto i kiedy', async () => {
    expect((await klik('dodaj')).ok).toBe(true); expect((await klik('dodaj', marek)).ok).toBe(true);
    expect((await stan()).pieczatki).toBe(2);
    expect((await historia()).map(h => [h.typ, h.konto_id, h.stan])).toEqual([['dodaj', ola.id, 1], ['dodaj', marek.id, 2]]);
  });
  it('to samo kliknięcie wysłane dwa razy dodaje jedną pieczątkę', async () => {
    const w = await Promise.all([1, 2, 3, 4].map(() => zmienKarte(s.db, ola, kod, 'dodaj', 0, t)));
    expect(w.filter(x => x.ok)).toHaveLength(1); expect((await stan()).pieczatki).toBe(1); expect(await historia()).toHaveLength(1);
  });
  it('szybkie drugie kliknięcie też nie dodaje, nawet gdy ekran zdążył się odświeżyć', async () => {
    await zmienKarte(s.db, ola, kod, 'dodaj', 0, t); expect((await zmienKarte(s.db, ola, kod, 'dodaj', 1, t + 400)).ok).toBe(false);
    expect((await stan()).pieczatki).toBe(1); expect((await zmienKarte(s.db, ola, kod, 'dodaj', 1, t + 2000)).ok).toBe(true);
  });
  it('pełna karta nie przyjmuje kolejnych', async () => {
    for (let i = 0; i < 3; i++) await klik('dodaj');
    expect((await klik('dodaj')).ok).toBe(false); expect((await stan()).pieczatki).toBe(3);
  });
  it('pilnuje dziennego limitu, a cofnięta pieczątka się nie liczy', async () => {
    await s.db.execute('UPDATE firmy SET limit_dzienny = 1');
    await klik('dodaj'); expect((await klik('dodaj')).ok).toBe(false);
    await klik('cofnij'); expect((await klik('dodaj')).ok).toBe(true);
    t += DZIEN; expect((await klik('dodaj')).ok).toBe(true);
  });
  it('wyłączona firma nie przyjmuje pieczątek ani nowych kart', async () => {
    await s.db.execute('UPDATE firmy SET aktywna = 0'); expect((await klik('dodaj')).ok).toBe(false);
    await expect(zalozKarte(s.db, { ...s.A, aktywna: 0 })).rejects.toThrow();
  });
});
describe('cofanie', () => {
  it('cofa ostatnią pieczątkę i zostawia ślad', async () => {
    await klik('dodaj'); await klik('dodaj'); expect((await klik('cofnij')).ok).toBe(true);
    expect((await stan()).pieczatki).toBe(1); expect((await historia()).map(h => [h.typ, h.cofnieta])).toEqual([['dodaj', 0], ['dodaj', 1], ['cofnij', 0]]);
  });
  it('nie cofa pustej karty, cudzej pieczątki ani po 10 minutach', async () => {
    expect((await klik('cofnij')).ok).toBe(false); await klik('dodaj'); expect((await klik('cofnij', marek)).ok).toBe(false);
    t += CZAS_NA_COFNIECIE; expect((await klik('cofnij')).ok).toBe(false); expect((await stan()).pieczatki).toBe(1);
  });
  it('właściciel cofa cudzą pieczątkę przez dobę, pracownik nie', async () => {
    await klik('dodaj'); t += CZAS_NA_COFNIECIE; expect((await klik('cofnij', marek)).ok).toBe(false); expect((await klik('cofnij', szef)).ok).toBe(true); expect((await stan()).pieczatki).toBe(0);
    await klik('dodaj'); t += DZIEN; expect((await klik('cofnij', szef)).ok).toBe(false);
  });
  it('tylko właściciel cofa nagrodę, a pieczątki i licznik nagród wracają', async () => {
    for (let i = 0; i < 3; i++) await klik('dodaj'); await klik('nagroda');
    expect((await klik('cofnij')).ok).toBe(false); const w = await klik('cofnij', szef);
    expect(w).toMatchObject({ ok: true, stan: { pieczatki: 3, nagrody: 0 } }); expect((await klik('nagroda')).ok).toBe(true); expect(await stan()).toMatchObject({ pieczatki: 0, nagrody: 1 });
  });
  it('pracownik po wydaniu nagrody nie ma czego cofać', async () => {
    for (let i = 0; i < 3; i++) await klik('dodaj'); await klik('nagroda'); expect((await klik('cofnij')).ok).toBe(false); expect((await stan()).pieczatki).toBe(0);
  });
});
describe('nagroda', () => {
  it('tylko przy pełnej karcie, potem licznik wraca do zera', async () => {
    await klik('dodaj'); await klik('dodaj'); expect((await klik('nagroda')).ok).toBe(false);
    await klik('dodaj'); expect((await klik('nagroda')).ok).toBe(true); expect(await stan()).toMatchObject({ pieczatki: 0, nagrody: 1 });
  });
  it('tej samej nagrody nie da się wydać dwa razy', async () => {
    for (let i = 0; i < 3; i++) await klik('dodaj'); const { wersja } = await stan();
    const w = await Promise.all([ola, marek, ola].map(k => zmienKarte(s.db, k, kod, 'nagroda', wersja, t += 1)));
    expect(w.filter(x => x.ok)).toHaveLength(1); expect((await stan()).nagrody).toBe(1);
  });
});
describe('zmiana zasad w trakcie zbierania', () => {
  it('rozpoczęta karta kończy na starych zasadach, następna ma nowe', async () => {
    await klik('dodaj'); await s.db.execute({ sql: 'UPDATE firmy SET prog = 5 WHERE id = ?', args: [s.A.id] });
    await klik('dodaj'); await klik('dodaj'); expect((await klik('nagroda')).ok).toBe(true); expect((await stan()).prog).toBe(5);
    for (let i = 0; i < 3; i++) await klik('dodaj'); expect((await klik('nagroda')).ok).toBe(false);
  });
  it('pełna karta nie traci nagrody po podniesieniu progu', async () => {
    for (let i = 0; i < 3; i++) await klik('dodaj'); await s.db.execute('UPDATE firmy SET prog = 12'); expect((await klik('nagroda')).ok).toBe(true);
  });
  it('historia pamięta próg z chwili czynności', async () => {
    await klik('dodaj'); await s.db.execute('UPDATE firmy SET prog = 12'); expect((await s.db.execute('SELECT prog FROM historia')).rows[0].prog).toBe(3);
  });
});
describe('zasady pilnowane przez samą bazę', () => {
  const baza = (sql: string) => s.db.execute(sql);
  it('odrzuca przeskok licznika, nagrodę z niepełnej karty i zmianę bez nowej wersji', async () => {
    await klik('dodaj');
    for (const x of ['pieczatki = 3, wersja = wersja + 1', 'pieczatki = 0, nagrody = 1, wersja = wersja + 1', 'pieczatki = 2']) await expect(baza('UPDATE karty SET ' + x)).rejects.toThrow('Niedozwolona');
    expect(await stan()).toMatchObject({ pieczatki: 1, nagrody: 0 });
  });
  it('nie zapisze dwóch wpisów dla tego samego stanu karty', async () => {
    await klik('dodaj'); await expect(baza('INSERT INTO historia (firma_id, karta_id, numer, konto_id, typ, stan, czas, wersja) SELECT firma_id, karta_id, numer, konto_id, typ, stan, czas, wersja FROM historia')).rejects.toThrow('UNIQUE');
  });
  it('nie pozwala poprawić ani skasować historii', async () => {
    await klik('dodaj'); await expect(baza('UPDATE historia SET stan = 9')).rejects.toThrow('Historii'); await expect(baza('DELETE FROM historia')).rejects.toThrow('Historii');
  });
  it('wyłączone w tej samej chwili konto nie doda pieczątki', async () => {
    await baza(`UPDATE konta SET aktywne = 0 WHERE login = 'ola'`); expect((await klik('dodaj')).ok).toBe(false); expect(await historia()).toHaveLength(0);
  });
});
describe('zgodność karty z historią', () => {
  it('po 400 losowych czynnościach, także wysłanych podwójnie, wszystko się zgadza', async () => {
    let los = 7; const r = (n: number) => (los = (los * 48271) % 2147483647) % n; const k2 = (await zalozKarte(s.db, s.A)).kod; let udane = 0;
    for (let i = 0; i < 400; i++) {
      const k = r(2) ? kod : k2, kto = [ola, marek, szef, obcy][r(4)], co = (['dodaj', 'dodaj', 'dodaj', 'nagroda', 'cofnij'] as const)[r(5)], w = (await kartaPoKodzie(s.db, k))!.wersja;
      if (i % 90 === 89) await s.db.execute({ sql: 'UPDATE firmy SET prog = ? WHERE id = ?', args: [3 + r(4), s.A.id] });
      t += 2000; const x = await Promise.all(Array.from({ length: 1 + r(3) }, () => zmienKarte(s.db, kto, k, co, w, t))); const ok = x.filter(y => y.ok).length; expect(ok).toBeLessThanOrEqual(1); udane += ok;
    }
    expect(udane).toBeGreaterThan(100); expect(await historia()).toHaveLength(udane); expect(await sprawdzSpojnosc(s.db)).toEqual({ kart: 2, niezgodne: [] });
  }, 30_000);
  it('wykrywa kartę, która nie zgadza się z historią', async () => {
    await klik('dodaj'); await s.db.execute('DROP TRIGGER karty_zasady'); await s.db.execute('UPDATE karty SET pieczatki = 3'); expect((await sprawdzSpojnosc(s.db)).niezgodne).toHaveLength(1);
  });
});
describe('uprawnienia', () => {
  it('bez logowania, z innej firmy i jako administrator nic się nie zmieni', async () => {
    for (const kto of [null, obcy, admin]) for (const co of ['dodaj', 'cofnij', 'nagroda'] as const) expect(await klik(co, kto)).toEqual({ ok: false, tekst: 'Nie masz dostępu do tej karty.', stan: null });
    expect((await stan()).pieczatki).toBe(0); expect(await historia()).toHaveLength(0);
  });
  it('cudza i nieistniejąca karta dają tę samą odpowiedź', async () => {
    expect(await zmienKarte(s.db, obcy, kod, 'dodaj', 0, t)).toEqual(await zmienKarte(s.db, obcy, 'nie-ma-takiej', 'dodaj', 0, t));
  });
});
describe('karta klienta', () => {
  it('kody są długie i różne', async () => {
    const k = await Promise.all(Array.from({ length: 50 }, () => zalozKarte(s.db, s.A))); expect(new Set(k.flatMap(x => [x.kod, x.odzysk])).size).toBe(100); expect(k[0].kod.length).toBe(22);
  });
  it('kod odzyskania działa też wpisany niedbale, a w bazie go nie widać', async () => {
    expect((await kartaPoOdzysku(s.db, ' ' + odzysk.toLowerCase().replaceAll('-', ' ')))!.kod).toBe(kod); expect(await kartaPoOdzysku(s.db, kod)).toBeNull();
    expect(JSON.stringify((await s.db.execute('SELECT * FROM karty')).rows)).not.toContain(odzysk);
  });
  it('usunięcie kasuje kartę, a statystyki zostają bez związku z nią', async () => {
    await klik('dodaj'); expect(await usunKarte(s.db, 'AAAA-AAAA-AAAA-AAAA')).toBe(false); expect(await usunKarte(s.db, odzysk)).toBe(true);
    expect(await kartaPoKodzie(s.db, kod)).toBeNull(); expect(await historia()).toMatchObject([{ typ: 'dodaj', karta_id: null, numer: null }]);
  });
});
it('dzień zaczyna się o północy w Polsce, zimą, latem i w dniu zmiany czasu', () => {
  for (const [a, b] of [['2027-01-15T12:00Z', '2027-01-14T23:00Z'], ['2027-07-01T21:59Z', '2027-06-30T22:00Z'], ['2027-03-28T20:00Z', '2027-03-27T23:00Z'], ['2027-10-31T22:30Z', '2027-10-30T22:00Z']]) expect(new Date(poczatekDnia(Date.parse(a))).toISOString()).toBe(new Date(b).toISOString());
});
