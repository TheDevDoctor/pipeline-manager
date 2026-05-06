import puppeteer from 'puppeteer';
const browser = await puppeteer.launch({ headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
await page.goto('http://localhost:3000/capabilities', { waitUntil: 'networkidle0' });
const btns = await page.$$('button');
for (const btn of btns) {
  const cls = await btn.evaluate(el => el.className);
  if (cls.includes('text-left') && cls.includes('min-w-0')) {
    await btn.click();
    await new Promise(r => setTimeout(r, 100));
    // click second one too
    break;
  }
}
// Also click a second row
let count = 0;
for (const btn of await page.$$('button')) {
  const cls = await btn.evaluate(el => el.className);
  if (cls.includes('text-left') && cls.includes('min-w-0')) {
    count++;
    if (count === 3) { await btn.click(); break; }
  }
}
await new Promise(r => setTimeout(r, 400));
await page.screenshot({ path: 'temporary screenshots/accordion-tier-diff.png', fullPage: false });
await browser.close();
