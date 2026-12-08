import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

// Execute o serve-activity-interactive-preview.ts antes. Somente um servidor local de ensaio.
const base = 'http://127.0.0.1:4328'
const output = resolve(import.meta.dir, '../../tmp/activity-interactive-captures')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.ACTIVITY_CHROMIUM_PATH,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const errors: string[] = []
const templates = [
  ['ordering', 'missao-saber-explorador-explicar-caminho', 'blue'],
  ['grid', 'missao-saber-explorador-de-as-instrucoes', 'blue'],
  ['cycle', 'missao-saber-explorador-bloco-repete', 'blue'],
  ['squares', 'missao-saber-construtor-figuras-crescem', 'blue'],
  ['machine', 'missao-saber-inventor-maquina-instrucoes', 'pink'],
  ['obstacles', 'missao-saber-inventor-desvie-bloqueio', 'pink'],
] as const
try {
  for (const viewport of [
    { width: 1440, height: 1100 },
    { width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    page.on('pageerror', (error) => errors.push(error.message))
    for (const [name, template, palette] of templates) {
      await page.goto(`${base}/?template=${template}&palette=${palette}`, {
        waitUntil: 'networkidle',
      })
      await page.getByRole('button', { name: 'Conferir resposta' }).waitFor()
      await page.evaluate(() => document.fonts.ready)
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      if (overflows) throw new Error(`Conteúdo sai da tela: ${name}, ${viewport.width}px`)
      const actions = await page
        .getByRole('button', {
          name: /Subir:|Descer:|Salvar resposta|Conferir resposta|Para cima|Para baixo|Para a direita|Para a esquerda/,
        })
        .all()
      for (const action of actions) {
        const box = await action.boundingBox()
        if (box && (box.height < 44 || box.width < 44))
          throw new Error(`Alvo de toque menor que 44px: ${name}`)
      }
      await page.screenshot({
        path: resolve(output, `${name}-${viewport.width}-${palette}.png`),
        fullPage: true,
        animations: 'disabled',
      })
    }
    // Caminho e padrão rodam com os componentes e o avaliador reais no servidor de ensaio.
    await page.goto(`${base}/?template=missao-saber-explorador-de-as-instrucoes`, {
      waitUntil: 'networkidle',
    })
    await page.getByRole('button', { name: 'Para cima', exact: true }).click({ clickCount: 2 })
    await page.getByRole('button', { name: 'Para a direita', exact: true }).click({ clickCount: 2 })
    await page.getByRole('button', { name: 'Conferir resposta' }).click()
    await page.getByText('Sua sequência levou o personagem ao destino.', { exact: false }).waitFor()
    await page.getByRole('button', { name: 'Concluir atividade' }).click()
    await page
      .getByText('Você concluiu esta atividade. Suas respostas continuam guardadas.')
      .waitFor()
    await page.close()
  }
  if (errors.length) throw new Error(errors.join('\n'))
  console.log(
    '12 capturas; desktop e celular; paletas azul e rosa; sem transbordamento ou erros de página; caminho conferido e concluído nos dois tamanhos.',
  )
} finally {
  await browser.close()
}
