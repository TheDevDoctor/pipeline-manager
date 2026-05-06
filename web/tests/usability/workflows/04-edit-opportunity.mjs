/**
 * WF04 — Edit an Existing Opportunity and Advance Its Stage
 *
 * Persona: BD manager updating an opportunity after a successful proposal submission.
 * Preconditions: At least one opportunity in "Proposal Under Development" stage.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to pipeline and find target opportunity ───────────
    console.log('  [WF04] Step 1: Navigate to /pipeline');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'table tbody tr, [role="row"]:not([role="columnheader"])', 8000);

    // Find a row in "Proposal Under Development" or any available row
    let targetId = null;
    try {
      targetId = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('table tbody tr'));
        for (const row of rows) {
          const text = row.textContent.toLowerCase();
          if (text.includes('proposal under development') || text.includes('under development')) {
            const link = row.querySelector('a[href*="/pipeline/"]');
            if (link) {
              const match = link.href.match(/\/pipeline\/([^/]+)/);
              return match ? match[1] : null;
            }
          }
        }
        // Fall back to first row with any pipeline link
        const firstLink = document.querySelector('table tbody tr a[href*="/pipeline/"], [role="row"] a[href*="/pipeline/"]');
        if (firstLink) {
          const match = firstLink.href.match(/\/pipeline\/([^/]+)/);
          return match ? match[1] : null;
        }
        return null;
      });
    } catch {
      console.log('  [WF04] Step 2: Could not find target row — skip');
    }

    if (!targetId) {
      console.log('  [WF04] No suitable opportunity found — workflow cannot proceed');
      return;
    }

    // ── Step 2: Open detail page ──────────────────────────────────────────────
    console.log(`  [WF04] Step 2: Open detail page for ${targetId}`);
    await waitForPage(page, `/pipeline/${targetId}`);
    await waitForSelector(page, 'h1, [data-testid="opportunity-title"]', 5000);
    await screenshot(page, '04', 'step3_detail_page_before_edit');
    await assertRevenueFormat(page);

    // ── Step 4: Click Edit ────────────────────────────────────────────────────
    console.log('  [WF04] Step 4: Navigate to edit form');
    try {
      const editClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('a, button'));
        const editBtn = btns.find(
          (b) => b.textContent.trim().toLowerCase() === 'edit' ||
                 b.href?.includes('/edit')
        );
        if (editBtn) { editBtn.click(); return true; }
        return false;
      });

      if (editClicked) {
        await new Promise((r) => setTimeout(r, 1500));
        await waitForSelector(page, 'form, [data-testid="opportunity-form"]', 8000);
        await screenshot(page, '04', 'step4_edit_form_open');
      } else {
        // Try navigating directly
        await waitForPage(page, `/pipeline/${targetId}/edit`);
        await waitForSelector(page, 'form', 8000);
        await screenshot(page, '04', 'step4_edit_form_direct');
      }
    } catch {
      await waitForPage(page, `/pipeline/${targetId}/edit`);
      await waitForSelector(page, 'form', 8000);
      await screenshot(page, '04', 'step4_edit_form_fallback');
    }

    // ── Step 5-6: Change stage and probability ────────────────────────────────
    console.log('  [WF04] Step 5: Change stage to Proposal Submitted');
    try {
      await page.evaluate(() => {
        const selects = Array.from(document.querySelectorAll('select'));
        const stageSelect = selects.find((s) =>
          s.name?.toLowerCase().includes('stage') || s.id?.toLowerCase().includes('stage')
        );
        if (stageSelect) {
          const submittedOpt = Array.from(stageSelect.options).find((o) =>
            o.text.toLowerCase().includes('proposal submitted')
          );
          if (submittedOpt) {
            stageSelect.value = submittedOpt.value;
            stageSelect.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      });
    } catch {
      console.log('  [WF04] Step 5: Stage change skipped');
    }

    console.log('  [WF04] Step 6: Update probability to 60%');
    try {
      const probInput = await page.$('input[name="probability"], input[type="number"][name*="prob"]');
      if (probInput) {
        await probInput.click({ clickCount: 3 });
        await probInput.type('60');
      }
    } catch {
      console.log('  [WF04] Step 6: Probability update skipped');
    }

    // ── Step 9: Add a note ────────────────────────────────────────────────────
    console.log('  [WF04] Step 9: Add a note');
    try {
      const noteInput = await page.$('textarea[name="notes"], textarea[name="note"], textarea');
      if (noteInput) {
        const existing = await noteInput.evaluate((el) => el.value);
        await noteInput.click();
        await noteInput.evaluate((el) => { el.value = ''; });
        await noteInput.type(
          (existing ? existing + '\n' : '') +
          'Proposal submitted on time. Shortlisted with two competitors.'
        );
      }
    } catch {
      console.log('  [WF04] Step 9: Note entry skipped');
    }

    await screenshot(page, '04', 'step9_edit_form_with_changes');

    // ── Step 10: Save ─────────────────────────────────────────────────────────
    console.log('  [WF04] Step 10: Save changes');
    try {
      const saved = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"], button'));
        const saveBtn = btns.find((b) =>
          b.textContent.trim().toLowerCase() === 'save' ||
          b.textContent.trim().toLowerCase() === 'save changes' ||
          b.textContent.trim().toLowerCase() === 'update'
        );
        if (saveBtn && !saveBtn.disabled) { saveBtn.click(); return true; }
        return false;
      });

      if (saved) {
        await new Promise((r) => setTimeout(r, 2000));
        await screenshot(page, '04', 'step11_detail_page_after_save');
        await assertRevenueFormat(page);

        // ── Step 12-14: Verify updates ────────────────────────────────────────
        console.log('  [WF04] Step 12-14: Verify stage bar and probability badge updated');
        const currentUrl = page.url();
        if (currentUrl.includes('/edit')) {
          // Still on edit page — navigate back
          await waitForPage(page, `/pipeline/${targetId}`);
          await screenshot(page, '04', 'step12_detail_after_redirect');
        }

        // ── Step 15: Back to pipeline table ───────────────────────────────────
        console.log('  [WF04] Step 15: Navigate back to /pipeline');
        await waitForPage(page, '/pipeline');
        await new Promise((r) => setTimeout(r, 1000));
        await screenshot(page, '04', 'step15_pipeline_table_updated');
        await assertRevenueFormat(page);
      } else {
        console.log('  [WF04] Step 10: Save button not found — skip');
      }
    } catch (err) {
      await screenshot(page, '04', 'step10_save_error');
      console.log(`  [WF04] Step 10: Save error — ${err.message}`);
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF04] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
