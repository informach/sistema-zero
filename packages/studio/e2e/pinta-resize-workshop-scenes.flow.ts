import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { COPY } from '../../pinta/src/core/copy'
import { createPixelBackgroundAsset } from '../../pinta/src/core/project'
import { galleryToPintaJson, importPintaJson } from '../../pinta/src/export/projectJson'

test('tamanho na oficina: centralizar pixels, desfazer/refazer, salvar e reabrir', async ({
  page,
  isMobile,
}, info) => {
  const asset = createPixelBackgroundAsset({ name: 'qa-tamanho', width: 32, height: 32 })
  asset.cels[0]!.data.fill(1)
  const cdp = await page.context().newCDPSession(page),
    cpu = Number(info.project.metadata.cpuSlowdown ?? 1)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  const press = async (name: string) => {
    const b = page.getByRole('button', { name, exact: true })
    if (isMobile) await b.tap()
    else await b.click()
  }
  // O Realizador abre a oficina completa com Tamanho e Baixar. O Visionário agora
  // tem uma tela própria de pixel. A tela da Faísca é exercitada no caso seguinte.
  await page.goto(`/?faixa=realizador&namespace=resize-workshop-${crypto.randomUUID()}`)
  await page.locator('input[type=file][accept^=".pinta.json"]').setInputFiles({
    name: 'qa-tamanho.pinta.json',
    mimeType: 'application/json',
    buffer: Buffer.from(galleryToPintaJson([asset])),
  })
  const open = page.getByRole('button', { name: 'Abrir qa-tamanho', exact: true })
  await open.click()
  const tip = page.getByRole('button', { name: 'Entendi!', exact: true })
  if (await tip.isVisible()) await tip.click()
  await press(COPY.editor.resize.button(32, 32))
  await page.getByLabel(COPY.newAsset.customSize.width, { exact: true }).fill('64')
  await press(COPY.editor.resize.apply)
  await expect(
    page.getByRole('button', { name: COPY.editor.resize.button(64, 32), exact: true }),
  ).toBeVisible()
  await press(COPY.editor.undo)
  await expect(
    page.getByRole('button', { name: COPY.editor.resize.button(32, 32), exact: true }),
  ).toBeVisible()
  await press(COPY.editor.redo)
  await press(COPY.editor.back)
  // A galeria voltou.
  await expect(page.getByRole('heading', { name: 'Meus desenhos', exact: true })).toBeVisible()
  await page.reload()
  await open.click()
  await expect(
    page.getByRole('button', { name: COPY.editor.resize.button(64, 32), exact: true }),
  ).toBeVisible()
  await press('Baixar')
  const downloaded = page.waitForEvent('download')
  await press('Desenho editável (.pinta.json)')
  const file = await (await downloaded).path()
  if (!file) throw Error('Backup ausente')
  const content = await readFile(file, 'utf8'),
    restored = importPintaJson(content).assets.find((a) => a.kind === 'pixel-background')
  if (restored?.kind !== 'pixel-background') throw Error('Arte ausente')
  expect(restored.cels[0]!.width).toBe(64)
  expect(restored.cels[0]!.data[0]).toBe(0)
  expect(restored.cels[0]!.data[16]).toBe(1)
  expect(restored.cels[0]!.data[47]).toBe(1)
  expect(restored.cels[0]!.data[48]).toBe(0)
  await info.attach('backup', { body: content, contentType: 'application/json' })
  await info.attach('oficina', { body: await page.screenshot(), contentType: 'image/png' })
  await cdp.detach()
})

test('pixel na Faísca: pintar, desfazer e reabrir o cenário com a alteração salva', async ({
  page,
  isMobile,
}) => {
  const asset = createPixelBackgroundAsset({ name: 'qa-pixel', width: 32, height: 32 })
  // Prepare o arquivo na mesma galeria local antes de entrar na experiência infantil.
  const namespace = `pixel-faisca-${crypto.randomUUID()}`
  await page.goto(`/?faixa=realizador&namespace=${namespace}`)
  await page.locator('input[type=file][accept^=".pinta.json"]').setInputFiles({
    name: 'qa-pixel.pinta.json',
    mimeType: 'application/json',
    buffer: Buffer.from(galleryToPintaJson([asset])),
  })
  await expect(page.getByRole('button', { name: 'Abrir qa-pixel', exact: true })).toBeVisible()
  await page.goto(`/?faixa=faisca&namespace=${namespace}`)
  const open = page.getByRole('button', { name: /^Abrir qa[- ]pixel$/i })
  await expect(open).toBeVisible()
  // A Faísca não traz arquivo nem foto: nenhum botão abre a escolha.
  await expect(page.getByRole('button', { name: /^Trazer/ })).toHaveCount(0)
  await open.click()
  const editor = page.locator('[data-pin-pixel][data-pin-faixa="faisca"]')
  const canvas = editor.locator('.pin-pixel-folha canvas')
  const undo = editor.getByRole('button', { name: COPY.faisca.undo, exact: true })
  const paint = () => (isMobile ? canvas.tap() : canvas.click())
  const pixels = () => canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())
  await expect(canvas).toBeVisible()
  await expect(undo).toBeDisabled()
  const original = await pixels()
  await paint()
  await expect(undo).toBeEnabled()
  await expect.poll(pixels).not.toBe(original)
  await undo.click()
  await expect.poll(pixels).toBe(original)
  await paint()
  await expect.poll(pixels).not.toBe(original)
  const edited = await pixels()
  await editor.getByRole('button', { name: COPY.faisca.back, exact: true }).click()
  await expect(open).toBeVisible()
  await page.reload()
  await open.click()
  await expect.poll(pixels).toBe(edited)
})
