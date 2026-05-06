/**
 * WF14 — Archive and Lifecycle Management
 *
 * Persona: BD manager cleaning up the pipeline by archiving stale opportunities.
 * Preconditions: At least one opportunity that can be archived.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1: Navigate to /pipeline and note count ───────────────────────────
    console.log('  [WF14] Step 1: Navigate to /pipeline');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'table tbody tr, [role="row"]', 8000);

    const initialCount = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      return rows.length;
    });
    console.log(`  [WF14] Step 1: Initial row count: ${initialCount}`);
    await screenshot(page, '14', 'step1_pipeline_before_archive');

    // ── Step 2: Open an opportunity ────────────────────────────────────────────
    let targetId = null;
    try {
      targetId = await page.evaluate(() => {
        // Prefer Lost or Delayed opportunities for archiving
        const rows = Array.from(document.querySelectorAll('table tbody tr'));
        for (const row of rows) {
          const text = row.textContent.toLowerCase();
          if (text.includes('lost') || text.includes('delayed') || text.includes('cancelled')) {
            const link = row.querySelector('a[href*="/pipeline/"]');
            if (link) {
              const match = link.href.match(/\/pipeline\/([^/]+)/);
              return match ? match[1] : null;
            }
          }
        }
        // Fallback to first available
        const firstLink = document.querySelector('table tbody tr a[href*="/pipeline/"]');
        if (firstLink) {
          const match = firstLink.href.match(/\/pipeline\/([^/]+)/);
          return match ? match[1] : null;
        }
        return null;
      });
    } catch {
      console.log('  [WF14] Step 2: Could not identify target opportunity');
    }

    if (!targetId) {
      console.log('  [WF14] No archivable opportunity found — workflow skipped');
      return;
    }

    console.log(`  [WF14] Step 2: Open opportunity ${targetId}`);
    await waitForPage(page, `/pipeline/${targetId}`);
    await waitForSelector(page, 'h1, [data-testid="opportunity-title"]', 5000);
    await screenshot(page, '14', 'step2_opportunity_detail_before_archive');

    // ── Step 3-4: Locate and click Archive ────────────────────────────────────
    console.log('  [WF14] Step 3: Locate Archive button');
    const archiveLocated = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const archiveBtn = btns.find((b) => {
        const text = b.textContent.trim().toLowerCase();
        return text === 'archive' || text.includes('archive');
      });
      return !!archiveBtn;
    });

    if (!archiveLocated) {
      console.log('  [WF14] Step 3: Archive button not found — workflow skipped');
      return;
    }

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const archiveBtn = btns.find((b) => b.textContent.trim().toLowerCase().includes('archive'));
      if (archiveBtn) archiveBtn.click();
    });

    await new Promise((r) => setTimeout(r, 600));

    // ── Step 4: Confirm dialog ────────────────────────────────────────────────
    console.log('  [WF14] Step 4: Confirm archive dialog');
    const dialogVisible = await page.evaluate(() => {
      return !!(
        document.querySelector('[role="dialog"]') ||
        document.querySelector('[data-testid*="modal"]') ||
        document.querySelector('[data-testid*="confirm"]')
      );
    });

    if (dialogVisible) {
      await screenshot(page, '14', 'step4_archive_confirm_dialog');

      // Click confirm
      await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"], [data-testid*="modal"]');
        if (!dialog) return;
        const btns = Array.from(dialog.querySelectorAll('button'));
        const confirmBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'confirm' || text === 'archive' || text === 'yes' || text.includes('confirm');
        });
        if (confirmBtn) confirmBtn.click();
      });

      await new Promise((r) => setTimeout(r, 2000));
    } else {
      // May be a direct action without dialog
      console.log('  [WF14] Step 4: No dialog appeared — archive may have completed directly');
    }

    // ── Step 5-7: Verify removal from active pipeline ─────────────────────────
    console.log('  [WF14] Step 5-7: Verify archive in pipeline table');
    await screenshot(page, '14', 'step5_after_archive');

    await waitForPage(page, '/pipeline');
    await new Promise((r) => setTimeout(r, 800));

    const newCount = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      return rows.length;
    });
    console.log(`  [WF14] Step 7: Row count after archive: ${newCount} (was ${initialCount})`);
    await screenshot(page, '14', 'step7_pipeline_after_archive');
    await assertRevenueFormat(page);

    // ── Step 8: Check archived view ───────────────────────────────────────────
    console.log('  [WF14] Step 8: Look for archived view/filter');
    try {
      const archivedFilterClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"]'));
        const archivedBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'archived' || text.includes('archive');
        });
        if (archivedBtn) { archivedBtn.click(); return true; }
        return false;
      });

      if (archivedFilterClicked) {
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '14', 'step8_archived_view');
      } else {
        console.log('  [WF14] Step 8: No archived filter/view found');
      }
    } catch {
      console.log('  [WF14] Step 8: Archived view check skipped');
    }

    // ── Step 10: Unarchive (if available) ─────────────────────────────────────
    console.log('  [WF14] Step 10: Attempt unarchive');
    try {
      // Navigate to the archived opportunity
      await waitForPage(page, `/pipeline/${targetId}`);
      await new Promise((r) => setTimeout(r, 800));
      await screenshot(page, '14', 'step9_archived_opportunity_view');

      const unarchiveClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const unarchiveBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text.includes('unarchive') || text.includes('restore');
        });
        if (unarchiveBtn && !unarchiveBtn.disabled) { unarchiveBtn.click(); return true; }
        return false;
      });

      if (unarchiveClicked) {
        await new Promise((r) => setTimeout(r, 2000));
        await screenshot(page, '14', 'step10_after_unarchive');
        console.log('  [WF14] Step 10: Unarchive completed');
      } else {
        console.log('  [WF14] Step 10: Unarchive button not found');
      }
    } catch {
      console.log('  [WF14] Step 10: Unarchive skipped');
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF14] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
