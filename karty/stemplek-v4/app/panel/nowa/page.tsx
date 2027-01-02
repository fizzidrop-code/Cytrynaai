import { zapiszFirme } from '@/app/akcje';
import { EdytorFirmy } from '@/components/EdytorFirmy';
import { RamaAdmina } from '@/components/Panel';
import { Naglowek } from '@/components/PanelCzesci';
import { adres, kodQR, wymagajAdmina } from '@/lib/serwer';
export default async function Strona() { const konto = await wymagajAdmina('/panel/nowa'); return <RamaAdmina konto={konto}><Naglowek t="Nowa firma" o="Podgląd zmienia się, gdy wypełniasz pola" /><EdytorFirmy firma={null} rozpoczete={0} qr={await kodQR(await adres())} akcja={zapiszFirme.bind(null, null)} /></RamaAdmina>; }
