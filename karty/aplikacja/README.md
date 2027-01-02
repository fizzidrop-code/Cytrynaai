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
| Właściciel | Panel swojej firmy, wyłączanie kont pracowników, pieczątki. Cofa ostatnią operację każdej osoby z ostatnich 24 godzin, także nagrodę |
| Pracownik | Tylko pieczątki i nagrody w swojej firmie. Cofa własną ostatnią pieczątkę przez 10 minut |

## Dane

- Baza to jeden plik w folderze `dane`. Zrób jego kopię przed zmianami. Nie trafia do repozytorium.
- Gdy nowa wersja programu zmienia bazę, sama najpierw robi kopię pliku obok (`.kopia-...`).
- `npm run sprawdz` porównuje każdą kartę z jej historią. Tylko czyta, niczego nie poprawia.
- Zmiana liczby pieczątek nie rusza rozpoczętych kart. Kończą się na starych zasadach.
- Ustawienia są w `.env.local`, też poza repozytorium. Wzór jest w `.env.example`.
- Zapomniane hasło: `npm run nowe-haslo -- LOGIN`.

## Propozycje nowego wyglądu

Adres `/wybor` pokazuje obecną stronę (`/`) i sześć propozycji. `/koncepcja-4`, `/koncepcja-5` i `/koncepcja-6` są w stylu obecnej strony, a `/koncepcja-1`, `/koncepcja-2` i `/koncepcja-3` mają własny wygląd. Propozycje leżą w `public/koncepcje`, każda w osobnym folderze. Obecna strona to nadal `public/strona.html`.

Zdjęcia są z domeny publicznej (CC0), te same źródła co w `../koncepcje/README.md`. Kroje Ysabeau, Unbounded, Onest, Anybody i Schibsted Grotesk mają licencję OFL.

Wersja 5 po poprawkach (`/koncepcja-5b`) leży w `public/koncepcje/5b`. Zdjęcie masażu: [PD12M ac3318b4](https://pd12m.s3.us-west-2.amazonaws.com/images/ac3318b4-b497-5b1b-a814-1baa1e856fd8.jpeg), CC0, Wikimedia Commons.

## Przed startem w internecie

- Hosting z HTTPS, `ADRES_STRONY` z prawdziwym adresem i baza, która nie znika po restarcie (`BAZA_URL`, `BAZA_TOKEN`).
- Dane administratora w `ADMINISTRATOR_DANYCH` i polityka prywatności sprawdzona przez prawnika.
- Plakaty drukuj dopiero wtedy. Kod zawiera adres strony, więc dopóki `ADRES_STRONY` jest lokalny, PDF ma napis „PRÓBNY”, a wersja dla drukarni jest zablokowana.
- Jeszcze nie ma: kart w Apple Wallet i Google Wallet (potrzebne konta Apple i Google) oraz przełączania osób PIN-em na wspólnym tablecie.

## Testy

`npm test` sprawdza pieczątki, nagrody, uprawnienia, PIN, odzyskiwanie kart, aktualizację starej bazy i kod QR na plakacie.
