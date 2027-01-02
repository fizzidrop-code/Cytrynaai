export const MINUTA = 60_000, GODZINA = 60 * MINUTA, DZIEN = 24 * GODZINA;
const STREFA = 'Europe/Warsaw';
const klucz = new Intl.DateTimeFormat('sv-SE', { timeZone: STREFA, dateStyle: 'short' });
const godzina = new Intl.DateTimeFormat('pl-PL', { timeZone: STREFA, hour: '2-digit', minute: '2-digit' });
const data = new Intl.DateTimeFormat('pl-PL', { timeZone: STREFA, day: 'numeric', month: 'short', year: 'numeric' });
const tydzien = new Intl.DateTimeFormat('pl-PL', { timeZone: 'UTC', weekday: 'short' });

/** Data w Polsce, na przykład 2027-01-31 */
export const dzien = (t: number) => klucz.format(t);
/** Początek dnia w Polsce. Działa też w dniu zmiany czasu */
export function poczatekDnia(t: number) {
  const d = dzien(t);
  let od = t - 26 * GODZINA, doo = t;
  while (doo - od > 1) { const s = Math.floor((od + doo) / 2); if (dzien(s) < d) od = s; else doo = s; }
  return doo;
}
export const dataDnia = (t: number) => data.format(t);
export function kiedy(t: number, teraz = Date.now()) {
  if (dzien(t) === dzien(teraz)) return `dziś, ${godzina.format(t)}`;
  if (dzien(t) === dzien(poczatekDnia(teraz) - 1)) return `wczoraj, ${godzina.format(t)}`;
  return data.format(t);
}
export const oGodzinie = (t: number) => godzina.format(t);
/** Nagłówek dnia: dziś, wczoraj albo data */
export const nazwaDnia = (t: number, teraz = Date.now()) => (dzien(t) === dzien(teraz) ? 'Dziś' : dzien(t) === dzien(poczatekDnia(teraz) - 1) ? 'Wczoraj' : data.format(t));
/** Ostatnie dni od najstarszego do dzisiaj */
export function ostatnieDni(ile: number, teraz = Date.now()) {
  const dzis = new Date(dzien(teraz) + 'T12:00:00Z').getTime();
  return Array.from({ length: ile }, (_, k) => { const t = dzis - (ile - 1 - k) * DZIEN; return { dzien: new Date(t).toISOString().slice(0, 10), nazwa: k === ile - 1 ? 'dziś' : tydzien.format(t).replace('.', '') }; });
}
