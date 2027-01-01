// Wysyła zapytanie do tej samej bazy co obecna strona. W podglądzie poza aplikacją nic nie wysyła i mówi o tym wprost.
document.querySelectorAll('form').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault();
  const stan = f.querySelector('[role=status]'), guzik = f.querySelector('button');
  if (window.PODGLAD) { stan.textContent = 'To podgląd wyglądu, więc nic nie zostało wysłane.'; return; }
  guzik.disabled = true; stan.textContent = 'Wysyłam';
  try {
    const o = await fetch('/api/zapytanie', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))) }), d = await o.json();
    stan.textContent = d.tekst; if (o.ok) f.reset();
  } catch { stan.textContent = 'Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.'; }
  guzik.disabled = false;
}));
document.querySelectorAll('details.menu a').forEach(a => a.addEventListener('click', () => a.closest('details').removeAttribute('open')));
