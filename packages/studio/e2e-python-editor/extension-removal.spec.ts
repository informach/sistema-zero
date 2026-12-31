import type { APIResponse, Route } from '@playwright/test'
import type {} from './fixtures/free'
import { expect, test } from './fixtures/pythonLanguageSessions'

interface FreeRuntimeRequest {
  operation?: string
  subject?: { installedExtensions?: { id?: string }[] }
}

test.beforeEach(async ({ page, pythonLanguageSessions }) => {
  pythonLanguageSessions.releaseWith(async () => {
    if (!page.isClosed()) await page.evaluate(() => globalThis.studioFreeProbe?.close())
  })
})

for (const kind of ['classic', 'pro'] as const)
  test(`Turtle removal ${kind} checks actual CPython imports before changing the document`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000)
    // A corrida vista na staging (FALHAS-STAGING-20261230, item 1b), sem depender da ordem da rede:
    // instalado o motor, o assunto da autorização muda e a Ponte pede a análise. A resposta real
    // dela fica segura no navegador até uma execução mais nova ser instalada; o ambiente então
    // descarta a análise mais velha (`AbortError`) e a Ponte precisa pedir de novo, sozinha.
    const heldAnalyses: { route: Route; response: APIResponse }[] = []
    let holdTurtleAnalysis = kind === 'classic'
    let turtleAnalyses = 0
    await page.route('**/api/studio/free-runtime', async (route) => {
      const request = route.request()
      const input = (
        request.method() === 'POST' ? request.postDataJSON() : null
      ) as FreeRuntimeRequest | null
      const turtle =
        input?.operation === 'analyze' &&
        input.subject?.installedExtensions?.some(({ id }) => id === 'python-turtle') === true
      if (turtle) turtleAnalyses++
      if (!turtle || !holdTurtleAnalysis) {
        await route.continue()
        return
      }
      // A decisão é do servidor de verdade, emitida agora; só a entrega fica para depois.
      heldAnalyses.push({ route, response: await route.fetch() })
    })
    await page.goto('/')
    await page.waitForFunction(() => !!globalThis.studioFreeProbe)
    await page.evaluate(() => studioFreeProbe.create())
    await page.getByRole('button', { name: 'Novo projeto' }).first().click()
    // Com as duas linguagens, "Criar um jogo novo" abre sem nenhuma escolhida (11/2026).
    await expect(page.getByRole('radio', { name: /^JavaScript/ })).not.toBeChecked()
    await page.getByRole('radio', { name: /^Python/ }).click()
    if (kind === 'pro') await page.getByRole('radio', { name: /^Com código/ }).click()
    await page.getByRole('button', { name: 'Criar e abrir', exact: true }).click()
    await expect
      .poll(() => page.evaluate(() => studioFreeProbe.saved()))
      .toMatchObject({ programmingLanguage: 'python', kind, installedExtensions: [] })
    if (kind === 'classic') {
      await expect(page.locator('.blocklySvg').first()).toBeVisible({ timeout: 30_000 })
      await page.getByRole('button', { name: 'Ponte', exact: true }).click()
    }
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30_000 })
    const extensions = page.getByRole('dialog', { name: 'Extensões Python', exact: true })
    const confirmation = page.getByRole('dialog', { name: 'Remover extensão?', exact: true })
    async function savedState() {
      return page.evaluate(async () => {
        const project = await studioFreeProbe.saved()
        if (project?.programmingLanguage !== 'python') throw new Error('Python project missing')
        const node = project.kind === 'pro' ? project.tree['main.py'] : undefined
        const source =
          project.kind === 'classic'
            ? project.files['main.py']
            : node?.kind === 'file'
              ? node.content
              : undefined
        return { extensions: project.installedExtensions, source: source?.replaceAll('\r\n', '\n') }
      })
    }
    async function openExtensions() {
      await page.getByRole('button', { name: 'Mais opções', exact: true }).click()
      await page.getByRole('menuitem', { name: 'Mais blocos', exact: true }).click()
      await expect(extensions).toBeVisible()
    }
    await openExtensions()
    await extensions.getByRole('button', { name: 'Instalar Turtle', exact: true }).click()
    await expect(extensions.getByText('Instalada', { exact: true })).toBeVisible()
    await extensions.getByRole('button', { name: 'Fechar', exact: true }).click()
    if (kind === 'classic') {
      // A análise da Ponte com o Turtle está segura; a prévia pede a execução do projeto mudado
      // e a resposta dela chega antes. O quadro da prévia só monta depois que a autorização da
      // execução foi aceita pelo ambiente.
      await expect.poll(() => heldAnalyses.length, { timeout: 30_000 }).toBeGreaterThan(0)
      const previousFrames = await page
        .locator('iframe[title="Pré-visualização Python"]')
        .elementHandles()
      try {
        await page.getByRole('button', { name: /^(Rodar|Rodar de novo)$/ }).click()
        for (const previous of previousFrames)
          await expect
            .poll(() => previous.evaluate((frame) => frame.isConnected).catch(() => false))
            .toBe(false)
      } finally {
        await Promise.all(previousFrames.map((frame) => frame.dispose()))
      }
      await expect(page.locator('iframe[title="Pré-visualização Python"]')).toHaveCount(1, {
        timeout: 30_000,
      })
      const discarded = turtleAnalyses
      holdTurtleAnalysis = false
      for (const { route, response } of heldAnalyses.splice(0)) {
        try {
          await route.fulfill({ response })
        } catch (error) {
          // Um pedido que a própria Ponte já trocou por outro some do navegador.
          if (!route.request().failure()) throw error
        }
      }
      // Depois de instalar o motor, a Ponte refaz os blocos e LIBERA a caixa: ela não pode ficar
      // em "Atualizando os blocos a partir do código…" (FALHAS-STAGING-20261230, item 1b; recibo
      // docs/qa/multiplayer/PONTE-E-PUBLICACOES-20261230.md).
      const blocks = page.locator('section[aria-label="Editor de blocos Python"]')
      await expect(blocks).toHaveCount(1, { timeout: 30_000 })
      await expect(blocks).not.toHaveAttribute('inert', /.*/, { timeout: 30_000 })
      await expect(page.getByText('Atualizando os blocos a partir do código…')).toHaveCount(0)
      // E foi pelo caminho certo: o ambiente descartou a análise mais velha e a Ponte pediu de
      // novo por conta própria (sem o pedido novo, a caixa livre não provaria a corrida).
      expect(turtleAnalyses).toBeGreaterThan(discarded)
    }
    const inUse =
      '# R20: import is inspected, not executed\nfrom turtle import Turtle as Pen\nprint("preserved")\n'
    await page.evaluate((source) => studioFreeProbe.source(source), inUse)
    await page.keyboard.press('Control+s')
    // A conferência vale para o código salvo: com o Turtle ainda em uso, ele precisa estar salvo.
    await expect.poll(savedState).toMatchObject({ source: inUse })
    await openExtensions()
    await extensions.getByRole('button', { name: 'Remover Turtle', exact: true }).click()
    await confirmation.getByRole('button', { name: 'Remover', exact: true }).click()
    await expect(confirmation.getByRole('alert')).toContainText('main.py:2', { timeout: 30_000 })
    await expect
      .poll(savedState)
      .toMatchObject({ extensions: [{ id: 'python-turtle' }], source: inUse })
    expect((await page.evaluate(() => studioFreeProbe.read()))?.replaceAll('\r\n', '\n')).toBe(
      inUse,
    )
    await confirmation.getByRole('button', { name: 'Cancelar', exact: true }).click()
    await extensions.getByRole('button', { name: 'Fechar', exact: true }).click()
    const independent = '# Turtle is no longer required\nprint("preserved")\n'
    await page.evaluate((source) => studioFreeProbe.source(source), independent)
    await page.keyboard.press('Control+s')
    await expect.poll(savedState).toMatchObject({ source: independent })
    await openExtensions()
    await extensions.getByRole('button', { name: 'Remover Turtle', exact: true }).click()
    await confirmation.getByRole('button', { name: 'Remover', exact: true }).click()
    await expect(confirmation).toHaveCount(0, { timeout: 30_000 })
    await expect(extensions.getByText('Instalada', { exact: true })).toHaveCount(0)
    await expect.poll(savedState).toMatchObject({ extensions: [], source: independent })
    expect((await page.evaluate(() => studioFreeProbe.read()))?.replaceAll('\r\n', '\n')).toBe(
      independent,
    )
    await page.screenshot({ path: testInfo.outputPath('turtle-removed-source-preserved.png') })
    await page.evaluate(() => studioFreeProbe.close())
  })
