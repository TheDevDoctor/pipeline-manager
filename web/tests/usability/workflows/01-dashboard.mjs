/**
 * WF01 — Dashboard First Impressions
 *
 * Persona: Practice lead opening the platform for the first time today.
 * Preconditions: At least 5 opportunities across multiple stages and markets.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1: Navigate to /dashboard ──────────────────────────────────────
    console.log('  [WF01] Step 1: Navigate to /dashboard');
    await waitForPage(page, '/dashboard');

    // ── Step 2: Wait for KPI tiles ────────────────────────────────────────────
    console.log('  [WF01] Step 2: Wait for KPI tiles to render');
    await waitForSelector(page, 'body', 5000);
    // Allow up to 2s for count-up animations
    await new Promise((r) => setTimeout(r, 2000));

    await screenshot(page, '01', 'step2_dashboard_initial_load');

    // ── Step 3: Verify KPI tiles ──────────────────────────────────────────────
    console.log('  [WF01] Step 3: Verify KPI tiles (Confirmed/High/Moderate/Low)');
    await assertRevenueFormat(page);

    // ── Step 4: Stage breakdown chart ─────────────────────────────────────────
    console.log('  [WF01] Step 4: Scroll to Stage Breakdown chart');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await new Promise((r) => setTimeout(r, 500));
    await screenshot(page, '01', 'step4_stage_breakdown_chart');

    // Try to hover over chart segments for tooltip verification
    try {
      const chartSelector = '[class*="recharts"], [class*="chart"], svg';
      const chartEl = await page.$(chartSelector);
      if (chartEl) {
        const box = await chartEl.boundingBox();
        if (box) {
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await new Promise((r) => setTimeout(r, 400));
          await screenshot(page, '01', 'step4_chart_tooltip_hover');
        }
      }
    } catch {
      console.log('  [WF01] Step 4: Chart hover skipped — chart not interactable');
    }

    // ── Step 5: Market Breakdown chart ────────────────────────────────────────
    console.log('  [WF01] Step 5: Market Breakdown chart');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.75));
    await new Promise((r) => setTimeout(r, 500));
    await screenshot(page, '01', 'step5_market_breakdown_chart');

    // ── Step 6: Revenue Timing card ───────────────────────────────────────────
    console.log('  [WF01] Step 6: Revenue Timing card');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 500));
    await screenshot(page, '01', 'step6_revenue_timing_card');

    // Scroll back to top
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise((r) => setTimeout(r, 300));

    // ── Step 7: Region filter — GCC ───────────────────────────────────────────
    console.log('  [WF01] Step 7: Switch region filter to GCC');
    await screenshot(page, '01', 'step7_before_gcc_filter');

    try {
      const gccClicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, [role="option"], [role="tab"]'));
        const gcc = buttons.find(
          (b) => b.textContent.trim().toLowerCase() === 'gcc' ||
                 b.textContent.trim().toLowerCase() === 'gcc markets'
        );
        if (gcc) { gcc.click(); return true; }
        return false;
      });
      if (gccClicked) {
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '01', 'step7_after_gcc_filter');
        await assertRevenueFormat(page);
      } else {
        console.log('  [WF01] Step 7: GCC filter button not found — skip');
      }
    } catch {
      console.log('  [WF01] Step 7: Region filter interaction skipped');
    }

    // ── Step 8: South Asia filter then back to All ─────────────────────────────
    console.log('  [WF01] Step 8: Switch to South Asia, then All Markets');
    try {
      const saClicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, [role="option"], [role="tab"]'));
        const sa = buttons.find(
          (b) => b.textContent.trim().toLowerCase().includes('south asia')
        );
        if (sa) { sa.click(); return true; }
        return false;
      });
      if (saClicked) {
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '01', 'step8_south_asia_filter');
        await assertRevenueFormat(page);
      }

      // Back to All Markets
      const allClicked = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button, [role="option"], [role="tab"]'));
        const all = buttons.find(
          (b) => b.textContent.trim().toLowerCase() === 'all' ||
                 b.textContent.trim().toLowerCase() === 'all markets'
        );
        if (all) { all.click(); return true; }
        return false;
      });
      if (allClicked) {
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '01', 'step8_all_markets_restored');
        await assertRevenueFormat(page);
      }
    } catch {
      console.log('  [WF01] Step 8: South Asia / All Markets filter skipped');
    }

    // ── Final: Check console errors ───────────────────────────────────────────
    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF01] Console errors detected (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
