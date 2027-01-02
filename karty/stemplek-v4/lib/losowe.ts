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

const P = 5;
const licz = (t: string, sol: Buffer, p: number) => new Promise<Buffer>((ok, zle) => scrypt(t.normalize('NFKC'), sol, 64, { N: 16384, r: 8, p }, (e, k) => (e ? zle(e) : ok(k))));
export async function zahaszuj(t: string) { const sol = randomBytes(16); return `${sol.toString('hex')}:${(await licz(t, sol, P)).toString('hex')}:${P}`; }
export async function pasuje(t: string, zapis: string | null) {
  // Przy nieznanym loginie liczymy tak samo długo, żeby czas odpowiedzi nie zdradzał, które loginy istnieją
  // Trzecia część to siła haszowania. Starsze zapisy jej nie mają i dalej działają
  const [sol, hash, p] = (zapis ?? `${'00'.repeat(16)}:${'00'.repeat(64)}:${P}`).split(':');
  return timingSafeEqual(await licz(t, Buffer.from(sol, 'hex'), Number(p ?? 1)), Buffer.from(hash, 'hex')) && zapis !== null;
}
