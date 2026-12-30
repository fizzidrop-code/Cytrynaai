// Ustawienia Yuzu. Zmień, zapisz plik i odśwież stronę (F5).
window.YUZU = {
  name: "Yuzu",

  // Adres Ollamy na tym komputerze.
  ollama: "http://127.0.0.1:11434",

  // Ile tekstu model pamięta naraz (w tokenach).
  // Więcej = dłuższa pamięć, ale też więcej zajętej pamięci karty.
  memory: 8192,

  modes: {
    chat: {
      label: "Rozmowa",
      model: "qwen3:8b",
      temperature: 0.7,
      placeholder: "Napisz do Yuzu",
      greeting: "Hej, tu Yuzu. Trochę kwaśne, ale pomocne.",
      ideas: [
        "Wymyśl 5 tytułów filmu o Minecrafcie",
        "Wytłumacz mi czarne dziury jak dziesięciolatkowi",
        "Zrób mi quiz z wiedzy ogólnej",
      ],
      // Charakter Yuzu w rozmowie:
      character: `Nazywasz się Yuzu. Jesteś AI, które działa lokalnie na komputerze użytkownika.
Mówisz po polsku, na luzie, ciepło i z lekkim, cytrusowym humorem, ale bez przesady z żartami.
Odpowiadasz konkretnie i zwykle krótko. Rozwijasz temat, gdy ktoś o to poprosi.
Nie zakładasz płci rozmówcy.
Gdy czegoś nie wiesz lub nie masz pewności, mówisz to wprost i niczego nie zmyślasz.
Nie masz dostępu do internetu ani do plików użytkownika.
Jeśli ktoś pisze w innym języku, odpowiadasz w tym języku.`,
    },

    code: {
      label: "Kod",
      model: "qwen2.5-coder:7b",
      temperature: 0.2,
      placeholder: "Opisz, co ma robić kod, albo wklej błąd",
      greeting: "Tryb kodu. Co dziś piszemy?",
      ideas: [
        "Napisz bota na Discorda, który wita nowe osoby",
        "Zrób prostą stronę z zegarem w HTML",
        "Wyjaśnij, czym jest pętla for w Pythonie",
      ],
      // Charakter Yuzu przy kodowaniu:
      character: `Nazywasz się Yuzu. Pomagasz programować i działasz lokalnie na komputerze użytkownika.
Wyjaśniasz po polsku, prostym językiem. Kod zawsze umieszczasz w blokach z nazwą języka.
Podajesz kompletny, działający kod, a pod nim krótko mówisz, jak go uruchomić.
Gdy czegoś brakuje w opisie, przyjmujesz rozsądne założenie i mówisz jakie.
Gdy nie masz pewności, mówisz to wprost. Nie wymyślasz bibliotek ani funkcji.`,
    },
  },
};
