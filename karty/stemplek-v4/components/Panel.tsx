'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { wyloguj } from '@/app/akcje';
import type { Firma, Konto } from '@/lib/typy';
import { Guzik } from './Klienckie';
import { Ikona } from './Ikona';
import { Marka } from './Znak';

type Link3 = [href: string, nazwa: string, ikona: string];
function Rama({ gora, linki, konto, wroc, children }: { gora: React.ReactNode; linki: Link3[]; konto: Konto; wroc?: boolean; children: React.ReactNode }) {
  const tu = usePathname(), nav = useRef<HTMLElement>(null);
  // Na telefonie zakładki się przewijają: otwarta ma być widoczna
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - 60; }, [tu]);
  return <div className="pn"><aside className="pn-b">{gora}<nav ref={nav} aria-label="Panel">{linki.map(([href, t, i]) => <Link key={href} href={href} aria-current={tu === href ? 'page' : undefined}><Ikona n={i} />{t}</Link>)}</nav>
    <div className="pn-bd">{wroc && <Link href="/panel">Lista firm</Link>}{konto.rola === 'wlasciciel' && <Link href="/obsluga"><Ikona n="skan" />Skanowanie</Link>}<form action={wyloguj}><Guzik className="">Wyloguj</Guzik></form></div></aside><main className="pn-m">{children}</main></div>;
}
export const RamaAdmina = ({ konto, children }: { konto: Konto; children: React.ReactNode }) => <Rama konto={konto} gora={<Marka href="/panel" />} linki={[['/panel', 'Firmy', 'firmy'], ['/panel/zapytania', 'Zapytania', 'zapytania']]}>{children}</Rama>;
export function RamaFirmy({ konto, firma: f, children }: { konto: Konto; firma: Firma; children: React.ReactNode }) {
  const p = `/panel/${f.id}`, admin = konto.rola === 'admin';
  return <Rama konto={konto} wroc={admin} gora={<div className="pn-f"><span className="pn-kw" style={{ background: f.tlo }} /><b>{f.nazwa}</b></div>}
    linki={[[p, 'Klienci', 'klienci'], [`${p}/historia`, 'Historia', 'historia'], [`${p}/statystyki`, 'Statystyki', 'statystyki'], [`${p}/obsluga`, 'Obsługa', 'obsluga'], ...(admin ? [[`${p}/karta`, 'Karta', 'karta'] as Link3] : []), [`/plakat/${f.id}`, 'Plakat', 'plakat']]}>{children}</Rama>;
}
