import { Logo, Pieczatki, Zdjecie } from '@/components/Karta';
import { Drukuj } from '@/components/Klienckie';
import { adres, kodQR, wymagajPanelu } from '@/lib/serwer';
import { CZCIONKI, pieczatek } from '@/lib/wyglad';
export const metadata = { title: 'Plakat' };
export default async function Strona({ params }: { params: Promise<{ id: string }> }) {
  const { firma: f } = await wymagajPanelu((await params).id), url = `${await adres()}/d/${f.kod}`, lokalny = /\/\/(localhost|127\.|10\.|192\.168\.|172\.)/.test(url);
  return <main className="plakat-s"><div className="pasek"><a href={`/panel/${f.id}`}>Wróć do panelu</a><Drukuj /></div>
    {lokalny && <p className="uwaga">Ten kod działa tylko w Twojej sieci Wi-Fi i tylko do prób. Plakat do lokalu wydrukuj po uruchomieniu strony w internecie.</p>}
    <div className="plakat" style={{ '--tlo': f.tlo, '--tekst': f.tekst } as React.CSSProperties}><div>
      <Logo f={f} /><h1 style={{ font: (CZCIONKI[f.czcionka] ?? CZCIONKI.host).css }}>Zbierz {pieczatek(f.prog)}</h1><p className="nag">Nagroda: {f.nagroda.charAt(0).toLowerCase() + f.nagroda.slice(1)}</p>
      <div className="pl-zd"><Zdjecie f={f} /><Pieczatki f={f} n={0} /></div>
      <div className="pl-d"><span className="qr" dangerouslySetInnerHTML={{ __html: await kodQR(url) }} /><p>Zeskanuj aparatem w telefonie i&nbsp;załóż kartę. Bez aplikacji i&nbsp;bez podawania danych.</p></div></div></div></main>;
}
