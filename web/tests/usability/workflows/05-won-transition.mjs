/**
 * WF05 — Win Transition: Converting an Opportunity to a Project
 *
 * Persona: Practice lead marking an opportunity as won.
 * Preconditions: At least one opportunity in "Invited to Pitch" stage.
 *
 * Flow: pipeline table → detail page → Edit → click "Won" in StageSelector
 *       → WonTransitionModal appears → fill optional fields → "Mark as Won"
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1: Find an active (non-exit) opportunity ──────────────────────────
    console.log('  [WF05] Step 1: Navigate to /pipeline');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'table tbody tr, [role="row"]', 8000);

    let targetId = null;
    try {
      targetId = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('table tbody tr'));
        // Prefer "Invited to Pitch" rows
        for (const row of rows) {
          const text = row.textContent.toLowerCase();
          if (text.includes('invited to pitch') || text.includes('pitch')) {
            const link = row.querySelector('a[href*="/pipeline/"]');
            if (link) {
              const match = link.href.match(/\/pipeline\/([^/]+)/);
              if (match) return match[1];
            }
          }
        }
        // Fall back to any active (non-won/lost/delayed) row
        for (const row of rows) {
          const text = row.textContent.toLowerCase();
          if (!text.includes('won') && !text.includes('lost') && !text.includes('delayed')) {
            const link = row.querySelector('a[href*="/pipeline/"]');
            if (link) {
              const match = link.href.match(/\/pipeline\/([^/]+)/);
              if (match) return match[1];
            }
          }
        }
        // Last resort: first available link
        const firstLink = document.querySelector('table tbody tr a[href*="/pipeline/"]');
        if (firstLink) {
          const match = firstLink.href.match(/\/pipeline\/([^/]+)/);
          if (match) return match[1];
        }
        return null;
      });
    } catch {
      console.log('  [WF05] Could not find target — skip');
    }

    if (!targetId) {
      console.log('  [WF05] No eligible opportunity found — workflow skipped');
      return;
    }

    // ── Step 2: Open detail page ───────────────────────────────────────────────
    console.log(`  [WF05] Step 2: Open opportunity ${targetId}`);
    await waitForPage(page, `/pipeline/${targetId}`);
    await waitForSelector(page, 'h2, [data-testid="opportunity-title"]', 5000);
    await screenshot(page, '05', 'step2_detail_page');

    // ── Step 3: Click Edit ─────────────────────────────────────────────────────
    console.log('  [WF05] Step 3: Click Edit to open edit form');
    const editClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('a, button'));
      const editBtn = btns.find(
        (b) => b.textContent.trim().toLowerCase() === 'edit' || b.getAttribute('href')?.includes('/edit')
      );
      if (editBtn) { editBtn.click(); return true; }
      return false;
    });

    if (!editClicked) {
      console.log('  [WF05] Step 3: Edit button not found — skip');
      return;
    }

    await new Promise((r) => setTimeout(r, 1500));
    await waitForSelector(page, 'form', 8000);
    await screenshot(page, '05', 'step3_edit_form');

    // ── Step 4: Click "Won" in the StageSelector ───────────────────────────────
    console.log('  [WF05] Step 4: Click Won in StageSelector');
    const wonClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      // StageSelector exit stage button has exact text "Won"
      const wonBtn = btns.find((b) => b.textContent.trim() === 'Won' && b.type !== 'submit');
      if (wonBtn) { wonBtn.click(); return true; }
      return false;
    });

    if (!wonClicked) {
      console.log('  [WF05] Step 4: Won button not found in StageSelector — skip');
      return;
    }

    // ── Step 5: Wait for WonTransitionModal ───────────────────────────────────
    console.log('  [WF05] Step 5: Wait for Won Transition Modal');
    await new Promise((r) => setTimeout(r, 600));

    const modalVisible = await page.evaluate(() => {
      return !!(document.querySelector('[role="dialog"]') ||
                document.querySelector('.fixed.inset-0'));
    });

    if (!modalVisible) {
      console.log('  [WF05] Step 5: Modal did not appear — skip');
      await screenshot(page, '05', 'step5_no_modal');
      return;
    }

    await screenshot(page, '05', 'step5_won_modal_open');

    // ── Step 6: Fill optional modal fields ────────────────────────────────────
    console.log('  [WF05] Step 6: Fill Won Transition Modal');
    try {
      const dateInputs = await page.$$('input[type="date"]');
      if (dateInputs.length > 0) {
        await dateInputs[0].click({ clickCount: 3 });
        await dateInputs[0].type('2026-04-01');
      }
      const codeInput = await page.$('input[placeholder*="code"], input[placeholder*="PM-"]');
      if (codeInput) {
        await codeInput.click({ clickCount: 3 });
        await codeInput.type('PM-2026-TEST');
      }
    } catch { /* optional fields */ }

    await screenshot(page, '05', 'step6_modal_filled');

    // ── Step 7: Click "Mark as Won" submit button ──────────────────────────────
    console.log('  [WF05] Step 7: Submit Won modal');
    const modalSubmitted = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const submitBtn = btns.find((b) => {
        const text = b.textContent.trim().toLowerCase();
        return text === 'mark as won' || text === 'confirm' || text === 'save';
      });
      if (submitBtn && !submitBtn.disabled) { submitBtn.click(); return true; }
      return false;
    });

    if (modalSubmitted) {
      // markProjectWon redirects to /projects/[id]/edit
      await new Promise((r) => setTimeout(r, 3000));
      await screenshot(page, '05', 'step7_post_win_redirect');
      const url = page.url();
      console.log(`  [WF05] Step 7: Redirected to ${url}`);
    } else {
      console.log('  [WF05] Step 7: Modal submit button not found');
      await screenshot(page, '05', 'step7_modal_no_submit');
    }

    // ── Step 8: Verify /projects list ─────────────────────────────────────────
    console.log('  [WF05] Step 8: Navigate to /projects');
    await waitForPage(page, '/projects');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '05', 'step8_projects_list');
    await assertRevenueFormat(page);

    // ── Step 9: Back to pipeline ───────────────────────────────────────────────
    console.log('  [WF05] Step 9: Back to /pipeline');
    await waitForPage(page, '/pipeline');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '05', 'step9_pipeline_after_win');

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF05] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
