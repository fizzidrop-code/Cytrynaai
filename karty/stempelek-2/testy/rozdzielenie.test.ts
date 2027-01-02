import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
const plik = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
/** Przeglądarka dzieli ciasteczka między portami, więc wspólna nazwa wylogowywałaby z drugiej wersji */
it('ta wersja ma własny port, bazę i ciasteczka', () => {
  const serwer = plik('lib/serwer.ts'), akcje = plik('app/akcje.ts');
  expect(serwer).toContain("CIASTKO_SESJI = 's2_sesja'"); expect(serwer).toContain('`s2_karta_${firmaId}`');
  expect(serwer + akcje).not.toMatch(/['"`](sesja|karta_)/);
  expect(plik('skrypty/lokalnie.ts')).toContain("'3002'"); expect(plik('lib/baza.ts')).toContain('dane/stempelek-2.db'); expect(plik('.env.example')).toContain('dane/stempelek-2.db');
});
