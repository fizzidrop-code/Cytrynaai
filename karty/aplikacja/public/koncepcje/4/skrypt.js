// Kliknięcie firmy rozsuwa jej zdjęcie. Na telefonie wszystkie są otwarte.
const firmy = [...document.querySelectorAll('.fi')];
firmy.forEach(f => f.querySelector('button').addEventListener('click', () => firmy.forEach(x => { x.classList.toggle('otwarta', x === f); x.querySelector('button').setAttribute('aria-expanded', x === f); })));
