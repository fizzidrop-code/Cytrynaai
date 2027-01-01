'use client';
import { startTransition, useActionState, useState } from 'react';
import type { Odp } from '@/app/akcje';
import type { Firma, Wyglad } from '@/lib/typy';
import { NAZWY_IKON } from '@/lib/ikony';
import { CZCIONKI, kontrast, pieczatek } from '@/lib/wyglad';
import { Karta } from './Karta';

const NOWA: Wyglad & { branza: string; limit_dzienny: number; aktywna: number } = { nazwa: '', branza: '', nagroda: '', prog: 10, limit_dzienny: 5, tlo: '#2A2522', tekst: '#F6EFE6', znak: '#D9A066', ikona: 'kawa', czcionka: 'host', logo: null, zdjecie: null, zdjecie_cale: 0, aktywna: 1 };
export function EdytorFirmy({ firma, qr, akcja }: { firma: Firma | null; qr: string; akcja: (s: Odp, f: FormData) => Promise<Odp> }) {
  const [w, ustaw] = useState({ ...NOWA, ...firma }), [n, pokaz] = useState(Math.ceil(w.prog * .6)), [odp, wyslij, trwa] = useActionState(akcja, null);
  const z = (p: Partial<typeof w>) => ustaw(s => ({ ...s, ...p })), ile = Math.min(n, w.prog);
  const podglad = { ...w, nazwa: w.nazwa || 'Nazwa firmy', nagroda: w.nagroda || 'Nagroda' };
  const pole = (k: 'nazwa' | 'branza' | 'nagroda', opis: string) => <div className="pole"><label htmlFor={k}>{opis}</label><input id={k} name={k} value={w[k]} maxLength={40} required onChange={e => z({ [k]: e.target.value })} /></div>;
  const kolor = (k: 'tlo' | 'tekst' | 'znak', opis: string) => <div className="pole kolor"><label htmlFor={k}>{opis}</label><input id={k} name={k} type="color" value={w[k].toLowerCase()} onChange={e => z({ [k]: e.target.value })} /><span>{w[k].toUpperCase()}</span></div>;
  const obraz = (k: 'logo' | 'zdjecie', opis: string, pomoc: string) => <div className="pole"><label htmlFor={k}>{opis}</label><input id={k} name={k} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const p = e.target.files?.[0]; z(p ? { [k]: URL.createObjectURL(p), ...(k === 'zdjecie' ? { zdjecie_cale: 0 } : {}) } : { [k]: firma?.[k] ?? null, ...(k === 'zdjecie' ? { zdjecie_cale: firma?.zdjecie_cale ?? 0 } : {}) }); }} /><small>{pomoc}</small></div>;
  const slabe = [kontrast(w.tekst, w.tlo) < 4.5 && 'Tekst słabo widać na tym tle.', kontrast(w.znak, w.tlo) < 1.6 && 'Pieczątki zlewają się z tłem.'].filter(Boolean);
  return <div className="edytor">
    <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => wyslij(f)); }}>
      {pole('nazwa', 'Nazwa firmy')}{pole('branza', 'Branża')}{pole('nagroda', 'Nagroda')}
      <div className="para"><div className="pole"><label htmlFor="prog">Pieczątki do nagrody</label><select id="prog" name="prog" value={w.prog} onChange={e => z({ prog: +e.target.value })}>{Array.from({ length: 10 }, (_, k) => <option key={k}>{k + 3}</option>)}</select></div>
        <div className="pole"><label htmlFor="limit_dzienny">Limit na kartę dziennie</label><input id="limit_dzienny" name="limit_dzienny" type="number" inputMode="numeric" min="0" max="50" required value={w.limit_dzienny} onChange={e => z({ limit_dzienny: +e.target.value })} /><small>0 oznacza brak limitu.</small></div></div>
      <div className="troje">{kolor('tlo', 'Tło')}{kolor('tekst', 'Tekst')}{kolor('znak', 'Pieczątki')}</div>{slabe.map(s => <p key={String(s)} className="blad">{s}</p>)}
      <div className="para"><div className="pole"><label htmlFor="ikona">Znak na pieczątce</label><select id="ikona" name="ikona" value={w.ikona} onChange={e => z({ ikona: e.target.value })}>{Object.entries(NAZWY_IKON).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div className="pole"><label htmlFor="czcionka">Krój nazwy</label><select id="czcionka" name="czcionka" value={w.czcionka} onChange={e => z({ czcionka: e.target.value })}>{Object.entries(CZCIONKI).map(([k, v]) => <option key={k} value={k}>{v.nazwa}</option>)}</select></div></div>
      {obraz('logo', 'Logo', 'Kwadratowy plik PNG, JPG albo WebP do 4 MB. Bez logo pokażemy znak z pieczątki.')}
      {firma?.logo && <label className="haczyk"><input type="checkbox" name="bez_logo" /> Usuń obecne logo</label>}
      {obraz('zdjecie', 'Zdjęcie na karcie', 'Najlepiej produkt na środku. Zdjęcie trafi na prawą stronę karty.')}
      {firma && <label className="haczyk"><input type="checkbox" name="aktywna" checked={!!w.aktywna} onChange={e => z({ aktywna: e.target.checked ? 1 : 0 })} /> Karta działa (bez zaznaczenia nikt nie doda pieczątki ani nie założy karty)</label>}
      <button className="guzik" disabled={trwa}>{firma ? 'Zapisz zmiany' : 'Dodaj firmę'}</button><div role="status">{odp?.blad && <p className="blad">{odp.blad}</p>}{odp?.ok && <p className="dobrze">{odp.ok}</p>}</div>
    </form>
    <div className="podglady"><div className="pole"><label htmlFor="ile">Podgląd: {pieczatek(ile)}</label><input id="ile" type="range" min="0" max={w.prog} value={ile} onChange={e => pokaz(+e.target.value)} /></div>
      <div className="telefony"><figure><div className="tel ios"><img src="/wspolne/obrazy/ramka_ios.webp" alt="" /><div className="ekran"><Karta f={podglad} n={ile} qr={qr} /></div></div><figcaption>iPhone</figcaption></figure>
        <figure><div className="tel android"><div className="ekran"><Karta f={podglad} n={ile} qr={qr} android /></div></div><figcaption>Android</figcaption></figure></div></div>
  </div>;
}
