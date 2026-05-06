/**
 * WF11 — Cross-Entity Navigation (Connected Data)
 *
 * Persona: Any user following a thread of information across sections.
 * Preconditions: An opportunity with client account, team members, and capability tags.
 */

import { waitForPage, waitForSelector, clickSidebarItem } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertNoConsoleErrors } from '../helpers/assertions.mjs';

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Pipeline', path: '/pipeline' },
  { label: 'Projects', path: '/projects' },
  { label: 'Projections', path: '/projections' },
  { label: 'Clients', path: '/clients' },
  { label: 'Capabilities', path: '/capabilities' },
  { label: 'Team', path: '/team' },
  { label: 'Settings', path: '/settings' },
];

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1: Open a pipeline opportunity ───────────────────────────────────
    console.log('  [WF11] Step 1: Navigate to /pipeline');
    await waitForPage(page, '/pipeline');
    await waitForSelector(page, 'table tbody tr, [role="row"]', 8000);

    let opportunityHref = null;
    try {
      opportunityHref = await page.evaluate(() => {
        const link = document.querySelector('table tbody tr a[href*="/pipeline/"], [role="row"] a[href*="/pipeline/"]');
        return link ? link.href : null;
      });
    } catch { /* skip */ }

    if (!opportunityHref) {
      console.log('  [WF11] No opportunity found for cross-navigation — workflow partial');
    } else {
      await page.goto(opportunityHref, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise((r) => setTimeout(r, 800));
      await screenshot(page, '11', 'step1_opportunity_detail');

      // ── Step 2: Click client name link ──────────────────────────────────────
      console.log('  [WF11] Step 2: Click client name link');
      try {
        const clientLinkClicked = await page.evaluate(() => {
          const links = Array.from(document.querySelectorAll('a[href*="/clients/"]'));
          if (links.length > 0) { links[0].click(); return true; }
          return false;
        });
        if (clientLinkClicked) {
          await new Promise((r) => setTimeout(r, 1500));
          await screenshot(page, '11', 'step2_client_account_page');
        } else {
          console.log('  [WF11] Step 2: Client link not found in opportunity');
        }
      } catch {
        console.log('  [WF11] Step 2: Client link navigation skipped');
      }

      // ── Step 4: Back to opportunity ──────────────────────────────────────────
      if (opportunityHref) {
        await page.goto(opportunityHref, { waitUntil: 'networkidle2', timeout: 15000 });
        await new Promise((r) => setTimeout(r, 800));
      }

      // ── Step 5: Click team member link ──────────────────────────────────────
      console.log('  [WF11] Step 5: Click team member link');
      try {
        const teamLinkClicked = await page.evaluate(() => {
          const links = Array.from(document.querySelectorAll('a[href*="/team/"]'));
          if (links.length > 0) { links[0].click(); return true; }
          return false;
        });
        if (teamLinkClicked) {
          await new Promise((r) => setTimeout(r, 1500));
          await screenshot(page, '11', 'step5_team_member_page');
        } else {
          console.log('  [WF11] Step 5: Team member link not found in opportunity');
        }
      } catch {
        console.log('  [WF11] Step 5: Team member link navigation skipped');
      }

      // ── Step 7: Back to opportunity ──────────────────────────────────────────
      if (opportunityHref) {
        await page.goto(opportunityHref, { waitUntil: 'networkidle2', timeout: 15000 });
        await new Promise((r) => setTimeout(r, 800));
      }

      // ── Step 8: Click capability tag ─────────────────────────────────────────
      console.log('  [WF11] Step 8: Click a capability tag');
      try {
        const capLinkClicked = await page.evaluate(() => {
          const links = Array.from(document.querySelectorAll('a[href*="/capabilities/"]'));
          if (links.length > 0) { links[0].click(); return true; }
          return false;
        });
        if (capLinkClicked) {
          await new Promise((r) => setTimeout(r, 1500));
          await screenshot(page, '11', 'step8_capability_page');
        } else {
          console.log('  [WF11] Step 8: Capability link not found in opportunity');
        }
      } catch {
        console.log('  [WF11] Step 8: Capability link navigation skipped');
      }
    }

    // ── Step 10-11: Sidebar navigation tour ───────────────────────────────────
    console.log('  [WF11] Step 10-11: Navigate each sidebar item');
    for (const item of SIDEBAR_ITEMS) {
      console.log(`  [WF11] Navigating to ${item.label} (${item.path})`);
      try {
        await waitForPage(page, item.path);
        await new Promise((r) => setTimeout(r, 600));
        const safeLabel = item.label.toLowerCase().replace(/\s+/g, '_');
        await screenshot(page, '11', `step11_sidebar_${safeLabel}`);
      } catch (err) {
        console.log(`  [WF11] Failed to navigate to ${item.label}: ${err.message}`);
        await screenshot(page, '11', `step11_sidebar_${item.label.toLowerCase()}_error`);
      }
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF11] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
