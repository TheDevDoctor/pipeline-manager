/**
 * WF08 — Team Roster and Workload Review
 *
 * Persona: Resource manager assessing team capacity.
 * Preconditions: At least 5 team members with varying utilization levels.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /team ───────────────────────────────────────────
    console.log('  [WF08] Step 1: Navigate to /team');
    await waitForPage(page, '/team');
    await new Promise((r) => setTimeout(r, 1000));
    await screenshot(page, '08', 'step2_roster_view_with_kpi_bar');

    // ── Step 4: Search by name ────────────────────────────────────────────────
    console.log('  [WF08] Step 4: Search for a team member');
    try {
      const searchInput = await page.$('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
      if (searchInput) {
        // Get first member name from the roster
        const firstName = await page.evaluate(() => {
          const nameEl = document.querySelector('[data-testid*="member-name"], [class*="member"] [class*="name"], table tbody tr td:first-child');
          return nameEl ? nameEl.textContent.trim().split(' ')[0] : null;
        });

        if (firstName) {
          await searchInput.click({ clickCount: 3 });
          await searchInput.type(firstName);
          await new Promise((r) => setTimeout(r, 600));
          await screenshot(page, '08', 'step4_roster_search_filtered');

          // Clear search
          await searchInput.click({ clickCount: 3 });
          await searchInput.press('Backspace');
          await new Promise((r) => setTimeout(r, 400));
        }
      }
    } catch {
      console.log('  [WF08] Step 4: Search skipped');
    }

    // ── Step 5: Filter by level ───────────────────────────────────────────────
    console.log('  [WF08] Step 5: Filter by level (Principal)');
    try {
      const levelFiltered = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="option"]'));
        const principalBtn = btns.find((b) =>
          b.textContent.trim().toLowerCase() === 'principal' ||
          b.textContent.trim().toLowerCase().includes('principal')
        );
        if (principalBtn) { principalBtn.click(); return true; }
        return false;
      });
      if (levelFiltered) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '08', 'step5_filtered_by_principal');
      }
    } catch {
      console.log('  [WF08] Step 5: Level filter skipped');
    }

    // ── Step 6: Filter by utilization ─────────────────────────────────────────
    console.log('  [WF08] Step 6: Filter by utilization (Available)');
    try {
      const utilFiltered = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="option"]'));
        const availBtn = btns.find((b) =>
          b.textContent.trim().toLowerCase() === 'available'
        );
        if (availBtn) { availBtn.click(); return true; }
        return false;
      });
      if (utilFiltered) {
        await new Promise((r) => setTimeout(r, 500));
        await screenshot(page, '08', 'step6_filtered_by_available');
      }
    } catch {
      console.log('  [WF08] Step 6: Utilization filter skipped');
    }

    // Reset filters by reloading
    await waitForPage(page, '/team');
    await new Promise((r) => setTimeout(r, 500));

    // ── Step 7-9: Gantt / Timeline view ──────────────────────────────────────
    console.log('  [WF08] Step 7: Switch to Timeline/Gantt view');
    try {
      const ganttClicked = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"]'));
        const ganttBtn = btns.find((b) => {
          const text = b.textContent.trim().toLowerCase();
          return text === 'timeline' || text === 'gantt' || text.includes('gantt') || text.includes('timeline');
        });
        if (ganttBtn) { ganttBtn.click(); return true; }
        return false;
      });

      if (ganttClicked) {
        await new Promise((r) => setTimeout(r, 1000));
        await screenshot(page, '08', 'step8_gantt_view');

        // Try hovering over a Gantt bar
        try {
          const ganttBar = await page.$('[class*="gantt"] rect, [class*="GanttBar"], [data-testid*="gantt-bar"]');
          if (ganttBar) {
            const box = await ganttBar.boundingBox();
            if (box) {
              await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
              await new Promise((r) => setTimeout(r, 400));
              await screenshot(page, '08', 'step9_gantt_bar_tooltip');
            }
          }
        } catch {
          console.log('  [WF08] Step 9: Gantt bar hover skipped');
        }
      } else {
        console.log('  [WF08] Step 7: Timeline/Gantt toggle not found');
      }
    } catch {
      console.log('  [WF08] Step 7-9: Gantt view skipped');
    }

    // ── Step 10: Switch back to Roster ────────────────────────────────────────
    console.log('  [WF08] Step 10: Switch back to Roster view');
    try {
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button, [role="tab"]'));
        const rosterBtn = btns.find((b) => b.textContent.trim().toLowerCase() === 'roster');
        if (rosterBtn) rosterBtn.click();
      });
      await new Promise((r) => setTimeout(r, 600));
    } catch { /* skip */ }

    // ── Step 11: Click a team member detail ───────────────────────────────────
    console.log('  [WF08] Step 11: Click a team member to open detail');
    let memberHref = null;
    try {
      memberHref = await page.evaluate(() => {
        const link = document.querySelector('a[href*="/team/"]');
        return link ? link.href : null;
      });
    } catch { /* skip */ }

    if (memberHref) {
      await page.goto(memberHref, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise((r) => setTimeout(r, 800));
      await screenshot(page, '08', 'step12_team_member_detail');

      // Scroll through panels
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
      await new Promise((r) => setTimeout(r, 300));
      await screenshot(page, '08', 'step12_team_member_panels_mid');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await new Promise((r) => setTimeout(r, 300));
      await screenshot(page, '08', 'step12_team_member_panels_bottom');
      await page.evaluate(() => window.scrollTo(0, 0));

      // ── Step 14-17: Edit team member ──────────────────────────────────────
      console.log('  [WF08] Step 14: Click Edit on team member');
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
          await screenshot(page, '08', 'step15_edit_form');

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
            await screenshot(page, '08', 'step17_detail_after_save');
          }
        }
      } catch {
        console.log('  [WF08] Step 14-17: Team member edit skipped');
      }
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF08] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
