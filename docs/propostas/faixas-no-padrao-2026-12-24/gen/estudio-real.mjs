/** Fotografa o Estúdio do Explorador de verdade, na aula e livre: a proposta usa estas fotos, sem redesenhar o que está dentro.
      PORT=5377 bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
      (packages/studio) node_modules/.bin/vite --config playground/vite.config.ts --port 5388 --host 127.0.0.1
      node gen/estudio-real.mjs <pasta> [aula|livre]  */
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const { chromium } = createRequire(resolve(import.meta.dirname, '../../../../packages/studio/package.json'))('@playwright/test')
const [S, so] = process.argv.slice(2), AULA = 'http://127.0.0.1:5377', b = await chromium.launch()
const abre = async (curso, parte, w = 1440, h = 900, mais = {}) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true })
  await p.goto(`${AULA}/?${new URLSearchParams({ curso, parte, ...mais })}`, { timeout: 90000 })
  await p.getByRole('treeitem').first().waitFor({ timeout: 60000 }); await p.waitForTimeout(2200)
  await p.getByRole('button', { name: 'Expandir', exact: true }).tap(); await p.waitForTimeout(900)
  // O botão do ensaio e a linha solta do rodapé não são da tela da criança.
  await p.evaluate(() => { for (const el of document.querySelectorAll('button,p,a')) if (/^(Sair do ensaio|Envie o seu projeto para concluir a aula\.)$/.test(el.textContent.trim())) el.style.visibility = 'hidden' })
  return p }
const foto = (p, n) => p.screenshot({ path: `${S}/${n}.png` }).then(() => console.log(n))
const jogo = (p) => p.frames().find((f) => f !== p.mainFrame() && f.url() !== 'about:blank') ?? p.frames().at(-1)
const naJogo = (p, n) => jogo(p).locator('button').nth(n).click({ force: true })
const some = async (p) => { const d = p.getByRole('button', { name: 'Esconder', exact: true }); if (await d.count()) await d.tap(); await p.waitForTimeout(300) }
const passo = async (n, fn) => { try { await fn() } catch (e) { console.log('NAO', n, String(e.message).split('\n')[0]) } }
/* O jogo pronto de O robô explorador, como em scripts/cursos/estudio/captura-explorador.mjs. */
const anda = (seta, casas) => `eu.andar("${seta}", ${casas});`
const robo = (passos, foguete = [4, 2]) =>
  `SZCenaViva.cena({\n  palco: "2d",\n  inicio: "pronta:floresta",\n  elenco: [\n    { quem: "pronta:robo", coluna: 0, linha: 2 },\n    { quem: "pronta:cachorro", coluna: 2, linha: 2 },\n    { quem: "pronta:foguete", coluna: ${foguete[0]}, linha: ${foguete[1]} },\n  ],\n  roteiros: [\n    {\n      quando: "comecar",\n      quem: "pronta:robo",\n      com: [],\n      fazer: function (eu) {\n${passos.map((p) => `        ${p}`).join('\n')}\n      },\n    },\n  ],\n});\n`
const PALMA = 'eu.som("palma");'
const PRONTO = robo([anda('cima', 1), anda('direita', 4), anda('cima', 1), PALMA], [4, 0])
if (!so || so === 'aula') {
  await passo('mesa', async () => { const p = await abre('o-robo-explorador', 'passo-1'); await naJogo(p, 1); await p.waitForTimeout(500); await foto(p, 'mesa')
    await some(p)
    for (const g of ['Quando', 'Mover', 'Som']) { await p.getByRole('treeitem', { name: g, exact: true }).tap(); await p.waitForTimeout(600); await foto(p, `gaveta-${g}`); await p.touchscreen.tap(620, 660); await p.waitForTimeout(300) }
    await p.close() })
}
if (!so || so === 'blocos') {
  await passo('blocos', async () => { const p = await abre('o-robo-explorador', 'do-seu-jeito', 1440, 900, { codigo: PRONTO }); await some(p); await naJogo(p, 1); await p.waitForTimeout(400); await foto(p, 'blocos')
    const andar = p.locator('.blocklyWorkspace .blocklyBlockCanvas g.sz_cv_andar').first()
    await andar.evaluate((el) => { for (const c of el.querySelectorAll('.blocklyDropdownField')) if (c.closest('.blocklyDraggable') === el) c.setAttribute('data-campo', '') })
    for (const [k, n] of ['menu-setas', 'menu-casas'].entries()) { await p.locator('[data-campo]').nth(k).tap(); await p.waitForTimeout(600); await foto(p, n); await p.keyboard.press('Escape'); await p.waitForTimeout(400) }
    await naJogo(p, 0); await p.waitForTimeout(1700); await foto(p, 'rodando'); await p.waitForTimeout(6000); await foto(p, 'chegou')
    await passo('verificar', async () => { await p.getByRole('button', { name: 'Verificar projeto' }).tap({ timeout: 5000 }); await p.waitForTimeout(1800); await foto(p, 'verificou') })
    await passo('enviar', async () => { await p.getByRole('button', { name: 'Enviar meu projeto' }).tap({ timeout: 5000 }); await p.waitForTimeout(900); await foto(p, 'enviar') }); await p.close() })
  await passo('falta', async () => { const p = await abre('o-robo-explorador', 'passo-1'); await some(p); await p.getByRole('button', { name: 'Verificar projeto' }).tap(); await p.waitForTimeout(1800); await foto(p, 'falta'); await p.close() })
}
if (!so || so === 'aula') {
  await passo('jogo maior', async () => { const p = await abre('o-robo-explorador', 'do-seu-jeito'); await some(p); await p.getByRole('button', { name: 'Jogo maior' }).tap(); await p.waitForTimeout(900); await foto(p, 'jogo-maior'); await p.close() })
  await passo('todas', async () => { for (const [c, a] of [['meu-jogo-de-explorador', 'passo-1'], ['guarda-estrelas', 'passo-1'], ['o-resgate-do-sapo', 'passo-1'], ['o-foguete-na-mesa-3d', 'passo-1']]) { const p = await abre(c, a); await some(p); await foto(p, `curso-${c}`)
    const gs = await p.getByRole('treeitem').allInnerTexts(); console.log(c, gs.map((x) => x.trim()).join(' | '))
    if (c === 'meu-jogo-de-explorador') for (const g of await p.getByRole('treeitem').all()) { const n = (await g.innerText()).trim().split(' ')[0]; await g.tap(); await p.waitForTimeout(600); await foto(p, `todas-${n}`); await p.touchscreen.tap(620, 660); await p.waitForTimeout(300) }
    await p.close() } })
}
const livre = async (w = 1440, h = 900) => {
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true })
  await p.goto('http://127.0.0.1:5388/?faixa=explorador', { timeout: 110000 })
  await p.getByRole('button', { name: 'Começar: Começar do zero' }).first().tap({ timeout: 60000 })
  await p.getByRole('button', { name: /^No palco/ }).first().tap(); await p.getByRole('button', { name: 'Criar e abrir' }).tap()
  await p.getByRole('treeitem').first().waitFor({ timeout: 90000 }); await p.waitForTimeout(3000)
  const pular = p.getByRole('button', { name: 'Pular', exact: true }); if (await pular.count()) await pular.tap()
  await some(p); await p.waitForTimeout(400); return p }
if (!so || so === 'livre') {
  await passo('livre', async () => { const p = await livre()
    await naJogo(p, 1); await p.waitForTimeout(400); await foto(p, 'livre-mesa')
    const gaveta = (g) => p.getByRole('treeitem', { name: g, exact: true }).tap().then(() => p.waitForTimeout(600))
    const poe = async (g, c) => { await gaveta(g); await p.locator(`.blocklyFlyout g.${c}`).filter({ visible: true }).first().tap(); await p.waitForTimeout(700) }
    for (const g of ['Quando', 'Mover', 'Jeito', 'Som', 'Repetir e decidir', 'Cena']) { await gaveta(g); await foto(p, `livre-g-${g.split(' ')[0]}`); console.log(g, (await p.locator('.blocklyFlyout').filter({ visible: true }).locator('g.blocklyDraggable').evaluateAll((l) => l.map((e) => [...e.classList].find((c) => c.startsWith('sz_'))))).join(',')) }
    await p.touchscreen.tap(690, 560); await p.waitForTimeout(300)
    await poe('Quando', 'sz_frame_cv_comecar'); await poe('Mover', 'sz_cv_andar'); await poe('Mover', 'sz_cv_pular'); await poe('Som', 'sz_cv_som')
    await p.touchscreen.tap(690, 560); await p.waitForTimeout(600); await foto(p, 'livre-blocos')
    await gaveta('Mover'); await foto(p, 'livre-escolhendo'); await p.touchscreen.tap(720, 560); await p.waitForTimeout(400)
    await naJogo(p, 0); await p.waitForTimeout(700); await foto(p, 'livre-rodando')
    await p.getByRole('button', { name: 'Ponte' }).first().tap(); await p.waitForTimeout(2500); await foto(p, 'livre-ponte'); await p.close() })
  await passo('celular', async () => { const p = await livre(390, 844); await foto(p, 'livre-c'); await p.close() })
}
if (!so || so === 'gavetas') await passo('gavetas', async () => {
  for (const [c, a] of [['o-resgate-do-sapo', 'passo-1'], ['o-peixe-vai-e-volta', 'passo-1'], ['decola-foguete', 'passo-1']]) { const p = await abre(c, a); await some(p); await naJogo(p, 1); await p.waitForTimeout(300)
    for (const g of await p.getByRole('treeitem').all()) { const n = (await g.innerText()).trim().split(' ')[0]; await g.tap(); await p.waitForTimeout(600); await foto(p, `${c}-${n}`); await p.touchscreen.tap(740, 420); await p.waitForTimeout(300) }
    await p.close() }
})
if (!so || so === 'dentro') await passo('dentro', async () => {
  for (const [n, parte, etapa] of [['falta', 'passo-2', 1], ['pronto', 'passo-2', 2], ['pronto2', 'passo-2', 3]]) {
    const q = await b.newPage({ viewport: { width: 1584, height: 1700 }, hasTouch: true })
    await q.goto(`${AULA}/?${new URLSearchParams({ curso: 'guarda-estrelas', parte, etapa })}`); await q.getByRole('treeitem').first().waitFor({ timeout: 60000 }); await q.waitForTimeout(2500)
    const e = q.getByRole('button', { name: 'Esconder', exact: true }); if (await e.count()) await e.tap()
    const quem = q.locator('.sz-cena-arrumacao [aria-label="pássaro"]').first(); if (await quem.count()) await quem.tap().catch(() => {})
    await q.waitForTimeout(500); await foto(q, `dentro-${n}`)
    const caixa = await q.evaluate(() => { let c = document.querySelector('.injectionDiv'); while (c && !(Number.parseFloat(getComputedStyle(c).borderRadius) > 8 && c.offsetWidth > 500)) c = c.parentElement; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })
    console.log(n, JSON.stringify(caixa)); await q.screenshot({ path: `${S}/dentro-${n}-caixa.png`, clip: caixa }); await q.close() } })
if (!so || so === 'tablet') await passo('tablet', async () => { const p = await livre(1180, 820); await naJogo(p, 1); await p.waitForTimeout(400); await foto(p, 'livre-t'); await p.close() })
await b.close()
