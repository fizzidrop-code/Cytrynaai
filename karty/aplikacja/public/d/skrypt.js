// D: galeria kart, szkic karty dla wpisanej firmy i sprawdzanie formularza.
const $ = id => document.getElementById(id);

/* Żywe ekrany w ramkach telefonów: treść ma stały rozmiar 393 x 852, a skala wynika z szerokości ramki */
const skala = new ResizeObserver(w => w.forEach(({ target: t }) => t.style.setProperty('--s', t.clientWidth * .90058 / 393)));
document.querySelectorAll('.tl').forEach(t => skala.observe(t));

/* Galeria: przewija się palcem, a nazwy firm nad nią przenoszą do wybranej karty */
{ const tasma = $('tasma'), fi = [...tasma.querySelectorAll('.fi')], guziki = [...document.querySelectorAll('.wybor button')];
  const lewy = e => e.offsetLeft - fi[0].offsetLeft, zaznacz = n => { guziki.forEach((b, k) => b.setAttribute('aria-pressed', k === n)); fi.forEach((e, k) => e.classList.toggle('obok', k !== n)); };
  let cel = -1;
  const teraz = () => { const x = tasma.scrollLeft, koniec = x + tasma.clientWidth >= tasma.scrollWidth - 4; return koniec ? fi.length - 1 : fi.reduce((a, e, k) => Math.abs(lewy(e) - x) < Math.abs(lewy(fi[a]) - x) ? k : a, 0); };
  tasma.addEventListener('scroll', () => { const n = teraz(); if (cel < 0) zaznacz(n); else if (n === cel) cel = -1; }, { passive: true });
  tasma.addEventListener('pointerdown', () => { cel = -1; });
  const pokaz = n => { cel = n === teraz() ? -1 : n; zaznacz(n); tasma.scrollTo({ left: lewy(fi[n]), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  guziki.forEach((b, n) => b.addEventListener('click', () => pokaz(n)));
  zaznacz(teraz());
  /* kliknięcie w wystający kawałek następnej karty też ją pokazuje */
  fi.forEach((e, n) => e.addEventListener('click', z => { if (!z.target.closest('button') && n !== teraz()) pokaz(n); }));
  /* telefon ma miejsce na jedną kartę, więc zbieranie i komplet przełącza się przyciskami */
  fi.forEach(e => { const [a, b] = e.querySelectorAll('.stany button'); [a, b].forEach((g, k) => g.addEventListener('click', () => { e.classList.toggle('komplet', !!k); a.setAttribute('aria-pressed', !k); b.setAttribute('aria-pressed', !!k); })); }); }

/* Szkic karty: branża zmienia zdjęcie, kolory i pieczątkę, a nazwa pochodzi z formularza */
{ const ciemne = 'rgb(0 0 0/.28)', BRANZE = {
    kawiarnia: { tlo: '#2A2522', tekst: '#F6EFE6', n: 6, max: 10, nagroda: 'Darmowa kawa', w: 5, od: [200, 300, .62], p: okragle('kawa', '#D9A066', '#2A1D12', ciemne, '#A98B6C') },
    pizzeria: { tlo: '#1B1C1F', tekst: '#FBF3E6', n: 5, max: 8, nagroda: 'Darmowa pizza', w: 4, p: okragle('pizza', '#E2502F', '#FFF4E4', ciemne, '#9A8F86') },
    cukiernia: { tlo: '#DDF1EE', tekst: '#4A2C2A', n: 3, max: 8, nagroda: 'Darmowa babeczka', w: 4, p: okragle('babeczka', '#D9577A', '#FFF3F5', 'rgb(255 255 255/.5)', '#B98A93') },
    kwiaciarnia: { tlo: '#F3EFE4', tekst: '#1F3B2C', n: 4, max: 6, nagroda: 'Bukiet gratis', w: 3, od: [168, 250, 1], p: okragle('kwiat', '#2F6B4A', '#F3EFE4', 'rgb(255 255 255/.55)', '#6F8F7C') },
    barber: { tlo: '#1B1D1E', tekst: '#ECE7DD', n: 5, max: 8, nagroda: 'Strzyżenie gratis', w: 4, od: [180, 262, 1], p: okragle('nozyczki', '#C79A5B', '#1B1D1E', ciemne, '#928A7C') } };
  const MIEJSCE = { 5: [35, 51, 46, 48, 20], 4: [35, 51, 47, 48, 20], 3: [41, 46, 60, 58, 24] };
  const stol = $('stol'), ekran = $('szkic'), pole_ = $('p-firma'); let branza = 'kawiarnia', widac = false;
  const czysty = t => t.replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
  const rysuj = () => { const b = BRANZE[branza], nazwa = pole_.value.trim() || 'Twoja firma', [x, y, dx, dy, r] = MIEJSCE[b.w];
    ekran.innerHTML = rama('ios', '', `${STAN}<div class="w-gora"><span>Gotowe</span><i>${KROPKI}</i></div>
      <div class="kr" style="--tlo:${b.tlo};--tekst:${b.tekst}"><div class="kr-g"><span class="lg lg-szkic${nazwa.length > 24 ? ' dluga' : ''}" style="--dl:${nazwa.length};--sl:${Math.max(...nazwa.split(/\s+/).map(s => s.length))}"><b>${czysty(nazwa)}</b></span>${pole('Pieczątki', `${b.n} z ${b.max}`, 1)}</div>
      <svg class="ps" viewBox="0 0 378 150">${zdjecie('b_' + branza)}${b.od ? przejscie('prz', b.tlo, ...b.od) : ''}${siatkaPieczatek(b.n, b.max, { wRzedzie: b.w, x, y, dx, dy, r, ...b.p })}</svg>
      <div class="kr-p">${pole('Nagroda', b.nagroda)}${pole('Brakuje', b.max - b.n, 1)}</div><div class="kr-q"><span>${kodQR('karta', 'kulka')}</span></div></div><div class="w-stos"><b></b><b></b><b></b></div>`);
    if (widac) stol.style.backgroundImage = `url(../wspolne/obrazy/d_${branza}.webp)`; stol.dataset.branza = branza; };
  document.querySelectorAll('[name=branza]').forEach(r => r.addEventListener('change', () => { branza = r.value; rysuj(); }));
  pole_.addEventListener('input', rysuj);
  /* duże zdjęcie wczytuje się dopiero, gdy sekcja jest blisko */
  new IntersectionObserver(([w], o) => { if (!w.isIntersecting) return; o.disconnect(); widac = true; rysuj(); }, { rootMargin: '900px' }).observe(stol);
  rysuj(); }

/* Formularz: sprawdza pola i zapisuje zapytanie w bazie */
{ const f = document.querySelector('form'), wynik = f.querySelector('.wynik');
  const dobry = p => { const v = p.value.trim(); return p.name === 'kontakt' ? /^\S+@\S+\.\S{2,}$/.test(v) || (/^[+\d\s()-]+$/.test(v) && v.replace(/\D/g, '').length >= 9) : !!v; };
  const blad = (p, t) => { const d = p.parentElement; let e = d.querySelector('.blad'); if (!t) { e?.remove(); p.removeAttribute('aria-invalid'); p.removeAttribute('aria-describedby'); return; } if (!e) { e = document.createElement('p'); e.className = 'blad'; e.id = p.id + '-b'; d.append(e); } e.textContent = t; p.setAttribute('aria-invalid', 'true'); p.setAttribute('aria-describedby', e.id); };
  const pola = [...f.querySelectorAll('[required]')];
  pola.forEach(p => p.addEventListener('input', () => { wynik.textContent = ''; if (p.hasAttribute('aria-invalid') && dobry(p)) blad(p); }));
  f.addEventListener('submit', async e => { e.preventDefault(); const zle = pola.filter(p => { const ok = dobry(p); blad(p, ok ? '' : p.dataset.blad); return !ok; }); wynik.textContent = ''; if (zle.length) return zle[0].focus();
    const guzik = f.querySelector('[type=submit]'); if (guzik.disabled) return; guzik.disabled = true;
    try { const o = await fetch('/api/zapytanie', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(['firma', 'imie', 'kontakt', 'wiadomosc'].map(n => [n, f.elements[n].value]))) });
      wynik.textContent = (await o.json()).tekst; if (o.ok) ['p-imie', 'p-kontakt', 'p-wiad'].forEach(i => { $(i).value = ''; }); }
    catch { wynik.textContent = 'Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.'; }
    guzik.disabled = false; }); }
