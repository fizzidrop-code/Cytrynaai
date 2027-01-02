export const CZCIONKI: Record<string, { nazwa: string; css: string; px: number }> = {
  host: { nazwa: 'Prosta', css: "600 1em/1 'Host Grotesk', sans-serif", px: 23 },
  fredoka: { nazwa: 'Okrągła (bez ą, ę, ś)', css: '600 1em/1 Fredoka, sans-serif', px: 25 },
  dela: { nazwa: 'Mocna', css: "400 1em/1 'Dela Gothic One', sans-serif", px: 17.5 },
  marcellus: { nazwa: 'Elegancka', css: '400 1em/1 Marcellus, serif', px: 25 },
};
export const KOLOR = /^#[0-9a-f]{6}$/i;
const jasnosc = (k: string) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(k.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const jasny = (k: string) => jasnosc(k) > 0.32;
export const kontrast = (a: string, b: string) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** 1 pieczątka, 3 pieczątki, 10 pieczątek */
export const odmiana = (n: number, [a, b, c]: [string, string, string]) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
export const pieczatek = (n: number) => odmiana(n, ['pieczątka', 'pieczątki', 'pieczątek']);
/** Układ pieczątek na pasku 378 x 150: najwyżej dwa rzędy po 6 */
export function miejsca(n: number) {
  const w = n <= 3 ? n : Math.ceil(n / 2), rzedy = Math.ceil(n / w);
  const [r, dx, dy] = w <= 3 ? [24, 60, 58] : w === 4 ? [20, 47, 48] : w === 5 ? [20, 46, 48] : [18, 41, 46];
  const x = 15 + r, y = 75 - ((rzedy - 1) * dy) / 2;
  return Array.from({ length: n }, (_, k) => ({ x: x + (k % w) * dx, y: y + Math.floor(k / w) * dy, r }));
}
/** Nagroda w środku zdania: „darmowa kawa” */
export const mala = (t: string) => (/^\p{Lu}{2}/u.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
