/**
 * "Core Initialization" loading screen (DESIGN_SYSTEM.md §5.3). Timing, counter, skip handling
 * and the shared-element handoff run in framework-independent inline scripts, so the loader
 * always terminates even if hydration fails. `IntroGate` removes the loader from the document
 * once the handoff has finished. The loader is decorative and aria-hidden; the page underneath is
 * already rendered and readable.
 */
import type { ReactNode } from 'react';
import { LOADER_SCRIPT } from '@/lib/inline-scripts';
import { IntroGate } from './intro-gate';

export function IntroLoader(): ReactNode {
  return (
    <IntroGate>
      <div className="loader" id="loader" aria-hidden="true">
        <div className="loader__fins">
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <i></i>
        </div>
        <div className="loader__stage" suppressHydrationWarning><div className="core loader__core">
            <i className="pl pe" style={{ '--z': "-186", '--i': "0", '--c': "#04080b" }}></i>
            <i className="pl pe" style={{ '--z': "-178", '--i': "0", '--c': "#12202b" }}></i>
            <svg className="pl" style={{ '--z': "-170", '--i': "0" }}><use href="#pl-sub"></use></svg>
            <i className="pl pe" style={{ '--z': "-68", '--i': "1", '--s': ".8", '--c': "rgba(70,122,162,.4)", '--r': "3%" }}></i>
            <svg className="pl" style={{ '--z': "-62", '--i': "1" }}><use href="#pl-int"></use></svg>
            <svg className="pl" style={{ '--z': "-61", '--i': "1" }}><use href="#pl-int-lit"></use></svg>
            <i className="pl pl--glow" style={{ '--z': "24", '--i': "2", '--s': ".7", opacity: ".55" }}></i>
            <i className="pl pe" style={{ '--z': "27", '--i': "2", '--s': ".375", '--c': "#05090d", '--r': "4%" }}></i>
            <svg className="pl" style={{ '--z': "36", '--i': "2" }}><use href="#pl-die"></use></svg>
            <i className="pl pe pe--ring" style={{ '--z': "98", '--i': "3", '--s': ".85", '--c': "#34485a" }}></i>
            <i className="pl pe pe--ring" style={{ '--z': "105", '--i': "3", '--s': ".85", '--c': "#5a7184" }}></i>
            <svg className="pl" style={{ '--z': "112", '--i': "3" }}><use href="#pl-ring"></use></svg>
            <i className="pl pe" style={{ '--z': "201", '--i': "4", '--s': ".675", '--c': "#2c4052", '--r': "6%" }}></i>
            <i className="pl pe" style={{ '--z': "208", '--i': "4", '--s': ".675", '--c': "#465c70", '--r': "6%" }}></i>
            <i className="pl pe" style={{ '--z': "215", '--i': "4", '--s': ".675", '--c': "#61788c", '--r': "6%" }}></i>
            <svg className="pl" style={{ '--z': "222", '--i': "4" }}><use href="#pl-lid"></use></svg>
          </div></div>
        <svg suppressHydrationWarning className="loader__wm wm-stroke" viewBox="-2 -3.5 140 27"><use href="#wm-p"></use></svg>
        <div className="loader__bar"><i></i></div>
        <div className="loader__meta">
          <span className="loader__num" id="loader-num" suppressHydrationWarning>0</span>
          {' '}
          <span className="loader__step">
            <b>Assembling the Compute Core</b>
            <span id="loader-step" suppressHydrationWarning>Substrate</span>
          </span>
        </div>
      </div>
      <button className="loader__skip" id="loader-skip" type="button">Skip intro</button>
      <script dangerouslySetInnerHTML={{ __html: LOADER_SCRIPT }} />
    </IntroGate>
  );
}
