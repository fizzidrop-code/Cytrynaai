# Trzy nowe kierunki strony usługi: D, E, F

Projekty wyglądu do wyboru. To same strony, bez bazy danych i bez Apple Wallet ani Google Wallet. Formularz niczego nie wysyła.

## Jak uruchomić

```
cd karty/koncepcje
node serwer.mjs
```

| Kierunek | Adres |
|---|---|
| Wszystkie z przełącznikiem | http://localhost:4180/ |
| D Minimal Studio | http://localhost:4180/d/ |
| E Digital Product | http://localhost:4180/e/ |
| F Modern Editorial | http://localhost:4180/f/ |

Można też otworzyć `index.html` podwójnym kliknięciem.

## Co gdzie jest

- `d`, `e`, `f`: osobna strona i osobny styl każdego kierunku. Kolory są na górze `styl.css`, w `:root`.
- `wspolne`: karty trzech wymyślonych firm, ekrany telefonów, plakaty, zdjęcia i czcionki (licencja OFL).
- `zrodla`: sceny, z których powstały zdjęcia. Do oglądania stron nie są potrzebne.

Zdjęcia są wyrenderowane w Blenderze. Ekrany telefonów i plakaty na nich to te same karty co na stronach:

```
node zrodla/ekrany.mjs tex
python zrodla/rendery.py tex full 0.8 d_hero f_hero
python zrodla/obrazy.py full full
```

Drugi krok wymaga `pip install bpy pillow` (Python 3.13).
