// Zakładki pokazują prawdziwe ekrany panelu.
const z = [...document.querySelectorAll('[role=tab]')], pokaz = (i, skup) => z.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; document.getElementById('o' + k).hidden = k !== i; if (k === i && skup) b.focus(); });
z.forEach((b, i) => { b.addEventListener('click', () => pokaz(i)); b.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); pokaz((i + k + 4) % 4, true); } }); });
// Telefony na górze przesuwa się palcem w lewo i w prawo. Środkowy jest wyżej, boczne niżej.
const t = document.querySelector('.trzy'), tel = [...t.children], waski = matchMedia('(max-width:819px)'), spokojnie = matchMedia('(prefers-reduced-motion:reduce)');
let p = 1, klatka = 0, palec = null;
const ustaw = x => { p = x; t.style.setProperty('--p', x.toFixed(4)); tel.forEach((e, i) => e.style.setProperty('--d', Math.min(1, Math.abs(x - i)).toFixed(4))); };
// Dojazd do najbliższego telefonu: sprężyna bez odbijania, zaczyna z prędkością palca
const dojedz = (cel, v = 0) => {
  cancelAnimationFrame(klatka); if (spokojnie.matches) return ustaw(cel);
  const w = 13, x0 = p - cel, b = v + w * x0, start = performance.now();
  const krok = teraz => { const s = Math.max(0, teraz - start) / 1000, r = (x0 + b * s) * Math.exp(-w * s); if (s > .9) return ustaw(cel); ustaw(cel + r); klatka = requestAnimationFrame(krok); };
  klatka = requestAnimationFrame(krok);
};
t.addEventListener('pointerdown', e => {
  if (!waski.matches || palec || e.button) return;
  cancelAnimationFrame(klatka);
  palec = { id: e.pointerId, x: e.clientX, y: e.clientY, p, rusza: false, slad: [], szer: tel[1].getBoundingClientRect().left - tel[0].getBoundingClientRect().left };
  t.setPointerCapture(e.pointerId);
});
t.addEventListener('pointermove', e => {
  if (palec?.id !== e.pointerId) return;
  const dx = e.clientX - palec.x, dy = e.clientY - palec.y;
  if (!palec.rusza) { // dopóki nie wiadomo, czy ruch jest w bok, czy to przewijanie strony
    if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
    palec.rusza = true; palec.x = e.clientX;
  }
  const x = palec.p - (e.clientX - palec.x) / palec.szer;
  palec.slad = [...palec.slad.filter(k => e.timeStamp - k.t < 90), { t: e.timeStamp, x: e.clientX }];
  ustaw(x < 0 ? x * .3 : x > 2 ? 2 + (x - 2) * .3 : x); // za ostatnim telefonem stawia opór
});
const pusc = e => {
  if (palec?.id !== e.pointerId) return;
  const { p: od, rusza, slad, szer } = palec, a = slad[0], z = slad.at(-1); palec = null;
  // prędkość z ostatnich 90 ms; przerwany gest (strona przejęła przewijanie) jej nie ma
  const v = rusza && e.type === 'pointerup' && z.t - a.t > 8 && e.timeStamp - z.t < 90 ? (a.x - z.x) / szer / (z.t - a.t) * 1000 : 0;
  const skad = Math.round(od), cel = Math.abs(v) > .6 ? (v > 0 ? Math.floor(p) + 1 : Math.ceil(p) - 1) : Math.abs(p - skad) > .28 ? skad + Math.sign(p - skad) : skad;
  dojedz(Math.max(0, Math.min(2, cel)), Math.max(-9, Math.min(9, v)));
};
t.addEventListener('pointerup', pusc); t.addEventListener('pointercancel', pusc);
t.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k && waski.matches) { e.preventDefault(); dojedz(Math.max(0, Math.min(2, Math.round(p) + k))); } });
// Menu zamyka się po wybraniu sekcji
document.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => { a.closest('details').open = false; }));
