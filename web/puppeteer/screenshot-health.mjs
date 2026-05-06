#!/usr/bin/env node
import puppeteer from 'puppeteer'
import fs from 'fs'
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

// Take full-page screenshot (collapsed state)
await page.screenshot({ path: path.join(OUT_DIR, 'health-accordion-collapsed.png'), fullPage: true })

// Expand first accordion
await page.evaluate(() => {
  const buttons = document.querySelectorAll('button')
  for (const btn of buttons) {
    const caret = btn.querySelector('svg')
    if (caret && btn.closest('.border.border-slate-200\\/60.rounded-xl')) {
      btn.click()
      break
    }
  }
})
await new Promise(r => setTimeout(r, 300))
await page.screenshot({ path: path.join(OUT_DIR, 'health-accordion-open.png'), fullPage: true })

await browser.close()
console.log('done')
