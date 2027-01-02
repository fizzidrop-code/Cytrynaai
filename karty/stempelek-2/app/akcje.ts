'use server';
import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import sharp from 'sharp';
import { baza } from '@/lib/baza';
import { GODZINA } from '@/lib/czas';
import { IKONY, NAZWY_IKON } from '@/lib/ikony';
import { firmaPoId, firmaPoKodzie, kartaPoOdzysku, usunKarte, zalozKarte, zmienKarte, type Akcja, type Wynik } from '@/lib/karty';
import { czystyLogin, dobryPin, dodajKonto, odblokuj, ustawPin, wlaczKonto, zajmijProbe, zaloguj, zmienHasloNaNowe } from '@/lib/konta';
import { czystyKodOdzyskania, losowyKod } from '@/lib/losowe';
import { MAX_OBRAZ, MIN_BOK } from '@/lib/obrazy';
import { bezpiecznaSciezka, ciastko, ciastkoKarty, CIASTKO_SESJI, ip, ROK, sesja, wymagajAdmina, wymagajKonta, wymagajPanelu } from '@/lib/serwer';
import { CZCIONKI, KOLOR } from '@/lib/wyglad';

const tekst = (f: FormData, n: string, max = 80) => { const v = f.get(n); return typeof v === 'string' ? v.trim().slice(0, max) : ''; };
export type Odp = { blad?: string; ok?: string; login?: string; haslo?: string } | null;

// --- logowanie
const nazwaUrzadzenia = (ua: string) => /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Telefon z Androidem' : /Windows/.test(ua) ? 'Komputer z Windows' : /Mac OS/.test(ua) ? 'Mac' : 'Inne urządzenie';
export async function logowanie(_: Odp, f: FormData): Promise<Odp> {
  const w = await zaloguj(await baza(), tekst(f, 'login'), tekst(f, 'haslo', 200), nazwaUrzadzenia((await headers()).get('user-agent') ?? ''), await ip());
  if ('blad' in w) return w;
  (await cookies()).set(CIASTKO_SESJI, w.token, ciastko(30 * 24 * 3600));
  redirect(bezpiecznaSciezka(f.get('dalej')) || '/panel');
}
export async function wyloguj() {
  const s = await sesja(); if (s) await (await baza()).execute({ sql: 'DELETE FROM sesje WHERE id = ?', args: [s.id] });
  (await cookies()).delete(CIASTKO_SESJI); redirect('/logowanie');
}
export async function podajPin(_: Odp, f: FormData): Promise<Odp> {
  const s = await sesja(); if (!s) redirect('/logowanie');
  const pin = tekst(f, 'pin'), db = await baza();
  if (!s.konto.maPin) { if (!dobryPin(pin)) return { blad: 'Wpisz od 4 do 6 cyfr, ale nie 1111 ani 1234.' }; await ustawPin(db, s.konto.id, pin); }
  else if (s.zablokowana) { const w = await odblokuj(db, s.id, pin); if (w === 'zly') return { blad: 'Zły PIN. Po pięciu błędach trzeba podać hasło.' }; if (w === 'wylogowana') redirect('/logowanie'); }
  redirect(bezpiecznaSciezka(f.get('dalej')) || '/panel');
}

// --- karta klienta
export async function nowaKarta(kod: string) {
  const db = await baza(), firma = await firmaPoKodzie(db, kod); if (!firma || !firma.aktywna) notFound();
  const c = await cookies(), moja = c.get(ciastkoKarty(firma.id))?.value, stara = moja ? await kartaPoOdzysku(db, moja) : null;
  if (stara) redirect(`/k/${stara.kod}`);
  const klucz = 'karta:' + (await ip()); if (!(await zajmijProbe(db, klucz, 300, GODZINA))) throw new Error('Za dużo nowych kart');
  const k = await zalozKarte(db, firma);
  c.set(ciastkoKarty(firma.id), k.odzysk, ciastko(ROK)); redirect(`/k/${k.kod}`);
}
export async function odzyskaj(_: Odp, f: FormData): Promise<Odp> {
  const db = await baza(), klucz = 'odzysk:' + (await ip()), kod = czystyKodOdzyskania(tekst(f, 'kod'));
  if (!(await zajmijProbe(db, klucz, 30, GODZINA))) return { blad: 'Za dużo prób. Spróbuj za godzinę.' };
  const k = await kartaPoOdzysku(db, kod); if (!k) return { blad: 'Nie ma karty z takim kodem. Sprawdź, czy wszystkie znaki się zgadzają.' };
  (await cookies()).set(ciastkoKarty(k.firma_id), kod, ciastko(ROK)); redirect(`/k/${k.kod}`);
}
export async function usunMojaKarte(firmaId: number) {
  const c = await cookies(), moja = c.get(ciastkoKarty(Number(firmaId)))?.value;
  if (moja) await usunKarte(await baza(), moja);
  c.delete(ciastkoKarty(Number(firmaId))); redirect('/usunieta');
}

// --- obsługa
export async function zmien(kod: string, akcja: Akcja, wersja: number): Promise<Wynik> {
  const s = await sesja();
  if (!s || s.zablokowana || !s.konto.maPin) return { ok: false, tekst: 'Logowanie wygasło. Odśwież stronę i zaloguj się jeszcze raz.', stan: null };
  if (typeof kod !== 'string' || !['dodaj', 'cofnij', 'nagroda'].includes(akcja) || !Number.isInteger(wersja)) return { ok: false, tekst: 'Nieznana czynność.', stan: null };
  return zmienKarte(await baza(), s.konto, kod, akcja, wersja);
}
export async function otworzKarte(_: Odp, f: FormData): Promise<Odp> {
  await wymagajKonta('/obsluga'); const kod = tekst(f, 'kod', 300).match(/(?:^|\/k\/)([\w-]{22})$/)?.[1];
  if (!kod) return { blad: 'To nie jest kod karty klienta.' }; redirect(`/k/${kod}`);
}

// --- panel
const OBRAZY: [string, (b: Uint8Array) => boolean][] = [
  ['image/png', b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47], ['image/jpeg', b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/webp', b => String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP']];
/** Typ pliku poznajemy po zawartości, nie po nazwie */
async function zapiszObraz(f: FormData, pole: string): Promise<string | null | { blad: string }> {
  const p = f.get(pole); if (!(p instanceof File) || !p.size) return null;
  if (p.size > MAX_OBRAZ) return { blad: 'Obraz może mieć najwyżej 4 MB.' };
  const b = new Uint8Array(await p.arrayBuffer()), typ = OBRAZY.find(([, t]) => t(b))?.[0]; if (!typ) return { blad: 'Obraz musi być plikiem PNG, JPG albo WebP.' };
  // Uszkodzony albo ogromny plik popsułby kartę i plakat, więc otwieramy go naprawdę
  const m = await sharp(b, { limitInputPixels: 50_000_000 }).stats().then(() => sharp(b).metadata()).catch(() => null);
  if (!m) return { blad: 'Tego obrazu nie da się otworzyć. Zapisz go jeszcze raz jako PNG albo JPG.' };
  if (Math.min(m.width, m.height) < MIN_BOK) return { blad: `Obraz jest za mały. Krótszy bok musi mieć co najmniej ${MIN_BOK} punktów.` };
  const id = losowyKod(); await (await baza()).execute({ sql: 'INSERT INTO pliki VALUES (?, ?, ?)', args: [id, typ, b] }); return id;
}
export async function zapiszFirme(id: number | null, _: Odp, f: FormData): Promise<Odp> {
  await wymagajAdmina('/panel'); const db = await baza(), stara = id ? await firmaPoId(db, id) : null; if (id && !stara) notFound();
  const nazwa = tekst(f, 'nazwa', 40), branza = tekst(f, 'branza', 40), nagroda = tekst(f, 'nagroda', 40), liczba = (n: string) => (/^\d{1,2}$/.test(tekst(f, n)) ? Number(tekst(f, n)) : NaN), prog = liczba('prog'), limit = liczba('limit_dzienny');
  const [tlo, kt, znak] = ['tlo', 'tekst', 'znak'].map(n => tekst(f, n)), ikona = tekst(f, 'ikona'), czcionka = tekst(f, 'czcionka');
  if (!nazwa || !branza || !nagroda) return { blad: 'Wpisz nazwę, branżę i nagrodę.' };
  if (!Number.isInteger(prog) || prog < 3 || prog > 12) return { blad: 'Liczba pieczątek musi być od 3 do 12.' };
  if (!Number.isInteger(limit) || limit < 0 || limit > 50) return { blad: 'Dzienny limit musi być od 0 do 50.' };
  if (![tlo, kt, znak].every(k => KOLOR.test(k)) || !(ikona in NAZWY_IKON && ikona in IKONY) || !(czcionka in CZCIONKI)) return { blad: 'Sprawdź kolory, pieczątkę i krój liter.' };
  const logo = await zapiszObraz(f, 'logo'), zdjecie = await zapiszObraz(f, 'zdjecie');
  if (logo && typeof logo === 'object') return logo; if (zdjecie && typeof zdjecie === 'object') return zdjecie;
  const w = [nazwa, branza, nagroda, prog, limit, tlo, kt, znak, ikona, czcionka, logo ?? (f.get('bez_logo') ? null : stara?.logo ?? null), zdjecie ?? (f.get('bez_zdjecia') ? null : stara?.zdjecie ?? null), zdjecie || f.get('bez_zdjecia') ? 0 : stara?.zdjecie_cale ?? 0];
  if (stara) {
    const zbedne = [stara.logo, stara.zdjecie].filter(p => p && p !== w[10] && p !== w[11]) as string[];
    await db.batch([{ sql: `UPDATE firmy SET nazwa=?, branza=?, nagroda=?, prog=?, limit_dzienny=?, tlo=?, tekst=?, znak=?, ikona=?, czcionka=?, logo=?, zdjecie=?, zdjecie_cale=?, aktywna=? WHERE id=?`, args: [...w, f.get('aktywna') ? 1 : 0, stara.id] },
      // Puste karty od razu dostają nową liczbę pieczątek, rozpoczęte kończą na starych zasadach
      { sql: 'UPDATE karty SET prog = ? WHERE firma_id = ? AND pieczatki = 0', args: [prog, stara.id] },
      ...zbedne.map(p => ({ sql: 'DELETE FROM pliki WHERE id = ? AND NOT EXISTS (SELECT 1 FROM firmy WHERE logo = ? OR zdjecie = ?)', args: [p, p, p] }))], 'write');
    revalidatePath(`/panel/${stara.id}`, 'layout'); return { ok: 'Zapisane. Klienci widzą nowy wygląd od razu.' };
  }
  const r = await db.execute({ sql: `INSERT INTO firmy (nazwa, branza, nagroda, prog, limit_dzienny, tlo, tekst, znak, ikona, czcionka, logo, zdjecie, zdjecie_cale, kod, utworzono) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, args: [...w, losowyKod(), Date.now()] });
  redirect(`/panel/${r.lastInsertRowid}/karta`);
}
export async function noweKonto(firmaId: number, _: Odp, f: FormData): Promise<Odp> {
  await wymagajAdmina('/panel'); const db = await baza(); if (!(await firmaPoId(db, firmaId))) notFound();
  const imie = tekst(f, 'imie', 40), login = czystyLogin(tekst(f, 'login', 60)), rola = f.get('rola') === 'wlasciciel' ? 'wlasciciel' : 'pracownik';
  if (!imie || !/^[a-z0-9._@+-]{3,60}$/.test(login)) return { blad: 'Wpisz imię i login: od 3 znaków, bez spacji i polskich liter.' };
  if ((await db.execute({ sql: 'SELECT 1 FROM konta WHERE login = ?', args: [login] })).rows.length) return { blad: 'Ten login jest już zajęty.' };
  const haslo = await dodajKonto(db, { login, imie, rola, firmaId }); revalidatePath(`/panel/${firmaId}/obsluga`); return { login, haslo };
}
async function kontoFirmy(firmaId: number, kontoId: number) {
  const { konto } = await wymagajPanelu(String(firmaId), '/obsluga'), db = await baza();
  const k = (await db.execute({ sql: 'SELECT rola, login FROM konta WHERE id = ? AND firma_id = ?', args: [kontoId, firmaId] })).rows[0];
  if (!k || (konto.rola !== 'admin' && k.rola !== 'pracownik')) notFound(); return { db, konto, login: String(k.login) };
}
export async function przelaczKonto(firmaId: number, kontoId: number, aktywne: boolean) { const { db } = await kontoFirmy(firmaId, kontoId); await wlaczKonto(db, kontoId, aktywne === true); revalidatePath(`/panel/${firmaId}/obsluga`); }
export async function odlaczUrzadzenie(firmaId: number, kontoId: number, sesjaId: number) { const { db } = await kontoFirmy(firmaId, kontoId); await db.execute({ sql: 'DELETE FROM sesje WHERE id = ? AND konto_id = ?', args: [sesjaId, kontoId] }); revalidatePath(`/panel/${firmaId}/obsluga`); }
export async function noweHasloKonta(firmaId: number, kontoId: number): Promise<Odp> {
  const { db, konto, login } = await kontoFirmy(firmaId, kontoId); if (konto.rola !== 'admin') notFound();
  const haslo = await zmienHasloNaNowe(db, kontoId); revalidatePath(`/panel/${firmaId}/obsluga`); return { login, haslo };
}
export async function zalatwZapytanie(id: number, zalatwione: boolean) { await wymagajAdmina('/panel/zapytania'); await (await baza()).execute({ sql: 'UPDATE zapytania SET zalatwione = ? WHERE id = ?', args: [zalatwione ? 1 : 0, id] }); revalidatePath('/panel/zapytania'); }
export async function usunZapytanie(id: number) { await wymagajAdmina('/panel/zapytania'); await (await baza()).execute({ sql: 'DELETE FROM zapytania WHERE id = ?', args: [id] }); revalidatePath('/panel/zapytania'); }
