import puppeteer from 'puppeteer'
import { existsSync, readdirSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dir = path.join(__dirname, '..', 'temporary screenshots')

const label = process.argv[2] || 'gantt-zoom'
const files = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.png')) : []
const n = files.length + 1
const outPath = path.join(dir, `screenshot-${n}-${label}.png`)

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 })
await page.goto('http://localhost:3000/team', { waitUntil: 'networkidle2' })

// Click Timeline button
const btns = await page.$$('button')
for (const btn of btns) {
  const txt = await page.evaluate(el => el.textContent, btn)
  if (txt && txt.includes('Timeline')) { await btn.click(); break }
}
await new Promise(r => setTimeout(r, 800))

// Clip to just the left column area + a bit of the chart
await page.screenshot({
  path: outPath,
  clip: { x: 72, y: 200, width: 600, height: 600 }
})
await browser.close()
console.log(`Saved: ${outPath}`)
