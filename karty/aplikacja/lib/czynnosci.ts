/** Nazwy czynności w historii. cofany to rodzaj wpisu, którego dotyczy cofnięcie */
export const TYPY = ['dodaj', 'cofnij', 'nagroda'];
export const nazwaCzynnosci = (typ: unknown, cofany: unknown) => (typ === 'dodaj' ? 'Dodana pieczątka' : typ === 'nagroda' ? 'Wydana nagroda' : cofany === 'nagroda' ? 'Cofnięta nagroda' : 'Cofnięta pieczątka');
