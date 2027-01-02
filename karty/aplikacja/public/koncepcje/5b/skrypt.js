// Zakładki pokazują prawdziwe ekrany panelu.
const z = [...document.querySelectorAll('[role=tab]')], pokaz = (i, skup) => z.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; document.getElementById('o' + k).hidden = k !== i; if (k === i && skup) b.focus(); });
z.forEach((b, i) => { b.addEventListener('click', () => pokaz(i)); b.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pokaz((i + k + 4) % 4, true); } }); });
// Przełącznik: karta w trakcie zbierania albo pełna
const g = [...document.querySelectorAll('[data-stan]')];
g.forEach(b => b.addEventListener('click', () => { g.forEach(x => x.setAttribute('aria-pressed', x === b)); document.getElementById('karty').classList.toggle('komplet', b.dataset.stan === 'pelna'); }));
// Menu zamyka się po wybraniu sekcji
document.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => { a.closest('details').open = false; }));
