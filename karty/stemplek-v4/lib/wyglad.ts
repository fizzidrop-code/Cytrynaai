export const KOLOR = /^#[0-9a-f]{6}$/i;
const jasnosc = (k: string) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(k.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const jasny = (k: string) => jasnosc(k) > 0.32;
export const kontrast = (a: string, b: string) => { const [x, y] = [jasnosc(a), jasnosc(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** 1 pieczątka, 3 pieczątki, 10 pieczątek */
export const odmiana = (n: number, [a, b, c]: [string, string, string]) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;
export const pieczatek = (n: number) => odmiana(n, ['pieczątka', 'pieczątki', 'pieczątek']);
/** Nagroda w środku zdania: „darmowa kawa” */
export const mala = (t: string) => (/^\p{Lu}{2}/u.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
