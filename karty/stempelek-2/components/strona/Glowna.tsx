import { Karta } from '../Karta';
import { Marka } from '../Marka';
import { Gora, NaWidoku, Zapytanie } from './Drobne';
import { Telefony } from './Telefony';
import { CZCIONKI } from '@/lib/wyglad';
import { KULKA, ROLEK, SPOKOJ, type Przyklad } from '@/lib/przyklady';

const KROKI: [string, React.ReactNode, string, number, number, string][] = [
  ['Skan', <>Klient kieruje aparat na plakat przy kasie.</>, 'skan', 1300, 1154, 'Plakat Kulki w drewnianej podstawce obok mrożonej kawy'],
  ['Karta', <>Zakłada ją jednym przyciskiem. Nie instaluje aplikacji i&nbsp;nie podaje danych.</>, 'karta', 1800, 1520, 'Dłonie z telefonem, na ekranie przycisk Załóż kartę'],
  ['Pieczątka', <>Przy zakupach pokazuje swój kod, a&nbsp;pracownik skanuje go i&nbsp;dodaje pieczątkę.</>, 'pieczatka', 1700, 1600, 'Telefon pracownika: 7 z 10 pieczątek i przycisk +1 pieczątka'],
  ['Nagroda', <>Po komplecie odbiera nagrodę, a&nbsp;karta zaczyna się od zera.</>, 'nagroda', 1675, 1700, 'Klient pokazuje telefon z pełną kartą Kulki'],
];
const PYTANIA: [string, React.ReactNode][] = [
  ['Czy klient musi coś instalować?', <>Nie. Skanuje plakat aparatem i&nbsp;karta otwiera się w&nbsp;przeglądarce. Może dodać ją do ekranu telefonu, a&nbsp;nad kartami w&nbsp;Apple Wallet i&nbsp;Google Wallet jeszcze pracujemy.</>],
  ['Czego potrzebuje pracownik?', <>Telefonu z&nbsp;aparatem i&nbsp;internetem. Hasło wpisuje raz na 30 dni, a&nbsp;po przerwie dłuższej niż 8 godzin krótki PIN.</>],
  ['Czy ktoś może sam dopisać sobie pieczątki?', <>Nie. Pieczątki zapisuje serwer, a&nbsp;dodać je może tylko zalogowany pracownik Twojej firmy. W&nbsp;historii widać, kto i&nbsp;kiedy to zrobił.</>],
  ['Ile to kosztuje?', <>To zależy od projektu i&nbsp;liczby lokali. Napisz, co sprzedajesz, a&nbsp;odpowiemy z&nbsp;wyceną.</>],
];
const Scena = ({ f, qr }: { f: Przyklad; qr: string }) => { const [src, w, h, alt] = f.foto; return <article className={`scena ${f.id}`}>
  <div className="sc-p"><img className="sc-f" src={src} width={w} height={h} alt={alt} loading="lazy" /><img className="sc-pl" src={`/obrazy/plakat_${f.id}.webp`} width="1000" height="1414" alt={`Plakat ${f.nazwa} z kodem QR`} loading="lazy" /><NaWidoku className="sc-k"><div role="img" aria-label={`Karta ${f.nazwa}: ${f.n} z ${f.prog} pieczątek`}><div aria-hidden="true"><Karta f={f} n={f.n} qr={qr} /></div></div></NaWidoku></div>
  <div className="sc-o"><h3 style={{ font: CZCIONKI[f.czcionka].css }}>{f.nazwa}</h3><p>{f.branza}</p><p className="sc-z">{f.opis}</p></div></article>; };

/** Strona główna. Nie korzysta z bazy, więc ten sam komponent służy też do podglądu poza aplikacją */
export function Glowna({ qr, podglad }: { qr: string; podglad?: boolean }) {
  return <div className="st"><a className="omin" href="#tresc">Przejdź do treści</a><Gora />
    <main id="tresc"><section className="start" id="start"><h1>Projektujemy karty, które klient ma w&nbsp;telefonie</h1><p>Gotowa karta stałego klienta i&nbsp;plakat na ladę. Dla kawiarni, sushi, salonów i&nbsp;innych lokalnych firm.</p>
        <div className="akcje"><a className="guzik" href="#kontakt">Zapytaj o&nbsp;kartę</a><a className="guzik lekki" href="#karty">Zobacz przykłady</a></div><Telefony qr={qr} /></section>
      <section className="karty" id="karty"><div className="nagl"><h2>Każda firma dostaje swój&nbsp;komplet</h2><p>Kartę i&nbsp;plakat w&nbsp;jednym stylu, z&nbsp;własnym logo, zdjęciem i&nbsp;pieczątką. Te trzy firmy wymyśliliśmy.</p></div>{[KULKA, ROLEK, SPOKOJ].map(f => <Scena key={f.id} f={f} qr={qr} />)}</section>
      <section className="jak" id="jak"><div className="nagl"><h2>Od plakatu do nagrody</h2></div><ol>{KROKI.map(([t, o, n, w, h, alt]) => <li key={n} className={`kr-${n}`}><div className="kr-f"><img src={`/obrazy/krok_${n}.webp`} width={w} height={h} alt={alt} loading="lazy" /></div><div><h3>{t}</h3><p>{o}</p></div></li>)}</ol></section>
      <section className="wlasciciel" id="wlasciciel"><div className="nagl"><h2>Właściciel widzi, kto&nbsp;wraca</h2><p>Od razu wiadomo, kto ma nagrodę do odbioru, a&nbsp;kto dawno nie był. Historia pokazuje, kto dodał każdą pieczątkę.</p></div>
        <div className="ekrany"><picture className="komputer"><source media="(max-width:819px)" srcSet="/obrazy/panel_maly.webp" width="1400" height="1077" /><img src="/obrazy/panel.webp" width="2400" height="1612" alt="Panel na komputerze: lista kart z liczbą pieczątek i nagrodami do odbioru" loading="lazy" /></picture><div className="komorka"><img src="/obrazy/telefon.webp" width="860" height="1941" alt="Panel w telefonie: liczba kart, pieczątek i nagród oraz wykres z ostatnich dni" loading="lazy" /></div></div>
        <dl><div><dt>Projekt karty</dt><dd>Twoje logo, zdjęcie, kolory i&nbsp;pieczątka. Robimy go za Ciebie.</dd></div><div><dt>Plakat z&nbsp;kodem QR</dt><dd>Plik A4 do wydruku. Stawiasz go przy kasie.</dd></div><div><dt>Konta pracowników</dt><dd>Każdy ma własne. Gdy ktoś odchodzi, wyłączasz je jednym kliknięciem.</dd></div><div><dt>Limit pieczątek</dt><dd>Ustalamy, ile jedna karta może dostać w&nbsp;ciągu dnia.</dd></div></dl></section>
      <section className="pytania" id="pytania"><h2>Częste pytania</h2><div>{PYTANIA.map(([p, o]) => <details key={p} name="pytania"><summary>{p}</summary><p>{o}</p></details>)}</div></section>
      <section className="kontakt" id="kontakt"><div className="ko-w"><div><h2>Napisz, co&nbsp;sprzedajesz</h2><p>Odpowiemy z&nbsp;propozycją karty i&nbsp;nagrody dla Twojej firmy.</p></div><Zapytanie podglad={podglad} /></div></section></main>
    <footer className="stopka"><div><Marka href="#start" /><p>Cyfrowe karty stałego klienta dla lokalnych firm.</p></div><nav aria-label="Stopka"><a href="/logowanie">Logowanie dla firm</a><a href="/odzyskaj">Odzyskaj kartę</a><a href="/prywatnosc">Polityka prywatności</a></nav><p className="st-n">Kulka, Osiem Rolek i&nbsp;Spokój to wymyślone firmy, a&nbsp;dane w&nbsp;panelu i&nbsp;kody QR są przykładowe. Zdjęcia pochodzą z&nbsp;domeny publicznej.</p></footer></div>;
}
