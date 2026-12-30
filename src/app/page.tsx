/**
 * Landing page (`/`): the 13 sections of the approved HTML (FR-LND-01) plus the Private AI
 * section (brief 2026-12-30), statically generated with
 * client islands for the loader handoff, Compute Core, calculators, board, console and accordion.
 */
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { IntroLoader } from '@/components/landing/intro-loader';
import { LandingNav } from '@/components/landing/landing-nav';
import { Hero } from '@/components/landing/hero';
import { PrivateSection } from '@/components/landing/private-section';
import { ValueSection } from '@/components/landing/value-section';
import { GpiSection } from '@/components/landing/gpi-section';
import { PaymentsSection } from '@/components/landing/payments-section';
import { MarketPreview } from '@/components/landing/market-preview';
import { ArchitectureSection } from '@/components/landing/architecture-section';
import { CreditSection } from '@/components/landing/credit-section';
import { Workloads } from '@/components/landing/workloads';
import { SecuritySection } from '@/components/landing/security-section';
import { TokenSection } from '@/components/landing/token-section';
import { FaqSection } from '@/components/landing/faq-section';
import { ClosingCta } from '@/components/landing/closing-cta';
import { Footer } from '@/components/landing/footer';
import { LandingMotion } from '@/components/motion/landing-motion';
import { LandingJsonLd } from '@/components/seo/json-ld';
import { getLandingPreviewFor, getReferenceOptionsFor } from '@/services/server';
import { LANDING_DESCRIPTION, LANDING_TITLE, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: LANDING_TITLE, absoluteTitle: true, description: LANDING_DESCRIPTION, path: '/' });

export default async function LandingPage(): Promise<ReactNode> {
  const [preview, references] = await Promise.all([getLandingPreviewFor(), getReferenceOptionsFor()]);
  return (
    <>
      <IntroLoader />
      <LandingNav />
      <main id="main">
        <div id="landing">
          <div className="open">
            <Hero />
            <PrivateSection />
          </div>
          <Workloads />
          <ValueSection />
          <GpiSection references={references} />
          <PaymentsSection />
          <MarketPreview skus={preview.skus} live={preview.live} />
          <ArchitectureSection />
          <CreditSection reference={references[0]?.source === 'live' ? references[0] : undefined} />
          <SecuritySection />
          <TokenSection />
          <div className="close">
            <FaqSection />
            <ClosingCta />
          </div>
          <Footer />
        </div>
      </main>
      <LandingMotion />
      <LandingJsonLd />
    </>
  );
}
