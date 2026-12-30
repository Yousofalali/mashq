// The version for a page without a build step: one script tag, and everything with data-kashida is set.
import * as mashq from './mashq.js';

const go = () => mashq.auto();
globalThis.mashq = mashq;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
else go();
