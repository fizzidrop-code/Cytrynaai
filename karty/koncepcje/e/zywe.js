// Dwa żywe ekrany nałożone na wyrenderowane telefony. ROGI (rogi.js) to położenie ekranu na zdjęciu.
{
  // przekształcenie prostokąta w×h na czworokąt p (4 punkty w px)
  const macierz = (w, h, p) => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    return `matrix3d(${[a / w, c / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join(',')})`;
  };
  const uloz = (tel, rogi, w, h) => { const live = tel.querySelector('.live'); const u = () => { const r = tel.getBoundingClientRect(); live.style.transform = macierz(w, h, rogi.map(([x, y]) => [x * tel.offsetWidth, y * tel.offsetHeight])); }; new ResizeObserver(u).observe(tel); u(); };
  const ob = document.getElementById('t-ob'), kl = document.getElementById('t-kl'), log = document.getElementById('log'), btn = document.getElementById('dodaj'), MAX = 10;
  let n = 6, wpisy = [['Dodano pieczątkę', '12:31']];
  const godz = () => new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  const rysuj = nowa => {
    ob.querySelector('.live').innerHTML = EKRAN.ob('kulka', n, { zywe: true, log: wpisy.slice(0, 1) });
    kl.querySelector('.live').innerHTML = EKRAN.ios('kulka', n, { nowa });
    btn.textContent = n === MAX ? 'Wydaj nagrodę' : 'Dodaj pieczątkę';
  };
  const wpis = (a, b) => { wpisy.unshift([a, godz()]); const li = document.createElement('li'); li.textContent = b; log.prepend(li); while (log.children.length > 3) log.lastChild.remove(); };
  const glowny = () => { if (n === MAX) { n = 0; wpis('Wydano nagrodę', 'Nagroda wydana, licznik zaczyna od zera'); rysuj(); } else { n++; wpis('Dodano pieczątkę', n === MAX ? 'Komplet: karta zmieniła się w kupon' : `Pieczątka ${n} z ${MAX} jest już u klienta`); rysuj(true); } };
  const cofnij = () => { if (n > 0) { n--; wpis('Cofnięto pieczątkę', `Cofnięto, na karcie jest ${n} z ${MAX}`); rysuj(); } };
  btn.addEventListener('click', glowny);
  ob.addEventListener('click', e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === 'glowny') glowny(); if (r === 'cofnij') cofnij(); });
  rysuj(); uloz(ob, ROGI.obsluga, 412, 917); uloz(kl, ROGI.klient, 393, 852);
  document.getElementById('logo-p').innerHTML = logo('kulka', 34);
  document.querySelectorAll('[data-logo]').forEach(h => { h.innerHTML = logo(h.dataset.logo, 44); });
}
