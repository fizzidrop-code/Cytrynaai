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

## Co działa naprawdę, a co jest przykładem (wersja D)

- Działa: galeria trzech firm, podgląd panelu (zakładki, grupy klientów, wyszukiwarka) i szkic karty, który zmienia się po wybraniu branży i wpisaniu nazwy firmy. Nic nie jest zapisywane.
- Formularz sprawdza pola, ale niczego nie wysyła i sam o tym mówi.
- Kody QR zawierają tylko napis „Przykład…”. Nie otwierają żadnego adresu.
- Firmy, osoby i liczby w panelu są wymyślone.
- Przyciski Apple Wallet i Google Wallet to uproszczone rysunki. Przed startem trzeba wstawić oficjalne przyciski obu firm.

## Co gdzie jest

- `d`, `e`, `f`: osobna strona i osobny styl każdego kierunku. Kolory są na górze `styl.css`, w `:root`.
- `d/karty.js`: wygląd kart i plakatów ze zdjęciami. `d/panel.js` i `d/panel.css`: podgląd panelu właściciela. `d/skrypt.js`: galeria, szkic karty i formularz.
- `wspolne`: ekrany telefonów, kody, zdjęcia i czcionki (licencja OFL). Rysunki pieczątek są w `ekrany.js`.
- `zrodla`: skrypty, z których powstały obrazy. Do oglądania stron nie są potrzebne.

## Zdjęcia w wersji D

To prawdziwe zdjęcia w domenie publicznej, ze zbioru [PD12M](https://huggingface.co/datasets/Spawning/PD12M). Zbiór podaje przy każdym źródło Wikimedia Commons i licencję [CC0](https://creativecommons.org/publicdomain/zero/1.0/), czyli można ich używać za darmo, także w firmie i bez podpisu. Nazwisk autorów nie podaje.

Zmieniony jest kadr i kolory, a w dłoniach podmienione są telefony razem z ekranem. Plakat Kulki na stole jest dołożony. Dłonie, napoje i jedzenie są takie jak na oryginałach.

| Gdzie na stronie | Zdjęcie | Oryginał |
|---|---|---|
| Pierwszy ekran, dłoń z telefonem | `dlon1` | [ca0c13e0](https://pd12m.s3.us-west-2.amazonaws.com/images/ca0c13e0-476c-5472-88e5-462e4f064e73.jpeg) |
| Krok 1, stół z plakatem | `mrozona` | [513c081b](https://pd12m.s3.us-west-2.amazonaws.com/images/513c081b-6a78-5340-a6ba-83421e7a089c.jpeg) |
| Krok 2, telefon w dwóch dłoniach | `dlon3` | [ac57482f](https://pd12m.s3.us-west-2.amazonaws.com/images/ac57482f-5418-5201-866d-163573e054fb.jpeg) |
| Krok 3, pokazywanie kodu | `dlon2` | [e134babd](https://pd12m.s3.us-west-2.amazonaws.com/images/e134babd-98bf-584c-a0b0-5f1d89e6f946.jpeg) |
| Kulka | `boba` | [f5da5283](https://pd12m.s3.us-west-2.amazonaws.com/images/f5da5283-8c5f-5ff1-9286-22d2bd67e3da.jpeg) |
| Osiem Rolek | `sushi4`, `sushi5` | [7a570891](https://pd12m.s3.us-west-2.amazonaws.com/images/7a570891-eb46-595b-b89f-1247b0bb7924.jpeg), [0a54d45b](https://pd12m.s3.us-west-2.amazonaws.com/images/0a54d45b-c36e-53dc-9e6c-3e4d04a5f40f.jpeg) |
| Spokój | `olejki` | [c602744e](https://pd12m.s3.us-west-2.amazonaws.com/images/c602744e-980d-5309-8397-fd19f7d8d31c.jpeg) |
| Szkic: kawiarnia | `kawagora` | [cce05121](https://pd12m.s3.us-west-2.amazonaws.com/images/cce05121-3bb7-53a9-8204-31c8657a68a4.jpeg) |
| Szkic: pizzeria | `pizza` | [59885ae6](https://pd12m.s3.us-west-2.amazonaws.com/images/59885ae6-3afa-5027-b87b-0045c1ee6115.jpeg) |
| Szkic: cukiernia | `babeczki` | [60ec9df1](https://pd12m.s3.us-west-2.amazonaws.com/images/60ec9df1-dcd6-512a-bfcf-a151a56a8d38.jpeg) |
| Szkic: kwiaciarnia | `tulipany` | [300391b4](https://pd12m.s3.us-west-2.amazonaws.com/images/300391b4-a57c-56b8-985b-41703ea2f968.jpeg) |
| Szkic: barber | `barber2` | [73012610](https://pd12m.s3.us-west-2.amazonaws.com/images/73012610-ee06-537b-a409-ba5011aa1d61.jpeg) |

Żeby zrobić te obrazy od nowa, zapisz oryginały w folderze `foto` pod nazwami z tabeli, z końcówką `.jpg`, a potem:

```
python zrodla/kody.py
node zrodla/ekrany.mjs ekrany --d
python zrodla/rendery.py ekrany ramki 1 ramka_ios ramka_and stol_kulka
RAMKI=ramki EKRANY=ekrany python zrodla/zdjecia.py foto gotowe
```

Gotowe pliki z folderu `gotowe` trzeba przenieść do `wspolne/obrazy`.

## Zdjęcia w wersjach E i F

Są wyrenderowane w Blenderze, a na ekranach telefonów są karty z tych samych stron:

```
node zrodla/ekrany.mjs tex
python zrodla/rendery.py tex full 1 e_plakat f_hero
python zrodla/obrazy.py full full
```

`kody.py` wymaga `pip install segno`. `zdjecia.py` wymaga `pip install pillow numpy scipy opencv-python-headless`. `rendery.py` i `obrazy.py` wymagają `pip install bpy pillow numpy` (Python 3.13). `obrazy.py` przy okazji usuwa z krawędzi telefonów białe odbicia słońca (`retusz.py`).
