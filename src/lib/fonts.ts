/**
 * Self-hosted fonts via next/font (DESIGN_SYSTEM.md §3.1): same families and weights as the
 * prototype, Latin subset, swap display. Next.js fallback generation is disabled because the
 * prototype's metric-matched fallbacks ("SG Fallback", "Manrope Fallback", "Plex Fallback") are
 * kept in tokens.css. Next.js 16 registers the faces under their original family names, so the
 * token font stacks reference them directly (a fallback-chain test guards this assumption).
 */
import { IBM_Plex_Mono, Manrope, Space_Grotesk } from 'next/font/google';

export const fontDisplay = Space_Grotesk({ subsets: ['latin'], display: 'swap', variable: '--nf-display', adjustFontFallback: false });
export const fontBody = Manrope({ subsets: ['latin'], display: 'swap', variable: '--nf-body', adjustFontFallback: false });
export const fontMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--nf-mono', adjustFontFallback: false });

export const fontVariables = `${fontDisplay.variable} ${fontBody.variable} ${fontMono.variable}`;
