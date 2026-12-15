/**
 * Root layout: document shell shared by the landing page and the application. Holds the inline
 * enhancement script, the SVG sprite, fonts and the client providers (demo services, dialogs,
 * toasts) so demo state survives client-side navigation, as in the single-page prototype.
 */
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/styles/globals.css';
import { SvgSprite } from '@/components/brand/svg-sprite';
import { Providers } from '@/components/providers';
import { fontVariables } from '@/lib/fonts';
import { HEAD_SCRIPT } from '@/lib/inline-scripts';
import { SITE_URL } from '@/lib/env';
import { LANDING_DESCRIPTION, LANDING_TITLE, indexingEnabled } from '@/lib/seo';
import { siteCopy } from '@/lib/site-copy';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: LANDING_TITLE, template: '%s | EQUIP' },
  description: LANDING_DESCRIPTION,
  applicationName: 'EQUIP',
  robots: indexingEnabled() ? { index: true, follow: true } : { index: false, follow: false, nocache: true },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = {
  themeColor: '#091016',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SvgSprite />
        <Providers>{children}</Providers>
        <noscript>
          <p style={{ position: 'fixed', left: 16, right: 16, bottom: 16, zIndex: 999, padding: '14px 18px', background: '#182835', border: '1px solid #304B60', borderRadius: 14, font: '14px/1.5 system-ui', color: '#FBFBF9' }}>
            {siteCopy.noscript}
          </p>
        </noscript>
      </body>
    </html>
  );
}
