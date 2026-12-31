import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const profileId = '11111111-aaaa-4111-8111-111111111111',
  libraryId = '33333333-aaaa-4333-8333-333333333333',
  activityId = '44444444-aaaa-4444-8444-444444444444',
  revisionId = '55555555-aaaa-4555-8555-555555555555',
  variantId = '66666666-aaaa-4666-8666-666666666666'
const sessionId = randomUUID(),
  writes = []
let suggested = false
const demoCursor = {
  purpose: 'activity_demo_owned_v1',
  scopeHash: 'a'.repeat(64),
  createdAt: '2026-12-05T12:00:00.123456Z',
  id: '00000002-aaaa-4000-8000-000000000002',
}
const ownedDemo = (n) => ({
  demoId: `${String(n).padStart(8, '0')}-aaaa-4000-8000-${String(n).padStart(12, '0')}`,
  libraryId,
  activityId,
  revisionId,
  variantId,
  title:
    n === 21
      ? `Meu experimento com uma regra de pontuação ${'MuitoLongo'.repeat(20)}`
      : `Experimento guardado ${n}`,
  createdAt: '2026-12-05T12:00:00.123456Z',
  originState: 'recorded',
})
const suggestion = {
  suggestionId: randomUUID(),
  profileId,
  libraryId,
  activityId,
  revisionId,
  variantId: null,
  activityTitle: 'O jogo dos múltiplos',
  state: 'open',
  progress: 'not_started',
  mine: true,
  suggestedAt: '2026-12-05T12:00:00Z',
}
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/library-browser.tsx',
    artifacts: 'bibliotecas-familia',
    sessionId,
    async api(request, url, send) {
      assert.equal(request.headers['x-sz-session'], sessionId)
      // A consulta da semana é da sessão da família, antes da escolha de um perfil.
      if (url.pathname === '/api/familia/experimentar') {
        assert.equal(request.method, 'GET')
        assert.equal(url.searchParams.get('status'), '1')
        return send({ state: 'hidden' })
      }
      assert.equal(request.headers['x-sz-viewer'], '99999999-aaaa-4999-8999-999999999999')
      if (url.pathname.endsWith('/bibliotecas/demonstracoes') && request.method === 'GET') {
        if (url.searchParams.has('after')) {
          assert.deepEqual(JSON.parse(url.searchParams.get('after')), demoCursor)
          return send({ items: [ownedDemo(1)], nextCursor: null, hasMore: false })
        }
        return send({
          items: Array.from({ length: 20 }, (_, i) => ownedDemo(21 - i)),
          nextCursor: demoCursor,
          hasMore: true,
        })
      }
      if (url.pathname.endsWith('/sugestoes') && request.method === 'GET')
        return send({
          suggestions: suggested ? [suggestion] : [],
          nextCursor: null,
          hasMore: false,
        })
      if (url.pathname.endsWith('/sugestoes') && request.method === 'POST') {
        let raw = ''
        for await (const chunk of request) raw += chunk
        const body = JSON.parse(raw)
        assert.deepEqual(Object.keys(body).sort(), ['operationId', 'revisionId'])
        assert.equal(body.revisionId, revisionId)
        writes.push(body)
        suggested = true
        return send(suggestion)
      }
      if (url.pathname.endsWith('/guia'))
        return send({
          libraryId,
          activityId,
          revisionId,
          title: 'O jogo dos múltiplos',
          description: 'A criança decide a regra do ponto e experimenta o jogo.',
          objectives: ['Construir uma regra para os múltiplos'],
          criteria: [
            {
              statement: 'O jogo aplica a regra escolhida',
              scope: 'artifact',
              requiresAuthorialChange: true,
            },
          ],
          curricularReferences: [],
          record: null,
          startingInstructions: 'Abra o Estúdio junto com a criança.',
          playtestProcedure: ['Joguem uma partida e conversem sobre o que mudou'],
          hasHomeGuideDocument: false,
          variants: [
            {
              variantId,
              title: 'Completar a regra',
              format: 'complete',
              tool: 'studio',
              devices: ['desktop', 'tablet'],
              estimatedMinutes: 20,
              authorialContribution: 'Escolher e construir a regra do ponto',
              requiredChanges: ['Trocar a regra do ponto'],
              prerequisites: [],
              supports: ['Cartões de bloco'],
              alternatives: [],
              steps: [{ title: 'Experimentar a regra', kind: 'project' }],
            },
          ],
        })
      if (url.searchParams.has('libraryId'))
        return send({
          kind: 'activities',
          libraryId,
          page: {
            items: [
              {
                activityId,
                revisionId,
                number: 1,
                title: 'O jogo dos múltiplos',
                publishedAt: '2026-12-01T12:00:00Z',
                variants: [{ id: variantId, title: 'Completar a regra' }],
                levels: null,
              },
            ],
            nextCursor: null,
            hasMore: false,
          },
        })
      return send({
        kind: 'libraries',
        page: {
          items: [
            {
              libraryId,
              title: 'Matemática em jogos',
              description: 'Construir, experimentar e contar o que mudou.',
            },
          ],
          nextCursor: null,
          hasMore: false,
        },
      })
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/aprender/bibliotecas`)
    await page.getByRole('button', { name: /Matemática em jogos/ }).waitFor()
    await page.getByRole('heading', { name: 'Meus experimentos', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Ver mais experimentos', exact: true }).click()
    await page.getByText('Experimento guardado 1', { exact: true }).waitFor()
    assert.equal(await page.getByRole('link', { name: /^Abrir o experimento / }).count(), 21)
    // As cinco abas de Aprender (Mesa da família, lote 4).
    assert.equal(
      await page.getByRole('navigation', { name: 'Aprender' }).getByRole('link').count(),
      5,
    )
    await assertFonts()
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `bibliotecas sem overflow ${width}`,
      )
      if ([390, 768, 1440].includes(width))
        await page.screenshot({ path: join(artifacts, `catalogo-${width}.png`), fullPage: true })
    }
    // A ficha: no computador já abre com a primeira atividade; aqui, pela linha da tabela.
    await page.setViewportSize({ width: 768, height: 1000 })
    await page.getByRole('button', { name: 'O jogo dos múltiplos', exact: true }).click()
    await page.getByRole('heading', { name: 'Guia de mediação', exact: true }).waitFor()
    await page.getByText('Escolher e construir a regra do ponto', { exact: true }).waitFor()
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `guia sem overflow ${width}`,
      )
    }
    await page.setViewportSize({ width: 768, height: 1000 })
    await page.screenshot({ path: join(artifacts, 'guia-768.png'), fullPage: true })
    await page.getByRole('button', { name: 'Sugerir para Theo', exact: true }).click()
    await page.getByText(/Sugerida. Theo encontra a atividade/).waitFor()
    assert.equal(writes.length, 1)
    await page.setViewportSize({ width: 390, height: 1000 })
    await page.screenshot({ path: join(artifacts, 'sugerida-390.png'), fullPage: true })
  },
)
