import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

/** Identyfikator do kodów QR i ciasteczek: 128 bitów losowości */
export const losowyKod = () => randomBytes(16).toString('base64url');
export const skrot = (t: string) => createHash('sha256').update(t).digest('hex');

// Bez znaków, które łatwo pomylić: 0 i O, 1 i I oraz L
const ZNAKI = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const znaki = (n: number) => Array.from({ length: n }, () => ZNAKI[randomInt(ZNAKI.length)]).join('');
export const numerKarty = () => znaki(6);
export const kodOdzyskania = () => [1, 2, 3, 4].map(() => znaki(4)).join('-');
/** Klient może przepisać kod małymi literami, ze spacjami albo bez kresek */
export const czystyKodOdzyskania = (t: string) => (t.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{1,4}/g) ?? []).join('-');
export const noweHaslo = () => [1, 2, 3].map(() => znaki(4)).join('-');

const licz = (t: string, sol: Buffer) => new Promise<Buffer>((ok, zle) => scrypt(t.normalize('NFKC'), sol, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? zle(e) : ok(k))));
export async function zahaszuj(t: string) { const sol = randomBytes(16); return `${sol.toString('hex')}:${(await licz(t, sol)).toString('hex')}`; }
export async function pasuje(t: string, zapis: string | null) {
  // Przy nieznanym loginie liczymy tak samo długo, żeby czas odpowiedzi nie zdradzał, które loginy istnieją
  const [sol, hash] = (zapis ?? `${'00'.repeat(16)}:${'00'.repeat(64)}`).split(':');
  return timingSafeEqual(await licz(t, Buffer.from(sol, 'hex')), Buffer.from(hash, 'hex')) && zapis !== null;
}
