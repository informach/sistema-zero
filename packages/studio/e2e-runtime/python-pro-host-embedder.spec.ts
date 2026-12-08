import { expect, type Page, test } from '@playwright/test'
import type {} from '../../../experiments/studio-python-runtime/analysisHost'
import type {} from '../../../experiments/studio-python-runtime/providerHost'
import type {} from './fixtures/candidateHost'

/**
 * O Python do Estúdio nas páginas que o abrem, nos três navegadores, com a distribuição real
 * servida pelo `createPythonDistributionServer` do studio-runtime.
 *
 * - `estudio`: o editor clássico (COOP same-origin, sem COEP);
 * - `pro`: o /estudio/pro e o /arquipelago (COOP same-origin e COEP credentialless).
 *
 * O Chromium aceita o quadro da distribuição, de outra origem, pelo atributo `credentialless` do
 * iframe. O Firefox não tem esse atributo e só aceita o quadro se o próprio documento mandar COEP;
 * sem isso ele troca o quadro por `about:neterror?e=blockedByCOEP` e o Python não sobe. Vale para
 * os quadros da distribuição (`frame.html`, `analysis.html`) e para o lançador da proposta Python
 * do Pro (`/v1/python-previews/…/index.html`), todos servidos pelo studio-runtime.
 */
const pages = ['estudio', 'pro'] as const

async function open(
  page: Page,
  host: (typeof pages)[number],
  path: '/analysis' | '/provider' | '/candidate',
) {
  const runtimeFailures: string[] = []
  const configuration = await (await page.request.get('/configuration')).json()
  const runtime = new URL(configuration.providerFrameURL).origin
  page.on('requestfailed', (request) => {
    if (new URL(request.url()).origin === runtime)
      runtimeFailures.push(`${new URL(request.url()).pathname} ${request.failure()?.errorText}`)
  })
  const response = await page.goto(`${path}?pagina=${host}`)
  // A premissa da prova: a página manda os cabeçalhos da página do produto que ela representa.
  expect(response?.headers()['cross-origin-opener-policy']).toBe('same-origin')
  expect(response?.headers()['cross-origin-embedder-policy']).toBe(
    host === 'pro' ? 'credentialless' : undefined,
  )
  return runtimeFailures
}

for (const host of pages) {
  test(`${host}: o analisador do editor sobe e lê o programa sem executá-lo`, async ({ page }) => {
    const failures = await open(page, host, '/analysis')
    await page.waitForFunction(() => !!globalThis.analysisProbe)
    try {
      await page.evaluate(() => analysisProbe.start())
      const frame = page.locator('iframe')
      await expect(frame).toHaveAttribute('credentialless', '')
      expect(await frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
      const source = 'raise RuntimeError("não pode executar")\nclass Jogo:\n    pontos = 42\n'
      const result = await page.evaluate((source) => analysisProbe.parse(source), source)
      expect(result.source).toBe(source)
      expect(result.tree?.kind).toBe('Module')
      expect(result.diagnostics).toEqual([])
      expect(failures).toEqual([])
    } finally {
      await page.evaluate(() => analysisProbe.dispose())
    }
    await expect(page.locator('iframe')).toHaveCount(0)
  })

  test(`${host}: o programa Turtle roda até desenhar e para`, async ({ page }) => {
    const failures = await open(page, host, '/provider')
    await page.waitForFunction(() => !!globalThis.providerProbe)
    try {
      await page.evaluate(() => providerProbe.prepare('pagina', 'turtleDrawing'))
      const prepared = await page.evaluate(() => providerProbe.read('pagina'))
      expect(prepared.error ?? null).toBeNull()
      expect(prepared.status).toBe('ready')
      const frame = page.locator('iframe')
      await expect(frame).toHaveAttribute('credentialless', '')
      expect(await frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
      await page.evaluate(() => providerProbe.run('pagina'))
      await page.waitForFunction(() =>
        providerProbe
          .read('pagina')
          .events.some((event) => event.type === 'console' && event.text.includes('drawing-ready')),
      )
      await page.evaluate(() => providerProbe.stop('pagina'))
      expect(await page.evaluate(() => providerProbe.read('pagina').status)).toBe('stopped')
      expect(failures).toEqual([])
    } finally {
      await page.evaluate(() => providerProbe.dispose('pagina'))
    }
    await expect(page.locator('iframe')).toHaveCount(0)
  })

  test(`${host}: a proposta Python do Pro abre o lançador e roda o programa`, async ({ page }) => {
    const failures = await open(page, host, '/candidate')
    // Abre como o "Experimentar proposta" do tutor, assim que o componente do produto monta.
    await page.waitForFunction(() => {
      try {
        return globalThis.candidateProbe.show()
      } catch {
        return false
      }
    })
    const frame = page.locator('iframe[title="Proposta Python"]')
    await expect(frame).toHaveAttribute('credentialless', '')
    // O lançador do studio-runtime (outra origem) monta o quadro da distribuição e roda o Turtle.
    const launcher = page.frameLocator('iframe[title="Proposta Python"]')
    await expect(launcher.locator('#output')).toContainText('drawing-ready')
    // O componente do produto recebeu `ready` do lançador e tirou o aviso de carregamento.
    await expect(page.getByText('Abrindo proposta Python…')).toHaveCount(0)
    await expect(
      page.getByText('Não foi possível abrir esta prévia.', { exact: false }),
    ).toHaveCount(0)
    expect(failures).toEqual([])
  })
}
