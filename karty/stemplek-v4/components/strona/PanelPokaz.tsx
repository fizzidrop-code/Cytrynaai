'use client';
import { useState } from 'react';
import { POKAZ } from '@/lib/projekty';
import { odmiana } from '@/lib/wyglad';
import { Karta } from '../Karta';
import { Ikona } from '../Ikona';
import { Kropki, Slupki } from '../Dane';

const f = POKAZ[0];
type K = { nr: string; n: number; nagrody: number; kiedy: string };
type H = { id: number; typ: 'dodaj' | 'cofnij' | 'nagroda'; nr: string; n: number; kto: string; kiedy: string };
const KARTY: K[] = [['7KM2QX', 7, 1, 'dziś, 12:31'], ['RT94HA', 10, 2, 'dziś, 12:18'], ['BN6WYC', 3, 0, 'dziś, 11:52'], ['5FJX8P', 9, 0, 'dziś, 10:40'], ['DQ3VMT', 1, 0, 'dziś, 9:15'], ['HA7ZKE', 6, 4, 'wczoraj, 17:03'], ['W2CPRN', 10, 0, 'wczoraj, 15:26']].map(([nr, n, nagrody, kiedy]) => ({ nr, n, nagrody, kiedy }) as K);
const HIST: H[] = [['dodaj', '7KM2QX', 7, 'Ola', 'dziś, 12:31'], ['dodaj', 'RT94HA', 10, 'Ola', 'dziś, 12:18'], ['cofnij', 'BN6WYC', 3, 'Marek', 'dziś, 11:53'], ['dodaj', 'BN6WYC', 4, 'Marek', 'dziś, 11:52'], ['dodaj', '5FJX8P', 9, 'Ola', 'dziś, 10:40'], ['nagroda', 'DQ3VMT', 0, 'Marek', 'wczoraj, 18:20']].map(([typ, nr, n, kto, kiedy], id) => ({ id: -id, typ, nr, n, kto, kiedy }) as H);
const DNI = [['pon', 31], ['wt', 28], ['śr', 35], ['czw', 42], ['pt', 57], ['sob', 64], ['dziś', 18]].map(([nazwa, n]) => ({ nazwa: String(nazwa), n: Number(n) }));
const ZAKLADKI = [['klienci', 'Klienci'], ['historia', 'Historia'], ['statystyki', 'Statystyki'], ['obsluga', 'Obsługa']] as const;
const NAZWY = { dodaj: 'Dodana pieczątka', cofnij: 'Cofnięta pieczątka', nagroda: 'Wydana nagroda' };
/** Panel właściciela na przykładowych danych. Korzysta z tych samych stylów i części co prawdziwy */
export function PanelPokaz() {
  const [z, idz] = useState<(typeof ZAKLADKI)[number][0]>('klienci'), [karty, ustaw] = useState(KARTY), [wyb, wybierz] = useState('7KM2QX'), [hist, pisz] = useState(HIST), [q, szukaj] = useState(''), [konta, przel] = useState({ Ola: true, Marek: true, Iga: false });
  const k = karty.find(x => x.nr === wyb)!, pelna = k.n >= f.prog, ost = hist.find(h => h.nr === k.nr), moznaCofnac = ost?.typ === 'dodaj' && k.n > 0;
  const zmien = (typ: H['typ']) => { const n = typ === 'dodaj' ? k.n + 1 : typ === 'cofnij' ? k.n - 1 : 0; ustaw(s => s.map(x => (x.nr === k.nr ? { ...x, n, nagrody: x.nagrody + (typ === 'nagroda' ? 1 : 0), kiedy: 'przed chwilą' } : x))); pisz(s => [{ id: s.length + 1, typ, nr: k.nr, n, kto: 'Ty', kiedy: 'przed chwilą' }, ...s]); };
  const lista = karty.filter(x => x.nr.includes(q.toUpperCase().trim())), razem = DNI.reduce((a, d) => a + d.n, 0);
  return <div className="pn pn-pokaz"><aside className="pn-b"><div className="pn-f"><span className="pn-kw" style={{ background: f.tlo }} /><b>{f.nazwa}</b></div><nav aria-label="Przykładowy panel">{ZAKLADKI.map(([id, t]) => <button key={id} type="button" aria-pressed={z === id} onClick={() => idz(id)}><Ikona n={id} />{t}</button>)}</nav><p className="pn-dd">Przykładowe dane</p></aside>
    <div className="pn-m">{z === 'klienci' && <div className="pn-dwa"><div><div className="pn-g"><div><h3>Klienci</h3><p>{odmiana(karty.length, ['karta', 'karty', 'kart'])}</p></div><label className="pn-sz"><span className="ukryty">Szukaj po numerze karty</span><Ikona n="szukaj" /><input type="search" value={q} onChange={e => szukaj(e.target.value)} placeholder="Numer karty" maxLength={6} /></label></div>
      {lista.length ? <ul className="pn-ka">{lista.map(x => <li key={x.nr}><button type="button" aria-pressed={x.nr === wyb} onClick={() => wybierz(x.nr)}><b className="nr">{x.nr}</b><Kropki n={x.n} z={f.prog} /><span className="pn-ki">{x.kiedy}</span></button></li>)}</ul> : <p className="pn-pusto">Nie ma karty z takim numerem.</p>}</div>
      <section className="pn-sz-k" aria-label={`Karta ${k.nr}`}><div className="pn-kp"><Karta f={f} n={k.n} /></div><dl className="pn-dl"><div><dt>Karta</dt><dd className="nr">{k.nr}</dd></div><div><dt>Odebrane nagrody</dt><dd>{k.nagrody}</dd></div></dl>
        <div className="pn-ak">{pelna ? <button type="button" className="guzik glowny" onClick={() => zmien('nagroda')}>Wydaj nagrodę</button> : <button type="button" className="guzik glowny" onClick={() => zmien('dodaj')}>+1 pieczątka</button>}<button type="button" className="guzik lekki" disabled={!moznaCofnac} onClick={() => zmien('cofnij')}>Cofnij</button></div></section></div>}
    {z === 'historia' && <><div className="pn-g"><div><h3>Historia</h3><p>Kto, kiedy i co zrobił</p></div></div><ul className="pn-h">{hist.slice(0, 8).map(h => <li key={h.id} data-t={h.typ}><i aria-hidden="true">{h.typ === 'dodaj' ? '+1' : h.typ === 'cofnij' ? '−1' : <Ikona n="prezent" />}</i><b>{NAZWY[h.typ]}</b><span className="nr">{h.nr}</span><span>{h.kto}</span><span className="pn-ki">{h.kiedy}</span></li>)}</ul></>}
    {z === 'statystyki' && <><div className="pn-g"><div><h3>Statystyki</h3><p>Ostatnie 7 dni</p></div></div><dl className="pn-sl"><div><dt>Dodane pieczątki</dt><dd>{razem}</dd></div><div><dt>Wydane nagrody</dt><dd>21</dd></div><div><dt>Nowe karty</dt><dd>34</dd></div></dl><Slupki dni={DNI} /></>}
    {z === 'obsluga' && <><div className="pn-g"><div><h3>Obsługa</h3><p>Każda osoba ma własne konto</p></div></div><ul className="pn-os">{(Object.keys(konta) as (keyof typeof konta)[]).map(o => <li key={o}><div><b>{o}</b><small>{konta[o] ? 'Może dodawać pieczątki' : 'Konto wyłączone'}</small></div><button type="button" className="prz" role="switch" aria-checked={konta[o]} aria-label={`Konto: ${o}`} onClick={() => przel(s => ({ ...s, [o]: !s[o] }))}><i /></button></li>)}</ul></>}</div></div>;
}
