import { adresPubliczny } from '@/lib/adres';
import { ulozPlakat } from '@/lib/plakat';
import { RamaFirmy } from '@/components/Panel';
import { Naglowek } from '@/components/PanelCzesci';
import { adres, wymagajPanelu } from '@/lib/serwer';
import { mala, pieczatek } from '@/lib/wyglad';
export const metadata = { title: 'Plakat' };
export default async function Strona({ params }: { params: Promise<{ id: string }> }) {
  const { konto, firma: f } = await wymagajPanelu((await params).id, '/plakat'), url = `${await adres()}/d/${f.kod}`, gotowy = adresPubliczny(process.env.ADRES_STRONY), { dpi } = await ulozPlakat(f, url, gotowy, 60), p = `/plakat/${f.id}/plik`;
  return <RamaFirmy konto={konto} firma={f}><Naglowek t="Plakat" o="A4, do postawienia przy kasie" />
    <div className="pl"><img src={`${p}?jako=svg`} width="210" height="297" alt={`Plakat ${f.nazwa}: zbierz ${pieczatek(f.prog)}, nagroda ${mala(f.nagroda)}, kod QR`} />
      <div>{gotowy
        ? <><p className="stan">Gotowy do druku</p><a className="guzik glowny" href={p} download>Pobierz PDF</a><a className="guzik lekki" href={`${p}?jako=druk`} download>PDF dla drukarni (spad 3 mm)</a><p>Drukuj w skali 100%, na papierze A4.</p></>
        : <><p className="stan nie">Próbny, nie do druku</p><p>Kod prowadzi pod adres, który działa tylko u Ciebie. Wersja do druku pojawi się, gdy strona będzie w internecie, pod stałym adresem z https.</p><a className="guzik lekki" href={p} download>Pobierz próbny PDF</a></>}
        {!f.aktywna && <p className="blad">Karta tej firmy jest wyłączona. Po zeskanowaniu nikt nie założy karty.</p>}
        {dpi !== null && dpi < 150 && <p className="blad">Zdjęcie jest za małe na plakat ({dpi} dpi) i może wyjść nieostre. Wgraj większe, najlepiej szerokie na 2500 punktów.</p>}
        <dl className="pn-dl"><div><dt>Nagroda</dt><dd>{f.nagroda}</dd></div><div><dt>Pieczątki</dt><dd>{f.prog}</dd></div><div><dt>Adres w kodzie</dt><dd><a href={url}>{url}</a></dd></div></dl></div></div></RamaFirmy>;
}
