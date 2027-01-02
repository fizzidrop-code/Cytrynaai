'use client';
import { useRef, useState } from 'react';
import { POKAZ } from '@/lib/projekty';
import { mala, pieczatek } from '@/lib/wyglad';
import { Karta } from '../Karta';
import { KodQR, Telefon } from '../Telefon';

const f = POKAZ[1];
const KROKI = [['Klient skanuje plakat', 'Zwykłym aparatem w telefonie. Niczego nie instaluje.'], ['Zakłada kartę', 'Jednym kliknięciem, bez podawania imienia i numeru.'], ['Pokazuje kod przy kasie', 'Pracownik skanuje go swoim telefonem.'], ['Dostaje pieczątkę', 'Karta klienta zmienia się sama po kilku sekundach.'], ['Odbiera nagrodę', 'Pracownik ją wydaje, a karta wraca do zera.']];
type Wpis = { id: number; t: string; n: number };
/** Próba całej drogi: plakat, telefon klienta i telefon pracownika. Działa tylko w przeglądarce, niczego nie zapisuje */
export function Kasa({ qr }: { qr: string }) {
  const [krok, ustaw] = useState(0), [n, licz] = useState(0), [nagrody, nagr] = useState(0), [log, pisz] = useState<Wpis[]>([]), nr = useRef(0);
  const wpis = (t: string, ile: number) => pisz(l => [{ id: ++nr.current, t, n: ile }, ...l].slice(0, 4));
  const plus = () => { if (n >= f.prog) return; licz(n + 1); wpis('Dodana pieczątka', n + 1); ustaw(n + 1 >= f.prog ? 4 : 3); };
  const cofnij = () => { if (!n || log[0]?.t !== 'Dodana pieczątka') return; licz(n - 1); wpis('Cofnięta pieczątka', n - 1); ustaw(3); };
  const wydaj = () => { licz(0); nagr(nagrody + 1); wpis('Wydana nagroda', 0); ustaw(4); };
  const odNowa = () => { ustaw(0); licz(0); nagr(0); pisz([]); };
  const pelna = n >= f.prog, plakat = <div className="plakat-m" style={{ background: f.tlo, color: f.tekst }}><b>{f.nazwa}</b><strong>Zbierz {f.prog},<br />pizza gratis</strong><div className="plakat-o"><img src="/karty/pizza.webp" width="900" height="900" alt="" /></div><div className="plakat-q"><KodQR svg={qr} /><span>Zeskanuj aparatem i załóż kartę</span></div></div>;
  return <div className="kasa">
    <div className="kasa-g"><h2>Przejdź całą drogę od plakatu do nagrody</h2><p>Klikaj przyciski na ekranach. To próba, więc nic się nie zapisuje.</p></div>
    <ol className="kasa-l">{KROKI.map(([t, o], k) => <li key={t} className={k < krok ? 'po' : ''} aria-current={k === krok ? 'step' : undefined}><b>{t}</b><span>{o}</span></li>)}</ol>
    <div className="kasa-s" data-k={krok}>
      <div className="kasa-p">{plakat}
        {krok > 0 && <button type="button" className="guzik ciemny" onClick={odNowa}>Zacznij od nowa</button>}<span className="kasa-n">Plakat przy kasie</span></div>
      <Telefon podpis="Telefon klienta"><div className="ek">{krok === 0 ? <div className="ap">{plakat}<button type="button" className="guzik glowny mruga" onClick={() => ustaw(1)}>Zeskanuj plakat</button></div>
        : krok === 1 ? <div className="ek-w"><b>Zbierz {pieczatek(f.prog)}</b><p>Nagroda: {mala(f.nagroda)}</p><button type="button" className="guzik glowny mruga" onClick={() => ustaw(2)}>Załóż kartę</button><Karta f={f} n={0} /></div>
          : <div className="ek-w"><Karta f={f} n={n} /><p className={pelna ? 'ek-i pelna' : 'ek-i'}>{pelna ? <><b>Nagroda czeka</b>Pokaż kartę przy kasie.</> : <><b>{!n && nagrody ? 'Nagroda odebrana' : `Do nagrody: ${pieczatek(f.prog - n)}`}</b>Pokaż ten kod przy kasie.</>}</p><KodQR svg={qr} /></div>}</div></Telefon>
      <Telefon android podpis="Telefon pracownika"><div className="ek">{krok < 2 ? <div className="ek-w ek-sk"><div className="celownik"><div className="kod pusty" /></div><p className="ek-p">Czeka na kod klienta. Przyciski pojawią się po zeskanowaniu.</p></div>
        : krok === 2 ? <div className="ek-w ek-sk"><div className="celownik"><KodQR svg={qr} /></div><button type="button" className="guzik glowny mruga" onClick={() => ustaw(3)}>Zeskanuj kod klienta</button></div>
          : <div className="ek-w"><p className="ob-l"><b>{n}</b> z {f.prog}</p><div className="ob-r" aria-hidden="true">{Array.from({ length: f.prog }, (_, k) => <i key={k} className={k < n ? 'j' : ''} />)}</div>
            <button type="button" className={pelna ? 'klaw klaw-s klaw-n' : 'klaw klaw-s'} onClick={pelna ? wydaj : plus}><span>{pelna ? 'Wydaj nagrodę' : '+1'}</span></button><button type="button" className="guzik lekki" onClick={cofnij} disabled={!n || log[0]?.t !== 'Dodana pieczątka'}>Cofnij pieczątkę</button>
            <ul className="ek-l" role="log" aria-label="Historia">{log.map(w => <li key={w.id}>{w.t}<span>{w.n} z {f.prog}</span></li>)}</ul></div>}</div></Telefon>
    </div></div>;
}
