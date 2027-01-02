// Zakładki pokazują prawdziwe ekrany panelu.
const z = [...document.querySelectorAll('[role=tab]')], pokaz = (i, skup) => z.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; document.getElementById('o' + k).hidden = k !== i; if (k === i && skup) b.focus(); });
z.forEach((b, i) => { b.addEventListener('click', () => pokaz(i)); b.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pokaz((i + k + 4) % 4, true); } }); });
// Telefony na górze: środkowy jest wyżej, boczne niżej, a wysokość zmienia się razem z przesuwaniem palcem
const t = document.querySelector('.trzy'), tel = [...t.children], krok = () => tel[1].getBoundingClientRect().left - tel[0].getBoundingClientRect().left;
const uloz = () => tel.forEach((e, i) => e.style.setProperty('--d', Math.min(1, Math.abs(t.scrollLeft / krok() - i)).toFixed(3)));
const naSrodek = (i, behavior) => t.scrollTo({ left: krok() * i, behavior });
let klatka = 0, szer = 0;
t.addEventListener('scroll', () => { klatka ||= requestAnimationFrame(() => { klatka = 0; uloz(); }); }, { passive: true });
tel.forEach((e, i) => e.addEventListener('click', () => naSrodek(i, matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth')));
new ResizeObserver(() => { if (szer !== t.clientWidth) { szer = t.clientWidth; naSrodek(1, 'instant'); uloz(); } }).observe(t);
// Menu zamyka się po wybraniu sekcji
document.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => { a.closest('details').open = false; }));
