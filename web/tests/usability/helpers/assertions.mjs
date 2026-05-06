/**
 * Assertion helpers — revenue format checks, colour presence, empty state detection.
 */

/**
 * Scan all visible text on the page for revenue figures using K notation ($500K, $1.2K, etc.)
 * and throw if any are found. All revenue must use M notation ($1.5M, $0.6M).
 *
 * @param {import('puppeteer').Page} page
 * @throws {Error} if K-notation revenue is found
 */
export async function assertRevenueFormat(page) {
  const violations = await page.evaluate(() => {
    // Walk all text nodes and collect those matching K-notation revenue
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found = [];
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      // Match patterns like $500K, $1.2K, $1,500K
      const matches = text.match(/\$[\d,]+\.?\d*K\b/g);
      if (matches) {
        found.push(...matches);
      }
    }
    return found;
  });

  if (violations.length > 0) {
    throw new Error(
      `Revenue format violation: found K-notation on ${page.url()}: ${violations.join(', ')}\n` +
        'All revenue figures must use M notation (e.g. $1.5M).'
    );
  }
}

/**
 * Attach a console.error listener to the page and return a function that
 * retrieves collected errors.
 *
 * Call this before navigating/acting, then call the returned getter after.
 *
 * @param {import('puppeteer').Page} page
 * @returns {{ getErrors: () => string[] }}
 */
export function assertNoConsoleErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`Page error: ${err.message}`);
  });
  return {
    getErrors: () => errors,
  };
}

/**
 * Assert that a given CSS selector exists and contains non-empty text content.
 *
 * @param {import('puppeteer').Page} page
 * @param {string} selector
 * @throws {Error} if selector not found or text is empty/whitespace
 */
export async function assertNotBlank(page, selector) {
  const text = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    return el.textContent.trim();
  }, selector);

  if (text === null) {
    throw new Error(`assertNotBlank: selector "${selector}" not found on ${page.url()}`);
  }
  if (text === '') {
    throw new Error(
      `assertNotBlank: selector "${selector}" found but contains no text on ${page.url()}`
    );
  }
}

/**
 * Assert that an empty state element is visible on the page.
 *
 * Looks for common patterns:
 * - Elements with data-testid="empty-state"
 * - Elements with class containing "empty-state"
 * - Text content containing "no results", "no opportunities", "no projects", etc.
 * - Elements with role="status" that appear empty
 *
 * @param {import('puppeteer').Page} page
 * @throws {Error} if no empty state element is detected
 */
export async function assertEmptyStateVisible(page) {
  const found = await page.evaluate(() => {
    // Check for explicit empty state markers
    const byTestId = document.querySelector('[data-testid="empty-state"]');
    if (byTestId) return true;

    const byClass = document.querySelector(
      '[class*="empty-state"], [class*="empty_state"], [class*="EmptyState"]'
    );
    if (byClass) return true;

    // Check for common empty state text phrases
    const emptyPhrases = [
      'no results',
      'no opportunities',
      'no projects',
      'no accounts',
      'no team members',
      'no capabilities',
      'nothing here',
      'no data',
      'no items',
      'get started',
      'create your first',
    ];

    const bodyText = document.body.textContent.toLowerCase();
    return emptyPhrases.some((phrase) => bodyText.includes(phrase));
  });

  if (!found) {
    throw new Error(
      `assertEmptyStateVisible: no empty state element detected on ${page.url()}`
    );
  }
}

/**
 * Soft assertion — log a warning instead of throwing.
 * Use for non-critical checks that should be noted but shouldn't abort the workflow.
 *
 * @param {string} label
 * @param {boolean} condition
 * @param {string} message
 */
export function warnIf(label, condition, message) {
  if (condition) {
    console.warn(`  ⚠️  [${label}] ${message}`);
  }
}
