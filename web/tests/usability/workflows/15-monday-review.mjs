/**
 * WF15 — Full Practice Workflow: Monday Morning Pipeline Review
 *
 * Persona: Practice lead running their weekly routine before the leadership meeting.
 * Preconditions: Realistic dataset — 10+ opportunities, 5+ projects, 10+ team members, 5+ accounts.
 *
 * This workflow measures end-to-end navigation time. Target: under 3 minutes.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  const workflowStart = Date.now();
  const timestamps = {};

  function logStep(stepNum, label) {
    const now = Date.now();
    const elapsed = ((now - workflowStart) / 1000).toFixed(1);
    timestamps[`step${stepNum}`] = now;
    console.log(`  [WF15] Step ${stepNum}: ${label}  (+${elapsed}s)`);
  }

  try {
    // ── Step 1: Dashboard — KPI scan ──────────────────────────────────────────
    logStep(1, 'Open /dashboard and scan KPIs');
    await waitForPage(page, '/dashboard');
    await new Promise((r) => setTimeout(r, 1500));
    await screenshot(page, '15', 'step1_dashboard_kpi_scan');
    await assertRevenueFormat(page);

    // ── Step 2: Stage breakdown ────────────────────────────────────────────────
    logStep(2, 'Check stage breakdown chart');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await new Promise((r) => setTimeout(r, 400));
    await screenshot(page, '15', 'step2_stage_breakdown');

    // ── Step 3: Market breakdown ───────────────────────────────────────────────
    logStep(3, 'Check market breakdown chart');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 400));
    await screenshot(page, '15', 'step3_market_breakdown');
    await page.evaluate(() => window.scrollTo(0, 0));

    // ── Step 4: Pipeline — sort by probability ────────────────────────────────
    logStep(4, 'Navigate to /pipeline and sort by probability descending');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'table tbody tr, [role="row"]', 8000);
    await new Promise((r) => setTimeout(r, 500));

    try {
      await page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('th, [role="columnheader"]'));
        const probHeader = headers.find((h) => h.textContent.trim().toLowerCase().includes('prob'));
        if (probHeader) {
          probHeader.click();
          // Click again to sort descending
          setTimeout(() => probHeader.click(), 300);
        }
      });
      await new Promise((r) => setTimeout(r, 800));
    } catch { /* skip */ }

    await screenshot(page, '15', 'step4_pipeline_sorted_by_probability');
    await assertRevenueFormat(page);

    // ── Step 5: Filter to Proposal Submitted ──────────────────────────────────
    logStep(5, 'Filter to Proposal Submitted stage');
    try {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="combobox"]'));
        const stageFilter = btns.find(
          (b) => b.textContent.trim().toLowerCase().includes('stage') ||
                 b.getAttribute('aria-label')?.toLowerCase().includes('stage')
        );
        if (stageFilter) stageFilter.click();
      });
      await new Promise((r) => setTimeout(r, 400));
      await page.evaluate(() => {
        const items = Array.from(document.querySelectorAll('[role="option"], [role="menuitem"], li'));
        const target = items.find((i) => i.textContent.trim().toLowerCase().includes('proposal submitted'));
        if (target) target.click();
      });
      await new Promise((r) => setTimeout(r, 600));
    } catch { /* skip */ }

    await screenshot(page, '15', 'step5_pipeline_proposal_submitted');

    // ── Step 6: Open highest-value proposal ──────────────────────────────────
    logStep(6, 'Open highest-value proposal');
    try {
      const firstHref = await page.evaluate(() => {
        const link = document.querySelector('table tbody tr a[href*="/pipeline/"]');
        return link ? link.href : null;
      });
      if (firstHref) {
        await page.goto(firstHref, { waitUntil: 'networkidle2', timeout: 15000 });
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '15', 'step6_highest_value_proposal_detail');
        await assertRevenueFormat(page);
      }
    } catch { /* skip */ }

    // ── Step 7: Projects — check RAG status ──────────────────────────────────
    logStep(7, 'Navigate to /projects — check Amber/Red RAG');
    await waitForPage(page, '/projects');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '15', 'step7_projects_rag_status');

    // ── Step 8: Open an Amber project ─────────────────────────────────────────
    logStep(8, 'Open Amber RAG project');
    try {
      const amberHref = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('a[href*="/projects/"]'));
        for (const link of links) {
          const parent = link.closest('tr, li, article, [class*="card"]');
          if (parent && parent.textContent.toLowerCase().includes('amber')) {
            return link.href;
          }
        }
        // Fallback to any project
        const firstLink = document.querySelector('a[href*="/projects/"]');
        return firstLink ? firstLink.href : null;
      });

      if (amberHref) {
        await page.goto(amberHref, { waitUntil: 'networkidle2', timeout: 15000 });
        await new Promise((r) => setTimeout(r, 800));
        await screenshot(page, '15', 'step8_amber_project_detail');
        await assertRevenueFormat(page);
      }
    } catch { /* skip */ }

    // ── Step 9: Team — Timeline view, over-allocation ─────────────────────────
    logStep(9, 'Navigate to /team — Timeline view');
    await waitForPage(page, '/team');
    await new Promise((r) => setTimeout(r, 600));

    try {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"]'));
        const timelineBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'timeline' || text === 'gantt' || text.includes('timeline');
        });
        if (timelineBtn) timelineBtn.click();
      });
      await new Promise((r) => setTimeout(r, 1000));
    } catch { /* skip */ }

    await screenshot(page, '15', 'step9_team_timeline_over_allocation');

    // ── Step 10: Clients — Active tier ────────────────────────────────────────
    logStep(10, 'Navigate to /clients — filter to Active tier');
    await waitForPage(page, '/clients');
    await new Promise((r) => setTimeout(r, 800));

    try {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const activeBtn = btns.find((b) => b.textContent.trim().toLowerCase() === 'active');
        if (activeBtn) activeBtn.click();
      });
      await new Promise((r) => setTimeout(r, 600));
    } catch { /* skip */ }

    await screenshot(page, '15', 'step10_clients_active_tier');

    // ── Step 11: Projections ──────────────────────────────────────────────────
    logStep(11, 'Navigate to /projections — base case');
    await waitForPage(page, '/projections');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '15', 'step11_projections_base_case');
    await assertRevenueFormat(page);

    // ── Step 12: Measure total time ───────────────────────────────────────────
    const totalTime = (Date.now() - workflowStart) / 1000;
    logStep(12, `Full workflow completed in ${totalTime.toFixed(1)}s (target: <180s)`);
    await screenshot(page, '15', 'step12_workflow_complete');

    if (totalTime > 180) {
      console.warn(`  [WF15] ⚠️  Workflow took ${totalTime.toFixed(1)}s — exceeds 3-minute target`);
    } else {
      console.log(`  [WF15] ✅  Workflow completed within 3-minute target (${totalTime.toFixed(1)}s)`);
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF15] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
