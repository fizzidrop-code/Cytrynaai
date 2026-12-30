// Ustawia motyw przed pierwszym rysowaniem, żeby okno nie mignęło.
window.YUZU_THEME = {
  get: () => localStorage.getItem("yuzu.theme") ?? "auto",
  apply() {
    const choice = this.get();
    const dark = choice === "dark" || (choice === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    // Edge maluje tym kolorem pasek tytułu okna aplikacji.
    document.querySelector('meta[name="theme-color"]').content = dark ? "#1b1f1a" : "#f5f7ee";
  },
  set(choice) {
    localStorage.setItem("yuzu.theme", choice);
    this.apply();
  },
};
window.YUZU_THEME.apply();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => window.YUZU_THEME.apply());
