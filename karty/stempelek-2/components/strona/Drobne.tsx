'use client';
import { useEffect, useRef, useState } from 'react';
import { Marka } from '../Marka';

const LINKI = [['#karty', 'Przykłady'], ['#jak', 'Jak działa'], ['#wlasciciel', 'Dla właściciela'], ['#pytania', 'Pytania']];
export function Gora() {
  const [otwarte, otworz] = useState(false), [zjechane, zjedz] = useState(false), ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const s = () => zjedz(scrollY > 8), k = (e: KeyboardEvent) => e.key === 'Escape' && otworz(false), p = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && otworz(false);
    s(); addEventListener('scroll', s, { passive: true }); addEventListener('keydown', k); addEventListener('pointerdown', p);
    return () => { removeEventListener('scroll', s); removeEventListener('keydown', k); removeEventListener('pointerdown', p); };
  }, []);
  return <header ref={ref} className={`gora${zjechane || otwarte ? ' zj' : ''}`}><Marka href="#start" />
    <nav id="menu" className={otwarte ? 'linki jest' : 'linki'} aria-label="Główna" onClick={() => otworz(false)}>{LINKI.map(([h, t]) => <a key={h} href={h}>{t}</a>)}<a className="log" href="/logowanie">Logowanie</a></nav>
    <a className="guzik maly" href="#kontakt">Zapytaj o kartę</a>
    <button className="menu" aria-expanded={otwarte} aria-controls="menu" aria-label="Menu" onClick={() => otworz(!otwarte)}><i /><i /></button></header>;
}

/** Pieczątki na karcie odbijają się po kolei dopiero wtedy, gdy karta pojawi się na ekranie */
export function NaWidoku({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const e = ref.current!; if (e.getBoundingClientRect().top < innerHeight) return;
    e.classList.add('czeka'); const o = new IntersectionObserver(([x]) => { if (x.isIntersecting) { e.classList.remove('czeka'); o.disconnect(); } }, { threshold: .45 }); o.observe(e); return () => o.disconnect();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

const dobryKontakt = (t: string) => /^\S+@\S+\.\S{2,}$/.test(t) || (/^[+\d\s()-]+$/.test(t) && t.replace(/\D/g, '').length >= 9);
type Pole = 'imie' | 'firma' | 'kontakt';
export function Zapytanie({ podglad }: { podglad?: boolean }) {
  const [bledy, zglos] = useState<Partial<Record<Pole, string>>>({}), [stan, ustaw] = useState<'pisze' | 'wysyla' | 'gotowe'>('pisze'), [info, powiedz] = useState(''), gotowe = useRef<HTMLDivElement>(null);
  useEffect(() => { if (stan === 'gotowe') gotowe.current?.focus(); }, [stan]);
  const sprawdz = (n: Pole, v: string) => (!v.trim() ? { imie: 'Wpisz imię.', firma: 'Wpisz nazwę firmy.', kontakt: 'Wpisz e-mail albo numer telefonu.' }[n] : n === 'kontakt' && !dobryKontakt(v.trim()) ? 'Sprawdź adres albo numer. Numer ma co najmniej 9 cyfr.' : '');
  const wyslij = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = e.currentTarget, d = Object.fromEntries(new FormData(f)) as Record<string, string>, b: Partial<Record<Pole, string>> = {};
    for (const n of ['imie', 'firma', 'kontakt'] as const) { const t = sprawdz(n, d[n]); if (t) b[n] = t; }
    zglos(b); powiedz(''); const pierwszy = Object.keys(b)[0]; if (pierwszy) { (f.elements.namedItem(pierwszy) as HTMLInputElement).focus(); return; }
    if (podglad) { powiedz('To podgląd wyglądu, więc nic nie zostało wysłane.'); return; }
    ustaw('wysyla');
    try { const o = await fetch('/api/zapytanie', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); if (o.ok) { ustaw('gotowe'); return; } powiedz((await o.json()).tekst); }
    catch { powiedz('Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.'); }
    ustaw('pisze');
  };
  if (stan === 'gotowe') return <div className="fo wyslane" ref={gotowe} tabIndex={-1} role="status"><h3>Dziękujemy, wiadomość dotarła</h3><p>Odpowiemy na podany e-mail albo numer telefonu.</p></div>;
  const pole = (n: Pole, opis: string, p: React.InputHTMLAttributes<HTMLInputElement>) => <div className={bledy[n] ? 'pole zle' : 'pole'}><label htmlFor={`f-${n}`}>{opis}</label><input id={`f-${n}`} name={n} {...p} aria-invalid={!!bledy[n]} aria-describedby={bledy[n] ? `${n}-b` : undefined} onChange={e => bledy[n] && zglos(b => ({ ...b, [n]: sprawdz(n, e.target.value) }))} onBlur={e => e.target.value && zglos(b => ({ ...b, [n]: sprawdz(n, e.target.value) }))} />{bledy[n] && <p className="blad" id={`${n}-b`}>{bledy[n]}</p>}</div>;
  return <form className="fo" noValidate onSubmit={wyslij}>{pole('imie', 'Imię', { maxLength: 60, autoComplete: 'given-name' })}{pole('firma', 'Nazwa firmy', { maxLength: 60, autoComplete: 'organization' })}{pole('kontakt', 'E-mail lub telefon', { maxLength: 120, autoComplete: 'email' })}
    <div className="pole"><label htmlFor="f-wiadomosc">Co sprzedajesz? <span>(nieobowiązkowe)</span></label><textarea id="f-wiadomosc" name="wiadomosc" rows={3} maxLength={2000} /></div>
    <div className="wyslij"><button className="guzik" disabled={stan === 'wysyla'}>{stan === 'wysyla' ? 'Wysyłam' : 'Wyślij zapytanie'}</button><p>Użyjemy tych danych tylko do odpowiedzi. <a href="/prywatnosc">Prywatność</a></p></div><p role="status" className="wynik">{info}</p></form>;
}
