import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const [, , nome, url, outDir] = process.argv
const browser = await chromium.launch()
const larguras = [320, 390, 768, 1024, 1440]
const falhas = []
const [TOP, BAR, FOOT] = (process.env.PARTES || '.sz-ed-top,.sz-ed-bar,.sz-ed-foot').split(',')
const SR = process.env.SR || '.sz-ed-sr'
const erros = []
async function medir(page, rotulo) {
  return page.evaluate(
    ([rotulo, TOP, BAR, FOOT, SR]) => {
      const r = { rotulo, problemas: [] }
      const doc = document.documentElement
      if (doc.scrollWidth > innerWidth + 1)
        r.problemas.push(`rolagem lateral ${doc.scrollWidth} > ${innerWidth}`)
      const partes = [TOP, BAR, FOOT]
      for (const sel of partes) {
        const el = document.querySelector(sel)
        if (!el) {
          r.problemas.push(`sem ${sel}`)
          continue
        }
        const box = el.getBoundingClientRect()
        for (const alvo of el.querySelectorAll('button, a[href], input, select, [role=menuitem]')) {
          const b = alvo.getBoundingClientRect()
          if (b.width === 0 || b.height === 0) continue
          const cs = getComputedStyle(alvo)
          if (cs.visibility === 'hidden') continue
          const det = alvo.closest('details')
          if (det && !det.open && !alvo.closest('summary')) continue
          const nomeAcc =
            alvo.getAttribute('aria-label') || alvo.textContent.trim().slice(0, 30) || alvo.tagName
          if (b.height < 43.5 || b.width < 43.5)
            r.problemas.push(
              `${sel} alvo pequeno ${Math.round(b.width)}x${Math.round(b.height)} "${nomeAcc}"`,
            )
          // corte: o alvo tem de caber na janela
          if (b.right > innerWidth + 1 || b.left < -1) {
            // se o pai rola na horizontal, o corte é rolagem (aceita), senão é corte
            let p = alvo.parentElement,
              rola = false
            while (p && p !== el.parentElement) {
              const s = getComputedStyle(p)
              if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth) {
                rola = true
                break
              }
              p = p.parentElement
            }
            if (!rola)
              r.problemas.push(
                `${sel} cortado "${nomeAcc}" ${Math.round(b.left)}..${Math.round(b.right)}`,
              )
          }
          if (
            !alvo.getAttribute('aria-label') &&
            !alvo.textContent.trim() &&
            !alvo.getAttribute('title') &&
            !alvo.getAttribute('aria-labelledby')
          )
            r.problemas.push(`${sel} sem nome: ${alvo.outerHTML.slice(0, 80)}`)
        }
        r[sel] = Math.round(box.height)
      }
      // letra mínima no cabeçalho e no rodapé
      for (const sel of partes) {
        const el = document.querySelector(sel)
        if (!el) continue
        for (const t of el.querySelectorAll('*')) {
          if (
            !t.childNodes.length ||
            ![...t.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
          )
            continue
          const b = t.getBoundingClientRect()
          if (!b.width) continue
          const cl = t.closest(SR)
          if (cl) continue
          const fs = parseFloat(getComputedStyle(t).fontSize)
          if (fs < 12)
            r.problemas.push(`${sel} letra ${fs}px "${t.textContent.trim().slice(0, 20)}"`)
        }
      }
      return r
    },
    [rotulo, TOP, BAR, FOOT, SR],
  )
}
for (const w of larguras) {
  const page = await browser.newPage({ viewport: { width: w, height: 820 } })
  page.on('pageerror', (e) => erros.push(`${w}: ${e.message}`))
  await page.goto(url)
  await page.waitForSelector(TOP, { timeout: 30000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${outDir}/${nome}-${w}.png` })
  const m = await medir(page, `${nome} ${w}`)
  console.log(JSON.stringify(m))
  if (m.problemas.length) falhas.push(m)
  if (w === 1024 || w === 390) {
    // texto ampliado: 200% na raiz
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${outDir}/${nome}-${w}-texto200.png` })
    const z = await medir(page, `${nome} ${w} texto 200%`)
    console.log(JSON.stringify(z))
    if (z.problemas.length) falhas.push(z)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
  }
  if (w === 1440 || w === 390) {
    // teclado: seletor de ferramentas
    const seta = page.locator(`${TOP} [aria-haspopup="menu"]`).first()
    await seta.focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)
    const menuAberto = await page
      .locator('[role=menu][aria-label="Ferramentas do Família"]')
      .isVisible()
    await page.keyboard.press('ArrowDown')
    const focado1 = await page.evaluate(() =>
      document.activeElement?.textContent?.trim().slice(0, 40),
    )
    const anel = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement)
      return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} | ${s.boxShadow.slice(0, 40)}`
    })
    await page.screenshot({ path: `${outDir}/${nome}-${w}-seletor.png` })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(150)
    const fechou = !(await page
      .locator('[role=menu][aria-label="Ferramentas do Família"]')
      .isVisible())
    const volta = await page.evaluate(() => document.activeElement?.getAttribute('aria-haspopup'))
    console.log(
      JSON.stringify({
        teclado: w,
        menuAberto,
        focado1,
        anel,
        fechou,
        focoVoltou: volta === 'menu',
      }),
    )
    if (!menuAberto || !fechou || volta !== 'menu')
      falhas.push({ rotulo: `${nome} ${w} teclado`, menuAberto, fechou, volta })
    // lápis
    const lapis = page.getByRole('button', { name: 'Mudar o nome' })
    if (await lapis.count()) {
      await lapis.first().focus()
      const anelL = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)
      await page.keyboard.press('Enter')
      await page.waitForTimeout(150)
      const campo = await page.evaluate(() => document.activeElement?.tagName)
      await page.screenshot({ path: `${outDir}/${nome}-${w}-nome.png` })
      await page.keyboard.press('Escape')
      await page.waitForTimeout(150)
      console.log(JSON.stringify({ lapis: w, anelL, campoFocado: campo }))
      if (campo !== 'INPUT') falhas.push({ rotulo: `${nome} ${w} lápis`, campo })
    } else console.log(JSON.stringify({ lapis: w, ausente: true }))
    // Tab pela barra: todos com foco visível
    await page.locator(`${BAR} button`).first().focus()
    const semAnel = []
    for (let i = 0; i < 25; i++) {
      const info = await page.evaluate((sel) => {
        const a = document.activeElement
        const s = getComputedStyle(a)
        return {
          dentro: !!a.closest(sel),
          anel:
            (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none',
          nome: a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20),
        }
      }, [TOP, BAR, FOOT].join(','))
      if (info.dentro && !info.anel) semAnel.push(info.nome)
      await page.keyboard.press('Tab')
    }
    console.log(JSON.stringify({ tab: w, semAnel }))
    if (semAnel.length) falhas.push({ rotulo: `${nome} ${w} foco`, semAnel })
  }
  await page.close()
}
console.log('ERROS', erros.join('\n'))
console.log('FALHAS', JSON.stringify(falhas, null, 1))
await browser.close()
