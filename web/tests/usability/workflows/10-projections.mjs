/**
 * WF10 — Revenue Projections and Scenario Modelling
 *
 * Persona: Practice lead modelling revenue scenarios for the planning cycle.
 * Preconditions: Multiple opportunities with varied probability and revenue schedules.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /projections ───────────────────────────────────
    console.log('  [WF10] Step 1: Navigate to /projections');
    await waitForPage(page, '/projections');
    await new Promise((r) => setTimeout(r, 1200));
    await screenshot(page, '10', 'step2_projections_initial_load');
    await assertRevenueFormat(page);

    // ── Step 3: Review projection chart ──────────────────────────────────────
    console.log('  [WF10] Step 3: Review projection chart');
    await page.evaluate(() => window.scrollTo(0, 0));
    await screenshot(page, '10', 'step3_projection_chart');

    // ── Step 4: Conservative scenario ────────────────────────────────────────
    console.log('  [WF10] Step 4: Switch to conservative scenario');
    try {
      const conservativeClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"], [role="option"]'));
        const conservativeBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'conservative' || text.includes('conservative') || text === 'downside';
        });
        if (conservativeBtn) { conservativeBtn.click(); return true; }
        return false;
      });
      if (conservativeClicked) {
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '10', 'step5_conservative_scenario');
        await assertRevenueFormat(page);
      } else {
        console.log('  [WF10] Step 4: Conservative scenario button not found');
      }
    } catch {
      console.log('  [WF10] Step 4: Scenario switch skipped');
    }

    // ── Step 6: Upside scenario ───────────────────────────────────────────────
    console.log('  [WF10] Step 6: Switch to upside scenario');
    try {
      const upsideClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"], [role="option"]'));
        const upsideBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'upside' || text === 'optimistic' || text.includes('upside') || text === 'base';
        });
        if (upsideBtn) { upsideBtn.click(); return true; }
        return false;
      });
      if (upsideClicked) {
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '10', 'step6_upside_scenario');
        await assertRevenueFormat(page);
      }
    } catch {
      console.log('  [WF10] Step 6: Upside scenario skipped');
    }

    // ── Step 7: Waterfall chart ───────────────────────────────────────────────
    console.log('  [WF10] Step 7: Scroll to waterfall chart');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await new Promise((r) => setTimeout(r, 500));
    await screenshot(page, '10', 'step7_waterfall_chart');

    // ── Step 8-9: Market and quarterly breakdowns ─────────────────────────────
    console.log('  [WF10] Step 8-9: Market and quarterly breakdowns');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 500));
    await screenshot(page, '10', 'step9_quarterly_breakdown');
    await assertRevenueFormat(page);

    // ── Step 10-11: Save/load scenario snapshot (if feature exists) ───────────
    console.log('  [WF10] Step 10: Save scenario snapshot (if available)');
    try {
      const saveScenario = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const saveBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text.includes('save scenario') || text.includes('snapshot') || text === 'save';
        });
        if (saveBtn) { saveBtn.click(); return true; }
        return false;
      });
      if (saveScenario) {
        await new Promise((r) => setTimeout(r, 1000));
        await screenshot(page, '10', 'step10_scenario_saved');
      } else {
        console.log('  [WF10] Step 10: Save scenario feature not found — skip');
      }
    } catch {
      console.log('  [WF10] Step 10: Scenario save skipped');
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF10] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
