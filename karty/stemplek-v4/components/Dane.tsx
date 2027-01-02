import { pieczatek } from '@/lib/wyglad';
export const Kropki = ({ n, z }: { n: number; z: number }) => <span className={n >= z ? 'kr kr-p' : 'kr'}><span className="kr-k" aria-hidden="true">{Array.from({ length: z }, (_, i) => <i key={i} className={i < n ? 'j' : ''} />)}</span><span className="kr-n">{n >= z ? 'Komplet' : `${n} z ${z}`}</span></span>;
/** Jedna seria i podpisane słupki, więc legenda nie jest potrzebna */
export function Slupki({ dni, gesto }: { gesto?: boolean; dni: { nazwa: string; n: number; opis?: string }[] }) {
  const max = Math.max(1, ...dni.map(d => d.n));
  return <div className={gesto ? 'slupki gesto' : 'slupki'} role="list" aria-label="Pieczątki dzień po dniu">{dni.map((d, i) => <div key={i} role="listitem" className={i === dni.length - 1 ? 'dz' : ''} aria-label={`${d.opis ?? d.nazwa}: ${pieczatek(d.n)}`}><em>{d.n || ''}</em><i style={{ '--v': d.n / max } as React.CSSProperties} /><span>{d.nazwa}</span></div>)}</div>;
}
