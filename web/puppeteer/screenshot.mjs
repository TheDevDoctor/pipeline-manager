#!/usr/bin/env node
/**
 * screenshot.mjs — capture a localhost page and save to ./temporary screenshots/
 *
 * Usage:
 *   node screenshot.mjs http://localhost:3000
 *   node screenshot.mjs http://localhost:3000 pipeline
 *   node screenshot.mjs http://localhost:3000/pipeline/some-id detail
 *
 * Output: ./temporary screenshots/screenshot-N.png  (or screenshot-N-label.png)
 * Never overwrites existing files — always auto-increments N.
 */

import puppeteer from 'puppeteer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.join(__dirname, '..', 'temporary screenshots')

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true })

const url   = process.argv[2] || 'http://localhost:3000'
const label = process.argv[3] || ''

// Find next available N
let n = 1
while (
  fs.existsSync(path.join(OUT_DIR, label ? `screenshot-${n}-${label}.png` : `screenshot-${n}.png`))
) n++

const filename = label ? `screenshot-${n}-${label}.png` : `screenshot-${n}.png`
const outPath  = path.join(OUT_DIR, filename)

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 })

try {
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 15000 })
} catch {
  // networkidle0 may time out on pages with persistent connections (SSE etc.)
  // fall back to domcontentloaded + a short wait
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 })
  await new Promise(r => setTimeout(r, 1500))
}

await page.screenshot({ path: outPath, fullPage: true })
await browser.close()

console.log(`✓ Screenshot saved: temporary screenshots/${filename}`)
