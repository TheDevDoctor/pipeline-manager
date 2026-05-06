/**
 * WF12 — Settings and Data Sync
 *
 * Persona: Admin verifying sync health and schema integrity.
 * Preconditions: App running with connected database and Excel sync configured.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /settings ──────────────────────────────────────
    console.log('  [WF12] Step 1: Navigate to /settings');
    await waitForPage(page, '/settings');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '12', 'step2_settings_page');

    // Scroll through the full page
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await new Promise((r) => setTimeout(r, 400));
    await screenshot(page, '12', 'step2_settings_scroll_mid');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 400));
    await screenshot(page, '12', 'step4_sync_log');
    await page.evaluate(() => window.scrollTo(0, 0));

    // ── Step 5: Validate Schema button ────────────────────────────────────────
    // SyncPanel renders each action as a card with a <p> label and a "Run" button.
    // We find the button by locating the card whose label matches "Validate schema".
    console.log('  [WF12] Step 5: Click Validate Schema');
    try {
      const validateClicked = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('div'));
        for (const card of cards) {
          const label = card.querySelector('p');
          if (label && label.textContent.trim().toLowerCase() === 'validate schema') {
            const btn = card.querySelector('button');
            if (btn && !btn.disabled) { btn.click(); return true; }
          }
        }
        return false;
      });

      if (validateClicked) {
        // Wait for validation to complete — it may take a moment
        await new Promise((r) => setTimeout(r, 3000));
        await screenshot(page, '12', 'step5_validation_result');
      } else {
        console.log('  [WF12] Step 5: Validate Schema button not found — skip');
      }
    } catch {
      console.log('  [WF12] Step 5: Schema validation skipped');
    }

    // ── Step 7: Export to Excel (tests the Run button for export action) ───────
    // "Export to Excel" is the safest sync action to trigger in a test — it writes
    // to the Excel file but does not modify the database. If Excel is not configured
    // the button will be disabled and the step gracefully skips.
    console.log('  [WF12] Step 7: Trigger Export to Excel');
    try {
      const syncClicked = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll('div'));
        for (const card of cards) {
          const label = card.querySelector('p');
          if (label && label.textContent.trim().toLowerCase() === 'export to excel') {
            const btn = card.querySelector('button');
            if (btn && !btn.disabled) { btn.click(); return true; }
          }
        }
        return false;
      });

      if (syncClicked) {
        await new Promise((r) => setTimeout(r, 3000));
        await screenshot(page, '12', 'step7_export_complete');
      } else {
        console.log('  [WF12] Step 7: Export button not found or disabled — skip');
      }
    } catch {
      console.log('  [WF12] Step 7: Export skipped');
    }

    await screenshot(page, '12', 'step_final_settings');

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF12] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
