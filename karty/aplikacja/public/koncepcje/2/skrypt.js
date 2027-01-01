// Dwa telefony na górze strony pokazują ten sam licznik, tak jak w prawdziwej aplikacji.
let n = 7;
const $ = (s, o = document) => [...o.querySelectorAll(s)], dodaj = $('[data-dodaj]')[0], cofnij = $('[data-cofnij]')[0], opis = $('.t-o')[0];
const odmiana = x => x === 1 ? '1 pieczątka' : x > 1 && x < 5 ? `${x} pieczątki` : `${x} pieczątek`;
function pokaz(tekst) {
  $('[data-n]').forEach(e => { e.textContent = n; });
  for (const r of ['.t-r i', '.ka-z i', '.rzad i']) $(r).forEach((e, k) => e.classList.toggle('jest', k < n));
  $('.ka')[0].classList.toggle('pelna', n === 10);
  dodaj.textContent = n === 10 ? 'Wydaj nagrodę' : '+1 pieczątka'; cofnij.disabled = n === 0;
  opis.textContent = tekst || (n === 10 ? 'Komplet. Nagroda czeka.' : `Do nagrody: ${odmiana(10 - n)}`);
}
dodaj.addEventListener('click', () => { if (n === 10) { n = 0; pokaz('Nagroda wydana. Od nowa.'); } else { n++; pokaz(); } });
cofnij.addEventListener('click', () => { if (n > 0) { n--; pokaz(); } });
pokaz();

const stos = $('.stos')[0], firmy = $('.p-w button'), opisy = $('.p-o p');
firmy.forEach((b, i) => b.addEventListener('click', () => { stos.dataset.w = i; firmy.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); opisy.forEach((x, k) => { x.hidden = k !== i; }); }));

const zakladki = $('[role=tab]'), wybierz = (i, skup) => zakladki.forEach((z, k) => { z.setAttribute('aria-selected', k === i); z.tabIndex = k === i ? 0 : -1; document.getElementById('o' + k).hidden = k !== i; if (k === i && skup) z.focus(); });
zakladki.forEach((z, i) => { z.addEventListener('click', () => wybierz(i)); z.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (k) { e.preventDefault(); wybierz((i + k + 4) % 4, true); } }); });
