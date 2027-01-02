# Stempelek 2: ulepszona wersja

Osobna wersja aplikacji z kartami stałego klienta. Ta obecna zostaje w `../aplikacja` i działa obok niezależnie.

| | Obecna | Nowa |
|---|---|---|
| Folder | `karty/aplikacja` | `karty/stempelek-2` |
| Adres na komputerze | `http://localhost:3000` | `http://localhost:3002` |
| Baza | `dane/stempelek.db` | `dane/stempelek-2.db` |
| Ciasteczka | `sesja`, `karta_…` | `s2_sesja`, `s2_karta_…` |

Każda ma własne konta, hasła i karty. Nic się między nimi nie kopiuje.

## Uruchomienie na komputerze

1. Zainstaluj [Node.js](https://nodejs.org) w wersji 22 albo nowszej.
2. Windows: kliknij dwa razy `Uruchom.bat`. Mac i Linux: w tym folderze wpisz `npm install`, a potem `npm run lokalnie`.
3. Za pierwszym razem w oknie pokażą się loginy i hasła. **Zapisz je od razu**, bo nie pokażą się drugi raz.
4. Otwórz adres, który wypisze program, albo na tym samym komputerze `http://localhost:3002`.

Telefon musi być w tej samej sieci Wi-Fi. Jeśli Windows zapyta o dostęp do sieci, zezwól dla sieci prywatnych.

## Pierwsza próba

1. Na komputerze wejdź w `/panel` i zaloguj się jako `admin`.
2. Otwórz firmę Kulka, potem Plakat.
3. Pierwszym telefonem zeskanuj plakat i załóż kartę.
4. Na drugim telefonie wejdź w `/logowanie`, zaloguj się jako `kulka-ola` i ustaw PIN.
5. Drugim telefonem zeskanuj kod z karty na pierwszym i kliknij „+1 pieczątka”.

Kulka, Osiem Rolek i Spokój to firmy wymyślone.

## Gdzie co jest

- `components/strona`: strona główna. Karty na niej to ten sam komponent, który widzi klient (`components/Karta.tsx`), a nie zdjęcia.
- `lib/przyklady.ts`: trzy przykładowe firmy ze strony głównej.
- `app/globals.css`: kolory marki (na samej górze), pismo, przyciski, karta, panel. `app/strona.css`: tylko strona główna.
- `lib`: zasady pieczątek, nagród, uprawnień i limitów. Działają tak samo jak w obecnej wersji.

## Role

| Konto | Co może |
|---|---|
| Administrator | Firmy, wygląd kart, konta, zapytania. Nie dodaje pieczątek |
| Właściciel | Panel swojej firmy, wyłączanie kont pracowników, pieczątki. Cofa ostatnią operację każdej osoby z ostatnich 24 godzin, także nagrodę |
| Pracownik | Tylko pieczątki i nagrody w swojej firmie. Cofa własną ostatnią pieczątkę przez 10 minut |

## Dane

- Baza to jeden plik w folderze `dane`. Zrób jego kopię przed zmianami. Nie trafia do repozytorium, tak samo jak `.env.local`.
- `npm run sprawdz` porównuje każdą kartę z jej historią. Tylko czyta, niczego nie poprawia.
- Zapomniane hasło: `npm run nowe-haslo -- LOGIN`.

## Przed startem w internecie

- Hosting z HTTPS, `ADRES_STRONY` z prawdziwym adresem i baza, która nie znika po restarcie (`BAZA_URL`, `BAZA_TOKEN`).
- Dane administratora w `ADMINISTRATOR_DANYCH` i polityka prywatności sprawdzona przez prawnika.
- Plakaty drukuj dopiero wtedy. Dopóki `ADRES_STRONY` jest lokalny, PDF ma napis „PRÓBNY”.
- Jeszcze nie ma: kart w Apple Wallet i Google Wallet oraz przełączania osób PIN-em na wspólnym tablecie.

## Testy i zdjęcia

`npm test` sprawdza pieczątki, nagrody, uprawnienia, PIN, odzyskiwanie kart, plakat i rozdzielenie obu wersji.

Zdjęcia są z domeny publicznej (CC0), źródła w `../koncepcje/README.md`. Masaż: [PD12M ac3318b4](https://pd12m.s3.us-west-2.amazonaws.com/images/ac3318b4-b497-5b1b-a814-1baa1e856fd8.jpeg), Wikimedia Commons.
