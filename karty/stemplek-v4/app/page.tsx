import type { Metadata } from 'next';
import { Galeria } from '@/components/strona/Galeria';
import { Kasa } from '@/components/strona/Kasa';
import { Kontakt } from '@/components/strona/Kontakt';
import { Lada } from '@/components/strona/Lada';
import { PanelPokaz } from '@/components/strona/PanelPokaz';
import { Marka } from '@/components/Znak';
import { MARKA, TEKST_POKAZU } from '@/lib/marka';
import { kodQR } from '@/lib/serwer';
import './strona.css';
import './panel.css';
export const metadata: Metadata = { title: { absolute: `${MARKA}: karta stałego klienta w telefonie` } };

const LINKI = [['#karty', 'Karty'], ['#kasa', 'Przy kasie'], ['#panel', 'Panel'], ['#pytania', 'Pytania']];
const ROZNICE = [
  ['Karta', 'Kartonik, który ginie w portfelu', 'W telefonie, z kodem do odzyskania'], ['Wygląd', 'Szablon z drukarni', 'Projekt zrobiony dla Twojego lokalu'], ['Pieczątki', 'Każdy może kupić taką samą pieczątkę', 'Dodaje je tylko zalogowany pracownik'],
  ['Pomyłka', 'Skreślenie długopisem', 'Przycisk „Cofnij” i ślad w historii'], ['Wiedza o klientach', 'Żadna', 'Ile osób wraca, ile nagród wydajesz'], ['Gdy karty się skończą', 'Nowy dodruk', 'Ten sam plakat przy kasie'],
];
const PYTANIA = [
  ['Czy klient musi coś instalować?', 'Nie. Skanuje plakat zwykłym aparatem i karta otwiera się w przeglądarce. Może ją dodać do ekranu telefonu, żeby mieć ją pod ręką.'],
  ['Czego potrzebuje pracownik?', 'Telefonu z aparatem i internetem. Loguje się hasłem raz na 30 dni, a po dłuższej przerwie wpisuje krótki PIN. Zamiast telefonu może używać czytnika kodów QR podłączonego do komputera.'],
  ['Czy karta działa w Apple Wallet i Google Wallet?', 'Jeszcze nie. Pracujemy nad tym. Dziś karta jest stroną, którą klient zapisuje w telefonie.'],
  ['Czy klient może sam dopisać sobie pieczątki?', 'Nie. Liczba pieczątek jest na serwerze, a zmienić ją może tylko zalogowany pracownik Twojej firmy. Przerobiony zrzut ekranu nic nie da, bo pracownik po zeskanowaniu widzi prawdziwy stan.'],
  ['Co z danymi klientów?', 'Karta nie wymaga imienia, telefonu ani adresu e-mail. Ma losowy numer, a klient może ją usunąć w każdej chwili.'],
  ['Co, gdy klient zmieni telefon?', 'Karta ma kod do odzyskania. Klient wpisuje go na nowym telefonie i ma te same pieczątki.'],
  ['Ile to kosztuje?', 'Zależy od projektu i liczby lokali. Napisz, co sprzedajesz, a odpowiemy z wyceną.'],
];
export default async function Strona() {
  const qr = await kodQR(TEKST_POKAZU);
  return <div className="st">
    <a className="pomin" href="#tresc">Przejdź do treści</a>
    <header className="st-n"><Marka /><nav aria-label="Główna">{LINKI.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</nav><div className="st-nd"><a className="st-lo" href="/logowanie">Logowanie</a><a className="guzik ciemny" href="#kontakt">Napisz do nas</a></div>
      <details className="st-me"><summary>Menu</summary><div>{LINKI.map(([h, t]) => <a key={h} href={h}>{t}</a>)}<a href="/logowanie">Logowanie dla firm</a><a href="#kontakt">Napisz do nas</a></div></details></header>
    <main id="tresc">
      <section className="he"><div className="he-t"><h1>Jedenasta gratis.<br />Bez papierowej karty.</h1><div><p>Projektujemy kartę stałego klienta dla Twojego lokalu. Klient ma ją w telefonie, a&nbsp;Ty dodajesz pieczątkę jednym klawiszem.</p><div className="he-c"><a className="guzik ciemny" href="#kontakt">Zamów projekt karty</a><a className="link" href="#karty">Zobacz projekty</a></div></div></div><Lada qr={qr} /></section>
      <section id="karty" className="se se-b"><Galeria /></section>
      <section id="kasa" className="se se-c"><Kasa qr={qr} /></section>
      <section id="panel" className="se se-p"><div className="pa-g"><h2>Wiesz, kto wraca i&nbsp;kto stempluje</h2><p>Panel dostaje właściciel. Widzi karty, całą historię i konta pracowników swojej firmy. Kliknij dowolną kartę i dodaj jej pieczątkę.</p></div><div className="okno wjazd"><PanelPokaz /></div>
        <ul className="pa-l"><li><b>Plakat gotowy do druku</b>PDF w formacie A4 z kodem Twojego lokalu, także w wersji dla drukarni.</li><li><b>Dzienny limit na kartę</b>Ustalasz, ile pieczątek jedna karta może dostać w ciągu dnia.</li><li><b>Wyłączenie konta od razu</b>Gdy ktoś odejdzie albo zgubi telefon, jednym ruchem odbierasz mu dostęp.</li></ul></section>
      <section className="se se-b ro"><h2>Co się zmienia, gdy odkładasz pieczątkę</h2><table><thead><tr><th><span className="ukryty">Cecha</span></th><th>Papierowa karta</th><th>{MARKA}</th></tr></thead><tbody>{ROZNICE.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td data-n="Papierowa karta">{b}</td><td data-n={MARKA}>{c}</td></tr>)}</tbody></table></section>
      <section id="pytania" className="se pt"><h2>Pytania, które pewnie masz</h2><div>{PYTANIA.map(([p, o]) => <details key={p} name="pytania"><summary>{p}<i aria-hidden="true" /></summary><p>{o}</p></details>)}</div></section>
      <section id="kontakt" className="se ko"><div><h2>Opowiedz nam o&nbsp;swoim lokalu</h2><p>Odpowiemy z pomysłem na kartę i wyceną. Ty wybierasz nagrodę, a my robimy resztę: projekt, plakat i konta dla pracowników.</p></div><Kontakt /></section>
    </main>
    <footer className="sto"><div><Marka /><p>Cyfrowe karty stałego klienta dla lokalnych firm.</p></div><nav aria-label="Stopka">{LINKI.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</nav><nav aria-label="Dla użytkowników"><a href="/logowanie">Logowanie dla firm</a><a href="/odzyskaj">Odzyskaj kartę</a><a href="/prywatnosc">Polityka prywatności</a></nav>
      <p className="sto-d">Firmy, karty i dane w panelu na tej stronie są wymyślone. Kody QR w pokazach nie prowadzą do żadnej karty. Zdjęcia pochodzą z domeny publicznej.</p></footer>
  </div>;
}
