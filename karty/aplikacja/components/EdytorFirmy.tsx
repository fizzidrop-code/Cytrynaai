'use client';
import { startTransition, useActionState, useRef, useState } from 'react';
import type { Odp } from '@/app/akcje';
import type { Firma, Wyglad } from '@/lib/typy';
import { MAX_OBRAZ } from '@/lib/obrazy';
import { NAZWY_IKON } from '@/lib/ikony';
import { CZCIONKI, kontrast, odmiana } from '@/lib/wyglad';
import { KartaKlienta } from './Karta';

const NOWA: Wyglad & { branza: string; limit_dzienny: number; aktywna: number } = { nazwa: '', branza: '', nagroda: '', prog: 10, limit_dzienny: 5, tlo: '#2A2522', tekst: '#F6EFE6', znak: '#D9A066', ikona: 'kawa', czcionka: 'host', logo: null, zdjecie: null, zdjecie_cale: 0, aktywna: 1 };
const STANY = [['pusta', 'Bez pieczątek'], ['pol', 'Połowa'], ['komplet', 'Komplet'], ['po', 'Po nagrodzie']] as const;
export function EdytorFirmy({ firma, qr, akcja, rozpoczete }: { firma: Firma | null; qr: string; rozpoczete: number; akcja: (s: Odp, f: FormData) => Promise<Odp> }) {
  const [w, ustaw] = useState({ ...NOWA, ...firma }), [stan, pokaz] = useState<(typeof STANY)[number][0]>('pol'), [odp, wyslij, trwa] = useActionState(akcja, null), [zaDuzy, duzy] = useState(''), ref = useRef<HTMLFormElement>(null);
  const z = (p: Partial<typeof w>) => ustaw(s => ({ ...s, ...p })), ile = stan === 'pol' ? Math.ceil(w.prog / 2) : stan === 'komplet' ? w.prog : 0;
  const podglad = { ...w, nazwa: w.nazwa || 'Nazwa firmy', nagroda: w.nagroda || 'Nagroda' };
  const pole = (k: 'nazwa' | 'branza' | 'nagroda', opis: string, wzor: string) => <div className="pole"><label htmlFor={k}>{opis}</label><input id={k} name={k} value={w[k]} maxLength={40} required placeholder={wzor} onChange={e => z({ [k]: e.target.value })} /></div>;
  const kolor = (k: 'tlo' | 'tekst' | 'znak', opis: string) => <div className="pole kolor"><label htmlFor={k}>{opis}</label><input id={k} name={k} type="color" value={w[k].toLowerCase()} onChange={e => z({ [k]: e.target.value })} /><span>{w[k].toUpperCase()}</span></div>;
  const cofnijObraz = (k: 'logo' | 'zdjecie') => { const p = ref.current?.elements.namedItem(k) as HTMLInputElement; p.value = ''; z({ [k]: null, ...(k === 'zdjecie' ? { zdjecie_cale: 0 } : {}) }); };
  const obraz = (k: 'logo' | 'zdjecie', opis: string, pomoc: string) => <div className="pole obraz"><label htmlFor={k}>{opis}</label>
    {w[k] && <div className="ob-m"><img src={w[k]!.startsWith('blob:') ? w[k]! : `/plik/${w[k]}`} alt={`Obecne: ${opis.toLowerCase()}`} /><button type="button" className="link" onClick={() => cofnijObraz(k)}>Usuń</button></div>}
    <input id={k} name={k} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const p = e.target.files?.[0]; if (!p) return; if (p.size > MAX_OBRAZ) { e.target.value = ''; duzy(`${opis}: plik ma ponad 4 MB. Wybierz mniejszy.`); return; } duzy(''); z({ [k]: URL.createObjectURL(p), ...(k === 'zdjecie' ? { zdjecie_cale: 0 } : {}) }); }} /><small>{pomoc}</small>
    {firma?.[k] && !w[k] && <input type="hidden" name={k === 'logo' ? 'bez_logo' : 'bez_zdjecia'} value="1" />}</div>;
  const slabe = [kontrast(w.tekst, w.tlo) < 4.5 && 'Tekst słabo widać na tym tle.', kontrast(w.znak, w.tlo) < 1.6 && 'Pieczątki zlewają się z tłem.'].filter(Boolean);
  const zmiany = firma ? [w.prog !== firma.prog && rozpoczete > 0 && `${odmiana(rozpoczete, ['rozpoczęta karta skończy', 'rozpoczęte karty skończą', 'rozpoczętych kart skończy'])} się na starej liczbie pieczątek.`, w.nagroda !== firma.nagroda && rozpoczete > 0 && 'Nowa nagroda pojawi się od razu, także na rozpoczętych kartach.', (w.prog !== firma.prog || w.nagroda !== firma.nagroda) && 'Po zapisaniu wydrukuj nowy plakat.'].filter(Boolean) : [];
  return <div className="edytor">
    <form ref={ref} onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => wyslij(f)); }}>
      <fieldset><legend>Podstawowe informacje</legend>{pole('nazwa', 'Nazwa firmy', 'np. Kulka')}{pole('branza', 'Branża', 'np. Bubble tea')}
        {firma && <label className="haczyk"><input type="checkbox" name="aktywna" checked={!!w.aktywna} onChange={e => z({ aktywna: e.target.checked ? 1 : 0 })} /><span>Karta działa<small>Bez zaznaczenia nikt nie założy karty ani nie doda pieczątki.</small></span></label>}</fieldset>
      <fieldset><legend>Zasady programu</legend>{pole('nagroda', 'Nagroda', 'np. Darmowa bubble tea')}
        <div className="para"><div className="pole"><label htmlFor="prog">Pieczątki do nagrody</label><select id="prog" name="prog" value={w.prog} onChange={e => z({ prog: +e.target.value })}>{Array.from({ length: 10 }, (_, k) => <option key={k}>{k + 3}</option>)}</select></div>
          <div className="pole"><label htmlFor="limit_dzienny">Dzienny limit na kartę</label><input id="limit_dzienny" name="limit_dzienny" type="number" inputMode="numeric" min="0" max="50" required value={w.limit_dzienny} onChange={e => z({ limit_dzienny: e.target.value as unknown as number })} /><small>0 oznacza brak limitu.</small></div></div>{zmiany.map(s => <p key={String(s)} className="uwaga">{s}</p>)}</fieldset>
      <fieldset><legend>Wygląd karty</legend><div className="troje">{kolor('tlo', 'Tło')}{kolor('tekst', 'Tekst')}{kolor('znak', 'Pieczątki')}</div>{slabe.map(s => <p key={String(s)} className="blad">{s}</p>)}
        <div className="para"><div className="pole"><label htmlFor="ikona">Znak na pieczątce</label><select id="ikona" name="ikona" value={w.ikona} onChange={e => z({ ikona: e.target.value })}>{Object.entries(NAZWY_IKON).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="pole"><label htmlFor="czcionka">Krój nazwy</label><select id="czcionka" name="czcionka" value={w.czcionka} onChange={e => z({ czcionka: e.target.value })}>{Object.entries(CZCIONKI).map(([k, v]) => <option key={k} value={k}>{v.nazwa}</option>)}</select></div></div></fieldset>
      <fieldset><legend>Logo i zdjęcie</legend>{obraz('logo', 'Logo', 'PNG, JPG albo WebP do 4 MB. Najlepiej PNG bez tła. Bez logo pokażemy znak z pieczątki.')}
        {obraz('zdjecie', 'Zdjęcie na karcie i plakacie', 'Produkt tej firmy, najlepiej na środku. Do druku wybierz szerokie na co najmniej 1500 punktów.')}{zaDuzy && <p className="blad" role="alert">{zaDuzy}</p>}</fieldset>
      <div className="zapis"><button className="guzik" disabled={trwa}>{firma ? 'Zapisz zmiany' : 'Dodaj firmę'}</button><div role="status">{odp?.blad && <p className="blad">{odp.blad}</p>}{odp?.ok && <p className="dobrze">{odp.ok}</p>}</div></div>
    </form>
    <section className="podglady" aria-label="Podgląd karty"><h2>Podgląd karty</h2><div className="stany" role="group" aria-label="Stan karty">{STANY.map(([k, t]) => <button key={k} type="button" aria-pressed={stan === k} onClick={() => pokaz(k)}>{t}</button>)}</div>
      <div className="telefony"><figure><div className="tel ios"><img src="/wspolne/obrazy/ramka_ios.webp" alt="" /><div className="ekran"><KartaKlienta f={podglad} n={ile} nagrody={stan === 'po' ? 1 : 0} qr={qr} aktywna={!!w.aktywna} /></div></div><figcaption>iPhone</figcaption></figure>
        <figure><div className="tel android"><div className="ekran"><KartaKlienta f={podglad} n={ile} nagrody={stan === 'po' ? 1 : 0} qr={qr} aktywna={!!w.aktywna} android /></div></div><figcaption>Android</figcaption></figure></div></section>
  </div>;
}
