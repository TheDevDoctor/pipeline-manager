/**
 * Navigation helpers — browser setup, page load waits, sidebar interaction.
 */

import puppeteer from 'puppeteer';

const BASE_URL = 'http://localhost:3000';

/**
 * Launch a Puppeteer browser instance with standard settings.
 * @returns {Promise<import('puppeteer').Browser>}
 */
export async function launchBrowser() {
  return puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: { width: 1440, height: 900 },
  });
}

/**
 * Navigate to a path on localhost:3000 and wait for network idle.
 * @param {import('puppeteer').Page} page
 * @param {string} path  e.g. '/pipeline'
 */
export async function waitForPage(page, path) {
  const url = `${BASE_URL}${path}`;
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
}

/**
 * Click a sidebar navigation item by its visible text label.
 * Tries multiple selector patterns to be resilient to layout changes.
 * @param {import('puppeteer').Page} page
 * @param {string} label  e.g. 'Pipeline'
 */
export async function clickSidebarItem(page, label) {
  // Try to find a nav link whose text content matches the label
  const clicked = await page.evaluate((labelText) => {
    const candidates = Array.from(
      document.querySelectorAll('nav a, aside a, [data-sidebar] a, [role="navigation"] a')
    );
    const match = candidates.find(
      (el) => el.textContent.trim().toLowerCase() === labelText.toLowerCase()
    );
    if (match) {
      match.click();
      return true;
    }
    return false;
  }, label);

  if (!clicked) {
    throw new Error(`Sidebar item not found: "${label}"`);
  }

  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {
    // Navigation may not trigger a full reload for client-side routing — that's fine
  });
}

/**
 * Wait for a CSS selector to appear on the page.
 * Throws a descriptive error if the selector does not appear within the timeout.
 * @param {import('puppeteer').Page} page
 * @param {string} selector
 * @param {number} timeout  ms (default 5000)
 */
export async function waitForSelector(page, selector, timeout = 5000) {
  try {
    await page.waitForSelector(selector, { timeout });
  } catch {
    throw new Error(
      `Selector "${selector}" not found within ${timeout}ms on ${page.url()}`
    );
  }
}

/**
 * Wait for a network-idle state after performing an action.
 * Useful after button clicks that trigger data fetches.
 * @param {import('puppeteer').Page} page
 * @param {number} timeout  ms (default 10000)
 */
export async function waitForNetworkIdle(page, timeout = 10000) {
  await page.waitForNavigation({ waitUntil: 'networkidle2', timeout }).catch(() => {
    // For SPA navigation that doesn't trigger a full reload
  });
}
