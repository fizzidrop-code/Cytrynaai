/** Ikony z zestawu Lucide, licencja ISC */
const I: Record<string, string> = {
  firmy: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4"/>', zapytania: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  klienci: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.870M16 3.130a4 4 0 0 1 0 7.750"/><circle cx="9" cy="7" r="4"/>', historia: '<path d="M3 12a9 9 0 1 0 9-9 9.750 9.750 0 0 0-6.740 2.740L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  obsluga: '<path d="M13 19a4 4 0 0 0-8 0"/><path d="M16 10h2M16 14h2"/><circle cx="9" cy="12" r="3"/><rect x="2" y="5" width="20" height="14" rx="2"/>', statystyki: '<path d="M3 3v18h18M8 17v-5M13 17V6M18 17v-8"/>',
  karta: '<path d="M12 20h9M16.500 3.500a2.120 2.120 0 0 1 3 3L7 19l-4 1 1-4Z"/>', plakat: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><path d="M15 15h2v2M21 15v6h-6v-2"/>',
  szukaj: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', prezent: '<path d="M12 7v14M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8M7.500 7a1 1 0 0 1 0-5A4.800 8 0 0 1 12 7a4.800 8 0 0 1 4.500-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  skan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>', zamknij: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', uwaga: '<path d="M12 6.500v7M12 17.500v.01"/>',
};
export const Ikona = ({ n, w = 18 }: { n: string; w?: number }) => <svg className="ik" width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: I[n] ?? '' }} />;
