#!/usr/bin/env node
import puppeteer from 'puppeteer'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.join(__dirname, '..', 'temporary screenshots')

const browser = await puppeteer.launch({ headless: true })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto('http://localhost:3000/settings', { waitUntil: 'networkidle0' })

// Click the health check button
await page.evaluate(() => {
  const buttons = document.querySelectorAll('button')
  for (const btn of buttons) {
    if (btn.textContent.includes('health check') || btn.textContent.includes('Re-scan')) {
      btn.click()
      break
    }
  }
})

// Wait for scan to complete
await new Promise(r => setTimeout(r, 5000))

// Scroll to data health section
await page.evaluate(() => {
  const headings = document.querySelectorAll('p')
  for (const h of headings) {
    if (h.textContent.includes('Data Health')) { h.scrollIntoView(); break }
  }
})
await new Promise(r => setTimeout(r, 200))

// Screenshot collapsed
await page.screenshot({ path: path.join(OUT_DIR, 'health-detail-collapsed.png') })

// Click first accordion header
await page.evaluate(() => {
  // Find accordion buttons (they have a CaretRight icon inside)
  const accordionBtns = document.querySelectorAll('.rounded-xl button')
  if (accordionBtns[0]) accordionBtns[0].click()
})
await new Promise(r => setTimeout(r, 300))

// Screenshot with first accordion open
await page.screenshot({ path: path.join(OUT_DIR, 'health-detail-open.png') })

await browser.close()
console.log('done')
