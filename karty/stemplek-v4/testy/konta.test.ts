import { randomBytes, scryptSync } from 'node:crypto';
import { beforeEach, expect, it } from 'vitest';
import { BEZCZYNNOSC, WAZNOSC_SESJI, dobryPin, odblokuj, sprawdzSesje, ustawPin, wlaczKonto, zaloguj, zmienHasloNaNowe } from '../lib/konta';
import { pasuje, zahaszuj } from '../lib/losowe';
import { swiat } from './pomoc';

let s: Awaited<ReturnType<typeof swiat>>, ola: Awaited<ReturnType<typeof s.osoba>>;
beforeEach(async () => { s = await swiat(); ola = await s.osoba('ola', 'pracownik', s.A.id); });

it('w bazie nie ma hasła, PIN-u ani tokenu w jawnej postaci', async () => {
  await ustawPin(s.db, ola.konto.id, '7391');
  const t = JSON.stringify([(await s.db.execute('SELECT haslo, pin FROM konta')).rows, (await s.db.execute('SELECT token FROM sesje')).rows]);
  for (const x of [ola.haslo, ola.token, '"7391"']) expect(t).not.toContain(x);
});
it('złe hasło i nieznany login dają ten sam komunikat, a po 10 próbach jest przerwa', async () => {
  const a = await zaloguj(s.db, 'ola', 'zle', 't', '2'); expect(a).toEqual(await zaloguj(s.db, 'nikt', 'zle', 't', '2'));
  for (let i = 0; i < 9; i++) await zaloguj(s.db, 'ola', 'zle', 't', '3');
  expect(await zaloguj(s.db, 'ola', ola.haslo, 't', '4')).toEqual({ blad: 'Za dużo prób. Spróbuj za 15 minut.' });
  expect(await zaloguj(s.db, 'ola', ola.haslo, 't', '4', Date.now() + 16 * 60_000)).toHaveProperty('token');
}, 20_000);
it('trzydzieści haseł wysłanych naraz nie omija limitu prób', async () => {
  const w = await Promise.all(Array.from({ length: 30 }, () => zaloguj(s.db, 'ola', 'zle', 't', '9'))); expect(w.filter(x => 'blad' in x && x.blad.startsWith('Zły'))).toHaveLength(10);
}, 20_000);
it('hasła zapisane starszym, słabszym sposobem dalej działają', async () => {
  const sol = randomBytes(16), h = scryptSync('Stare-Haslo', sol, 64, { N: 16384, r: 8, p: 1 }).toString('hex'), z = `${sol.toString('hex')}:${h}`;
  expect(await pasuje('Stare-Haslo', z)).toBe(true); expect(await pasuje('inne', z)).toBe(false); expect((await zahaszuj('x')).endsWith(':5')).toBe(true);
});
it('logowanie trzyma się 30 dni, po 8 godzinach przerwy wystarczy PIN', async () => {
  await ustawPin(s.db, ola.konto.id, '7391'); const t = Date.now() + BEZCZYNNOSC + 1000;
  const z = (await sprawdzSesje(s.db, ola.token, t))!; expect(z.zablokowana).toBe(true);
  expect(await odblokuj(s.db, z.id, '0000', t)).toBe('zly'); expect(await odblokuj(s.db, z.id, '7391', t)).toBe('ok');
  expect((await sprawdzSesje(s.db, ola.token, t + 1000))!.zablokowana).toBe(false); expect(await sprawdzSesje(s.db, ola.token, Date.now() + WAZNOSC_SESJI + 1000)).toBeNull();
});
it('pięć złych PIN-ów wylogowuje, także wysłanych naraz', async () => {
  await ustawPin(s.db, ola.konto.id, '7391'); const { id } = (await sprawdzSesje(s.db, ola.token))!;
  await Promise.all(Array.from({ length: 6 }, () => odblokuj(s.db, id, '0000'))); expect(await odblokuj(s.db, id, '7391')).toBe('wylogowana'); expect(await sprawdzSesje(s.db, ola.token)).toBeNull();
});
it('wyłączone konto i nowe hasło od razu wylogowują', async () => {
  await wlaczKonto(s.db, ola.konto.id, false); expect(await sprawdzSesje(s.db, ola.token)).toBeNull(); expect(await zaloguj(s.db, 'ola', ola.haslo, 't', '5')).toHaveProperty('blad');
  await wlaczKonto(s.db, ola.konto.id, true); const nowe = await zmienHasloNaNowe(s.db, ola.konto.id);
  expect(await zaloguj(s.db, 'ola', ola.haslo, 't', '5')).toHaveProperty('blad'); expect(await zaloguj(s.db, 'OLA ', nowe, 't', '5')).toHaveProperty('token');
});
it('zbyt proste PIN-y odpadają', () => { expect(['1111', '1234', '12', 'abcd', '1234567'].some(dobryPin)).toBe(false); expect(dobryPin('7391')).toBe(true); });
