# Stempelek: działająca aplikacja

Karty stałego klienta z pieczątkami. Klient skanuje plakat, obsługa skanuje kartę klienta zwykłym aparatem.

## Uruchomienie na komputerze

1. Zainstaluj [Node.js](https://nodejs.org) w wersji 22 albo nowszej.
2. Windows: kliknij dwa razy `Uruchom.bat`. Mac i Linux: w tym folderze wpisz `npm install`, a potem `npm run lokalnie`.
3. Za pierwszym razem w oknie pokażą się loginy i hasła. **Zapisz je od razu**, bo nie pokażą się drugi raz.
4. Otwórz adres, który wypisze program, np. `http://192.168.1.20:3000`.

Telefon musi być w tej samej sieci Wi-Fi. Jeśli Windows zapyta o dostęp do sieci, zezwól dla sieci prywatnych. Gdy telefon nie otwiera strony, sprawdź zaporę i to, czy Wi-Fi nie jest siecią „dla gości”.

## Pierwsza próba

1. Na komputerze wejdź w `/panel` i zaloguj się jako `admin`.
2. Otwórz firmę Kulka, potem Plakat.
3. Pierwszym telefonem zeskanuj plakat i załóż kartę.
4. Na drugim telefonie wejdź w `/logowanie`, zaloguj się jako `kulka-ola` i ustaw PIN.
5. Drugim telefonem zeskanuj kod z karty na pierwszym i kliknij „+1 pieczątka”.

Masz jeden telefon? Załóż kartę w komputerze, a telefonem skanuj ekran.

Kulka, Osiem Rolek i Spokój to firmy wymyślone.

## Role

| Konto | Co może |
|---|---|
| Administrator | Firmy, wygląd kart, konta, zapytania. Nie dodaje pieczątek |
| Właściciel | Panel swojej firmy, wyłączanie kont pracowników, pieczątki |
| Pracownik | Tylko pieczątki i nagrody w swojej firmie |

## Dane

- Baza to jeden plik w folderze `dane`. Zrób jego kopię przed zmianami. Nie trafia do repozytorium.
- Ustawienia są w `.env.local`, też poza repozytorium. Wzór jest w `.env.example`.
- Zapomniane hasło: `npm run nowe-haslo -- LOGIN`.

## Przed startem w internecie

- Hosting z HTTPS, `ADRES_STRONY` z prawdziwym adresem i baza, która nie znika po restarcie (`BAZA_URL`, `BAZA_TOKEN`).
- Dane administratora w `ADMINISTRATOR_DANYCH` i polityka prywatności sprawdzona przez prawnika.
- Plakaty drukuj dopiero wtedy. Kod na plakacie zawiera adres strony.
- Jeszcze nie ma: kart w Apple Wallet i Google Wallet (potrzebne konta Apple i Google) oraz przełączania osób PIN-em na wspólnym tablecie.

## Testy

`npm test` sprawdza pieczątki, nagrody, uprawnienia, PIN i odzyskiwanie kart.
