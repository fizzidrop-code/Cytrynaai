import { copyFileSync, existsSync } from 'node:fs';
export function wczytajEnv() { if (!existsSync('.env.local')) copyFileSync('.env.example', '.env.local'); process.loadEnvFile('.env.local'); }
