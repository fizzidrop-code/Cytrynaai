// Zachowania wspólne dla trzech koncepcji: menu na telefonie i formularz w trybie podglądu.
document.querySelectorAll('details.menu a').forEach(a => a.addEventListener('click', () => a.closest('details').removeAttribute('open')));
document.querySelectorAll('form:not([novalidate])').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  f.querySelector('[role=status]').textContent = 'To podgląd wyglądu strony, więc nic nie zostało wysłane.';
}));
/* W ramce telefonu na stronie z przełącznikiem nie widać paska przewijania, tak jak na prawdziwym telefonie */
if (parent !== window) { const waski = matchMedia('(max-width:430px)'), ustaw = () => { document.documentElement.style.scrollbarWidth = waski.matches ? 'none' : ''; }; ustaw(); waski.addEventListener('change', ustaw); }
