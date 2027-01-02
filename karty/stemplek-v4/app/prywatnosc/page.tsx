import '../mini.css';
import { Marka } from '@/components/Znak';
export const metadata = { title: 'Polityka prywatności' };
export const dynamic = 'force-dynamic';
export default function Strona() {
  const kto = process.env.ADMINISTRATOR_DANYCH;
  return <main className="tx"><Marka /><h1>Polityka prywatności</h1>
    <h2>Kto odpowiada za dane</h2><p>{kto || 'Dane firmy prowadzącej usługę zostaną wpisane przed startem.'}</p>
    <h2>Karta stałego klienta</h2><p>Karta nie wymaga imienia, telefonu ani adresu e-mail. Zapisujemy losowy numer karty, liczbę pieczątek i nagród oraz daty ich dodania. Lokal, w którym zakładasz kartę, widzi te same informacje.</p><p>Na Twoim telefonie zapisujemy jedno niezbędne ciasteczko z kodem karty, żeby strona pamiętała, że to Twoja karta. Nie ma tu reklam ani śledzenia.</p>
    <h2>Jak długo</h2><p>Kartę trzymamy, dopóki jej nie usuniesz. Zrobisz to na stronie karty, w części „Usuń kartę i dane”. Lokalowi zostaje tylko ogólna liczba wydanych pieczątek, bez związku z Twoją kartą.</p>
    <h2>Formularz na stronie</h2><p>Nazwę firmy, imię, kontakt i wiadomość wykorzystujemy tylko do odpowiedzi na zapytanie. Usuniemy je na Twoją prośbę.</p>
    <h2>Konta firm</h2><p>Dla właścicieli i obsługi zapisujemy imię, login, zaszyfrowane jednokierunkowo hasło i PIN, rodzaj urządzenia oraz historię dodanych pieczątek.</p>
    <h2>Zabezpieczenia</h2><p>Adres internetowy urządzenia przechowujemy najwyżej około doby od ostatniej próby, żeby blokować zgadywanie haseł i kodów.</p>
    <h2>Twoje prawa</h2><p>Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie lub ograniczenie użycia, a także złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p></main>;
}
