// Wybór firmy zmienia całe zdjęcie i kartę na górze strony.
const widoki = [...document.querySelectorAll('.wid')], guziki = [...document.querySelectorAll('.wybor button')];
guziki.forEach((b, i) => b.addEventListener('click', () => { widoki.forEach((w, k) => { w.hidden = k !== i; }); guziki.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); }));
