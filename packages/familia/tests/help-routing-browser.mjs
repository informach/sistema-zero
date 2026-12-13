import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// P1-14: tela real dos recados do filho na área dos pais do Família, CSS e fontes reais (a central
// de ajuda da criança continua no Kids: `packages/community-kids/tests/help-routing-browser.mjs`).
// Transporte controlado: NÃO é aceite do roteamento, do Auth ou do SQL (provas próprias).
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const lua = '11111111-1111-4111-8111-111111111111'
const teo = '22222222-2222-4222-8222-222222222222'
const thread = '44444444-4444-4444-8444-444444444444'
const at = '2027-02-01T13:00:00.000Z'
const pendingVersion = 1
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

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/help-routing-browser.tsx',
    artifacts: 'ajuda-recados-pais',
    sessionId,
    async api(request, url, send) {
      if (request.method === 'POST') posts.push({ path: url.pathname, body: await bodyOf(request) })
      // Ambos os leitores concorrentes precisam recusar o mesmo filho. O segundo não pode
      // produzir 503 enquanto a prova exige 404 do acesso ao filho.
      if (
        url.pathname === `/api/familia/children/${teo}/recados` ||
        url.pathname === `/api/familia/children/${teo}/pedidos-de-ajuda`
      )
        return send({ error: { code: 'CONTENT_NOT_FOUND', message: 'x' } }, 404)
      if (url.pathname === `/api/familia/children/${lua}/recados`)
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
      if (url.pathname === `/api/familia/children/${lua}/recados/${thread}`)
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
      if (url.pathname === `/api/familia/children/${lua}/pedidos-de-ajuda`)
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
    await page.goto(`${origin}/minha-familia/recados`)
    await page.locator('summary', { hasText: 'Lua' }).click()
    await page.getByText('O pulo do sapo · Parte 2: a força do pulo').waitFor()
    await page.getByText(/Dúvida na aula · Equipe Sistema Zero · Respondido/).waitFor()
    await page.locator('summary', { hasText: 'Teo' }).click()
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
      'OK: recados do filho (origem, quem atende, sem permissão e cancelar), em cinco larguras sem rolagem lateral.',
    )
  },
)
