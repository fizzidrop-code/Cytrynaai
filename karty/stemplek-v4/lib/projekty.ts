import type { Wyglad } from './typy';

/**
 * Projekty kart. Każdy ma własny układ, pismo i sposób pokazywania pieczątek (components/Karta.tsx).
 * `k` to średnia szerokość litery względem wielkości pisma, potrzebna do dopasowania długich nazw.
 * `foto` oznacza, że zdjęcie na karcie można podmienić na własne.
 */
export type Projekt = { nazwa: string; branza: string; pomysl: string; tlo: string; tekst: string; znak: string; pismo: string; waga: number; k: number; foto: boolean; plakat: string };
export const PROJEKTY = {
  kawa: { nazwa: 'Filiżanki', branza: 'Kawiarnia', pomysl: 'Każda pieczątka to filiżanka latte.', tlo: '#2A1A12', tekst: '#F5E6D0', znak: '#D39A5C', pismo: 'Young Serif', waga: 400, k: .56, foto: false, plakat: 'latte' },
  kubek: { nazwa: 'Kubek', branza: 'Bubble tea', pomysl: 'Kubek napełnia się z każdym zakupem.', tlo: '#FFC2D1', tekst: '#4A1027', znak: '#D6336C', pismo: 'Baloo 2', waga: 800, k: .67, foto: false, plakat: 'kubek' },
  sushi: { nazwa: 'Deska', branza: 'Sushi', pomysl: 'Na desce przybywa prawdziwych rolek.', tlo: '#EEF0EA', tekst: '#15171C', znak: '#E4481F', pismo: 'Dela Gothic One', waga: 400, k: .7, foto: false, plakat: 'maki' },
  pizza: { nazwa: 'Cała pizza', branza: 'Pizzeria', pomysl: 'Pieczątki składają się w całą pizzę.', tlo: '#C4261D', tekst: '#FFF1DC', znak: '#FFC845', pismo: 'Alfa Slab One', waga: 400, k: .66, foto: false, plakat: 'pizza' },
  barber: { nazwa: 'Cięcia', branza: 'Barber', pomysl: 'Każda wizyta to jedno cięcie.', tlo: '#14233B', tekst: '#F0E9DA', znak: '#E23B2E', pismo: 'Big Shoulders', waga: 800, k: .44, foto: true, plakat: 'barber' },
  cienie: { nazwa: 'Paleta', branza: 'Salon kosmetyczny', pomysl: 'Paleta wypełnia się kolejnymi cieniami.', tlo: '#F2D8D3', tekst: '#4B1426', znak: '#A8324F', pismo: 'Bodoni Moda', waga: 500, k: .5, foto: false, plakat: 'cienie' },
  kregi: { nazwa: 'Kręgi', branza: 'Masaże', pomysl: 'Kręgi rozchodzą się z każdą wizytą.', tlo: '#2B463B', tekst: '#EDF2E6', znak: '#BCD3A8', pismo: 'Marcellus', waga: 400, k: .53, foto: true, plakat: 'masaz' },
} satisfies Record<string, Projekt>;
export type IdProjektu = keyof typeof PROJEKTY;
export const projekt = (id: string): Projekt => PROJEKTY[id as IdProjektu] ?? PROJEKTY.kawa;

const firma = (id: IdProjektu, nazwa: string, nagroda: string, prog: number): Wyglad & { branza: string } => { const p = PROJEKTY[id]; return { nazwa, nagroda, prog, projekt: id, branza: p.branza, tlo: p.tlo, tekst: p.tekst, znak: p.znak, logo: null, zdjecie: null }; };
/** Wymyślone firmy: pokazuje je strona główna i baza do prób */
export const POKAZ = [firma('kawa', 'Ziarno', 'Darmowa kawa', 10), firma('pizza', 'Ósemka', 'Darmowa pizza', 8), firma('kubek', 'Kulka', 'Darmowa bubble tea', 10), firma('sushi', 'Osiem Rolek', 'Darmowy zestaw maki', 8),
  firma('barber', 'Brzytwa', 'Darmowe strzyżenie', 10), firma('cienie', 'Puder', 'Darmowy makijaż', 10), firma('kregi', 'Spokój', 'Darmowy masaż 30 min', 6)];

/** Granice kawałków pizzy na zdjęciu, w stopniach od godziny dwunastej */
export const CIECIA = [2, 51, 92, 146, 190, 236.5, 282, 323];
export const wycinek = (i: number, n: number, cx: number, cy: number, r: number) => {
  const k = n === 8 ? [...CIECIA, 362] : Array.from({ length: n + 1 }, (_, j) => 2 + 360 * j / n), pkt = (a: number) => { const t = (a - 90) * Math.PI / 180; return `${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`; };
  return `M${cx} ${cy}L${pkt(k[i])}A${r} ${r} 0 ${k[i + 1] - k[i] > 180 ? 1 : 0} 1 ${pkt(k[i + 1])}Z`;
};
/** Rozkład sztuk w rzędach, na przykład 10 to 3, 4 i 3 */
export const rzedy = (n: number): number[] => (({ 3: [3], 4: [2, 2], 5: [3, 2], 6: [3, 3], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3], 10: [3, 4, 3], 11: [4, 3, 4], 12: [4, 4, 4] }) as Record<number, number[]>)[n] ?? [n];
/** Łamie napis na najwyżej `max` linii i dobiera wielkość pisma */
export function zmiesc(t: string, s: number, szer: number, k: number, max = 1): { linie: string[]; s: number } {
  for (let r = s; ; r *= .95) {
    const linie: string[] = [], ok = (x: string) => x.length * r * k <= szer;
    for (const w of t.split(' ')) { const o = linie.at(-1); if (o !== undefined && ok(`${o} ${w}`)) linie[linie.length - 1] = `${o} ${w}`; else linie.push(w); }
    if ((linie.length <= max && linie.every(ok)) || r < 9) return { linie: linie.slice(0, max), s: r };
  }
}
