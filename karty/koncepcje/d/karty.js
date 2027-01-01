// Karty i plakaty ze zdjęciami, tylko dla wersji D. Podmienia rysunki z wspolne/ekrany.js; wersje E i F zostają bez zmian.
// Zdjęcia są w domenie publicznej albo na licencji CC0 (lista w README.md). Ikony: Lucide, licencja ISC.
const ZDJECIA = '../wspolne/obrazy/';
const IKONA = {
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
/* Ikona o boku w, środek w punkcie 0 */
const ikona = (n, w, kolor, gr = 2) => `<g transform="scale(${r2(w / 24)}) translate(-12 -12)" fill="none" stroke="${kolor}" stroke-width="${gr}" stroke-linecap="round" stroke-linejoin="round">${IKONA[n]}</g>`;
const zdjecie = (n, h = 150) => `<image href="${ZDJECIA}${n}.webp" width="378" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
/* Pod pieczątkami zdjęcie przechodzi w gładki kolor karty, do = miejsce, w którym zaczyna być widać zdjęcie */
const przejscie = (id, kolor, od, doo, moc = 1) => `<linearGradient id="${id}" x1="${od / 378}" x2="${doo / 378}"><stop stop-color="${kolor}" stop-opacity="${moc}"/><stop offset="1" stop-color="${kolor}" stop-opacity="0"/></linearGradient><rect width="378" height="150" fill="url(#${id})"/>`;

/* Pieczątki w rzędach. Ostatnie puste miejsce pokazuje prezent */
const siatkaPieczatek = (n, max, { wRzedzie, x, y, dx, dy, r, pelna, pusta }) => Array.from({ length: max }, (_, k) =>
  `<g transform="translate(${x + (k % wRzedzie) * dx} ${y + Math.floor(k / wRzedzie) * dy})">${k < n ? pelna(r) : pusta(r, k === max - 1)}</g>`).join('');
/* Okrągłe pieczątki: pełna w kolorze firmy, pusta tylko z obrysem */
const okragle = (ik, kolor, naKolorze, puste, obrys) => ({
  pelna: r => `<circle r="${r}" fill="${kolor}"/>${ikona(ik, r * 1.08, naKolorze)}`,
  pusta: (r, koniec) => `<circle r="${r - .7}" fill="${puste}" stroke="${obrys}" stroke-width="1.4"/>${koniec ? ikona('prezent', r * .96, obrys) : ''}` });
const UKLAD = {
  kulka: { wRzedzie: 5, x: 35, y: 51, dx: 46, dy: 48, r: 20, ...okragle('kubek', '#7A3FC0', '#fff', 'rgb(255 255 255/.42)', '#9C78CF') },
  rolek: { wRzedzie: 4, x: 35, y: 51, dx: 47, dy: 48, r: 20,
    pelna: r => `<rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="9" fill="#E5484D"/>${ikona('rolka', r * 1.12, '#FFF6EC', 2.2)}`,
    pusta: (r, koniec) => `<rect x="${-r + .7}" y="${-r + .7}" width="${2 * r - 1.4}" height="${2 * r - 1.4}" rx="8.5" fill="rgb(20 22 31/.4)" stroke="#6E6F7B" stroke-width="1.4"/>${koniec ? ikona('prezent', r * .96, '#A9A7AB') : ''}` },
  spokoj: { wRzedzie: 3, x: 41, y: 46, dx: 60, dy: 58, r: 24, ...okragle('listek', '#527562', '#F6F9F4', 'rgb(255 255 255/.5)', '#8DA596') },
};
for (const id of Object.keys(UKLAD)) PASEK[id] = n => zdjecie('k_' + id) + siatkaPieczatek(n, FIRMY[id].max, UKLAD[id]);

/* Komplet: nagroda zamiast pieczątek */
const nagrodaNaPasku = (a, b, c, font, kolor) => `<g fill="${kolor}"><g ${font}><text x="18" y="56">${a}</text><text x="18" y="${font.includes('30') ? 90 : 84}">${b}</text></g><text x="18" y="122" font-family="Inter" font-size="14" font-weight="500">${c}</text></g>`;
KOMPLET.kulka = () => zdjecie('k_kulka_nagroda') + nagrodaNaPasku('Bubble tea', 'gratis', 'Pokaż kartę przy kasie', 'font-family="Fredoka" font-weight="600" font-size="30"', '#3A1D5C');
KOMPLET.rolek = () => zdjecie('k_rolek_nagroda') + nagrodaNaPasku('Zestaw', 'maki gratis', 'Pokaż kartę przy kasie', 'font-family="Dela Gothic One" font-size="20"', '#F5F1E8');
KOMPLET.spokoj = () => zdjecie('k_spokoj_nagroda') + nagrodaNaPasku('Masaż', '30 min', 'Pokaż w recepcji', 'font-family="Marcellus" font-size="30"', '#24382F');
ZNAK.spokoj = w => `<svg width="${w}" height="${w}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#527562"/><g transform="translate(16 16)">${ikona('listek', 18, '#F4F7F2', 2)}</g></svg>`;

/* Plakaty A5 do postawienia przy kasie, 740 x 1050. Każdy ma inny układ */
const naPlakacie = (id, styl) => `<div style="position:absolute;transform-origin:0 0;${styl};transform:scale(1.9)">${logo(id)}</div>`;
const kodNaPlakacie = (id, styl) => `<div class="q" style="position:absolute;${styl}">${kodQR('plakat', id)}</div>`;
/* Font Kulki nie ma liter ą, ę, ś, ć, ż, dlatego na plakacie są „kubki” */
PLAKAT.kulka = () => `<img src="${ZDJECIA}p_kulka.webp" alt="" style="position:absolute;inset:0;width:740px;height:1050px">${naPlakacie('kulka', 'left:52px;top:52px')}
  <h4 style="position:absolute;left:52px;top:166px;font:600 76px/1.02 Fredoka;letter-spacing:-1.500px;white-space:nowrap">Zbierz 10 kubków,<br>bubble tea gratis</h4>
  ${kodNaPlakacie('kulka', 'left:52px;bottom:180px;width:270px;padding:24px')}<p style="position:absolute;left:52px;bottom:52px;font-size:29px;line-height:1.3;font-weight:500">Zeskanuj aparatem<br>i&nbsp;dodaj kartę do telefonu</p>`;
PLAKAT.rolek = () => `<img src="${ZDJECIA}p_rolek.webp" alt="" style="position:absolute;inset:0;width:740px;height:1050px">
  <h4 style="position:absolute;left:52px;top:612px;font:400 50px/1.14 'Dela Gothic One';letter-spacing:-.800px;white-space:nowrap">Osiem pieczątek<br>i zestaw maki gratis</h4>
  ${kodNaPlakacie('rolek', 'left:52px;bottom:52px;width:244px;padding:20px')}<p style="position:absolute;left:332px;bottom:152px;font-size:29px;line-height:1.3;font-weight:500">Zeskanuj aparatem<br>i&nbsp;dodaj kartę do telefonu</p>${naPlakacie('rolek', 'left:332px;bottom:80px;transform-origin:0 100%')}`;
PLAKAT.spokoj = () => `${naPlakacie('spokoj', 'left:52px;top:48px')}<h4 style="position:absolute;left:52px;top:150px;font:400 64px/1.08 Marcellus;white-space:nowrap">Sześć pieczątek<br>i masaż w&nbsp;prezencie</h4>
  <img src="${ZDJECIA}p_spokoj.webp" alt="" style="position:absolute;left:0;bottom:0;width:740px;height:706px;object-fit:cover;object-position:50% 100%">
  <div class="q" style="position:absolute;right:52px;bottom:52px;width:276px;padding:24px 24px 20px;text-align:center;color:#24382F">${kodQR('plakat', 'spokoj')}<p style="font-size:22px;line-height:1.25;font-weight:500;margin-top:16px">Zeskanuj i dodaj<br>kartę do telefonu</p></div>`;

/* Strona po zeskanowaniu: przy ciemnej karcie tło jest jasne, w drugim kolorze firmy, żeby karta była dobrze widoczna */
{ const dodaj = EKRAN.dodaj; EKRAN.dodaj = (id, n, o) => { const f = FIRMY[id]; return id === 'rolek' ? dodaj(id, n, o).replace(`class="dd" style="${zmienne(f)}"`, `class="dd" style="--tlo:${f.tekst};--tekst:${f.tlo}"`) : dodaj(id, n, o); }; }
