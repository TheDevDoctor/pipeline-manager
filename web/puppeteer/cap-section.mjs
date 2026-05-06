import puppeteer from 'puppeteer'
import fs from 'fs'
import path from 'path'

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 2 })
await page.goto('http://localhost:3000/capabilities/strategy-transformation', { waitUntil: 'networkidle0' })

// Scroll to Team section
await page.evaluate(() => {
  const headers = [...document.querySelectorAll('p')]
  const teamHeader = headers.find(el => el.textContent?.trim() === 'Team')
  if (teamHeader) {
    const rect = teamHeader.getBoundingClientRect()
    window.scrollTo(0, window.scrollY + rect.top - 80)
  }
})
await new Promise(r => setTimeout(r, 400))

const outPath = 'temporary screenshots/team-section-focused.png'
await page.screenshot({ path: outPath })
await browser.close()
console.log('Saved:', outPath)
