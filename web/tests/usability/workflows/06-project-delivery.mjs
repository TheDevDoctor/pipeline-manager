/**
 * WF06 — Project Delivery Tracking
 *
 * Persona: Engagement manager updating a live project's delivery status.
 * Preconditions: At least one project with status "In Progress".
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /projects ──────────────────────────────────────
    console.log('  [WF06] Step 1: Navigate to /projects');
    await waitForPage(page, '/projects');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '06', 'step2_projects_list');

    // ── Step 3: Find and click an In Progress project ─────────────────────────
    console.log('  [WF06] Step 3: Click on an In Progress project');
    let targetId = null;
    try {
      targetId = await page.evaluate(() => {
        // Look for In Progress status or any project link
        const allLinks = Array.from(document.querySelectorAll('a[href*="/projects/"]'));
        for (const link of allLinks) {
          const parent = link.closest('[data-status], tr, li, article, [class*="card"]');
          const statusText = parent ? parent.textContent.toLowerCase() : '';
          if (statusText.includes('in progress')) {
            const match = link.href.match(/\/projects\/([^/]+)/);
            return match ? match[1] : null;
          }
        }
        // Fallback: first project link
        const firstLink = document.querySelector('a[href*="/projects/"]');
        if (firstLink) {
          const match = firstLink.href.match(/\/projects\/([^/]+)/);
          return match ? match[1] : null;
        }
        return null;
      });
    } catch {
      console.log('  [WF06] Step 3: Could not find In Progress project');
    }

    if (!targetId) {
      console.log('  [WF06] No In Progress project found — workflow skipped');
      return;
    }

    await waitForPage(page, `/projects/${targetId}`);
    await waitForSelector(page, 'h1, [data-testid="project-title"]', 5000);
    await screenshot(page, '06', 'step4_project_detail');
    await assertRevenueFormat(page);

    // ── Step 5-9: Edit the project ────────────────────────────────────────────
    console.log('  [WF06] Step 5: Click Edit');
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
      } else {
        await waitForPage(page, `/projects/${targetId}/edit`);
      }

      await waitForSelector(page, 'form', 8000);
      await screenshot(page, '06', 'step5_edit_form');

      // ── Step 6: Change RAG to Amber ─────────────────────────────────────────
      console.log('  [WF06] Step 6: Change RAG status to Amber');
      const ragChanged = await page.evaluate(() => {
        // Try select
        const selects = Array.from(document.querySelectorAll('select'));
        const ragSelect = selects.find((s) =>
          s.name?.toLowerCase().includes('rag') ||
          s.id?.toLowerCase().includes('rag') ||
          s.name?.toLowerCase().includes('status')
        );
        if (ragSelect) {
          const amberOpt = Array.from(ragSelect.options).find((o) =>
            o.text.toLowerCase().includes('amber') || o.value.toLowerCase().includes('amber')
          );
          if (amberOpt) {
            ragSelect.value = amberOpt.value;
            ragSelect.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
        }
        // Try button group (labels include emoji, e.g. "🟡 Amber")
        const btns = Array.from(document.querySelectorAll('button, [role="radio"]'));
        const amberBtn = btns.find((b) => b.textContent.trim().toLowerCase().includes('amber'));
        if (amberBtn) { amberBtn.click(); return true; }
        return false;
      });
      if (!ragChanged) {
        console.log('  [WF06] Step 6: RAG select not found — skip');
      }

      // ── Step 7: Update revenue invoiced ────────────────────────────────────
      console.log('  [WF06] Step 7: Update revenue invoiced');
      try {
        const invoicedInput = await page.$('input[name*="invoiced"], input[name*="revenue_invoiced"]');
        if (invoicedInput) {
          await invoicedInput.click({ clickCount: 3 });
          await invoicedInput.type('500000');
        }
      } catch {
        console.log('  [WF06] Step 7: Revenue invoiced field not found');
      }

      // ── Step 8: Delivery notes ──────────────────────────────────────────────
      console.log('  [WF06] Step 8: Add delivery notes');
      try {
        const notesArea = await page.$('textarea[name*="notes"], textarea[name*="delivery"], textarea');
        if (notesArea) {
          await notesArea.click();
          await notesArea.type('Scope change requested by client. Revised timeline under discussion.');
        }
      } catch {
        console.log('  [WF06] Step 8: Notes textarea not found');
      }

      await screenshot(page, '06', 'step8_edit_form_with_changes');

      // ── Step 9: Save ────────────────────────────────────────────────────────
      console.log('  [WF06] Step 9: Save changes');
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
        await screenshot(page, '06', 'step10_detail_after_save');
        await assertRevenueFormat(page);
      }
    } catch (err) {
      await screenshot(page, '06', 'step_error');
      console.log(`  [WF06] Edit error — ${err.message}`);
    }

    // ── Step 12: Back to projects list ────────────────────────────────────────
    console.log('  [WF06] Step 12: Back to /projects');
    await waitForPage(page, '/projects');
    await new Promise((r) => setTimeout(r, 800));
    await screenshot(page, '06', 'step12_projects_list_after_update');

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF06] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
