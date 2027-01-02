'use client';
import { useRouter } from 'next/navigation';
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { zmien, type Odp } from '@/app/akcje';
import type { Akcja, Stan } from '@/lib/karty';
import type { Wyglad } from '@/lib/typy';
import { mala, pieczatek } from '@/lib/wyglad';
import { Ikona } from './Ikona';
import { Karta } from './Karta';

export function Guzik({ children, className = 'guzik', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus(); return <button type="submit" {...p} className={className} disabled={pending || p.disabled}>{children}</button>;
}
/** Formularz z komunikatem o błędzie. Pokazuje też jednorazowo nowe hasło. Po błędzie wpisane pola zostają */
export function Formularz({ akcja, guzik, children, dalej, className }: { akcja: (s: Odp, f: FormData) => Promise<Odp>; guzik: string; children: React.ReactNode; dalej?: string; className?: string }) {
  const [odp, wyslij, trwa] = useActionState(akcja, null), ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (odp?.haslo) ref.current?.reset(); }, [odp]);
  return <form ref={ref} className={className} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => wyslij(f)); }}>
    {dalej && <input type="hidden" name="dalej" value={dalej} />}{children}
    <button className="guzik glowny" disabled={trwa}>{guzik}</button>
    <div role="status">{odp?.blad && <p className="blad">{odp.blad}</p>}{odp?.ok && <p className="dobrze">{odp.ok}</p>}{odp?.haslo && <NoweHaslo {...odp} />}</div></form>;
}
const NoweHaslo = ({ login, haslo }: { login?: string; haslo?: string }) => <div className="haslo"><p>Zapisz te dane teraz. Hasło nie pokaże się drugi raz.</p><dl><dt>Login</dt><dd>{login}</dd><dt>Hasło</dt><dd>{haslo}</dd></dl></div>;
export function ResetHasla({ akcja }: { akcja: () => Promise<Odp> }) {
  const [odp, ustaw] = useState<Odp>(null), [trwa, start] = useTransition(), [pytam, pytaj] = useState(false);
  if (odp?.haslo) return <NoweHaslo {...odp} />;
  return pytam ? <span className="pewne">Stare hasło przestanie działać. <button disabled={trwa} onClick={() => start(async () => ustaw(await akcja()))}>Utwórz nowe</button><button onClick={() => pytaj(false)}>Anuluj</button></span> : <button onClick={() => pytaj(true)}>Nowe hasło</button>;
}

/** Przyciski obsługi: duży klawisz na telefonie albo panel boczny na liście klientów. Zapis idzie tą samą drogą */
export function Obsluga({ kod, stan: zSerwera, firma, wPanelu }: { kod: string; stan: Stan; firma: Wyglad; wPanelu?: { numer: string; od: string; historia: string; moze: boolean; przewin: boolean } }) {
  const r = useRouter(), [stan, ustaw] = useState(zSerwera), [info, powiedz] = useState<{ ok: boolean; tekst: string } | null>(null), [zajete, zajmij] = useState(false), [pewne, pytaj] = useState(false);
  const blokada = useRef(false);
  // Gdy kartę zmienił ktoś inny, po powrocie na stronę widać nowy stan
  useEffect(() => ustaw(s => (zSerwera.wersja >= s.wersja ? zSerwera : s)), [zSerwera]);
  // Na telefonie wybrana karta jest nad listą, więc trzeba do niej wrócić
  const miejsce = useRef<HTMLElement>(null), przewin = !!wPanelu?.przewin;
  useEffect(() => { if (przewin && matchMedia('(max-width: 820px)').matches) miejsce.current?.scrollIntoView({ block: 'start' }); }, [przewin]);
  const klik = async (a: Akcja) => {
    if (blokada.current) return; blokada.current = true; zajmij(true); pytaj(false); powiedz(null);
    const od = Date.now();
    try { const w = await zmien(kod, a, stan.wersja); powiedz(w); if (w.stan) ustaw(w.stan); }
    catch { powiedz({ ok: false, tekst: 'Brak połączenia. Sprawdź liczbę pieczątek, zanim klikniesz jeszcze raz.' }); r.refresh(); }
    // Przycisk wraca po 1,6 sekundy. Właściwą ochroną przed podwójną pieczątką jest serwer i baza
    if (wPanelu) r.refresh();
    setTimeout(() => { blokada.current = false; zajmij(false); }, a === 'dodaj' ? Math.max(0, 1600 - (Date.now() - od)) : 300);
  };
  const pelna = stan.pieczatki >= stan.prog, cofnijT = stan.cofnij === 'nagroda' ? 'Cofnij nagrodę' : 'Cofnij pieczątkę';
  const komunikat = <p className={info ? (info.ok ? 'pn-in ok' : 'pn-in nie') : 'pn-in'} role={info && !info.ok ? 'alert' : 'status'}>{info ? <><Ikona n={info.ok ? 'ok' : 'uwaga'} w={20} />{info.tekst}</> : zajete ? 'Zapisuję' : ''}</p>;
  const pytanie = <div className="pn-ak"><p>Klient dostał nagrodę? Karta wróci do zera. Cofnąć to może tylko właściciel.</p><button className="guzik glowny" disabled={zajete} onClick={() => klik('nagroda')}>Tak, wydana</button><button className="guzik lekki" onClick={() => pytaj(false)}>Jeszcze nie</button></div>;
  if (wPanelu) return <section aria-label={`Karta ${wPanelu.numer}`} className="pn-sz-k" ref={miejsce}><Swieze /><div className="pn-kp"><Karta f={{ ...firma, prog: stan.prog }} n={stan.pieczatki} /></div>
    <dl className="pn-dl"><div><dt>Karta</dt><dd className="nr">{wPanelu.numer}</dd></div><div><dt>Pieczątki</dt><dd>{stan.pieczatki} z {stan.prog}</dd></div><div><dt>Odebrane nagrody</dt><dd>{stan.nagrody}</dd></div><div><dt>Założona</dt><dd>{wPanelu.od}</dd></div></dl>{komunikat}
    {!wPanelu.moze ? <p className="pn-nota">Pieczątki dodaje obsługa tej firmy. Ty widzisz kartę tylko do wglądu.</p> : pewne ? pytanie : <div className="pn-ak">{pelna ? <button className="guzik glowny" disabled={zajete} onClick={() => pytaj(true)}>Wydaj nagrodę</button> : <button className="guzik glowny" disabled={zajete} onClick={() => klik('dodaj')}>+1 pieczątka</button>}<button className="guzik lekki" disabled={zajete || !stan.cofnij} onClick={() => klik('cofnij')}>{cofnijT}</button></div>}
    <p className="pn-nota"><a href={wPanelu.historia}>Historia tej karty</a></p></section>;
  return <section className="ob" aria-label="Pieczątki"><Swieze />
    <p className="ob-l"><b>{stan.pieczatki}</b> z {stan.prog}</p>
    <div className="ob-r" aria-hidden="true">{Array.from({ length: stan.prog }, (_, k) => <i key={k} className={k < stan.pieczatki ? 'j' : ''} />)}</div>
    <p className="ob-n">{pelna ? `Nagroda do wydania: ${mala(firma.nagroda)}` : `Do nagrody: ${pieczatek(stan.prog - stan.pieczatki)}`}</p>
    {komunikat}
    {pewne ? pytanie : <><button className={pelna ? 'klaw klaw-n ob-k' : 'klaw ob-k'} disabled={zajete} onClick={() => (pelna ? pytaj(true) : klik('dodaj'))}><span>{pelna ? 'Wydaj nagrodę' : <>+1<span className="ukryty"> pieczątka</span></>}</span></button>
      <button className="guzik lekki" disabled={zajete || !stan.cofnij} onClick={() => klik('cofnij')}>{cofnijT}</button></>}
  </section>;
}
/** Po powrocie na kartę przeglądarki albo cofnięciu strony pobiera aktualne dane, zamiast pokazywać zapamiętane */
export function Swieze() {
  const r = useRouter();
  useEffect(() => { const w = () => { if (!document.hidden) r.refresh(); }; document.addEventListener('visibilitychange', w); addEventListener('popstate', w); addEventListener('pageshow', w); return () => { document.removeEventListener('visibilitychange', w); removeEventListener('popstate', w); removeEventListener('pageshow', w); }; }, [r]);
  return null;
}

/** Karta na telefonie klienta odświeża się sama, gdy jest widoczna */
export function Odswiezaj() {
  const r = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) r.refresh(); }, 4000), w = () => { if (!document.hidden) r.refresh(); }; document.addEventListener('visibilitychange', w); return () => { clearInterval(t); document.removeEventListener('visibilitychange', w); }; }, [r]);
  return null;
}
export function Kopiuj({ tekst }: { tekst: string }) {
  const [jest, ustaw] = useState(false), [moze, sprawdz] = useState(false);
  // Przeglądarki pozwalają kopiować tylko na stronach z HTTPS i na localhost
  useEffect(() => sprawdz(!!navigator.clipboard), []);
  return moze ? <button className="guzik lekki" onClick={async () => { await navigator.clipboard.writeText(tekst); ustaw(true); }}>{jest ? 'Skopiowany' : 'Kopiuj kod'}</button> : null;
}
/** Pole na czytnik kodów podłączony do komputera: działa jak klawiatura, więc musi mieć kursor */
export function PoleCzytnika() {
  const ref = useRef<HTMLInputElement>(null); useEffect(() => { if (matchMedia('(pointer:fine)').matches) ref.current?.focus(); }, []);
  return <input ref={ref} id="kod" name="kod" autoComplete="off" autoCapitalize="none" spellCheck={false} required />;
}
