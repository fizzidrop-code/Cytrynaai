'use client';
import { useRouter } from 'next/navigation';
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { zmien, type Odp } from '@/app/akcje';
import type { Akcja, Stan } from '@/lib/karty';
import { mala, pieczatek } from '@/lib/wyglad';

export function Guzik({ children, className = 'guzik', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus(); return <button type="submit" {...p} className={className} disabled={pending || p.disabled}>{children}</button>;
}
/** Formularz z komunikatem o błędzie. Pokazuje też jednorazowo nowe hasło. Po błędzie wpisane pola zostają */
export function Formularz({ akcja, guzik, children, dalej, className }: { akcja: (s: Odp, f: FormData) => Promise<Odp>; guzik: string; children: React.ReactNode; dalej?: string; className?: string }) {
  const [odp, wyslij, trwa] = useActionState(akcja, null), ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (odp?.haslo) ref.current?.reset(); }, [odp]);
  return <form ref={ref} className={className} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => wyslij(f)); }}>
    {dalej && <input type="hidden" name="dalej" value={dalej} />}{children}
    <button className="guzik" disabled={trwa}>{guzik}</button>
    <div role="status">{odp?.blad && <p className="blad">{odp.blad}</p>}{odp?.ok && <p className="dobrze">{odp.ok}</p>}{odp?.haslo && <NoweHaslo {...odp} />}</div></form>;
}
const NoweHaslo = ({ login, haslo }: { login?: string; haslo?: string }) => <div className="haslo"><p>Zapisz te dane teraz. Hasło nie pokaże się drugi raz.</p><dl><dt>Login</dt><dd>{login}</dd><dt>Hasło</dt><dd>{haslo}</dd></dl></div>;
export function ResetHasla({ akcja }: { akcja: () => Promise<Odp> }) {
  const [odp, ustaw] = useState<Odp>(null), [trwa, start] = useTransition(), [pytam, pytaj] = useState(false);
  if (odp?.haslo) return <NoweHaslo {...odp} />;
  return pytam ? <span className="pewne">Stare hasło przestanie działać. <button disabled={trwa} onClick={() => start(async () => ustaw(await akcja()))}>Utwórz nowe</button><button onClick={() => pytaj(false)}>Anuluj</button></span> : <button onClick={() => pytaj(true)}>Nowe hasło</button>;
}

const Znak = ({ ok }: { ok: boolean }) => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ok ? 'm5 12.5 4.500 4.500L19 7.500' : 'M12 6.500v7M12 17.500v.01'} /></svg>;
/** Ekran pracownika po zeskanowaniu karty */
export function Obsluga({ kod, stan: zSerwera, nagroda }: { kod: string; stan: Stan; nagroda: string }) {
  const r = useRouter(), [stan, ustaw] = useState(zSerwera), [info, powiedz] = useState<{ ok: boolean; tekst: string } | null>(null), [zajete, zajmij] = useState(false), [pewne, pytaj] = useState(false);
  const blokada = useRef(false);
  // Gdy kartę zmienił ktoś inny, po powrocie na stronę widać nowy stan
  useEffect(() => ustaw(s => (zSerwera.wersja >= s.wersja ? zSerwera : s)), [zSerwera]);
  const klik = async (a: Akcja) => {
    if (blokada.current) return; blokada.current = true; zajmij(true); pytaj(false); powiedz(null);
    const od = Date.now();
    try { const w = await zmien(kod, a, stan.wersja); powiedz(w); if (w.stan) ustaw(w.stan); }
    catch { powiedz({ ok: false, tekst: 'Brak połączenia. Sprawdź liczbę pieczątek, zanim klikniesz jeszcze raz.' }); r.refresh(); }
    // Przycisk wraca po 1,6 sekundy. Właściwą ochroną przed podwójną pieczątką jest serwer i baza
    setTimeout(() => { blokada.current = false; zajmij(false); }, a === 'dodaj' ? Math.max(0, 1600 - (Date.now() - od)) : 300);
  };
  const pelna = stan.pieczatki >= stan.prog;
  return <section className="ob" aria-label="Pieczątki"><Swieze />
    <p className="ob-l"><b>{stan.pieczatki}</b> z {stan.prog}</p>
    <div className="ob-r" aria-hidden="true">{Array.from({ length: stan.prog }, (_, k) => <i key={k} className={k < stan.pieczatki ? 'j' : ''} />)}</div>
    <p className="ob-n">{pelna ? `Nagroda do wydania: ${mala(nagroda)}` : `Do nagrody: ${pieczatek(stan.prog - stan.pieczatki)}`}</p>
    <p className={info ? (info.ok ? 'ob-i ok' : 'ob-i nie') : 'ob-i'} role={info && !info.ok ? 'alert' : 'status'}>{info ? <><Znak ok={info.ok} />{info.tekst}</> : zajete ? 'Zapisuję' : ''}</p>
    {pewne ? <div className="ob-b"><p>Klient dostał nagrodę? Karta wróci do zera. Cofnąć to może tylko właściciel.</p><button className="gl" disabled={zajete} onClick={() => klik('nagroda')}>Tak, wydana</button><button onClick={() => pytaj(false)}>Jeszcze nie</button></div>
      : <div className="ob-b">{pelna ? <button className="gl" disabled={zajete} onClick={() => pytaj(true)}>Wydaj nagrodę</button> : <button className="gl" disabled={zajete} onClick={() => klik('dodaj')}>+1 pieczątka</button>}
        <button disabled={zajete || !stan.cofnij} onClick={() => klik('cofnij')}>{stan.cofnij === 'nagroda' ? 'Cofnij nagrodę' : 'Cofnij pieczątkę'}</button>
        {!pelna && <button disabled>Wydaj nagrodę</button>}</div>}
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
