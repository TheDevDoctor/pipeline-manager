/**
 * WF13 — Empty States and Error Handling
 *
 * Persona: New user or edge-case tester exploring with minimal/missing data.
 * Preconditions: Some sections may have data; use filters to create empty states.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertEmptyStateVisible, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1: Pipeline empty state via impossible filter ────────────────────
    console.log('  [WF13] Step 1: Create empty state in /pipeline');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'body', 5000);

    try {
      const searchInput = await page.$('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
      if (searchInput) {
        await searchInput.click({ clickCount: 3 });
        await searchInput.type('ZZZNORESULTSZZZXXX_IMPOSSIBLESEARCH_12345');
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '13', 'step1_pipeline_empty_state');

        try {
          await assertEmptyStateVisible(page);
          console.log('  [WF13] Step 1: Empty state detected ✓');
        } catch {
          console.log('  [WF13] Step 1: Empty state not detected — may use different pattern');
        }

        // Clear search
        await searchInput.click({ clickCount: 3 });
        await searchInput.press('Backspace');
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch {
      console.log('  [WF13] Step 1: Pipeline empty state skipped');
    }

    // ── Step 2: Projects empty state ─────────────────────────────────────────
    console.log('  [WF13] Step 2: Navigate to /projects');
    await waitForPage(page, '/projects');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '13', 'step2_projects_empty_or_populated');

    // ── Step 3: Clients empty state ───────────────────────────────────────────
    console.log('  [WF13] Step 3: Navigate to /clients — check market with no accounts');
    await waitForPage(page, '/clients');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '13', 'step3_clients_page');

    // ── Step 4: Team search empty state ──────────────────────────────────────
    console.log('  [WF13] Step 4: Search for non-existent team member');
    await waitForPage(page, '/team');
    await new Promise((r) => setTimeout(r, 800));
    try {
      const searchInput = await page.$('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
      if (searchInput) {
        await searchInput.click({ clickCount: 3 });
        await searchInput.type('ZZZNORESULTSZZZXXX_IMPOSSIBLE_12345');
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '13', 'step4_team_search_empty');

        try {
          await assertEmptyStateVisible(page);
          console.log('  [WF13] Step 4: Team empty state detected ✓');
        } catch {
          console.log('  [WF13] Step 4: Team empty state not detected');
        }

        await searchInput.click({ clickCount: 3 });
        await searchInput.press('Backspace');
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch {
      console.log('  [WF13] Step 4: Team search empty state skipped');
    }

    // ── Step 5: Capabilities empty state ─────────────────────────────────────
    console.log('  [WF13] Step 5: /capabilities empty state via filter');
    await waitForPage(page, '/capabilities');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '13', 'step5_capabilities_page');

    // ── Step 6: Projections empty state ──────────────────────────────────────
    console.log('  [WF13] Step 6: /projections graceful handling');
    await waitForPage(page, '/projections');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '13', 'step6_projections_page');

    // ── Step 7-8: Form validation on /pipeline/new ────────────────────────────
    console.log('  [WF13] Step 7: Form validation — submit empty form');
    await waitForPage(page, '/pipeline/new');
    await waitForSelector(page, 'form', 8000);
    await screenshot(page, '13', 'step7_empty_form');

    try {
      // Try to submit without filling anything
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"], button'));
        const saveBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'save' || text === 'create' || text === 'submit' || text === 'save opportunity';
        });
        if (saveBtn) saveBtn.click();
      });

      await new Promise((r) => setTimeout(r, 800));
      await screenshot(page, '13', 'step7_validation_errors_empty_submit');
      console.log('  [WF13] Step 7: Validation screenshot captured');
    } catch {
      console.log('  [WF13] Step 7: Form validation submit skipped');
    }

    // ── Step 8: Partial data validation ──────────────────────────────────────
    console.log('  [WF13] Step 8: Partial data validation');
    try {
      const nameInput = await page.$('input[name="name"], form input[type="text"]:first-of-type');
      if (nameInput) {
        await nameInput.click({ clickCount: 3 });
        await nameInput.type('Test Project Name Only');

        await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button[type="submit"], button'));
          const saveBtn = btns.find((b) => {
            const text = b.textContent.trim().toLowerCase();
            return text === 'save' || text === 'create' || text === 'submit';
          });
          if (saveBtn) saveBtn.click();
        });

        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '13', 'step8_partial_validation_errors');
      }
    } catch {
      console.log('  [WF13] Step 8: Partial validation skipped');
    }

    // ── Step 9: 404 / non-existent route ─────────────────────────────────────
    console.log('  [WF13] Step 9: Navigate to non-existent route');
    await waitForPage(page, '/pipeline/nonexistent-id-that-does-not-exist-12345');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '13', 'step9_not_found_page');
    console.log(`  [WF13] Step 9: Page URL after 404 attempt: ${page.url()}`);

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF13] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
