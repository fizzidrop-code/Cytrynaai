'use client';
import { useState } from 'react';
/** Zapisuje wiadomość do bazy. Widać ją w panelu administratora, w części „Zapytania” */
export function Kontakt() {
  const [stan, ustaw] = useState<{ ok: boolean; t: string } | null>(null), [trwa, czekaj] = useState(false);
  const wyslij = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; czekaj(true); ustaw(null);
    try { const r = await fetch('/api/zapytanie', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) }), o = await r.json(); ustaw({ ok: r.ok, t: o.tekst }); if (r.ok) form.reset(); }
    catch { ustaw({ ok: false, t: 'Nie udało się wysłać. Sprawdź internet i spróbuj jeszcze raz.' }); }
    czekaj(false);
  };
  return <form className="ko-f" onSubmit={wyslij} noValidate><div className="para"><div className="pole"><label htmlFor="imie">Imię</label><input id="imie" name="imie" maxLength={60} autoComplete="given-name" required /></div><div className="pole"><label htmlFor="firma">Nazwa firmy</label><input id="firma" name="firma" maxLength={60} autoComplete="organization" required /></div></div>
    <div className="pole"><label htmlFor="kontakt-do">E-mail lub telefon</label><input id="kontakt-do" name="kontakt" maxLength={120} required /></div>
    <div className="pole"><label htmlFor="wiadomosc">Co sprzedajesz i jaka ma być nagroda? <span>(nieobowiązkowe)</span></label><textarea id="wiadomosc" name="wiadomosc" rows={4} maxLength={3000} /></div>
    <div className="ko-d"><button className="guzik ciemny" disabled={trwa}>{trwa ? 'Wysyłam' : 'Wyślij zapytanie'}</button><p>Użyjemy tych danych tylko do odpowiedzi. <a href="/prywatnosc">Polityka prywatności</a></p></div>
    <p className={stan?.ok ? 'ko-s ok' : 'ko-s'} role={stan && !stan.ok ? 'alert' : 'status'}>{stan?.t}</p></form>;
}
