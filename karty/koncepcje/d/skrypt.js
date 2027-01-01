// D: próba karty, rysunki pieczątek w opisach firm i sprawdzanie formularza.
const $ = id => document.getElementById(id);

/* Pieczątki w opisach firm: te same rysunki co na kartach */
const WIDOK = { kulka: '-29 -29 58 64', rolek: '-33 -33 66 70', spokoj: '-32 -24 64 52' };
const pieczatka = (id, k = 0) => { const i = 'o' + nrDef++; return `<svg viewBox="${WIDOK[id]}" aria-hidden="true"><defs>${DEF[id](i)}</defs>${id === 'spokoj' ? `<g transform="rotate(${[-8, 10, -4, 12, -10, 6][k]})">${PIEC.spokoj(i, 27, 18, k)}</g>` : id === 'rolek' ? PIEC.rolek(i, 29, (k * 47) % 360) : PIEC.kulka(i, 25)}</svg>`; };
document.querySelectorAll('[data-znaczki]').forEach(e => { const id = e.dataset.znaczki; e.innerHTML = Array.from({ length: FIRMY[id].max }, (_, k) => pieczatka(id, k)).join(''); });
document.querySelectorAll('[data-logo]').forEach(e => e.innerHTML = logo(e.dataset.logo, 26));
document.querySelectorAll('[data-znak]').forEach(e => { const i = 'z' + nrDef++, z = e.dataset.znak; e.innerHTML = z === 'nagroda'
  ? '<svg viewBox="0 0 24 24" fill="none" stroke="#7A3FC0" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"><path d="M6 8h12l-1.500 12h-9zM5 8h14M13 8l1.500-5"/></svg>'
  : `<svg viewBox="-29 -29 58 64"><defs>${DEF.kulka(i)}</defs>${z === 'jest' ? PIEC.kulka(i, 25) : PUSTE.kulka(i)}</svg>`; });

/* Obok formularza: trzy przykładowe karty, a na wierzchu pusta, dla następnej firmy */
{ const kola = Array.from({ length: 8 }, (_, k) => `<circle cx="${54 + (k % 4) * 90}" cy="${k < 4 ? 41 : 109}" r="25"/>`).join('');
  $('stos').innerHTML = [['kulka', 7], ['rolek', 5], ['spokoj', 4]].map(([id, n]) => kartaApple(id, n, false, true)).join('') + `<div class="kr twoja"><div class="kr-g"><span class="lg"><svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13.500" fill="none" stroke="#8b867a" stroke-width="1.500" stroke-dasharray="4 3.500"/></svg><b>Twoja firma</b></span>${pole('Pieczątki', 'ile chcesz', 1)}</div><svg class="ps" viewBox="0 0 378 150"><rect width="378" height="150" fill="#F1EDE5"/><g fill="#FBFAF6" stroke="#A39D90" stroke-width="1.500" stroke-dasharray="5 4.800">${kola}</g></svg><div class="kr-p">${pole('Nagroda', 'Ty wybierasz')}</div><div class="kr-d"></div></div>`; }

/* Próba karty */
const DO = { kulka: 'darmowej bubble tea', rolek: 'darmowego zestawu maki', spokoj: 'darmowego masażu' };
const stan = { kulka: 7, rolek: 5, spokoj: 4 }, suwak = $('ile'), ekran = $('ekran'), tel = $('tel'), sekcja = $('klient');
let firma = 'kulka';
const rysuj = (nowa, wydana) => {
  const f = FIRMY[firma], n = stan[firma], b = f.max - n;
  ekran.innerHTML = EKRAN.ios(firma, n, { nowa, noc: firma === 'rolek' });
  if (!b) ekran.querySelector('.ekr').insertAdjacentHTML('beforeend', `<div class="baner">${ZNAK[firma](38)}<div><b>${f.nazwa}</b>${f.nagroda} do odbioru</div></div>`);
  ekran.classList.toggle('pelna', !b && nowa); sekcja.dataset.stan = b ? 'zbiera' : 'komplet'; sekcja.dataset.firma = firma;
  suwak.max = f.max; suwak.value = n; suwak.style.setProperty('--p', n / f.max); suwak.setAttribute('aria-valuetext', `${n} z ${f.max}`);
  $('skala').innerHTML = Array.from({ length: f.max + 1 }, (_, k) => `<i class="${k === n ? 'tu' : ''}">${k}</i>`).join('');
  $('licznik').textContent = `${n} z ${f.max}`; $('dodaj').textContent = b ? 'Dodaj pieczątkę' : 'Wydaj nagrodę'; $('cofnij').disabled = !n;
  $('komunikat').innerHTML = !b ? `<b>Nagroda do odbioru</b>${f.nagroda}. Pokaż kartę przy kasie, a\u00a0pracownik wyda nagrodę.` : wydana ? '<b>Nagroda wydana</b>Karta zaczyna od zera i\u00a0można zbierać dalej.' : n ? `Do ${DO[firma]} ${b === 1 ? 'brakuje 1\u00a0pieczątki' : `brakuje ${b}\u00a0pieczątek`}.` : 'Nowa karta, jeszcze bez pieczątek.';
};
const ustaw = (n, wydana) => { const bylo = stan[firma]; stan[firma] = Math.max(0, Math.min(FIRMY[firma].max, n)); rysuj(stan[firma] > bylo, wydana); };
const wybierz = id => { firma = id; document.querySelector(`.firmy [value=${id}]`).checked = true; rysuj(); };
suwak.addEventListener('input', () => ustaw(+suwak.value));
$('dodaj').addEventListener('click', () => stan[firma] === FIRMY[firma].max ? ustaw(0, true) : ustaw(stan[firma] + 1));
$('cofnij').addEventListener('click', () => ustaw(stan[firma] - 1));
document.querySelectorAll('.firmy input').forEach(r => r.addEventListener('change', () => wybierz(r.value)));
document.querySelectorAll('[data-firma]').forEach(a => a.matches('a') && a.addEventListener('click', () => wybierz(a.dataset.firma)));
new ResizeObserver(() => ekran.style.setProperty('--s', ekran.clientWidth / 393)).observe(tel);
rysuj();

/* Formularz: sprawdza pola, ale niczego nie wysyła */
{ const f = document.querySelector('form'), wynik = f.querySelector('.wynik');
  const dobry = p => { const v = p.value.trim(); return p.name === 'kontakt' ? /^\S+@\S+\.\S{2,}$/.test(v) || (/^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 9) : !!v; };
  const blad = (p, t) => { const d = p.parentElement; let e = d.querySelector('.blad'); if (!t) { e?.remove(); p.removeAttribute('aria-invalid'); p.removeAttribute('aria-describedby'); return; } if (!e) { e = document.createElement('p'); e.className = 'blad'; e.id = p.id + '-b'; d.append(e); } e.textContent = t; p.setAttribute('aria-invalid', 'true'); p.setAttribute('aria-describedby', e.id); };
  const pola = [...f.querySelectorAll('[required]')];
  pola.forEach(p => p.addEventListener('input', () => { wynik.textContent = ''; if (p.hasAttribute('aria-invalid') && dobry(p)) blad(p); }));
  f.addEventListener('submit', e => { e.preventDefault(); const zle = pola.filter(p => { const ok = dobry(p); blad(p, ok ? '' : p.dataset.blad); return !ok; }); wynik.textContent = zle.length ? '' : 'Wszystko wypełnione poprawnie. To podgląd strony, więc nic nie zostało wysłane.'; zle[0]?.focus(); }); }
