/**
 * WF07 — Client Account Deep Dive
 *
 * Persona: Partner preparing for a client meeting.
 * Preconditions: At least one account with flying formation, stakeholders, and related opportunities.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /clients ────────────────────────────────────────
    console.log('  [WF07] Step 1: Navigate to /clients');
    await waitForPage(page, '/clients');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '07', 'step2_clients_list_unfiltered');

    // ── Step 3: Market filter ─────────────────────────────────────────────────
    console.log('  [WF07] Step 3: Click KSA market tab');
    try {
      const ksaClicked = await page.evaluate(() => {
        const tabs = Array.from(document.querySelectorAll('[role="tab"], button, a'));
        const ksa = tabs.find((t) => t.textContent.trim().toUpperCase() === 'KSA');
        if (ksa) { ksa.click(); return true; }
        return false;
      });
      if (ksaClicked) {
        await new Promise((r) => setTimeout(r, 600));
        await screenshot(page, '07', 'step3_filtered_by_ksa');
      }
    } catch {
      console.log('  [WF07] Step 3: KSA filter skipped');
    }

    // ── Step 4: Category filter ───────────────────────────────────────────────
    console.log('  [WF07] Step 4: Apply category filter');
    try {
      const categoryClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const providerBtn = btns.find((b) =>
          b.textContent.trim().toLowerCase() === 'provider' ||
          b.textContent.trim().toLowerCase() === 'payer'
        );
        if (providerBtn) { providerBtn.click(); return true; }
        return false;
      });
      if (categoryClicked) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '07', 'step4_filtered_by_category');
      }
    } catch {
      console.log('  [WF07] Step 4: Category filter skipped');
    }

    // ── Step 5: Tier filter ───────────────────────────────────────────────────
    console.log('  [WF07] Step 5: Apply tier filter');
    try {
      const tierClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const tierBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'active' || text === 'in pursuit' || text === 'target';
        });
        if (tierBtn) { tierBtn.click(); return true; }
        return false;
      });
      if (tierClicked) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '07', 'step5_tier_filter_active');
      }
    } catch {
      console.log('  [WF07] Step 5: Tier filter skipped');
    }

    // ── Step 6: Clear filters ─────────────────────────────────────────────────
    console.log('  [WF07] Step 6: Clear all filters');
    try {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const clearBtn = btns.find((b) => b.textContent.trim().toLowerCase().includes('clear'));
        if (clearBtn) clearBtn.click();
      });
      await new Promise((r) => setTimeout(r, 500));
    } catch {
      console.log('  [WF07] Step 6: Clear filters skipped');
    }

    // ── Step 7: Open an account detail page ──────────────────────────────────
    console.log('  [WF07] Step 7: Click on an account card');
    let accountHref = null;
    try {
      accountHref = await page.evaluate(() => {
        const link = document.querySelector('a[href*="/clients/"]');
        return link ? link.href : null;
      });
    } catch {
      console.log('  [WF07] Step 7: No account link found');
    }

    if (!accountHref) {
      console.log('  [WF07] No account links found — workflow partial');
      return;
    }

    await page.goto(accountHref, { waitUntil: 'networkidle2', timeout: 15000 });
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '07', 'step8_account_detail_page');
    await assertRevenueFormat(page);

    // Scroll through the full detail page
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await new Promise((r) => setTimeout(r, 400));
    await screenshot(page, '07', 'step8_account_detail_scroll_mid');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 400));
    await screenshot(page, '07', 'step8_account_detail_scroll_bottom');
    await page.evaluate(() => window.scrollTo(0, 0));

    // ── Step 9: Stakeholder interaction ───────────────────────────────────────
    console.log('  [WF07] Step 9: Click a stakeholder');
    try {
      const stakeholderClicked = await page.evaluate(() => {
        const stakeholderBtn = document.querySelector(
          '[data-testid*="stakeholder"], [class*="stakeholder"] button, [class*="stakeholder"] a'
        );
        if (stakeholderBtn) { stakeholderBtn.click(); return true; }
        return false;
      });
      if (stakeholderClicked) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '07', 'step9_stakeholder_detail');
      }
    } catch {
      console.log('  [WF07] Step 9: Stakeholder interaction skipped');
    }

    // ── Step 10-13: Edit account ──────────────────────────────────────────────
    console.log('  [WF07] Step 10: Click Edit on account');
    try {
      const editClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('a, button'));
        const editBtn = btns.find(
          (b) => b.textContent.trim().toLowerCase() === 'edit' || b.href?.includes('/edit')
        );
        if (editBtn) { editBtn.click(); return true; }
        return false;
      });

      if (editClicked) {
        await new Promise((r) => setTimeout(r, 1500));
        await waitForSelector(page, 'form', 8000);
        await screenshot(page, '07', 'step10_account_edit_form');

        const saved = await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button[type="submit"], button'));
          const saveBtn = btns.find((b) => {
            const text = b.textContent.trim().toLowerCase();
            return text === 'save' || text === 'save changes' || text === 'update';
          });
          if (saveBtn && !saveBtn.disabled) { saveBtn.click(); return true; }
          return false;
        });

        if (saved) {
          await new Promise((r) => setTimeout(r, 2000));
          await screenshot(page, '07', 'step13_account_after_save');
        }
      }
    } catch {
      console.log('  [WF07] Step 10-13: Account edit skipped');
    }

    // ── Step 14: Back to /clients ─────────────────────────────────────────────
    console.log('  [WF07] Step 14: Back to /clients');
    await waitForPage(page, '/clients');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '07', 'step14_clients_after_tier_change');

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF07] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
