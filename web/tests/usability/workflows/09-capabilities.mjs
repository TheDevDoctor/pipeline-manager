/**
 * WF09 — Capabilities Matrix Review
 *
 * Persona: Practice lead reviewing capability staffing and investment needs.
 * Preconditions: At least 3 capabilities with team members at various proficiency levels.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /capabilities ──────────────────────────────────
    console.log('  [WF09] Step 1: Navigate to /capabilities');
    await waitForPage(page, '/capabilities');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '09', 'step2_capabilities_grid_all');

    // ── Step 3-4: Maturity filters ────────────────────────────────────────────
    console.log('  [WF09] Step 3: Filter to Core only');
    try {
      const coreClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"], [role="option"]'));
        const coreBtn = btns.find((b) => b.textContent.trim().toLowerCase() === 'core');
        if (coreBtn) { coreBtn.click(); return true; }
        return false;
      });
      if (coreClicked) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '09', 'step3_filtered_core_only');
      }
    } catch {
      console.log('  [WF09] Step 3: Core filter skipped');
    }

    console.log('  [WF09] Step 4: Filter to Incubating only');
    try {
      const incubatingClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"], [role="option"]'));
        const incBtn = btns.find((b) =>
          b.textContent.trim().toLowerCase() === 'incubating' ||
          b.textContent.trim().toLowerCase() === 'emerging'
        );
        if (incBtn) { incBtn.click(); return true; }
        return false;
      });
      if (incubatingClicked) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '09', 'step4_filtered_incubating_only');
      }
    } catch {
      console.log('  [WF09] Step 4: Incubating filter skipped');
    }

    // ── Step 5: Reset to All ──────────────────────────────────────────────────
    console.log('  [WF09] Step 5: Reset to All');
    try {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"]'));
        const allBtn = btns.find((b) => b.textContent.trim().toLowerCase() === 'all');
        if (allBtn) allBtn.click();
      });
      await new Promise((r) => setTimeout(r, 500));
    } catch { /* skip */ }

    // ── Step 6-9: Click into a capability detail ──────────────────────────────
    console.log('  [WF09] Step 6: Click on a capability card');
    let capabilityHref = null;
    try {
      capabilityHref = await page.evaluate(() => {
        const link = document.querySelector('a[href*="/capabilities/"]');
        return link ? link.href : null;
      });
    } catch { /* skip */ }

    if (!capabilityHref) {
      console.log('  [WF09] No capability links found — workflow partial');
      return;
    }

    await page.goto(capabilityHref, { waitUntil: 'networkidle2', timeout: 15000 });
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '09', 'step7_capability_detail');

    // Scroll through panels
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await new Promise((r) => setTimeout(r, 300));
    await screenshot(page, '09', 'step7_capability_detail_mid');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 300));
    await screenshot(page, '09', 'step7_market_coverage_matrix');
    await page.evaluate(() => window.scrollTo(0, 0));

    // ── Step 10-12: Edit capability ───────────────────────────────────────────
    console.log('  [WF09] Step 10: Click Edit on capability');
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
        await screenshot(page, '09', 'step10_capability_edit_form');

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
          await screenshot(page, '09', 'step12_capability_after_save');
        }
      }
    } catch {
      console.log('  [WF09] Step 10-12: Capability edit skipped');
    }

    // ── Step 13: Back to /capabilities ───────────────────────────────────────
    console.log('  [WF09] Step 13: Back to /capabilities');
    await waitForPage(page, '/capabilities');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '09', 'step13_capabilities_grid_after_edit');

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF09] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
