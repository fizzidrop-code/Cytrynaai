import { baza } from '@/lib/baza';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = (await (await baza()).execute({ sql: 'SELECT typ, dane FROM pliki WHERE id = ?', args: [(await params).id] })).rows[0];
  if (!r) return new Response(null, { status: 404 });
  return new Response(r.dane as ArrayBuffer, { headers: { 'Content-Type': String(r.typ), 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
