import '@/app/mini.css';
export const Mini = ({ children, klasa = '' }: { children: React.ReactNode; klasa?: string }) => <main className={`mi ${klasa}`}>{children}</main>;
