/** `/privacy`: Privacy Policy shell (NC-17), pending legal review. */
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { LegalShell } from '@/components/docs/legal-shell';
import { pageMetadata } from '@/lib/seo';
import { siteCopy } from '@/lib/site-copy';

export const metadata: Metadata = pageMetadata({ title: 'Privacy Policy', description: 'EQUIP Privacy Policy. Pending legal review: not yet published as a binding document.', path: '/privacy' });

export default function PrivacyPage(): ReactNode {
  return (
    <LegalShell title="Privacy Policy">
      <p>{siteCopy.privacyIntro}</p>
      <p>For the production product, EQUIP intends to collect only the minimum personal data needed to operate: a wallet address, a jurisdiction statement, a country code and, only if you opt in, a contact for notifications. The full policy will describe retention, processors and your rights once it has been reviewed.</p>
    </LegalShell>
  );
}
