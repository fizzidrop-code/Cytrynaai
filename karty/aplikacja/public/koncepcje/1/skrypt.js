// Kliknięcie kroku zmienia zdjęcie obok. Na telefonie wszystkie kroki są widoczne naraz.
const kroki = [...document.querySelectorAll('.j li')];
kroki.forEach(li => li.querySelector('button').addEventListener('click', () => kroki.forEach(x => x.querySelector('button').setAttribute('aria-pressed', x === li))));
