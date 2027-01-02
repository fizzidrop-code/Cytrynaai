import { exec } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { otworzBaze } from '../lib/baza';
import { kartaPoKodzie, zmienKarte } from '../lib/karty';

it('dwa osobne programy naraz nie dodają dwóch pieczątek', async () => {
  const d = mkdtempSync(join(tmpdir(), 'stempelek-')), url = 'file:' + join(d, 's.db'), db = await otworzBaze(url);
  await db.batch([`INSERT INTO firmy (id, kod, nazwa, branza, nagroda, prog, limit_dzienny, tlo, tekst, znak, projekt, utworzono) VALUES (1, 'f', 'A', 'b', 'n', 4, 0, '#fff', '#000', '#000', 'kawa', 0)`,
    `INSERT INTO konta (id, firma_id, rola, login, imie, haslo, utworzono) VALUES (1, 1, 'pracownik', 'ola', 'Ola', 'x', 0)`, `INSERT INTO karty (id, kod, odzysk, numer, firma_id, utworzono, ostatnio, prog) VALUES (1, 'kod', 'o', 'ABC234', 1, 0, 0, 4)`], 'write');
  const kod = `import('./lib/baza.ts').then(async b => { const { zmienKarte } = await import('./lib/karty.ts'); const db = await b.otworzBaze(process.argv[1]); await db.execute('PRAGMA busy_timeout = 5000'); const w = await Promise.all([1, 2, 3].map(() => zmienKarte(db, { id: 1, firma_id: 1, rola: 'pracownik' }, 'kod', 'dodaj', 0).catch(() => ({ ok: false })))); console.log('UDANE=' + w.filter(x => x.ok).length); })`;
  const w = await Promise.all([1, 2, 3].map(() => new Promise<string>(ok => { exec(`npx tsx -e "${kod.replaceAll('"', '\\"')}" "${url}"`, (_, o) => ok(o)); })));
  const ile = w.map(x => Number(x.match(/UDANE=(\d)/)?.[1])); expect(ile.every(Number.isInteger)).toBe(true); expect(ile.reduce((a, b) => a + b)).toBe(1);
  expect((await kartaPoKodzie(db, 'kod'))!.pieczatki).toBe(1);
}, 30_000);
