import { Swieze } from '@/components/Klienckie';
export const metadata = { title: 'Panel' };
export default function Uklad({ children }: { children: React.ReactNode }) { return <div className="pn"><Swieze />{children}</div>; }
