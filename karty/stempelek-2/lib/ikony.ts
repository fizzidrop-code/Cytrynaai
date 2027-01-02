/** Ikony pieczątek: Lucide, licencja ISC */
export const IKONY = {
  kubek: '<path d="m6 8 1.75 12.280a2 2 0 0 0 2 1.720h4.540a2 2 0 0 0 2-1.720L18 8M5 8h14M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0M12 8l1-6h2"/>',
  rolka: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/>',
  listek: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.100A7 7 0 0 0 11 20M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
  prezent: '<path d="M12 7v14M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  kawa: '<path d="M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  pizza: '<path d="m12 14-1 1M13.75 18.250l-1.25 1.420M17.775 5.654a15.68 15.68 0 0 0-12.121 12.120M18.8 9.300a1 1 0 0 0 2.1 7.7"/><path d="M21.964 20.732a1 1 0 0 1-1.232 1.232l-18-5a1 1 0 0 1-.695-1.232A19.68 19.68 0 0 1 15.732 2.037a1 1 0 0 1 1.232.695z"/>',
  babeczka: '<path d="M12 22v-9M14 4h1a3 3 0 0 1 3 3l-.004.125A4 4 0 0 1 21 11v2M15.5 22l1.5-9M21 13a1 1 0 0 1 .919 1.394l-2.74 6.394A2 2 0 0 1 17.34 22H6.659a2 2 0 0 1-1.838-1.212l-2.74-6.394A1 1 0 0 1 3 13zM3 13v-2a4 4 0 0 1 3.003-3.875L6 7a3 3 0 0 1 3-3h1M8.5 22 7 13"/><circle cx="12" cy="4" r="2"/>',
  kwiat: '<path d="M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1M12 10v12M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5"/><circle cx="12" cy="8" r="2"/>',
  nozyczki: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
};
export type Ikona = keyof typeof IKONY;
export const NAZWY_IKON: Partial<Record<Ikona, string>> = { kubek: 'Kubek ze słomką', kawa: 'Filiżanka', rolka: 'Rolka sushi', listek: 'Listek', pizza: 'Pizza', babeczka: 'Babeczka', kwiat: 'Kwiat', nozyczki: 'Nożyczki' };
