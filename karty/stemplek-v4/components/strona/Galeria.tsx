'use client';
import { useState } from 'react';
import { PROJEKTY, POKAZ, type IdProjektu } from '@/lib/projekty';
import { mala, pieczatek } from '@/lib/wyglad';
import { Karta } from '../Karta';

const STANY = [['start', 'Nowa karta', 0], ['droga', 'W trakcie', .55], ['komplet', 'Komplet', 1]] as const;
/** Siedem projektów. Jeden przełącznik zmienia stan wszystkich kart naraz */
export function Galeria() {
  const [s, ustaw] = useState(1);
  return <>
    <div className="ga-g"><h2>Pieczątką jest to,<br />co sprzedajesz</h2><div><p>Każdą kartę projektujemy od zera: układ, pismo, kolory i sposób zbierania. Te siedem firm wymyśliliśmy.</p>
      <div className="wybor" role="group" aria-label="Stan kart">{STANY.map(([k, t], j) => <button key={k} type="button" aria-pressed={s === j} onClick={() => ustaw(j)}>{t}</button>)}</div></div></div>
    <ul className="ga">{POKAZ.map(f => <li key={f.nazwa} className={`ga-${f.projekt}`} style={{ '--k': f.tlo } as React.CSSProperties}><div className={f.projekt === 'kawa' || f.projekt === 'kregi' ? 'ga-k ga-dwie' : 'ga-k'}><Karta f={f} n={Math.round(f.prog * STANY[s][2])} />{(f.projekt === 'kawa' || f.projekt === 'kregi') && <Karta f={f} n={s === 2 ? 0 : f.prog} ozdoba />}</div>
      <div className="ga-o"><h3>{f.branza}</h3><p>{PROJEKTY[f.projekt as IdProjektu].pomysl}</p><p className="ga-z">{pieczatek(f.prog)}, potem {mala(f.nagroda)}</p></div></li>)}</ul></>;
}
