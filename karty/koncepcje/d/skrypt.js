// D: próba karty i sprawdzanie formularza.
const $ = id => document.getElementById(id);

/* Obok formularza: trzy przykładowe karty, a na wierzchu pusta, dla następnej firmy */
{ const kola = Array.from({ length: 5 }, (_, k) => `<circle cx="${41 + k * 74}" cy="45" r="26"/>`).join('');
  $('stos').innerHTML = [['kulka', 7], ['rolek', 5], ['spokoj', 4]].map(([id, n]) => kartaApple(id, n, false, true)).join('') + `<div class="kr twoja"><div class="kr-g"><span class="lg"><svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="13.500" fill="none" stroke="#8b867a" stroke-width="1.500" stroke-dasharray="4 3.500"/></svg><b>Twoja firma</b></span>${pole('Pieczątki', 'ile chcesz', 1)}</div><svg class="ps" viewBox="0 0 378 90"><rect width="378" height="90" fill="#F1EDE5"/><g fill="#FBFAF6" stroke="#A39D90" stroke-width="1.500" stroke-dasharray="5 4.800">${kola}</g></svg><div class="kr-p">${pole('Nagroda', 'Ty wybierasz')}</div><div class="kr-d"></div></div>`; }

/* Próba karty: żywy ekran leży na zdjęciu telefonu, a obok przybywa tyle przedmiotów, ile pieczątek */
const stan = { kulka: 7, rolek: 5, spokoj: 4 }, suwak = $('ile'), ekran = $('ekran'), kadr = $('kadr'), sekcja = $('karty');
const blaty = Object.fromEntries([...kadr.querySelectorAll('[data-blat]')].map(e => [e.dataset.blat, e]));
let firma = 'kulka';
for (const [id, e] of Object.entries(blaty)) { const { ark: [aw, ah], kadr: [kw, kh], kawalki } = STOL[id];
  e.querySelector('.rz').innerHTML = kawalki.map(([x, y, w, h, ax]) => `<i style="left:${x / kw * 100}%;top:${y / kh * 100}%;width:${w / kw * 100}%;height:${h / kh * 100}%;background-size:${aw / w * 100}% ${ah / h * 100}%;background-position:${ax / (aw - w) * 100}% 0"></i>`).join(''); }
/* Warstwy z przedmiotami wczytują się dopiero, gdy sekcja jest blisko */
new IntersectionObserver(([w], o) => { if (!w.isIntersecting) return; o.disconnect(); for (const id in blaty) blaty[id].style.setProperty('--arkusz', `url(../wspolne/obrazy/d_stol_${id}_w.webp)`); }, { rootMargin: '700px' }).observe(sekcja);

/* Przekształcenie prostokąta w×h na czworokąt p, czyli ekran telefonu na zdjęciu */
const macierz = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
};
new ResizeObserver(() => ekran.style.transform = macierz(393, 852, STOL.rogi.map(([x, y]) => [x * kadr.offsetWidth, y * kadr.offsetHeight]))).observe(kadr);

const rysuj = (nowa, wydana) => {
  const f = FIRMY[firma], n = stan[firma], b = f.max - n;
  ekran.innerHTML = EKRAN.ios(firma, n, { nowa, noc: firma === 'rolek' });
  if (!b) ekran.querySelector('.ekr').insertAdjacentHTML('beforeend', `<div class="baner">${ZNAK[firma](38)}<div><b>${f.nazwa}</b>${f.nagroda} do odbioru</div></div>`);
  ekran.classList.toggle('pelna', !b && nowa); sekcja.dataset.stan = b ? 'zbiera' : 'komplet'; sekcja.dataset.firma = firma;
  for (const id in blaty) blaty[id].classList.toggle('tu', id === firma);
  blaty[firma].querySelectorAll('.rz i').forEach((e, k) => e.classList.toggle('jest', k <= n));
  $('umowa').textContent = `${f.max}\u00a0pieczątek = ${f.nagroda.toLowerCase().replace(/ (?=\S+$)/, '\u00a0')}`;
  suwak.max = f.max; suwak.value = n; suwak.style.setProperty('--p', n / f.max); suwak.setAttribute('aria-valuetext', `${n} z ${f.max}`);
  $('skala').innerHTML = Array.from({ length: f.max + 1 }, (_, k) => `<i class="${k === n ? 'tu' : ''}">${k}</i>`).join('');
  $('licznik').textContent = `${n} z ${f.max}`; $('dodaj').textContent = b ? 'Dodaj pieczątkę' : 'Wydaj nagrodę'; $('cofnij').disabled = !n;
  $('komunikat').innerHTML = !b ? '<b>Nagroda do odbioru.</b> Naciśnij „Wydaj\u00a0nagrodę”.' : wydana ? '<b>Nagroda wydana.</b> Karta zaczyna od zera.' : n ? `Do nagrody brakuje ${b === 1 ? '1\u00a0pieczątki' : `${b}\u00a0pieczątek`}.` : 'Nowa karta, jeszcze bez pieczątek.';
};
const ustaw = (n, wydana) => { const bylo = stan[firma]; stan[firma] = Math.max(0, Math.min(FIRMY[firma].max, n)); rysuj(stan[firma] > bylo, wydana); };
suwak.addEventListener('input', () => ustaw(+suwak.value));
$('dodaj').addEventListener('click', () => stan[firma] === FIRMY[firma].max ? ustaw(0, true) : ustaw(stan[firma] + 1));
$('cofnij').addEventListener('click', () => ustaw(stan[firma] - 1));
document.querySelectorAll('.firmy input').forEach(r => r.addEventListener('change', () => { firma = r.value; rysuj(); }));
rysuj();

/* Formularz: sprawdza pola, ale niczego nie wysyła */
{ const f = document.querySelector('form'), wynik = f.querySelector('.wynik');
  const dobry = p => { const v = p.value.trim(); return p.name === 'kontakt' ? /^\S+@\S+\.\S{2,}$/.test(v) || (/^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 9) : !!v; };
  const blad = (p, t) => { const d = p.parentElement; let e = d.querySelector('.blad'); if (!t) { e?.remove(); p.removeAttribute('aria-invalid'); p.removeAttribute('aria-describedby'); return; } if (!e) { e = document.createElement('p'); e.className = 'blad'; e.id = p.id + '-b'; d.append(e); } e.textContent = t; p.setAttribute('aria-invalid', 'true'); p.setAttribute('aria-describedby', e.id); };
  const pola = [...f.querySelectorAll('[required]')];
  pola.forEach(p => p.addEventListener('input', () => { wynik.textContent = ''; if (p.hasAttribute('aria-invalid') && dobry(p)) blad(p); }));
  f.addEventListener('submit', e => { e.preventDefault(); const zle = pola.filter(p => { const ok = dobry(p); blad(p, ok ? '' : p.dataset.blad); return !ok; }); wynik.textContent = zle.length ? '' : 'Wszystko wypełnione poprawnie. To podgląd strony, więc nic nie zostało wysłane.'; zle[0]?.focus(); }); }
