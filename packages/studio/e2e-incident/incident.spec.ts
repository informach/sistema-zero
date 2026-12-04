import { expect, test } from '@playwright/test'
for (const race of [false, true]) test(`preserva o programa ao trocar o canvas; race=${race}`, async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?race=' + Number(race))
  await page.waitForFunction(() => (window as any).incident?.handle.current, { timeout: 60000 })
  await page.waitForTimeout(3000)
  const first = await page.evaluate(() => { const p = (window as any).incident.project(); return { script: p?.files?.['script.js'], ir: p?.ir, events: (window as any).incident.events } })
  await info.attach('first.json', { body: JSON.stringify({ first, errors }), contentType: 'application/json' })
  expect(first.ir?.behavior?.start?.length).toBe(1)
  expect(first.script).toContain('17')
  for (let i = 0; i < 10; i++) { await page.evaluate(width => (window as any).incident.setWidth(width), i % 2 ? 1200 : 300); await page.waitForTimeout(30) }
  await page.waitForTimeout(1500)
  const last = await page.evaluate(() => { const p = (window as any).incident.project(); return { script: p?.files?.['script.js'], ir: p?.ir, events: (window as any).incident.events } })
  await info.attach('last.json', { body: JSON.stringify({ last, errors }), contentType: 'application/json' })
  expect(last.ir?.behavior?.start?.length).toBe(1)
  expect(last.script).toContain('17')
})
