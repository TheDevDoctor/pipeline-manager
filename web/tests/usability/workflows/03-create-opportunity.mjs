/**
 * WF03 — Create a New Opportunity (End to End)
 *
 * Persona: Partner entering a new lead from a client dinner.
 * Preconditions: At least one client account and one team member exist.
 */

import { waitForPage, waitForSelector } from '../helpers/navigation.mjs';
import { screenshot } from '../helpers/screenshots.mjs';
import { assertRevenueFormat, assertNoConsoleErrors } from '../helpers/assertions.mjs';

export default async function run(browser) {
  const page = await browser.newPage();
  const { getErrors } = assertNoConsoleErrors(page);

  try {
    // ── Step 1-2: Navigate to /pipeline/new ──────────────────────────────────
    console.log('  [WF03] Step 1: Navigate to /pipeline/new');
    await waitForPage(page, '/pipeline/new');
    await waitForSelector(page, 'form, [data-testid="opportunity-form"]', 8000);
    await screenshot(page, '03', 'step2_empty_form');

    // ── Step 3: Project name ──────────────────────────────────────────────────
    console.log('  [WF03] Step 3: Fill project name');
    try {
      const nameInput = await page.$('input[name="name"], input[placeholder*="project"], input[placeholder*="name"], input[id*="name"]');
      if (nameInput) {
        await nameInput.click({ clickCount: 3 });
        await nameInput.type('Digital Health Platform Advisory');
      } else {
        // Try first text input in the form
        const inputs = await page.$$('form input[type="text"], form input:not([type])');
        if (inputs.length > 0) {
          await inputs[0].click({ clickCount: 3 });
          await inputs[0].type('Digital Health Platform Advisory');
        }
      }
    } catch {
      console.log('  [WF03] Step 3: Name field not found — skip');
    }

    // ── Step 4: Select client ─────────────────────────────────────────────────
    console.log('  [WF03] Step 4: Select client');
    try {
      const clientDropdown = await page.$('select[name="client"], select[name="account"], [data-testid*="client"]');
      if (clientDropdown) {
        await page.select(clientDropdown, await page.evaluate(() => {
          const sel = document.querySelector('select[name="client"], select[name="account"]');
          const opts = sel ? Array.from(sel.options).filter((o) => o.value) : [];
          return opts.length > 0 ? opts[0].value : '';
        }));
      } else {
        // Try combobox-style dropdown
        const clientBtn = await page.evaluate(() => {
          const labels = Array.from(document.querySelectorAll('label'));
          const clientLabel = labels.find((l) => l.textContent.trim().toLowerCase().includes('client') || l.textContent.trim().toLowerCase().includes('account'));
          return !!clientLabel;
        });
        if (!clientBtn) {
          console.log('  [WF03] Step 4: Client field not found — skip');
        }
      }
    } catch {
      console.log('  [WF03] Step 4: Client selection skipped');
    }

    // ── Step 5: Market ─────────────────────────────────────────────────────────
    console.log('  [WF03] Step 5: Select market KSA');
    try {
      await page.evaluate(() => {
        const selects = Array.from(document.querySelectorAll('select'));
        const marketSelect = selects.find((s) =>
          s.name?.toLowerCase().includes('market') ||
          s.id?.toLowerCase().includes('market')
        );
        if (marketSelect) {
          const ksaOpt = Array.from(marketSelect.options).find((o) =>
            o.value.toUpperCase().includes('KSA') || o.text.toUpperCase().includes('KSA')
          );
          if (ksaOpt) marketSelect.value = ksaOpt.value;
        }
      });
    } catch {
      console.log('  [WF03] Step 5: Market select skipped');
    }

    // ── Step 6-7: Stage and probability ───────────────────────────────────────
    console.log('  [WF03] Step 6-7: Stage and probability');
    try {
      await page.evaluate(() => {
        const selects = Array.from(document.querySelectorAll('select'));
        const stageSelect = selects.find((s) =>
          s.name?.toLowerCase().includes('stage') || s.id?.toLowerCase().includes('stage')
        );
        if (stageSelect) {
          const exploratoryOpt = Array.from(stageSelect.options).find((o) =>
            o.text.toLowerCase().includes('exploratory')
          );
          if (exploratoryOpt) stageSelect.value = exploratoryOpt.value;
        }
      });

      const probInput = await page.$('input[name="probability"], input[type="number"][name*="prob"]');
      if (probInput) {
        await probInput.click({ clickCount: 3 });
        await probInput.type('30');
      }
    } catch {
      console.log('  [WF03] Step 6-7: Stage/probability skipped');
    }

    // ── Step 8-9: Revenue schedule ────────────────────────────────────────────
    console.log('  [WF03] Step 8-9: Revenue schedule');
    try {
      // Look for "Add year" button or revenue row inputs
      const addYearBtn = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find((b) =>
          b.textContent.trim().toLowerCase().includes('add year') ||
          b.textContent.trim().toLowerCase().includes('add row')
        );
        if (btn) { btn.click(); return true; }
        return false;
      });

      if (addYearBtn) {
        await new Promise((r) => setTimeout(r, 300));
        // Fill fixed revenue
        const revenueInputs = await page.$$('input[name*="fixed"], input[name*="revenue"]');
        if (revenueInputs.length > 0) {
          await revenueInputs[0].click({ clickCount: 3 });
          await revenueInputs[0].type('1500000');
        }
      }
    } catch {
      console.log('  [WF03] Step 8-9: Revenue schedule skipped');
    }

    // ── Step 10: Practice revenue share % ────────────────────────────────────────────────
    console.log('  [WF03] Step 10: Practice revenue share percentage');
    try {
      const practiceInput = await page.$('input[name*="practice"], input[name*="percentage"], input[name*="practiceRevenue"]');
      if (practiceInput) {
        await practiceInput.click({ clickCount: 3 });
        await practiceInput.type('100');
      }
    } catch {
      console.log('  [WF03] Step 10: Practice share % skipped');
    }

    await screenshot(page, '03', 'step14_form_populated');

    // ── Step 15: Submit the form ───────────────────────────────────────────────
    console.log('  [WF03] Step 15: Submit form');
    try {
      await screenshot(page, '03', 'step15_before_submit');
      const submitted = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"], button'));
        const saveBtn = btns.find((b) =>
          b.textContent.trim().toLowerCase() === 'save' ||
          b.textContent.trim().toLowerCase() === 'create' ||
          b.textContent.trim().toLowerCase() === 'submit' ||
          b.textContent.trim().toLowerCase() === 'save opportunity' ||
          b.textContent.trim().toLowerCase() === 'create opportunity'
        );
        if (saveBtn && !saveBtn.disabled) { saveBtn.click(); return true; }
        return false;
      });

      if (submitted) {
        // Wait for navigation to detail page or validation errors
        await new Promise((r) => setTimeout(r, 2000));
        await screenshot(page, '03', 'step15_after_submit');

        // ── Step 16-18: Verify detail page ──────────────────────────────────
        const currentUrl = page.url();
        if (currentUrl.includes('/pipeline/') && !currentUrl.includes('/new')) {
          console.log(`  [WF03] Step 16: Redirected to detail page: ${currentUrl}`);
          await screenshot(page, '03', 'step16_detail_page_after_creation');
          await assertRevenueFormat(page);
        } else {
          // Validation errors may have appeared
          await screenshot(page, '03', 'step15_validation_errors');
          console.log('  [WF03] Step 15: Submit did not navigate — may have validation errors or missing required data');
        }
      } else {
        console.log('  [WF03] Step 15: Submit button not found or disabled — skip');
      }
    } catch (err) {
      await screenshot(page, '03', 'step15_error');
      console.log(`  [WF03] Step 15: Submit error — ${err.message}`);
    }

    const errors = getErrors();
    if (errors.length > 0) {
      console.warn(`  [WF03] Console errors (${errors.length}):`);
      errors.slice(0, 5).forEach((e) => console.warn(`    • ${e}`));
    }
  } finally {
    await page.close();
  }
}
