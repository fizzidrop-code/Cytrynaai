# Stempelek v4

Osobna wersja Stempelka: nowa strona, nowe karty i nowy panel. Nie korzysta z plików, bazy ani konfiguracji z `karty/aplikacja`, więc obie wersje mogą działać naraz.

## Uruchomienie

Potrzebny jest Node.js w wersji 22 lub nowszej.

- **Windows:** kliknij dwa razy `Uruchom.bat`.
- **Mac i Linux:** `npm install`, potem `npm run lokalnie`.

Strona działa pod adresem http://localhost:3004. Poprzednia wersja używa portu 3000. Przy pierwszym uruchomieniu program wypisze loginy i hasła. Zapisz je, bo nie pokażą się drugi raz. Nowe hasło: `npm run nowe-haslo -- admin`.

| Komenda | Co robi |
|---|---|
| `npm run dev` | tryb do zmian w kodzie, port 3004 |
| `npm test` | testy pieczątek, nagród, uprawnień, kont, bazy i plakatu |
| `npm run sprawdz` | porównuje liczniki na kartach z historią, niczego nie zmienia |

## Co jest osobne

- baza `dane/stemplek-v4.db` i plik `.env.local` (wzór: `.env.example`), oba poza repozytorium,
- port 3004 i własne ciasteczka (`v4_...`), więc logowanie w jednej wersji nie wpływa na drugą.

## Gdzie co zmienić

- nazwa: `lib/marka.ts`, kolory strony: początek `app/globals.css`,
- projekty kart: `lib/projekty.ts` (kolory, pismo) i `components/Karta.tsx` (układ), plakaty: `lib/plakat.ts`,
- strona główna: `app/page.tsx` i `components/strona`. Pokazy na niej działają tylko w przeglądarce i niczego nie zapisują.

## Źródła

Zdjęcia są w domenie publicznej (CC0 i zbiór PD12M, część przez Wikimedia Commons). Pizza, latte, maki, bubble tea i barber: numery w `../koncepcje/README.md`. Cienie do powiek: PD12M `37a6a5d7-9c6b-5591-9f53-165137fb6849`. Masaż: Wikimedia Commons, domena publiczna. Zdjęcia zostały przycięte i wycięte z tła. Kroje pisma: licencja SIL OFL, z pakietów Fontsource. Ikony: Lucide, licencja ISC.
