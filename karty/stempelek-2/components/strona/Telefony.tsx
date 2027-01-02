'use client';
import { useEffect, useRef, useState } from 'react';
import { KartaKlienta } from '../Karta';
import { Telefon } from '../Telefon';
import { KULKA, ROLEK, SPOKOJ } from '@/lib/przyklady';

const FIRMY = [ROLEK, KULKA, SPOKOJ];
/** Trzy telefony z pierwszego ekranu. Na wąskim ekranie przesuwa się je palcem w lewo i w prawo */
export function Telefony({ qr }: { qr: string }) {
  const ref = useRef<HTMLDivElement>(null), [n, ustawN] = useState(KULKA.n - 1);
  // Po wejściu na stronę na środkowej karcie odbija się jedna pieczątka
  useEffect(() => { const t = setTimeout(() => ustawN(KULKA.n), 1500); return () => clearTimeout(t); }, []);
  useEffect(() => przesuwanie(ref.current!), []);
  return <div ref={ref} className="trzy" role="region" aria-label="Przykładowe karty trzech firm" tabIndex={0}>{FIRMY.map((f, i) => <div key={f.id} className={`t t${i}`} role="img" aria-label={`Karta ${f.nazwa}: ${f.n} z ${f.prog} pieczątek`}><div aria-hidden="true"><Telefon><KartaKlienta f={f} n={f === KULKA ? n : f.n} nagrody={0} qr={qr} /></Telefon></div></div>)}</div>;
}

type Palec = { id: number; x: number; y: number; p: number; rusza: boolean; slad: { t: number; x: number }[]; szer: number };
function przesuwanie(t: HTMLDivElement) {
  const tel = [...t.children] as HTMLElement[], waski = matchMedia('(max-width:819px)'), spokojnie = matchMedia('(prefers-reduced-motion:reduce)'), koniec = new AbortController(), o = { signal: koniec.signal };
  let p = 1, klatka = 0, palec: Palec | null = null;
  const ustaw = (x: number) => { p = x; t.style.setProperty('--p', x.toFixed(4)); tel.forEach((e, i) => e.style.setProperty('--d', Math.min(1, Math.abs(x - i)).toFixed(4))); };
  // Dojazd do najbliższego telefonu: sprężyna bez odbijania, zaczyna z prędkością palca
  const dojedz = (cel: number, v = 0) => {
    cancelAnimationFrame(klatka); if (spokojnie.matches) return ustaw(cel);
    const w = 13, x0 = p - cel, b = v + w * x0, start = performance.now();
    const krok = (teraz: number) => { const s = Math.max(0, teraz - start) / 1000; if (s > .9) return ustaw(cel); ustaw(cel + (x0 + b * s) * Math.exp(-w * s)); klatka = requestAnimationFrame(krok); };
    klatka = requestAnimationFrame(krok);
  };
  t.addEventListener('pointerdown', e => {
    if (!waski.matches || palec || e.button) return;
    cancelAnimationFrame(klatka);
    palec = { id: e.pointerId, x: e.clientX, y: e.clientY, p, rusza: false, slad: [], szer: tel[1].getBoundingClientRect().left - tel[0].getBoundingClientRect().left };
    t.setPointerCapture(e.pointerId);
  }, o);
  t.addEventListener('pointermove', e => {
    if (palec?.id !== e.pointerId) return;
    const dx = e.clientX - palec.x, dy = e.clientY - palec.y;
    if (!palec.rusza) { // dopóki nie wiadomo, czy ruch jest w bok, czy to przewijanie strony
      if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(dy)) return;
      palec.rusza = true; palec.x = e.clientX;
    }
    const x = palec.p - (e.clientX - palec.x) / palec.szer;
    palec.slad = [...palec.slad.filter(k => e.timeStamp - k.t < 90), { t: e.timeStamp, x: e.clientX }];
    ustaw(x < 0 ? x * .3 : x > 2 ? 2 + (x - 2) * .3 : x); // za ostatnim telefonem stawia opór
  }, o);
  const pusc = (e: PointerEvent) => {
    if (palec?.id !== e.pointerId) return;
    const { p: od, rusza, slad, szer } = palec, a = slad[0], z = slad.at(-1); palec = null;
    // Prędkość z ostatnich 90 ms. Przerwany gest (strona przejęła przewijanie) jej nie ma
    const v = rusza && a && z && e.type === 'pointerup' && z.t - a.t > 8 && e.timeStamp - z.t < 90 ? (a.x - z.x) / szer / (z.t - a.t) * 1000 : 0;
    const skad = Math.round(od), cel = Math.abs(v) > .6 ? (v > 0 ? Math.floor(p) + 1 : Math.ceil(p) - 1) : Math.abs(p - skad) > .28 ? skad + Math.sign(p - skad) : skad;
    dojedz(Math.max(0, Math.min(2, cel)), Math.max(-9, Math.min(9, v)));
  };
  t.addEventListener('pointerup', pusc, o); t.addEventListener('pointercancel', pusc, o);
  t.addEventListener('keydown', e => { const k = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key]; if (k && waski.matches) { e.preventDefault(); dojedz(Math.max(0, Math.min(2, Math.round(p) + k))); } }, o);
  return () => { koniec.abort(); cancelAnimationFrame(klatka); };
}
