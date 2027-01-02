import { adresPubliczny } from '@/lib/adres';
import { jakoPdf, jakoSvg, ulozPlakat } from '@/lib/plakat';
import { adres, wymagajPanelu } from '@/lib/serwer';

/** ?jako=svg to podgląd, ?jako=druk to PDF ze spadem dla drukarni, bez dopisku zwykły PDF A4 */
export async function GET(r: Request, { params }: { params: Promise<{ id: string }> }) {
  const { firma: f } = await wymagajPanelu((await params).id), jako = new URL(r.url).searchParams.get('jako');
  // Gotowość wynika tylko z ustawienia serwera, nigdy z adresu wpisanego w przeglądarce
  const gotowy = adresPubliczny(process.env.ADRES_STRONY), url = `${await adres()}/d/${f.kod}`;
  if (jako === 'svg') return new Response(jakoSvg(await ulozPlakat(f, url, gotowy, 150)), { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, no-store' } });
  if (jako === 'druk' && !gotowy) return Response.json({ tekst: 'Plik dla drukarni powstanie dopiero, gdy strona będzie działać w internecie.' }, { status: 409 });
  const nazwa = `${gotowy ? 'plakat' : 'PROBNY-plakat'}-${f.nazwa.replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[^a-zA-Z0-9 ]/g, '').trim().replace(/ +/g, '-').toLowerCase() || f.id}${jako === 'druk' ? '-drukarnia' : ''}.pdf`;
  const pdf = await jakoPdf(await ulozPlakat(f, url, gotowy), `${gotowy ? 'Plakat' : 'Próbny plakat'} ${f.nazwa}`, jako === 'druk');
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${nazwa}"`, 'Cache-Control': 'private, no-store' } });
}
