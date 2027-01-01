// Panel właściciela: działający podgląd na przykładowych danych. Nic nie jest zapisywane.
// Ten sam kod rysuje wersję na komputer i wersję na telefon (data-panel="telefon").
{
/* Ikony: Lucide, licencja ISC */
const IKONY = {
  klienci: '<path d="M14 22v-1a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v1"/><path d="M22 16v-1a3 3 0 0 0-3-3h-4"/><circle cx="16" cy="5" r="3"/><circle cx="8" cy="11" r="3"/>',
  historia: '<path d="M3 12a9 9 0 1 0 9-9 9.750 9.750 0 0 0-6.740 2.740L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  obsluga: '<path d="M13 19a4 4 0 0 0-8 0"/><path d="M16 10h2"/><path d="M16 14h2"/><circle cx="9" cy="12" r="3"/><rect x="2" y="5" width="20" height="14" rx="2"/>',
  liczby: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  szukaj: '<path d="m21 21-4.340-4.340"/><circle cx="11" cy="11" r="8"/>',
  nagroda: '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.500 7a1 1 0 0 1 0-5A4.800 8 0 0 1 12 7a4.800 8 0 0 1 4.500-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  dawno: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  nowi: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
  plus: '<path d="M14 13V8.500C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.500V13"/><path d="M20 15.500a2.500 2.500 0 0 0-2.500-2.500h-11A2.500 2.500 0 0 0 4 15.500V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z"/><path d="M5 22h14"/>',
  cofnij: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.500a5.500 5.500 0 0 1 5.500 5.500 5.500 5.500 0 0 1-5.500 5.500H11"/>',
  lewo: '<path d="m15 18-6-6 6-6"/>', prawo: '<path d="m9 18 6-6-6-6"/>',
};
const ik = (n, w = 18) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.750" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKONY[n]}</svg>`;
const MAX = 10;
const ile = (n, a, b, c) => `${n}\u00a0${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;

/* Operacje z dziś i z wczoraj. Z nich wynika, kto był ostatnio i ile ma pieczątek */
const OPER = [
  ['dziś', '12:40', 'plus', 'Ania K.', 'Ola', 7], ['dziś', '12:31', 'cofnij', 'Tomek W.', 'Marek', 3], ['dziś', '12:30', 'plus', 'Tomek W.', 'Marek', 4], ['dziś', '12:26', 'plus', 'Tomek W.', 'Marek', 3],
  ['dziś', '11:58', 'nagroda', 'Zuzanna M.', 'Ola', 0], ['dziś', '11:42', 'plus', 'Kuba L.', 'Marek', 10], ['dziś', '11:20', 'plus', 'Natalia S.', 'Ola', 5], ['dziś', '11:04', 'plus', 'Piotr Z.', 'Ola', 1], ['dziś', '10:47', 'plus', 'Maja B.', 'Marek', 9],
  ['wczoraj', '19:12', 'plus', 'Bartek G.', 'Iga', 6], ['wczoraj', '18:40', 'plus', 'Hania C.', 'Iga', 8], ['wczoraj', '17:55', 'nagroda', 'Filip D.', 'Iga', 0], ['wczoraj', '17:21', 'plus', 'Ewa R.', 'Ola', 2], ['wczoraj', '16:08', 'plus', 'Szymon J.', 'Ola', 10], ['wczoraj', '15:30', 'plus', 'Julia N.', 'Marek', 4], ['wczoraj', '13:02', 'plus', 'Adam P.', 'Marek', 7],
].map(([dzien, godz, typ, kto, kto2, stan]) => ({ dzien, godz, typ, kto, kto2, stan }));
const OPIS = { plus: 'Dodana pieczątka', cofnij: 'Cofnięta pieczątka', nagroda: 'Wydana nagroda' };

/* 64 wymyślone osoby. Stałe ziarno, więc liczby są zawsze takie same */
const KLIENCI = (() => {
  let z = 11; const los = () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const M = new Map(), osoba = (kto, dni, godz, stan, kartDni) => { const nagrod = stan ? Math.floor(los() ** 2 * 3.400) : 1 + Math.floor(los() * 2); M.set(kto, { kto, dni, godz, stan, nagrod: kartDni < 30 ? 0 : nagrod, wizyt: (kartDni < 30 ? 0 : nagrod) * MAX + stan, kartDni, portfel: los() < .58 ? 'Apple Wallet' : 'Google Wallet' }); };
  for (const o of OPER) if (!M.has(o.kto)) osoba(o.kto, o.dzien === 'dziś' ? 0 : 1, o.godz, o.stan, o.stan === 1 ? 0 : o.stan < 5 && o.stan ? 18 : 90);
  const IM = ['Karolina', 'Michał', 'Weronika', 'Paweł', 'Kasia', 'Igor', 'Alicja', 'Jan', 'Dominika', 'Antek', 'Gosia', 'Mateusz', 'Lena', 'Rafał', 'Patrycja', 'Łukasz', 'Magda', 'Wojtek', 'Oliwia', 'Dawid', 'Sylwia', 'Kamil', 'Marta', 'Robert', 'Nina'], LIT = 'KWMLZNSPBGCDRJ';
  for (let k = 0; M.size < 64; k++) { const dni = 2 + Math.floor((k / 50) ** 1.700 * 52), kart = los() < .22 && dni < 26 ? dni + 2 : 60 + Math.floor(los() * 200); osoba(`${IM[k % 25]} ${LIT[(k * 5 + (k > 24 ? 3 : 0)) % 14]}.`, dni, '', kart < 30 ? 1 + Math.floor(los() * 3) : 1 + Math.floor(los() * 9), kart); }
  return [...M.values()];
})();
const GRUPY = {
  nagroda: { n: 'Nagroda do odbioru', o: 'Mają komplet pieczątek.', f: k => k.stan === MAX },
  dawno: { n: 'Dawno nie byli', o: 'Ponad 30 dni bez wizyty.', f: k => k.dni > 30 },
  nowi: { n: 'Nowi klienci', o: 'Karta z ostatnich 30 dni.', f: k => k.kartDni < 30 },
};
for (const g of Object.values(GRUPY)) g.ile = KLIENCI.filter(g.f).length;
const kiedy = k => k.dni === 0 ? `dziś, ${k.godz}` : k.dni === 1 ? `wczoraj, ${k.godz}` : `${k.dni} dni temu`;

/* Pieczątki dzień po dniu: najwięcej w weekend. Dwa ostatnie dni zgadzają się z historią */
const suma = a => a.reduce((x, y) => x + y, 0), dzis = d => OPER.filter(o => o.dzien === d).reduce((s, o) => s + (o.typ === 'plus') - (o.typ === 'cofnij'), 0);
const TYDZIEN = [12, 5, 5, 6, 6, 9, 13], DNI = Array.from({ length: 30 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - 29 + k); return k > 27 ? dzis(k > 28 ? 'dziś' : 'wczoraj') : TYDZIEN[d.getDay()] + [0, 1, -1, 1, 0, -1][k % 6]; }), MIES = suma(DNI);
const OBSLUGA = [['Ola', 'dziś, 12:40', .44], ['Marek', 'dziś, 12:31', .33], ['Iga', 'wczoraj, 19:12', 0]].map(([kto, kiedy, c]) => ({ kto, kiedy, ile: Math.round(MIES * c), jest: true }));
OBSLUGA[2].ile = MIES - OBSLUGA[0].ile - OBSLUGA[1].ile;

const inicjal = kto => `<span class="pn-av" data-o="${(kto.charCodeAt(0) * 7 + kto.charCodeAt(kto.length - 2)) % 5}">${kto[0]}${/ (.)\./.exec(kto)?.[1] || ''}</span>`;
const kropki = n => `<span class="pn-kr" aria-hidden="true">${Array.from({ length: MAX }, (_, k) => `<i${k < n ? ' class="j"' : ''}></i>`).join('')}</span>`;
const LOGO = '<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#7A3FC0"/><circle cx="12.500" cy="19.500" r="6.200" fill="#E9DDF7"/><circle cx="21.300" cy="11.800" r="4" fill="#E9DDF7"/></svg>';

document.querySelectorAll('[data-panel]').forEach((el, nr) => {
  const tel = el.dataset.panel === 'telefon', NA = tel ? 5 : 6;
  const st = { widok: 'klienci', grupa: '', q: '', str: 0, hist: '', lista: false };
  const MENU = [['klienci', 'Klienci'], ['historia', 'Historia'], ['obsluga', 'Obsługa'], ['liczby', 'Statystyki']];

  const wyniki = () => KLIENCI.filter(k => (!st.grupa || GRUPY[st.grupa].f(k)) && k.kto.toLowerCase().includes(st.q.trim().toLowerCase()));
  const tabela = () => { const w = wyniki(), str = Math.min(st.str, Math.max(0, Math.ceil(w.length / NA) - 1)), a = w.slice(str * NA, str * NA + NA);
    const strony = w.length > NA ? `<div class="pn-str"><span>${str * NA + 1}–${str * NA + a.length} z ${w.length}</span><button type="button" data-str="-1" aria-label="Poprzednia strona"${str ? '' : ' disabled'}>${ik('lewo')}</button><button type="button" data-str="1" aria-label="Następna strona"${(str + 1) * NA < w.length ? '' : ' disabled'}>${ik('prawo')}</button></div>` : '';
    st.str = str;
    if (!a.length) return `<p class="pn-pusto">Nie ma takiej osoby. Zmień wpisane imię albo grupę.</p>`;
    if (tel) return `<ul class="pn-li">${a.map(k => `<li>${inicjal(k.kto)}<div><b>${k.kto}</b><small>${kiedy(k)}</small></div><span>${k.stan} z ${MAX}</span></li>`).join('')}</ul>${strony}`;
    return `<table><thead><tr><th scope="col">Klient</th><th scope="col">Ostatnia wizyta</th><th scope="col" class="p w2">Wizyty</th><th scope="col">Pieczątki</th><th scope="col" class="p w1">Nagrody</th></tr></thead><tbody>${a.map(k => `<tr><td><span class="pn-os">${inicjal(k.kto)}<span><b>${k.kto}</b><small class="jest">Karta w ${k.portfel}</small></span></span></td><td>${kiedy(k)}</td><td class="p w2">${k.wizyt}</td><td><span class="pn-po">${kropki(k.stan)}<span${k.stan === MAX ? ' class="pelna"' : ''}>${k.stan} z ${MAX}</span></span></td><td class="p w1">${k.nagrod}</td></tr>`).join('')}</tbody></table>${strony}`; };

  const pole = () => `<label class="pn-sz">${ik('szukaj', 16)}<span class="ukryty">Szukaj klienta po imieniu</span><input type="search" placeholder="Szukaj po imieniu" value="${st.q.replace(/"/g, '&quot;')}" autocomplete="off" spellcheck="false"></label>`;
  const naglowek = (t, o, prawo = '') => `<div class="pn-gl"><div><h3>${t}</h3><p>${o}</p></div>${prawo}</div>`;
  const WIDOK = {
    klienci: () => {
      const gora = naglowek('Klienci', `${ile(KLIENCI.length, 'osoba', 'osoby', 'osób')} z kartą Kulki`, tel ? '' : pole());
      if (tel) return gora + pole() + `<div class="pn-wy">${st.grupa || st.q ? `<button type="button" class="pn-wr" data-grupa="">${ik('lewo', 16)}${st.grupa ? GRUPY[st.grupa].n : 'Wszyscy klienci'}</button>${tabela()}` : Object.entries(GRUPY).map(([id, g]) => `<div class="pn-ka" data-g="${id}"><span>${ik(id, 20)}</span><div><b><em>${g.ile}</em> ${g.n}</b><small>${g.o}</small></div><button type="button" data-grupa="${id}">Pokaż</button></div>`).join('')}</div>`;
      return gora + `<div class="pn-gr" role="group" aria-label="Grupy klientów"><button type="button" data-grupa="" aria-pressed="${!st.grupa}">Wszyscy <em>${KLIENCI.length}</em></button>${Object.entries(GRUPY).map(([id, g]) => `<button type="button" data-g="${id}" data-grupa="${id}" aria-pressed="${st.grupa === id}">${ik(id, 15)}${g.n} <em>${g.ile}</em></button>`).join('')}</div><div class="pn-wy">${tabela()}</div>`;
    },
    historia: () => { const a = OPER.filter(o => !st.hist || o.typ === st.hist).slice(0, 8);
      const filtry = `<div class="pn-gr" role="group" aria-label="Rodzaj operacji">${[['', 'Wszystko'], ['plus', 'Dodane'], ['cofnij', 'Cofnięte'], ['nagroda', 'Nagrody']].map(([id, n]) => `<button type="button" data-hist="${id}" aria-pressed="${st.hist === id}">${n}</button>`).join('')}</div>`;
      return naglowek('Historia', 'Kto, kiedy i co zrobił') + filtry + `<ul class="pn-li hi">${a.map(o => `<li data-t="${o.typ}"><span class="pn-zn">${ik(o.typ, 16)}</span><div><b>${OPIS[o.typ]}</b><small>${o.kto}, ${o.stan} z ${MAX}</small></div><div class="p"><b>${o.kto2}</b><small>${o.dzien}, ${o.godz}</small></div></li>`).join('')}</ul>`; },
    obsluga: () => naglowek('Obsługa', 'Każda osoba ma własne konto') + `<ul class="pn-li zal">${OBSLUGA.map((o, k) => `<li class="${o.jest ? '' : 'wyl'}">${inicjal(o.kto + '  ')}<div><b>${o.kto}</b><small>${o.jest ? `${tel ? '' : 'Ostatnio '}${o.kiedy}` : 'Nie może dodawać pieczątek'}</small></div>${tel ? '' : `<div class="p"><b>${o.ile}</b><small>pieczątek w 30 dni</small></div>`}<button type="button" role="switch" aria-checked="${o.jest}" data-osoba="${k}" aria-label="Konto: ${o.kto}"><i></i></button></li>`).join('')}</ul><p class="pn-nota">Ktoś odchodzi z pracy albo gubi telefon? Wyłączasz jego konto jednym ruchem.</p>`,
    liczby: () => { const o = DNI.slice(tel ? -10 : -14), m = Math.max(...o), d0 = new Date(), naz = k => { const d = new Date(d0); d.setDate(d.getDate() - (o.length - 1 - k)); return d; };
      return naglowek('Statystyki', 'Ostatnie 30 dni') + `<div class="pn-li3">${[[KLIENCI.length, 'klientów z\u00a0kartą', `${GRUPY.nowi.ile} nowych`], [MIES, 'dodanych pieczątek', `${dzis('dziś')} dzisiaj`], [14, 'wydanych nagród', `${GRUPY.nagroda.ile} do odbioru`]].map(([a, b, c]) => `<div><b>${a}</b><span>${b}</span><small>${c}</small></div>`).join('')}</div>
      <p class="pn-wt">Pieczątki, ostatnie ${o.length} dni</p><div class="pn-wk" role="img" aria-label="Wykres słupkowy. Pieczątki dzień po dniu: ${o.join(', ')}.">${o.map((v, k) => `<div tabindex="-1" data-pod="${naz(k).toLocaleDateString('pl', { weekday: 'long' })}, ${ile(v, 'pieczątka', 'pieczątki', 'pieczątek')}" class="${k === o.length - 1 ? 'dz' : ''}"><i style="--v:${v / m}"></i><span>${k === o.length - 1 ? 'dziś' : naz(k).toLocaleDateString('pl', { weekday: 'short' }).replace('.', '')}</span></div>`).join('')}</div>`; },
  };

  el.classList.add('pn'); if (tel) el.classList.add('tel');
  const nawig = `<nav aria-label="Panel${tel ? ' na telefonie' : ''}">${MENU.map(([id, n]) => `<button type="button" data-widok="${id}">${ik(id, tel ? 21 : 18)}<span>${n}</span></button>`).join('')}</nav>`;
  el.innerHTML = tel
    ? `<div class="pn-st" aria-hidden="true"><span>12:40</span><svg width="66" height="13" viewBox="0 0 70 14" fill="currentColor"><rect y="8" width="3.500" height="5" rx="1"/><rect x="5" y="5.500" width="3.500" height="7.500" rx="1"/><rect x="10" y="3" width="3.500" height="10" rx="1"/><rect x="15" width="3.500" height="13" rx="1"/><path d="M33 13l3-3.400a4.300 4.300 0 0 0-6 0zM28 7.600a7.200 7.200 0 0 1 10 0l1.700-1.900a9.800 9.800 0 0 0-13.400 0z"/><rect x="44.500" y=".5" width="22" height="12" rx="3.600" fill="none" stroke="currentColor" opacity=".4"/><rect x="46" y="2" width="16" height="9" rx="2.300"/></svg></div><div class="pn-tr"></div>${nawig}`
    : `<aside><div class="pn-fi">${LOGO}<div><b>Kulka</b><small>Bubble tea</small></div></div>${nawig}<p class="pn-da">Dane są przykładowe</p></aside><div class="pn-tr"></div>`;
  const tresc = el.querySelector('.pn-tr');
  const rysuj = () => { tresc.innerHTML = WIDOK[st.widok](); tresc.dataset.w = st.widok; el.querySelectorAll('[data-widok]').forEach(b => b.dataset.widok === st.widok ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); };
  /* po przerysowaniu kursor klawiatury wraca na ten sam przycisk */
  const wroc = (s, zap) => { rysuj(); (tresc.querySelector(s) || tresc.querySelector(zap || 'button'))?.focus({ preventScroll: true }); };

  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.widok) { st.widok = d.widok; st.grupa = st.q = st.hist = ''; st.str = 0; rysuj(); }
    else if ('grupa' in d) { st.grupa = d.grupa; st.q = ''; st.str = 0; wroc(d.grupa || !tel ? `[data-grupa="${tel ? '' : d.grupa}"]` : '[data-grupa]'); }
    else if (d.str) { st.str += +d.str; tresc.querySelector('.pn-wy').innerHTML = (tel ? tresc.querySelector('.pn-wr').outerHTML : '') + tabela(); const n = tresc.querySelector(`[data-str="${d.str}"]`); (n?.disabled ? tresc.querySelector('[data-str]:not(:disabled)') : n)?.focus({ preventScroll: true }); }
    else if ('hist' in d) { st.hist = d.hist; wroc(`[data-hist="${d.hist}"]`); }
    else if (d.osoba) { const o = OBSLUGA[d.osoba]; o.jest = !o.jest; document.dispatchEvent(new CustomEvent('obsluga')); tresc.querySelector(`[data-osoba="${d.osoba}"]`)?.focus({ preventScroll: true }); } });
  el.addEventListener('input', e => { if (e.target.type !== 'search') return; st.q = e.target.value; st.str = 0; const w = tresc.querySelector('.pn-wy');
    if (tel && !st.q && !st.grupa) { rysuj(); tresc.querySelector('input').focus({ preventScroll: true }); return; }
    w.innerHTML = (tel ? `<button type="button" class="pn-wr" data-grupa="">${ik('lewo', 16)}${st.grupa ? GRUPY[st.grupa].n : 'Wszyscy klienci'}</button>` : '') + tabela(); });
  document.addEventListener('obsluga', () => st.widok === 'obsluga' && rysuj());
  rysuj();
});
}
