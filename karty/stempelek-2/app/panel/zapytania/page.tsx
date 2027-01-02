import { usunZapytanie, zalatwZapytanie } from '@/app/akcje';
import { Guzik } from '@/components/Klienckie';
import { Naglowek, RamaAdmina } from '@/components/Panel';
import { baza } from '@/lib/baza';
import { kiedy } from '@/lib/czas';
import { wymagajAdmina } from '@/lib/serwer';
export default async function Strona() {
  const konto = await wymagajAdmina('/panel/zapytania'), { rows } = await (await baza()).execute('SELECT * FROM zapytania ORDER BY zalatwione, id DESC LIMIT 200');
  return <RamaAdmina konto={konto}><Naglowek t="Zapytania" o="Wiadomości z formularza na stronie" />{rows.length ? <ul className="pn-li">{rows.map(z => { const id = Number(z.id), zal = !!z.zalatwione; return <li key={id} className={zal ? 'wyl za' : 'za'}><div><b>{String(z.firma)}</b><small>{String(z.imie)}, {kiedy(Number(z.czas))}</small><p><a href={String(z.kontakt).includes('@') ? `mailto:${z.kontakt}` : `tel:${String(z.kontakt).replace(/[^+\d]/g, '')}`}>{String(z.kontakt)}</a></p>{!!z.wiadomosc && <p className="wiad">{String(z.wiadomosc)}</p>}</div>
    <div className="pn-ak"><form action={zalatwZapytanie.bind(null, id, !zal)}><Guzik className="link">{zal ? 'Przywróć' : 'Załatwione'}</Guzik></form>{zal && <form action={usunZapytanie.bind(null, id)}><Guzik className="link">Usuń</Guzik></form>}</div></li>; })}</ul> : <p className="pn-pusto">Nie ma jeszcze żadnych wiadomości.</p>}</RamaAdmina>;
}
