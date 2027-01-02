/** Czy kod QR z tym adresem zadziała u obcej osoby, na jej internecie i za miesiąc */
export function adresPubliczny(adres: string | undefined): boolean {
  let u: URL; try { u = new URL(adres ?? ''); } catch { return false; }
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (u.protocol !== 'https:' || !h.includes('.') || h.startsWith('[') || /^[\d.]+$/.test(h)) return false;
  if (/(^|\.)(localhost|local|lan|home|internal|intranet|corp|test|example|invalid|home\.arpa)$/.test(h) || /(^|\.)example\.(com|org|net)$/.test(h)) return false;
  // Adresy tymczasowe z tuneli do prób znikają po wyłączeniu komputera
  return !/(^|\.)(ngrok\.(io|app|dev)|ngrok-free\.(app|dev)|trycloudflare\.com|loca\.lt|lhr\.life|ts\.net)$/.test(h);
}
