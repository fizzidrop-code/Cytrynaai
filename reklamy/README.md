# Reklamy Yuzu

Trzy filmy po 30 sekund, 1920 × 1080, 30 kl./s, muzyka bez mowy. Każdy plik HTML działa sam: otwórz go w przeglądarce i kliknij **Odtwórz**. Na pasku są powtórka, pełny ekran i zapis do MP4.

- `YUZU_AD_01.html`: AI lives here
- `YUZU_AD_02.html`: Four modes. One AI.
- `YUZU_AD_03.html`: Your AI. Your computer.

Okna aplikacji to zrzuty prawdziwego Yuzu. Strona kawiarni, licznik i nocne niebo z `src/demo` to przykładowe wyniki przygotowane na potrzeby filmów.

## Zmiany

```
npm install
npm run capture                # nowe zrzuty aplikacji
npm run build                  # składa pliki HTML
node src/render.mjs 01         # gotowy film w out/YUZU_AD_01.mp4 (potrzebny ffmpeg)
```

`capture` i `render` wymagają Playwrighta z Chromium.
