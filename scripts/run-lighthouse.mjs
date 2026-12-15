#!/usr/bin/env node
/**
 * Lighthouse lab measurements (NFR-PERF-01, Phase 1.11). Runs mobile (default Lighthouse
 * throttling) and desktop presets against a running production server and writes the JSON
 * reports plus a summary to .lighthouse/. These are lab results only,
 * not field (real-user) Core Web Vitals.
 *
 * Usage: node scripts/run-lighthouse.mjs [baseUrl] [runs]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import * as chromeLauncher from 'chrome-launcher';

const BASE = process.argv[2] ?? 'http://localhost:3000';
const RUNS = Number(process.argv[3] ?? 3);
const ROUTES = ['/', '/docs', '/marketplace'];
const OUT = '.lighthouse';
mkdirSync(OUT, { recursive: true });

const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ['--headless=new', '--no-sandbox'] });
const summary = { date: new Date().toISOString(), base: BASE, runsPerCase: RUNS, lighthouse: null, chrome: null, results: {} };

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

try {
  for (const route of ROUTES) {
    for (const form of ['mobile', 'desktop']) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) {
        const flags = { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] };
        const res = await lighthouse(`${BASE}${route}`, flags, form === 'desktop' ? desktopConfig : undefined);
        const lhr = res.lhr;
        summary.lighthouse = lhr.lighthouseVersion;
        summary.chrome = lhr.environment.hostUserAgent;
        const a = lhr.audits;
        runs.push({
          performance: Math.round(lhr.categories.performance.score * 100),
          accessibility: Math.round(lhr.categories.accessibility.score * 100),
          bestPractices: Math.round(lhr.categories['best-practices'].score * 100),
          seo: Math.round(lhr.categories.seo.score * 100),
          lcpMs: Math.round(a['largest-contentful-paint'].numericValue),
          fcpMs: Math.round(a['first-contentful-paint'].numericValue),
          tbtMs: Math.round(a['total-blocking-time'].numericValue),
          cls: Number(a['cumulative-layout-shift'].numericValue.toFixed(3)),
          si: Math.round(a['speed-index'].numericValue),
          lcpElement: a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.snippet ?? null,
          transferKb: Math.round((a['total-byte-weight'].numericValue ?? 0) / 1024),
        });
        if (i === RUNS - 1) writeFileSync(`${OUT}/${form}${route === '/' ? '-home' : route.replace(/\//g, '-')}.json`, res.report);
      }
      const keys = Object.keys(runs[0]).filter((k) => typeof runs[0][k] === 'number');
      const med = Object.fromEntries(keys.map((k) => [k, median(runs.map((r) => r[k]))]));
      summary.results[`${form} ${route}`] = { median: med, lcpElement: runs.at(-1).lcpElement, runs };
      console.log(form.padEnd(8), route.padEnd(13), JSON.stringify(med));
    }
  }
} finally {
  await chrome.kill();
}
writeFileSync(`${OUT}/summary.json`, JSON.stringify(summary, null, 2));
