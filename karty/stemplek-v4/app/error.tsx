'use client';
import { Mini } from '@/components/Mini';
export default function Blad({ reset }: { reset: () => void }) { return <Mini><h1>Coś poszło nie tak</h1><p>Sprawdź internet i spróbuj jeszcze raz.</p><button className="guzik" onClick={reset}>Spróbuj ponownie</button></Mini>; }
