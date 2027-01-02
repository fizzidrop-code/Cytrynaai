/** Jedna komenda do prób na własnym komputerze: baza, budowanie i start w domowej sieci */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { wczytajEnv } from './env';
wczytajEnv();
const PORT = process.env.PORT || '3004', wszystkie = Object.entries(networkInterfaces()).flatMap(([n, a]) => (a ?? []).filter(x => x.family === 'IPv4' && !x.internal).map(x => ({ n, ip: x.address })));
// Najpierw adres z domowego Wi-Fi, na końcu sieci wirtualne (Docker, WSL, VPN)
const wynik = (x: { n: string; ip: string }) => (/docker|vEthernet|veth|br-|virtual|vmware|wsl|tun|tailscale/i.test(x.n) ? 10 : 0) + (x.ip.startsWith('192.168.') ? 0 : 1);
const ip = wszystkie.sort((a, b) => wynik(a) - wynik(b))[0]?.ip ?? 'localhost';
const env = { ...process.env, PORT, ADRES_STRONY: process.env.ADRES_STRONY || `http://${ip}:${PORT}` }, tu = createRequire(import.meta.url);
const uruchom = (...a: string[]) => { const r = spawnSync(process.execPath, a, { stdio: 'inherit', env }); if (r.status) process.exit(r.status); };
const next = tu.resolve('next/dist/bin/next');
uruchom(tu.resolve('tsx/cli'), 'skrypty/przygotuj.ts'); uruchom(next, 'build');
console.log(`\nStrona działa pod adresem ${env.ADRES_STRONY}\nTelefon musi być w tej samej sieci Wi-Fi. Panel: ${env.ADRES_STRONY}/panel\nAby wyłączyć, naciśnij Ctrl+C.\n`);
uruchom(next, 'start', '-H', '0.0.0.0', '-p', PORT);
