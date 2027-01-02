import { MARKA } from '@/lib/marka';
/** Znak: klawisz „+1”, czyli jedyny przycisk, którego używa się na co dzień */
export const Znak = () => <svg className="znak" viewBox="0 0 32 32" aria-hidden="true"><rect y="3" width="32" height="29" rx="9" fill="#B93A08" /><rect width="32" height="28" rx="9" fill="#FF5B1F" /><path d="M7 14h9M11.500 9.500v9M20 11l3.500-2.200V19" fill="none" stroke="#17191C" strokeWidth="3" /></svg>;
export const Marka = ({ href = '/' }: { href?: string }) => <a className="marka" href={href}><Znak />{MARKA}</a>;
