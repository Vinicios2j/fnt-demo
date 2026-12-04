import { chromium } from 'playwright'
const base = 'http://127.0.0.1:5181/'
const out = 'qa/evidence/'
const results = []
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
async function run(name, url, viewport, shots, opts = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', isMobile: viewport.width < 500, hasTouch: viewport.width < 500 })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  const total = await page.evaluate(() => document.querySelector('#inicio').offsetHeight - innerHeight)
  for (const f of shots) {
    await page.evaluate(y => window.scrollTo(0, y), Math.round(total * f))
    await page.waitForTimeout(1300)
    await page.screenshot({ path: `${out}${name}-${Math.round(f * 100)}.png` })
  }
  const info = await page.evaluate(() => ({
    canvas: !!document.querySelector('.stage canvas'), fallback: !!document.querySelector('.fallback'),
    noindex: document.querySelector('meta[name=robots]')?.content,
    overflowX: document.documentElement.scrollWidth > innerWidth,
    wa: [...document.querySelectorAll('a[href*="wa.me/5511966538060"]')].length,
    ig: [...document.querySelectorAll('a[href*="instagram.com/fnt_cnc_industrial"]')].length,
    demo: document.body.innerText.includes('Demonstração não oficial'),
    h1: document.querySelector('h1')?.innerText,
  }))
  // scroll to sections
  for (const id of ['servicos', 'especialidades', 'contato']) {
    await page.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id)
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${out}${name}-sec-${id}.png` })
  }
  results.push({ name, ...info, errors })
  await ctx.close()
}
await run('desk3d', base + '?forcar3d=1', { width: 1440, height: 900 }, [0, 0.25, 0.5, 0.75, 1])
await run('deskfb', base, { width: 1440, height: 900 }, [0, 0.5, 1])
await run('mob3d', base + '?forcar3d=1', { width: 390, height: 844 }, [0, 0.5, 1])
await run('mobfb', base, { width: 390, height: 844 }, [0])
await run('reduced', base + '?forcar3d=1', { width: 1440, height: 900 }, [0], { reduced: true })
// mobile menu
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.click('.burger'); await page.waitForTimeout(400)
  const vis = await page.isVisible('nav a[href="#servicos"]')
  await page.click('nav a[href="#servicos"]'); await page.waitForTimeout(1500)
  const y = await page.evaluate(() => scrollY)
  results.push({ name: 'menu-mobile', navVisible: vis, scrolledTo: y })
  await ctx.close()
}
await browser.close()
console.log(JSON.stringify(results, null, 1))
