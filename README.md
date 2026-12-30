# Yuzu 🍋

Własne AI do stron, programów, animacji i rozmowy. Działa na Twoim komputerze: bez konta, opłat i klucza API.

## Uruchomienie (Windows)

1. Zainstaluj [Ollamę](https://ollama.com) i pobierz modele:
   ```
   ollama pull qwen3:8b
   ollama pull qwen2.5-coder:7b
   ```
2. Pobierz to repozytorium (**Code → Download ZIP**) i rozpakuj cały folder, np. do `D:\Yuzu`.
3. Kliknij dwa razy `Yuzu.bat`. Otworzy się okno Yuzu, a na pulpicie pojawi się ikona, z której uruchomisz je następnym razem.

Zamknięcie okna wyłącza Yuzu. Po przeniesieniu folderu uruchom `Yuzu.bat` jeszcze raz, żeby naprawić ikonę.

## Podgląd i połączenie z AI

Na początku Yuzu działa w podglądzie: wszystko klikasz normalnie, ale odpowiedzi są przykładowe i nie potrzeba Ollamy.
Przycisk **Połącz AI** u góry włącza prawdziwe modele. Yuzu zapamięta ten wybór.

## Tryby i panel Wynik

Pod polem wiadomości wybierasz tryb: **Strony**, **Programy**, **Grafika i animacja** albo **Rozmowa**.

Gdy Yuzu napisze stronę, animację, rysunek SVG lub komponent React, wynik uruchomi się sam obok rozmowy.
Możesz go powiększyć, uruchomić ponownie albo pobrać jako plik HTML. Gdy kod zgłosi błąd, przycisk
**Popraw błąd** odeśle go do modelu. Programów w Pythonie i innych językach Yuzu nie uruchamia.

Kod działa w odciętej ramce: nie widzi Twoich rozmów ani plików. Internetu potrzebuje tylko React i strony,
które same korzystają z obrazków, czcionek lub bibliotek z sieci.

## Zmiana charakteru i modeli

Otwórz `yuzu.config.js` w Notatniku, zmień tekst, zapisz i odśwież Yuzu (F5). Są tam imię, charakter,
powitania, podpowiedzi, modele i długość pamięci.

## Dobrze wiedzieć

- Mikrofon obok przycisku wysyłania zamienia mowę na tekst. Za pierwszym razem pobiera model Whisper (ok. 240 MB), potem działa bez internetu. Nagranie nie opuszcza komputera, a tekst możesz poprawić przed wysłaniem.
- Rozmowy są w folderze `dane`, tylko u Ciebie. Przy aktualizacji Yuzu nie usuwaj go.
- Gry zajmują pamięć karty graficznej, więc przy włączonej grze Yuzu odpowiada wolniej.

## Dla programistów

Bez zależności i bez budowania. `app/server.ps1` podaje pliki, okno Edge w trybie aplikacji łączy się prosto z Ollamą.
Testy: `node --test`.

Ikony: [Lucide](https://lucide.dev), licencja ISC (`app/LICENSE-lucide.txt`).
Czcionki Bricolage Grotesque i Figtree są na licencji OFL (pliki w `app/fonts`).

## Unslop

W `.claude/skills/unslop` jest skill [unslop](https://github.com/heydamir/unslop) autorstwa Damira Sokolovsky'ego
([@heydamir](https://x.com/heydamir)), na licencji CC BY 4.0. W Claude Code uruchamia go `/unslop`.
