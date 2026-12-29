import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// P1-14: tela real da central de ajuda da criança, CSS e fontes reais. Os recados do filho (área
// dos pais) mudaram para o Família: `packages/familia/tests/help-routing-browser.mjs`.
// Transporte controlado: NÃO é aceite do roteamento, do Auth ou do SQL (provas próprias).
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const lua = '11111111-1111-4111-8111-111111111111'
const at = '2027-02-01T13:00:00.000Z'
let pendingVersion = 1
const posts = []
const pending = () => ({
  id: '55555555-5555-4555-8555-555555555555',
  profileId: lua,
  purpose: 'general_help',
  originKind: 'general',
  title: 'Preciso de ajuda',
  state: 'route_pending',
  pendingReason: 'principal_required',
  body: 'Como eu faço o personagem pular mais alto no meu jogo de plataforma?',
  conversationId: null,
  version: pendingVersion,
  createdAt: at,
  updatedAt: at,
})
async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/help-routing-browser.tsx',
    artifacts: 'ajuda-recados',
    sessionId,
    async api(request, url, send) {
      if (request.method === 'POST') posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === '/api/members/help-requests' && request.method === 'GET')
        return send({ requests: [pending()] })
      if (url.pathname === '/api/members/help-requests')
        return send({
          state: 'route_pending',
          requestId: pending().id,
          reason: 'principal_required',
          version: 1,
        })
      if (url.pathname.endsWith('/retry')) {
        pendingVersion += 1
        return send({
          state: 'route_pending',
          requestId: pending().id,
          reason: 'principal_required',
          version: pendingVersion,
        })
      }
      if (url.pathname === '/api/ajuda/relato') return send({ received: true }, 201)
      return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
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
    await page.goto(`${origin}/recados`)
    await page.getByText('Esperando para enviar', { exact: true }).waitFor()
    await capture('crianca-pedidos-guardados')
    await page.getByRole('button', { name: /^Preciso de ajuda/ }).click()
    await page.getByLabel('Conte o que aconteceu').fill('Como faço o pulo?')
    await capture('crianca-preciso-de-ajuda')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText('Seu pedido ficou guardado', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Ver nos Recados', exact: true }).click()
    await page.getByRole('button', { name: 'Enviar de novo', exact: true }).click()
    await page
      .getByRole('status')
      .getByText(/Não foi ainda/)
      .waitFor()
    await page.getByRole('button', { name: /^Algo me incomodou/ }).click()
    await page.getByRole('button', { name: 'Uma pessoa adulta', exact: true }).click()
    await page.getByLabel('O que aconteceu?').fill('Alguém me deixou com medo.')
    await capture('crianca-contar-algo')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText('Obrigado por contar', { exact: true }).waitFor()
    assert.equal(await page.getByText('Alguém me deixou com medo.').count(), 0)
    const report = posts.find((post) => post.path === '/api/ajuda/relato')
    assert.deepEqual(Object.keys(report.body).sort(), ['about', 'body', 'idempotencyKey'])
    const help = posts.find((post) => post.path === '/api/members/help-requests')
    assert.deepEqual(help.body.origin, { kind: 'general' })
    assert.equal('owner' in help.body || 'institutionId' in help.body, false)

    console.log(
      'OK: central de ajuda da criança (guardado, tentar de novo, relato só com confirmação), em cinco larguras sem rolagem lateral.',
    )
  },
)
