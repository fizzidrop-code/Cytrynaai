# Trzy nowe kierunki strony usługi: D, E, F

Projekty wyglądu. To same strony, bez bazy danych i bez prawdziwego Apple Wallet ani Google Wallet. Dalej dopracowywana jest wersja D.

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

## Co działa naprawdę, a co jest przykładem

- Próba karty w wersji D działa: wybór firmy, suwak, przyciski, pełna karta i wydanie nagrody. Nic nie jest zapisywane.
- Formularz sprawdza pola, ale niczego nie wysyła i sam o tym mówi.
- Kody QR zawierają tylko napis „Przykład…”. Nie otwierają żadnego adresu.
- Firmy, osoby i liczby na tablecie właściciela są wymyślone.
- Przyciski Apple Wallet i Google Wallet to uproszczone rysunki. Przed startem trzeba wstawić oficjalne przyciski obu firm.

## Co gdzie jest

- `d`, `e`, `f`: osobna strona i osobny styl każdego kierunku. Kolory są na górze `styl.css`, w `:root`.
- `wspolne`: karty trzech wymyślonych firm, ekrany telefonów, plakaty, zdjęcia i czcionki (licencja OFL). Rysunki pieczątek są w `ekrany.js`.
- `zrodla`: sceny, z których powstały zdjęcia. Do oglądania stron nie są potrzebne.

Zdjęcia są wyrenderowane w Blenderze. Ekrany telefonów i plakaty na nich to te same karty co na stronach:

```
python zrodla/kody.py
node zrodla/ekrany.mjs tex
python zrodla/rendery.py tex full 1 d_hero d_hero_m
python zrodla/obrazy.py full full
```

Sekcja „Trzy firmy, trzy różne karty” ma osobne zdjęcie dla każdej firmy i każdej liczby pieczątek. `stol.py` robi z nich jedno zdjęcie i małe warstwy z kulkami, rolkami i kamieniami, a ich położenie zapisuje w `d/stol.js`:

```
python zrodla/rendery.py tex stol/kulka 1 d_stol_kulka
python zrodla/rendery.py tex stol/rolek 1 d_stol_rolek
python zrodla/rendery.py tex stol/spokoj 1 d_stol_spokoj
python zrodla/stol.py stol
```

`kody.py` wymaga `pip install segno`, a `rendery.py` i `obrazy.py` wymagają `pip install bpy pillow numpy` (Python 3.13). `obrazy.py` przy okazji usuwa z krawędzi telefonów białe odbicia słońca (`retusz.py`). Zdjęcie `d_krok1` potrzebuje w folderze `tex` obrazu `aparat.png`, czyli ekranu aparatu z gotowym `d_widok`.
