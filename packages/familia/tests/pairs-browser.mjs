import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// P1-11: dupla real na área dos pais do Família, CSS e fontes reais (veio do
// `activity-player-browser.mjs` do Kids, onde ficou o player da atividade). Transporte controlado:
// NÃO é aceite do SQL, da licença ou do Auth (provas próprias no Members).
const sessionId = '44444444-aaaa-4444-8444-444444444444'
const id = {
  activity: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c03',
  library: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c04',
  revision: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c05',
  variant: '0d6b0b8e-1f0a-4c2e-9a10-5b6f7e8d9c06',
}
const lua = '11111111-1111-4111-8111-111111111111'
const teo = '22222222-2222-4222-8222-222222222222'
const pairId = '55555555-5555-4555-8555-555555555555'
let pairWithdrawn = false
let paginationCase = false
const posts = []
const pair = () => ({
  id: pairId,
  libraryId: id.library,
  activityId: id.activity,
  activityTitle: 'Regra que muda o jogo',
  revisionId: id.revision,
  variantId: id.variant,
  owner: { kind: 'family', familyId: null },
  operatorProfileId: null,
  version: pairWithdrawn ? 2 : 1,
  participants: [
    { profileId: lua, attemptId: null, status: 'invited' },
    { profileId: teo, attemptId: null, status: pairWithdrawn ? 'withdrawn' : 'invited' },
  ],
  createdAt: '2027-02-01T13:00:00.000Z',
})
async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/pairs-browser.tsx',
    artifacts: 'duplas-pais',
    sessionId,
    async api(request, url, send) {
      assert.equal(request.headers['x-sz-session'], sessionId)
      assert.equal(request.headers['x-sz-viewer'], '87000000-0000-4000-8000-000000000001')
      if (request.method === 'POST') posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === '/api/familia/duplas/opcoes')
        return send(
          url.searchParams.has('libraryId')
            ? {
                kind: 'activities',
                libraryId: id.library,
                page: {
                  items: [
                    {
                      activityId: id.activity,
                      revisionId: id.revision,
                      number: 1,
                      title: 'Regra que muda o jogo',
                      publishedAt: '2027-02-01T13:00:00.000Z',
                      variants: [{ id: id.variant, title: 'Construção em casa' }],
                      levels: null,
                    },
                  ],
                  hasMore: false,
                  nextCursor: null,
                },
              }
            : {
                kind: 'libraries',
                page: {
                  items: [{ libraryId: id.library, title: 'Biblioteca de jogos', description: '' }],
                  hasMore: false,
                  nextCursor: null,
                },
              },
        )
      if (url.pathname === '/api/familia/duplas') return send(pair())
      if (url.pathname.endsWith('/duplas') && url.pathname.startsWith('/api/familia/children/')) {
        const all = paginationCase
          ? Array.from({ length: 51 }, (_, index) => ({
              ...pair(),
              id: `89000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
              activityTitle: `Dupla histórica ${index + 1}`,
            }))
          : posts.some((post) => post.path === '/api/familia/duplas')
            ? [pair()]
            : []
        const after = url.searchParams.get('after'),
          start = after ? all.findIndex((item) => item.id === JSON.parse(after).id) + 1 : 0
        const limit = Number(url.searchParams.get('limit') ?? 20),
          sessions = all.slice(start, start + limit),
          last = sessions.at(-1),
          hasMore = start + limit < all.length
        assert.ok(limit >= 1 && limit <= 20)
        return send({
          sessions,
          hasMore,
          nextCursor:
            hasMore && last
              ? {
                  kind: 'guardian_sessions',
                  profileId: lua,
                  createdAt: '2027-02-01T13:00:00.000001Z',
                  id: last.id,
                }
              : null,
        })
      }
      if (url.pathname.endsWith('/retirar')) {
        pairWithdrawn = true
        return send(pair())
      }
      return send({ error: { code: 'SERVICE_UNAVAILABLE', message: 'x' } }, 503)
    },
  },
  async ({ page, origin: base, artifacts, assertFonts }) => {
    async function capture(name) {
      for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 })
        await assertFonts()
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `rolagem lateral em ${name} com ${width}px`,
        )
        await page.screenshot({
          path: join(artifacts, `${name}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
    }
    await page.goto(`${base}/minha-familia/fazer-junto`)
    await page.getByRole('button', { name: 'Ver atividades das duas', exact: true }).click()
    await page.getByRole('button', { name: 'Biblioteca de jogos', exact: true }).click()
    await page.getByRole('radio', { name: /Regra que muda o jogo/ }).check()
    await capture('pais-nova-dupla')
    await page.getByRole('button', { name: 'Criar a dupla', exact: true }).click()
    await page.getByText(/Dupla criada/).waitFor()
    const created = posts.find((post) => post.path === '/api/familia/duplas')
    assert.deepEqual(created.body.profileIds, [lua, teo])
    assert.equal(created.body.revisionId, id.revision)
    await page.getByText(/Teo: Ainda não entrou/).waitFor()
    await page.getByRole('button', { name: 'Tirar da dupla', exact: true }).nth(1).click()
    await page.getByText(/Teo: Saiu da dupla/).waitFor()
    await capture('pais-duplas')
    // Sem novos screenshots longos: o mesmo cliente real deve alcançar o item51 com cliques.
    paginationCase = true
    await page.reload()
    await page.getByText('Dupla histórica 20', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Ver mais duplas desta criança', exact: true }).click()
    await page.getByText('Dupla histórica 40', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Ver mais duplas desta criança', exact: true }).click()
    await page.getByText('Dupla histórica 51', { exact: true }).waitFor()
    assert.equal(
      await page
        .getByRole('button', { name: 'Ver mais duplas desta criança', exact: true })
        .count(),
      0,
    )
    console.log('OK: dupla dos pais (criar e tirar), em cinco larguras sem rolagem lateral.')
  },
)
