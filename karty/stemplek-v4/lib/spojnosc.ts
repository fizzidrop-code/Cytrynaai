import type { Client } from '@libsql/client';

export type Niezgodnosc = { numer: string; firma_id: number; karta: string; historia: string };
/**
 * Porównuje każdą kartę z jej historią. Licznik na karcie i historia zapisują się jednym poleceniem, więc wynik powinien być pusty.
 * Tylko czyta, niczego nie poprawia.
 */
export async function sprawdzSpojnosc(db: Client): Promise<{ kart: number; niezgodne: Niezgodnosc[] }> {
  const { rows } = await db.execute(`SELECT k.numer, k.firma_id, k.pieczatki, k.nagrody,
      (SELECT COUNT(*) FROM historia h WHERE h.karta_id = k.id AND h.typ = 'nagroda' AND h.cofnieta = 0) AS h_nagrody,
      (SELECT COUNT(*) FROM historia h WHERE h.karta_id = k.id AND h.typ = 'dodaj' AND h.cofnieta = 0
        AND h.id > COALESCE((SELECT MAX(id) FROM historia n WHERE n.karta_id = k.id AND n.typ = 'nagroda' AND n.cofnieta = 0), 0)) AS h_pieczatki,
      COALESCE((SELECT stan FROM historia h WHERE h.karta_id = k.id ORDER BY id DESC LIMIT 1), 0) AS h_stan FROM karty k`);
  return { kart: rows.length, niezgodne: rows.filter(r => r.pieczatki !== r.h_pieczatki || r.pieczatki !== r.h_stan || r.nagrody !== r.h_nagrody).map(r => ({
    numer: String(r.numer), firma_id: Number(r.firma_id), karta: `pieczątki ${r.pieczatki}, nagrody ${r.nagrody}`, historia: `pieczątki ${r.h_pieczatki}, nagrody ${r.h_nagrody}, ostatni wpis ${r.h_stan}` })) };
}
