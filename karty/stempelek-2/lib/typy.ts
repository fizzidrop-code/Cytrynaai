export type Rola = 'admin' | 'wlasciciel' | 'pracownik';
export type Konto = { id: number; firma_id: number | null; rola: Rola; login: string; imie: string; maPin: boolean };
export type Wyglad = { nazwa: string; nagroda: string; prog: number; tlo: string; tekst: string; znak: string; ikona: string; czcionka: string; logo: string | null; zdjecie: string | null; zdjecie_cale: number };
export type Firma = Wyglad & { id: number; kod: string; branza: string; limit_dzienny: number; aktywna: number; utworzono: number };
export type Karta = { id: number; kod: string; numer: string; firma_id: number; pieczatki: number; nagrody: number; wersja: number; prog: number; utworzono: number; ostatnio: number };
