export const Naglowek = ({ t, o, children }: { t: string; o: string; children?: React.ReactNode }) => <div className="pn-g"><div><h1>{t}</h1><p>{o}</p></div>{children}</div>;
export function Strony({ strona, razem, na, link }: { strona: number; razem: number; na: number; link: (s: number) => string }) {
  const ile = Math.ceil(razem / na); return ile > 1 ? <nav className="pn-str" aria-label="Strony"><span>Strona {strona} z {ile}</span>{strona > 1 && <a href={link(strona - 1)}>Poprzednie</a>}{strona < ile && <a href={link(strona + 1)}>Następne</a>}</nav> : null;
}
export const nrStrony = (s: unknown) => Math.max(1, Math.floor(Number(s)) || 1);
