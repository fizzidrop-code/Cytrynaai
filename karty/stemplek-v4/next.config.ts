import type { NextConfig } from 'next';
const naglowki = [
  // Przeglądarka bierze to pod uwagę tylko na stronie z https
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Adres karty jest jak bilet, więc nie może wyciekać do innych stron
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];
export default {
  serverExternalPackages: ['@libsql/client', 'libsql', 'pdfkit', 'fontkit', 'sharp'],
  poweredByHeader: false,
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  experimental: { serverActions: { bodySizeLimit: '9mb' } },
  headers: async () => [
    { source: '/:sciezka*', headers: naglowki },
    ...['karty', 'fonty'].map(s => ({ source: `/${s}/:p*`, headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] })),
    ...['k', 'd', 'panel', 'plakat', 'odzyskaj', 'logowanie', 'obsluga', 'pin'].map(s => ({ source: `/${s}/:reszta*`, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] })),
  ],
} satisfies NextConfig;
