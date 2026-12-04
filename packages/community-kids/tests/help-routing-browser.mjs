import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// P1-14: telas reais (central de ajuda da criança e recados do filho), CSS e fontes reais.
// Transporte controlado: NÃO é aceite do roteamento, do Auth ou do SQL (provas próprias).
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const lua = '11111111-1111-4111-8111-111111111111'
const teo = '22222222-2222-4222-8222-222222222222'
const thread = '44444444-4444-4444-8444-444444444444'
const at = '2027-02-01T13:00:00.000Z'
let pendingVersion = 1
let canceled = false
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
        return send({ requests: canceled ? [] : [pending()] })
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
      // The component reads both resources concurrently. A denied child must be denied in
      // both fixture endpoints; a stray 503 from the second one made the asserted error race.
      if (
        url.pathname === `/api/parents/children/${teo}/recados` ||
        url.pathname === `/api/parents/children/${teo}/pedidos-de-ajuda`
      )
        return send({ error: { code: 'CONTENT_NOT_FOUND', message: 'x' } }, 404)
      if (url.pathname === `/api/parents/children/${lua}/recados`)
        return send({
          conversations: [
            {
              id: thread,
              title: 'O pulo do sapo · Parte 2: a força do pulo',
              contextType: 'lesson_section',
              owner: { kind: 'platform' },
              workflowStatus: 'waiting_student',
              lastMessageAt: at,
              createdAt: at,
            },
          ],
          hasMore: false,
        })
      if (url.pathname === `/api/parents/children/${lua}/recados/${thread}`)
        return send({
          conversation: {
            id: thread,
            title: 'O pulo do sapo · Parte 2: a força do pulo',
            contextType: 'lesson_section',
            owner: { kind: 'platform' },
            workflowStatus: 'waiting_student',
            lastMessageAt: at,
            createdAt: at,
          },
          messages: [
            {
              id: '66666666-6666-4666-8666-666666666666',
              authorRole: 'student',
              authorName: null,
              body: 'Não entendi por que o sapo cai antes.',
              spoken: false,
              createdAt: at,
            },
            {
              id: '77777777-7777-4777-8777-777777777777',
              authorRole: 'teacher',
              authorName: 'Equipe Sistema Zero',
              body: 'Experimente aumentar a força do pulo e testar de novo.',
              spoken: false,
              createdAt: at,
            },
          ],
          hasMore: false,
        })
      if (url.pathname === `/api/parents/children/${lua}/pedidos-de-ajuda`)
        return send({ requests: canceled ? [] : [pending()] })
      if (url.pathname.endsWith('/cancelar')) {
        canceled = true
        return send({ ...pending(), state: 'canceled', pendingReason: null, body: null })
      }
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
    await page.getByText('Pedidos guardados', { exact: true }).waitFor()
    await capture('crianca-pedidos-guardados')
    await page.getByRole('button', { name: 'Preciso de ajuda', exact: true }).click()
    await page.getByLabel('Qual é a sua dúvida?').fill('Como faço o pulo?')
    await capture('crianca-preciso-de-ajuda')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText(/Sua pergunta ficou guardada/).waitFor()
    await page.getByRole('button', { name: 'Tentar enviar de novo', exact: true }).click()
    await page.getByText(/Ainda guardado/).waitFor()
    await page
      .getByRole('button', { name: 'Quero contar algo que me incomodou', exact: true })
      .click()
    await page.getByRole('radio', { name: 'Uma pessoa adulta', exact: true }).check()
    await page.getByLabel('O que aconteceu?').fill('Alguém me deixou com medo.')
    await capture('crianca-contar-algo')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText(/Recebemos\. A equipe vai cuidar disso/).waitFor()
    assert.equal(await page.getByText('Alguém me deixou com medo.').count(), 0)
    const report = posts.find((post) => post.path === '/api/ajuda/relato')
    assert.deepEqual(Object.keys(report.body).sort(), ['about', 'body', 'idempotencyKey'])
    const help = posts.find((post) => post.path === '/api/members/help-requests')
    assert.deepEqual(help.body.origin, { kind: 'general' })
    assert.equal('owner' in help.body || 'institutionId' in help.body, false)

    await page.getByRole('button', { name: 'Área dos pais', exact: true }).click()
    await page.getByText('Lua', { exact: true }).click()
    await page.getByText('O pulo do sapo · Parte 2: a força do pulo').waitFor()
    await page.getByText(/Dúvida na aula · Equipe Sistema Zero · Respondido/).waitFor()
    await page.getByText('Teo', { exact: true }).click()
    await page.getByText(/não tem permissão para acompanhar/).waitFor()
    await page.getByRole('button', { name: /O pulo do sapo/ }).click()
    await page.getByText('Experimente aumentar a força do pulo e testar de novo.').waitFor()
    await page.getByText(/Você acompanha sem aparecer na conversa/).waitFor()
    await capture('pais-recados')
    await page.getByRole('button', { name: 'Cancelar pedido', exact: true }).click()
    await page.getByText('Pedido cancelado.', { exact: true }).waitFor()
    const cancel = posts.find((post) => post.path.endsWith('/cancelar'))
    assert.deepEqual(cancel.body, { expectedVersion: pendingVersion })
    console.log(
      'OK: central de ajuda da criança (guardado, tentar de novo, relato só com confirmação) e recados do filho (origem, quem atende, sem permissão e cancelar), em cinco larguras sem rolagem lateral.',
    )
  },
)
