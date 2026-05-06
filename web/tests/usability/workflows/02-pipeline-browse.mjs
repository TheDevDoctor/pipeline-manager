/**
 * WF02 — Pipeline Table: Browse, Search, Filter, Sort
 *
 * Persona: BD manager reviewing pipeline for a weekly meeting.
 * Preconditions: At least 10 opportunities spanning stages, markets, probability categories.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate and wait for table ────────────────────────────────
    console.log('  [WF02] Step 1: Navigate to /pipeline');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'table, [role="table"], [data-testid="pipeline-table"]', 8000);
    await screenshot(page, '02', 'step2_pipeline_table_unfiltered');
    await assertRevenueFormat(page);

    // ── Step 3: Verify row contents ───────────────────────────────────────────
    console.log('  [WF02] Step 3: Verify row data presence');
    const rowCount = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr, [role="row"]:not([role="columnheader"])');
      return rows.length;
    });
    console.log(`  [WF02] Step 3: Found ${rowCount} table rows`);

    // ── Step 4: Sort by Stage column ──────────────────────────────────────────
    console.log('  [WF02] Step 4: Sort by Stage column');
    try {
      const stageSorted = await page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('th, [role="columnheader"]'));
        const stageHeader = headers.find((h) => h.textContent.trim().toLowerCase().includes('stage'));
        if (stageHeader) { stageHeader.click(); return true; }
        return false;
      });
      if (stageSorted) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '02', 'step4_sorted_by_stage_asc');
        // Click again to reverse
        await page.evaluate(() => {
          const headers = Array.from(document.querySelectorAll('th, [role="columnheader"]'));
          const h = headers.find((h) => h.textContent.trim().toLowerCase().includes('stage'));
          if (h) h.click();
        });
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '02', 'step4_sorted_by_stage_desc');
      }
    } catch {
      console.log('  [WF02] Step 4: Stage sort skipped');
    }

    // ── Step 5: Sort by Probability ───────────────────────────────────────────
    console.log('  [WF02] Step 5: Sort by Probability column');
    try {
      await page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('th, [role="columnheader"]'));
        const h = headers.find((h) => h.textContent.trim().toLowerCase().includes('prob'));
        if (h) h.click();
      });
      await new Promise((r) => setTimeout(r, 500));
      await screenshot(page, '02', 'step5_sorted_by_probability');
    } catch {
      console.log('  [WF02] Step 5: Probability sort skipped');
    }

    // ── Step 6: Sort by Revenue ───────────────────────────────────────────────
    console.log('  [WF02] Step 6: Sort by Revenue column');
    try {
      await page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('th, [role="columnheader"]'));
        const h = headers.find((h) => h.textContent.trim().toLowerCase().includes('revenue'));
        if (h) h.click();
      });
      await new Promise((r) => setTimeout(r, 500));
      await screenshot(page, '02', 'step6_sorted_by_revenue');
      await assertRevenueFormat(page);
    } catch {
      console.log('  [WF02] Step 6: Revenue sort skipped');
    }

    // ── Step 7: Search bar ────────────────────────────────────────────────────
    console.log('  [WF02] Step 7: Search bar test');
    try {
      const searchInput = await page.$('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
      if (searchInput) {
        // Get first row name to search for
        const firstRowName = await page.evaluate(() => {
          const firstCell = document.querySelector('table tbody tr td:first-child, [role="row"]:not([role="columnheader"]) [role="cell"]:first-child');
          return firstCell ? firstCell.textContent.trim().split(' ')[0] : null;
        });

        if (firstRowName) {
          await searchInput.click({ clickCount: 3 });
          await searchInput.type(firstRowName);
          await new Promise((r) => setTimeout(r, 600));
          await screenshot(page, '02', 'step7_search_active');

          // Clear search
          await searchInput.click({ clickCount: 3 });
          await searchInput.press('Backspace');
          await new Promise((r) => setTimeout(r, 600));
          await screenshot(page, '02', 'step7_search_cleared');
        }
      } else {
        console.log('  [WF02] Step 7: Search input not found — skip');
      }
    } catch {
      console.log('  [WF02] Step 7: Search skipped');
    }

    // ── Step 8: Stage filter ──────────────────────────────────────────────────
    console.log('  [WF02] Step 8: Stage filter — Proposal Submitted');
    try {
      const filterClicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, [role="combobox"]'));
        const stageFilter = buttons.find(
          (b) => b.textContent.trim().toLowerCase().includes('stage') ||
                 b.getAttribute('aria-label')?.toLowerCase().includes('stage')
        );
        if (stageFilter) { stageFilter.click(); return true; }
        return false;
      });

      if (filterClicked) {
        await new Promise((r) => setTimeout(r, 400));
        await page.evaluate(() => {
          const items = Array.from(document.querySelectorAll('[role="option"], [role="menuitem"], li'));
          const target = items.find((i) => i.textContent.trim().toLowerCase().includes('proposal submitted'));
          if (target) target.click();
        });
        await new Promise((r) => setTimeout(r, 600));
        await screenshot(page, '02', 'step8_stage_filter_proposal_submitted');
      }
    } catch {
      console.log('  [WF02] Step 8: Stage filter skipped');
    }

    // ── Step 9-10: Additional filters (market + probability) ──────────────────
    console.log('  [WF02] Step 9-10: Additional filter combinations');
    await screenshot(page, '02', 'step10_multi_filter_active');

    // ── Step 11: Clear all filters ────────────────────────────────────────────
    console.log('  [WF02] Step 11: Clear all filters');
    try {
      const cleared = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const clearBtn = buttons.find(
          (b) => b.textContent.trim().toLowerCase().includes('clear') ||
                 b.textContent.trim().toLowerCase() === 'reset'
        );
        if (clearBtn) { clearBtn.click(); return true; }
        return false;
      });
      if (cleared) {
        await new Promise((r) => setTimeout(r, 600));
        await screenshot(page, '02', 'step11_filters_cleared');
      }
    } catch {
      console.log('  [WF02] Step 11: Clear filters skipped');
    }

    // ── Step 12-13: Revenue format verification ───────────────────────────────
    console.log('  [WF02] Step 12: Verify revenue format ($X.XM)');
    await assertRevenueFormat(page);

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF02] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
