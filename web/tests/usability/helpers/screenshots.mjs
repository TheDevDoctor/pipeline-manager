/**
 * Screenshot helpers — naming conventions and output directory management.
 */

import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { resolve, join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Resolved absolute path to web/usability-reports/ */
export const screenshotDir = resolve(__dirname, '../../../usability-reports');

// Ensure the output directory exists on first import
if (!existsSync(screenshotDir)) {
  mkdirSync(screenshotDir, { recursive: true });
}

// In-memory counter per filename base to avoid overwrites within a single run
const counters = new Map();

/**
 * Take a screenshot and save it to web/usability-reports/.
 *
 * Filename format: WF[workflowId]_[stepLabel].png
 * If the same workflowId+stepLabel combination is used more than once in a run,
 * an auto-incremented suffix is appended: WF02_step4_sort_asc__2.png
 *
 * @param {import('puppeteer').Page} page
 * @param {string|number} workflowId  e.g. '02' or 2
 * @param {string} stepLabel          e.g. 'step4_sort_asc'
 * @returns {Promise<string>}  absolute path to the saved file
 */
export async function screenshot(page, workflowId, stepLabel) {
  // Normalise workflowId to zero-padded 2-digit string
  const id = String(workflowId).padStart(2, '0');

  // Sanitise stepLabel — replace spaces/slashes with underscores, strip special chars
  const safeLabel = String(stepLabel)
    .replace(/[\s/\\]+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 80);

  const base = `WF${id}_${safeLabel}`;
  const count = counters.get(base) ?? 1;
  counters.set(base, count + 1);

  const suffix = count === 1 ? '' : `__${count}`;
  const filename = `${base}${suffix}.png`;
  const filepath = join(screenshotDir, filename);

  await page.screenshot({ path: filepath, fullPage: true });
  console.log(`  📸  ${filename}`);
  return filepath;
}

/**
 * Reset the in-memory counters. Call between test runs if running multiple
 * suites in the same process.
 */
export function resetCounters() {
  counters.clear();
}
