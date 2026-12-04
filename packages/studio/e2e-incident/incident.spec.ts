import { expect, test } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
test('mantém a autoria ao avançar pela revisão até Sua ilha está pronta',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/?navigation=1')
  await expect(page.locator('.blocklyWorkspace .sz_val_number').first()).toBeVisible({timeout:60000})
  await page.evaluate(()=>(window as any).navigationProbe.edit())
  await expect.poll(async()=>page.evaluate(async()=>{const p=await(window as any).navigationProbe.saved();return p?.files?.['script.js']}),{timeout:15000}).toContain('18')
  for(const title of ['O que você descobriu no 3D','Sua ilha está pronta']){
    await page.locator('summary').filter({hasText:/Índice|Partes/}).click()
    await page.getByRole('button',{name:new RegExp(title)}).click()
    await page.waitForTimeout(1000)
    const result=await page.evaluate(async()=>({saved:await(window as any).navigationProbe.saved(),events:(window as any).navigationProbe.events}))
    await info.attach(title+'.json',{body:JSON.stringify({result,errors}),contentType:'application/json'})
    await writeFile(info.outputPath(title+'.json'),JSON.stringify({result,errors}))
    expect(result.saved?.ir?.behavior?.start?.length).toBe(1)
    expect(result.saved?.files?.['script.js']).toContain('18')
  }
})
for (const race of [false, true]) test(`preserva o programa ao trocar o canvas; race=${race}`, async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?race=' + Number(race))
  await page.waitForFunction(() => (window as any).incident?.handle.current, { timeout: 60000 })
  await page.waitForTimeout(3000)
  const first = await page.evaluate(() => { const p = (window as any).incident.project(); return { script: p?.files?.['script.js'], ir: p?.ir, events: (window as any).incident.events } })
  await info.attach('first.json', { body: JSON.stringify({ first, errors }), contentType: 'application/json' })
  await writeFile(info.outputPath('first.json'),JSON.stringify({first,errors}))
  console.log(JSON.stringify({race,events:first.events,errors}))
  if(race)expect(first.events.some((e:any)=>e.kind==='switch-during-load')).toBe(true)
  expect(first.ir?.behavior?.start?.length).toBe(1)
  expect(first.script).toContain('17')
  for (let i = 0; i < 10; i++) { await page.evaluate(width => (window as any).incident.setWidth(width), i % 2 ? 1200 : 300); await page.waitForTimeout(30) }
  await page.waitForTimeout(1500)
  const last = await page.evaluate(() => { const p = (window as any).incident.project(); return { script: p?.files?.['script.js'], ir: p?.ir, events: (window as any).incident.events } })
  await info.attach('last.json', { body: JSON.stringify({ last, errors }), contentType: 'application/json' })
  await writeFile(info.outputPath('last.json'),JSON.stringify({last,errors}))
  expect(last.ir?.behavior?.start?.length).toBe(1)
  expect(last.script).toContain('17')
})
