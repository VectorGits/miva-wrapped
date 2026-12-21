// Renders scripts/og.html to public/og.png. Needs Playwright (not a dependency of this app):
//   node scripts/make-og.mjs <path to a folder whose node_modules has playwright>
import { createRequire } from 'node:module'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const from = resolve(process.argv[2] ?? '.')
const { chromium } = createRequire(join(from, 'package.json'))('playwright')
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(pathToFileURL(join(here, 'og.html')).href)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: join(here, '..', 'public', 'og.png') })
await browser.close()
