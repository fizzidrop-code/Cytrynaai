'use client';
import { Marka } from '@/components/Marka';
export default function Blad({ reset }: { reset: () => void }) { return <main className="waska"><Marka /><h1>Coś poszło nie tak</h1><p>Sprawdź internet i spróbuj jeszcze raz.</p><button className="guzik" onClick={reset}>Spróbuj ponownie</button></main>; }
