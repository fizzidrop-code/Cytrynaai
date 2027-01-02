'use client';
import { useEffect, useRef, useState } from 'react';
import { POKAZ } from '@/lib/projekty';
import { mala, pieczatek } from '@/lib/wyglad';
import { Karta } from '../Karta';
import { KodQR, Telefon } from '../Telefon';

const N = POKAZ.length;
/** Pierwszy ekran: karta w telefonie i jeden klawisz, który naprawdę ją zmienia */
export function Lada({ qr }: { qr: string }) {
  const [i, idz] = useState(0), [ile, ustaw] = useState(() => POKAZ.map((f, k) => (k === 0 ? f.prog - 3 : Math.ceil(f.prog * [.7, .5, .4, .75, .6, .4, .67][k])))), [wydana, wydaj] = useState(false);
  const czas = useRef<ReturnType<typeof setTimeout>>(undefined), f = POKAZ[i], n = ile[i], pelna = n >= f.prog;
  useEffect(() => () => clearTimeout(czas.current), []);
  const zmien = (v: number) => ustaw(s => s.map((x, k) => (k === i ? v : x)));
  const klik = () => {
    if (wydana) return;
    if (!pelna) return zmien(n + 1);
    wydaj(true); zmien(0); czas.current = setTimeout(() => { wydaj(false); idz((i + 1) % N); }, 1500);
  };
  const przejdz = (k: number) => { clearTimeout(czas.current); wydaj(false); idz((k + N) % N); };
  return <div className="lada" role="group" aria-label="Pokaz: karta w telefonie i klawisz pracownika">
    <div className="lada-t">{POKAZ.map((g, k) => { const d = ((k - i + N + 3) % N) - 3; return <button key={g.nazwa} type="button" className="lada-k" data-d={d} style={{ '--d': d } as React.CSSProperties} onClick={() => d && przejdz(k)} tabIndex={Math.abs(d) === 1 ? 0 : -1} aria-hidden={Math.abs(d) > 1 || undefined} aria-label={d ? `Pokaż kartę: ${g.branza}` : undefined}><Karta f={g} n={ile[k]} ozdoba={d !== 0} /></button>; })}</div>
    <Telefon className="lada-f"><div className="lada-m" /><div className="lada-i"><b>{wydana ? 'Nagroda wydana' : pelna ? `Nagroda czeka: ${mala(f.nagroda)}` : `Do nagrody: ${pieczatek(f.prog - n)}`}</b><KodQR svg={qr} /></div></Telefon>
    <div className="lada-p"><button type="button" className={pelna ? 'klaw klaw-n' : 'klaw'} onClick={klik} disabled={wydana}><span>{pelna ? 'Wydaj nagrodę' : '+1'}</span></button><p>{pelna ? 'Komplet. Teraz wydaj nagrodę.' : 'Naciśnij. Tak pracownik dodaje pieczątkę.'}</p></div>
    <p className="ukryty" role="status">{f.nazwa}: {n} z {f.prog}</p>
  </div>;
}
