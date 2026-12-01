/**
 * Conferência do "Montar o quarto" no navegador (01/12/2026), sobre a prévia local
 * `qa/room-serve.ts` (peças reais de `output/morada-assets`, casa em memória):
 *
 *   MORADA_QA_DIR=<pasta morada> bun packages/member-shell/qa/room-serve.ts   # porta 5284
 *   bun packages/community-kids/scripts/room-edit-smoke.ts                    # Chromium
 *
 * Arrasta a cadeira (a câmera fica parada), solta a cadeira em cima da cama (volta, com o
 * motivo), põe dois vasinhos no tampo da escrivaninha (em pé na base, sem encostar), pendura um
 * quadro numa altura em passos de 10 cm e sobe com PageUp, põe o troféu pela loja (um de cada:
 * "No quarto ✓" e sem Duplicar) e confere a lupa numa peça pequena e o guia do Zappy. Fotos em
 * `ROOM_QA_SHOTS` (opcional). Sai com código 1 se algo não bater. Não roda no CI: as peças da
 * Morada não estão no git.
 */
import { chromium, type Page } from '@playwright/test'
import {
  createMoradaHouse,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  type MoradaHouse,
  type MoradaInstance,
  moradaInstanceWorld,
  moradaSurfaces,
  moradaWalls,
} from '@sistemazero/core/morada'

const BASE = process.env.ROOM_QA_URL ?? 'http://127.0.0.1:5284'
const SHOTS = process.env.ROOM_QA_SHOTS
const DESK = 'moveis/mesas/escrivaninha_gaveteiro_azul'
const CACTUS = 'moveis/plantas/planta_mini_cacto_flor'
const PICTURE = 'moveis/quadros/quadro_mar_ilha'
const TROPHY = 'trophy/trofeu-console'
const CHAIR = 'cadeira-inicial'

let failed = false
const fail = (msg: string) => {
  console.error(`FALHOU: ${msg}`)
  failed = true
}
const ok = (msg: string) => console.log(`ok: ${msg}`)

const piece = (id: string) => {
  const p = MORADA_CATALOG.pieces[id]
  if (!p) throw new Error(id)
  return p
}

/** A casa do cenário: a de sempre, a escrivaninha no fundo e a vitrine no canto. */
function scenario(): MoradaHouse {
  const house = createMoradaHouse()
  const at = (id: string, pieceId: string, x: number, z: number): MoradaInstance => {
    const p = piece(pieceId)
    return {
      id,
      pieceId,
      roomId: house.roomId,
      position: [x - (p.min[0] + p.max[0]) / 2, -p.min[1], z - (p.min[2] + p.max[2]) / 2],
      rotation: 0,
    }
  }
  house.instances.push(at('mesa', DESK, -2, -2.4), at('vitrine', MORADA_TROPHY_SHELF, 1.2, -2.6))
  return house
}

const house = async (page: Page): Promise<MoradaHouse> =>
  page.evaluate(async () => (await (await fetch('/api/members/house')).json()).house)
const project = (page: Page, point: [number, number, number]) =>
  page.evaluate((p) => {
    const qa = (globalThis as { __moradaQA?: { project(p: number[]): { x: number; y: number } } })
      .__moradaQA
    if (!qa) throw new Error('sem __moradaQA')
    return qa.project(p)
  }, point)
const zoom = (page: Page) =>
  page.evaluate(() => (globalThis as { __moradaQA?: { zoom(): number } }).__moradaQA?.zoom() ?? 0)
/** Espera a casa gravada mudar (o salvar sozinho grava 1 s depois do último gesto). */
let lastSaved = ''
const waitSaved = async (page: Page) => {
  for (let k = 0; k < 40; k++) {
    const now = JSON.stringify(await house(page))
    if (now !== lastSaved) {
      lastSaved = now
      return
    }
    await page.waitForTimeout(250)
  }
}
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` })
}
const center = (h: MoradaHouse, id: string): [number, number, number] => {
  const inst = h.instances.find((i) => i.id === id)
  if (!inst) throw new Error(`sem ${id}`)
  const w = moradaInstanceWorld(h, id)
  if (!w) throw new Error(`sem mundo ${id}`)
  const p = piece(inst.pieceId)
  return [w.position[0], w.position[1] + (p.min[1] + p.max[1]) / 2, w.position[2]]
}

const browser = await chromium.launch({
  // Fora do CI, `ROOM_QA_CHROMIUM` aponta outro Chromium (o do Playwright da versão errada falta).
  ...(process.env.ROOM_QA_CHROMIUM ? { executablePath: process.env.ROOM_QA_CHROMIUM } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors: string[] = []
page.on('pageerror', (e) => errors.push(e.message))
await page.request.post(`${BASE}/__qa/state`, {
  data: { house: scenario(), owned: [TROPHY, MORADA_TROPHY_SHELF, CACTUS, DESK, PICTURE] },
})
await page.goto(`${BASE}/?avatar=0`)
await page.evaluate(() => localStorage.removeItem('sz:quarto:guia'))
await page.reload()
await page.waitForSelector('canvas')
await page.waitForFunction(() => Boolean((globalThis as { __moradaQA?: unknown }).__moradaQA))
await page.waitForTimeout(8000)
lastSaved = JSON.stringify(await house(page))
await shot(page, '00-inicio')

// 0. O guia da primeira vez aparece.
if (await page.getByText('Escolha uma peça aqui na loja.').isVisible()) ok('guia: cartão 1')
else fail('guia: o cartão 1 não apareceu')

// 1. Arrastar a cadeira: a câmera não se mexe e a cadeira muda de lugar.
let h = await house(page)
const chairBefore = h.instances.find((i) => i.id === CHAIR)?.position
const from = await project(page, center(h, CHAIR))
const fixed = await project(page, [0, 0, 0])
await page.mouse.move(from.x, from.y)
await page.mouse.down()
const dest = await project(page, [0.5, 0, 1.5])
for (let k = 1; k <= 12; k++)
  await page.mouse.move(
    from.x + ((dest.x - from.x) * k) / 12,
    from.y + ((dest.y - from.y) * k) / 12,
  )
const fixedDuring = await project(page, [0, 0, 0])
await page.mouse.up()
await waitSaved(page)
h = await house(page)
const chairAfter = h.instances.find((i) => i.id === CHAIR)?.position
if (Math.hypot(fixed.x - fixedDuring.x, fixed.y - fixedDuring.y) < 1) ok('arrastar: câmera parada')
else fail('arrastar: a câmera girou durante o arraste')
if (chairBefore && chairAfter && chairBefore.join() !== chairAfter.join())
  ok(`arrastar: a cadeira foi para ${chairAfter.map((v) => v.toFixed(2)).join(', ')}`)
else fail('arrastar: a cadeira não mudou de lugar')
await shot(page, '01-cadeira-arrastada')

// 2. Soltar a cadeira em cima da cama: ela fica onde estava e o motivo aparece.
const bed = center(h, 'cama-inicial')
const chairNow = await project(page, center(h, CHAIR))
const onBed = await project(page, [bed[0], 0, bed[2]])
await page.mouse.move(chairNow.x, chairNow.y)
await page.mouse.down()
for (let k = 1; k <= 12; k++)
  await page.mouse.move(
    chairNow.x + ((onBed.x - chairNow.x) * k) / 12,
    chairNow.y + ((onBed.y - chairNow.y) * k) / 12,
  )
await page.mouse.up()
await page.waitForTimeout(400)
const refusal = await page
  .getByText(/Ocupa o lugar/)
  .first()
  .isVisible()
const after2 = (await house(page)).instances.find((i) => i.id === CHAIR)?.position
if (refusal && after2?.join() === chairAfter?.join())
  ok('soltar onde não cabe: volta, com o motivo')
else fail(`soltar onde não cabe: motivo=${refusal}, mudou=${after2?.join() !== chairAfter?.join()}`)
await shot(page, '02-recusa')

// 3. Dois vasinhos no tampo da escrivaninha (a loja com o filtro "Para pôr em cima").
await page.getByRole('button', { name: /^Decorar/ }).click()
await page.getByRole('button', { name: 'Plantas', exact: true }).click()
await page.getByRole('button', { name: 'Para pôr em cima' }).click()
for (const dx of [-0.3, 0.3]) {
  await page
    .getByRole('button', { name: /Cacto com flores/ })
    .first()
    .click()
  h = await house(page)
  const top = moradaSurfaces(h).find((s) => s.parentId === 'mesa' && s.slotId === 'slot_tampo')
  if (!top) throw new Error('sem tampo')
  const at = await project(page, [top.center[0] + dx, top.center[1] + 0.1, top.center[2]])
  await page.mouse.move(at.x - 20, at.y)
  await page.mouse.move(at.x, at.y)
  await page.waitForTimeout(300)
  await page.mouse.click(at.x, at.y)
  await waitSaved(page)
}
h = await house(page)
const onDesk = h.instances.filter((i) => i.parentId === 'mesa' && i.pieceId === CACTUS)
if (
  onDesk.length === 2 &&
  onDesk.every((i) => Math.abs(i.position[1] + piece(CACTUS).min[1]) < 1e-6)
)
  ok('em cima: dois vasinhos no tampo, em pé na base')
else fail(`em cima: ${onDesk.length} no tampo (${JSON.stringify(onDesk.map((i) => i.position))})`)
await shot(page, '03-vasinhos-no-tampo')

// 4. A lupa: escolher o vasinho aproxima a câmera.
await page.getByRole('button', { name: 'Ver o quarto todo' }).click()
await page.waitForTimeout(300)
const z0 = await zoom(page)
await page.getByRole('button', { name: /^No quarto/ }).click()
await page
  .getByRole('button', { name: /Cacto com flores/ })
  .first()
  .click()
await page.waitForTimeout(600)
const z1 = await zoom(page)
if (z1 / z0 > 3.5) ok(`lupa: zoom ${(z1 / z0).toFixed(1)}x`)
else fail(`lupa: zoom só ${(z1 / z0).toFixed(2)}x`)
await shot(page, '04-lupa')
await page.getByRole('button', { name: 'Ver o quarto todo' }).click()

// 5. O quadro na parede do fundo, na altura do ponteiro (passos de 10 cm), e PageUp.
await page.getByRole('button', { name: /^Decorar/ }).click()
await page.getByRole('button', { name: 'Enfeites', exact: true }).click()
await page.getByRole('button', { name: 'Para a parede' }).click()
await page.getByRole('searchbox', { name: 'Buscar peça' }).fill('mar com ilha')
await page
  .getByRole('button', { name: /Quadro de mar com ilha/ })
  .first()
  .click()
h = await house(page)
const back = moradaWalls(h)
  .filter((w) => Math.abs(w.start[1] + 3) < 0.2 && Math.abs(w.dir[0]) > 0.9)
  .sort((a, b) => b.start[0] - a.start[0])[0]
if (!back) throw new Error('sem parede do fundo')
const wx = back.start[0] + back.dir[0] * (back.length / 2)
const wz = back.start[1] + back.inward[1] * 0.2
const wallAt = await project(page, [wx, 1.75, wz])
await page.mouse.move(wallAt.x, wallAt.y + 10)
await page.mouse.move(wallAt.x, wallAt.y)
await page.waitForTimeout(300)
await page.mouse.click(wallAt.x, wallAt.y)
await waitSaved(page)
h = await house(page)
const pic = h.instances.find((i) => i.pieceId === PICTURE)
const middle = (piece(PICTURE).min[1] + piece(PICTURE).max[1]) / 2
const mid = pic ? pic.position[1] + middle : Number.NaN
if (pic && Math.abs(mid * 10 - Math.round(mid * 10)) < 1e-6 && mid > 1.2)
  ok(`parede: quadro com o centro a ${mid.toFixed(2)} m`)
else fail(`parede: centro do quadro a ${mid}`)
const alto = page.getByRole('button', { name: 'Mais alto' })
await page.keyboard.press('PageUp')
await waitSaved(page)
const raised = (await house(page)).instances.find((i) => i.pieceId === PICTURE)
if (pic && raised && Math.abs(raised.position[1] - pic.position[1] - 0.1) < 1e-6)
  ok('parede: PageUp sobe 10 cm')
else fail(`parede: PageUp não subiu 10 cm (${pic?.position[1]} → ${raised?.position[1]})`)
if (await alto.isVisible()) {
  await alto.click()
  await waitSaved(page)
  const again = (await house(page)).instances.find((i) => i.pieceId === PICTURE)
  if (raised && again && Math.abs(again.position[1] - raised.position[1] - 0.1) < 1e-6)
    ok('parede: "Mais alto" sobe 10 cm')
  else fail(`parede: "Mais alto" não subiu (${raised?.position[1]} → ${again?.position[1]})`)
} else fail('parede: sem o botão "Mais alto" na peça escolhida')
await shot(page, '05-quadro')

// 6. Troféu: um de cada; o ladrilho diz "No quarto ✓" e Duplicar some.
await page.keyboard.press('Escape')
await page.getByRole('button', { name: 'Troféus', exact: true }).click()
// O nome que a criança lê vem do catálogo ("Console de Criador" desde 01/12/2026).
await page
  .getByRole('button', { name: piece(TROPHY).label })
  .first()
  .click()
await page.waitForTimeout(400)
const placingTrophy = await page
  .getByText(/não cabe na vitrine|Clique para pôr/)
  .first()
  .isVisible()
if (placingTrophy) {
  const spot = await project(page, [-1, 0, 1.5])
  await page.mouse.move(spot.x - 10, spot.y)
  await page.mouse.move(spot.x, spot.y)
  await page.waitForTimeout(300)
  await page.mouse.click(spot.x, spot.y)
}
await waitSaved(page)
h = await house(page)
const trophies = h.instances.filter((i) => i.pieceId === TROPHY)
if (trophies.length === 1) ok(`troféu: um no quarto (${trophies[0]?.parentId ?? 'no chão'})`)
else fail(`troféu: ${trophies.length} na casa`)
// Com os troféus na metade do tamanho (01/12/2026), ele cabe na prateleira da vitrine.
if (trophies[0]?.parentId === 'vitrine') ok(`troféu: na vitrine (${trophies[0].slotId})`)
else fail(`troféu: fora da vitrine (${trophies[0]?.parentId ?? 'no chão'})`)
if (await page.getByText('No quarto ✓').first().isVisible()) ok('troféu: "No quarto ✓" na loja')
else fail('troféu: o ladrilho não diz "No quarto ✓"')
await page.getByText('No quarto ✓').first().click()
await page.waitForTimeout(300)
if (!(await page.getByRole('button', { name: 'Duplicar' }).isVisible())) ok('troféu: sem Duplicar')
else fail('troféu: Duplicar aparece')
await shot(page, '06-trofeu')

// 7. O guia some depois dos gestos (ou do Pular).
if (!(await page.getByText('Escolha uma peça aqui na loja.').isVisible())) ok('guia: cartão 1 saiu')
else fail('guia: o cartão 1 continua')
const pular = page.getByRole('button', { name: 'Pular' })
if (await pular.isVisible()) await pular.click()
await page.reload()
await page.waitForSelector('canvas')
await page.waitForTimeout(2000)
if (!(await page.getByRole('button', { name: 'Pular' }).isVisible()))
  ok('guia: lembrado depois de recarregar')
else fail('guia: voltou depois de recarregar')

if (errors.length) fail(`erros na página: ${errors.slice(0, 3).join(' | ')}`)
await browser.close()
if (failed) process.exitCode = 1
