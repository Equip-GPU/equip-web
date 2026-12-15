/** Icons from the prototype (`IC` map and sprite symbols). Decorative: always aria-hidden. */
import type { ReactNode } from 'react';

export const IconInfo = (): ReactNode => (
  <svg className="ic" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" /><path d="M10 9v5M10 6v.6" stroke="currentColor" strokeWidth="1.4" /></svg>
);
export const IconOk = (): ReactNode => (
  <svg className="ic" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.4" /><path d="m6.5 10.2 2.4 2.4 4.6-5" stroke="currentColor" strokeWidth="1.4" /></svg>
);
export const IconWarn = (): ReactNode => (
  <svg className="ic" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.5 18 17H2L10 2.5Z" stroke="currentColor" strokeWidth="1.4" /><path d="M10 8v4.5M10 14.6v.4" stroke="currentColor" strokeWidth="1.4" /></svg>
);
/** Generic wallet, for a browser wallet that announces no icon of its own. */
export const IconWallet = (): ReactNode => (
  <svg className="ic" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 6.5C3 5.67 3.67 5 4.5 5h11c.83 0 1.5.67 1.5 1.5v8c0 .83-.67 1.5-1.5 1.5h-11C3.67 16 3 15.33 3 14.5v-8Z" stroke="currentColor" strokeWidth="1.4" /><path d="M3.5 5.5 12.6 3.1c.5-.13.9.25.9.76V5" stroke="currentColor" strokeWidth="1.4" /><path d="M17 9h-3a1.5 1.5 0 0 0 0 3h3" stroke="currentColor" strokeWidth="1.4" /></svg>
);
export const IconTick = (): ReactNode => (
  <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="m3 7.2 2.6 2.6L11 4.4" stroke="currentColor" strokeWidth="1.6" /></svg>
);
export const IconClose = ({ size }: { size?: number }): ReactNode => (
  <svg viewBox="0 0 14 14" width={size} height={size} fill="none" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.5" /></svg>
);

/** X (formerly Twitter) mark for the link to the EQUIP account. */
export const IconX = (): ReactNode => (
  <svg className="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
);

/** Arrow disc used inside capsule buttons. `icon` selects the sprite symbol. */
export const Arrow = ({ icon = 'i-arr' }: { icon?: 'i-arr' | 'i-down' | 'i-up' }): ReactNode => (
  <span className="arr"><svg aria-hidden="true"><use href={`#${icon}`} /></svg></span>
);
