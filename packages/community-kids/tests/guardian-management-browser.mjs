import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

const profileId = '44444444-aaaa-4444-8444-444444444444',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  recipientId = '55555555-aaaa-4555-8555-555555555555',
  guardians = [],
  invitations = [],
  accepts = new Map(),
  requests = [],
  tokenById = new Map()
let lostAccept = true
// O convite já emitido pelo responsável principal (a emissão mora no Família:
// `packages/familia/tests/guardian-management-browser.mjs`).
const activeToken = randomBytes(32).toString('base64url'),
  invitationId = randomUUID()
invitations.push({
  id: invitationId,
  recipientEmail: 'carlos@example.test',
  permissions: ['read_progress', 'organize_activities'],
  state: 'pending',
  expiresAt: '2027-01-10T12:00:00.000Z',
  version: 1,
})
tokenById.set(invitationId, activeToken)
const error = (send, code, status) =>
  send({ error: { code, message: 'Resposta controlada da prova de interface.' } }, status)

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/guardian-management-browser.tsx',
    artifacts: 'responsaveis',
    sessionId,
    api: async (request, url, send) => {
      assert.equal(request.headers['x-sz-session'], sessionId)
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      requests.push({ path: url.pathname, method: request.method, body })
      if (
        request.method === 'POST' &&
        url.pathname === '/api/parents/guardian-invitations/preview'
      ) {
        if (body.token !== activeToken) return error(send, 'FORBIDDEN', 403)
        const invitation = invitations.find((item) => tokenById.get(item.id) === body.token)
        if (!invitation || ['withdrawn', 'expired'].includes(invitation.state))
          return error(send, 'FORBIDDEN', 403)
        return send({
          invitationId: invitation.id,
          profileId,
          profileLabel: 'Lia',
          inviterLabel: 'Ana',
          permissions: invitation.permissions,
          expiresAt: invitation.expiresAt,
          state: invitation.state,
        })
      }
      if (
        request.method === 'POST' &&
        url.pathname === '/api/parents/guardian-invitations/accept'
      ) {
        if (body.token !== activeToken) return error(send, 'FORBIDDEN', 403)
        if (!accepts.has(body.requestId)) {
          const invitation = invitations.find((item) => tokenById.get(item.id) === body.token)
          invitation.state = 'accepted'
          guardians.push({
            userId: recipientId,
            label: 'Carlos',
            role: 'companion',
            state: 'active',
            current: true,
            permissions: invitation.permissions,
            authorizationVersion: 1,
          })
          accepts.set(body.requestId, { profileId, authorizationVersion: 1 })
        }
        if (lostAccept) {
          lostAccept = false
          return error(send, 'SERVICE_UNAVAILABLE', 503)
        }
        return send(accepts.get(body.requestId))
      }
      if (request.method === 'POST' && url.pathname === '/api/auth/guardian-signup') {
        assert.deepEqual(Object.keys(body).sort(), ['email', 'firstName', 'lastName', 'password'])
        if (body.password.length < 14)
          return send(
            {
              error: {
                code: 'VALIDATION_ERROR',
                message: 'A senha deve ter ao menos 14 caracteres',
              },
            },
            400,
          )
        return send({ next: '/pais/responsaveis/convite' }, 201)
      }
      throw new Error(`Rota inesperada na prova de interface: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, requests: urls, assertFonts }) => {
    await page.goto(`${origin}/convite/responsavel#token=${activeToken}`)
    await assertFonts()
    await page.getByRole('link', { name: 'Continuar com minha conta', exact: true }).waitFor()
    assert.equal(new URL(page.url()).hash, '')
    assert.equal(
      await page.evaluate(
        () => JSON.parse(sessionStorage.getItem('sz:guardian-invitation:v1')).token,
      ),
      activeToken,
    )
    await page.getByRole('link', { name: 'Continuar com minha conta', exact: true }).click()
    await page.getByRole('heading', { name: 'Lia', exact: true }).waitFor()
    const accept = page.getByRole('button', { name: 'Aceitar convite', exact: true })
    assert.equal(await accept.isDisabled(), true)
    await page.getByRole('checkbox').check()
    await accept.click()
    await page.getByRole('alert').waitFor()
    await accept.click()
    await page.getByRole('heading', { name: 'Seu vínculo está confirmado', exact: true }).waitFor()
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem('sz:guardian-invitation:v1')),
      null,
    )
    const acceptRequests = requests.filter((item) => item.path.endsWith('/accept'))
    assert.equal(acceptRequests.length, 2)
    assert.deepEqual(acceptRequests[0].body, acceptRequests[1].body)
    await page.screenshot({ path: join(artifacts, 'convite-aceito.png'), fullPage: true })
    assert.equal(guardians.at(-1).userId, recipientId)
    assert.equal(
      urls.some((url) => url.includes(activeToken)),
      false,
    )
    await page.goto(`${origin}/convite/responsavel#token=${activeToken}`)
    await page.getByRole('button', { name: 'Criar minha conta', exact: true }).click()
    await page.getByLabel('Nome', { exact: true }).fill('Carlos')
    await page.getByLabel('Sobrenome', { exact: true }).fill('Teste')
    await page.getByLabel('Email convidado', { exact: true }).fill('carlos@example.test')
    await page.getByLabel('Crie uma senha', { exact: true }).fill('Senha12345')
    await page.getByRole('button', { name: 'Criar conta e continuar', exact: true }).click()
    await page.getByText('Use uma senha com pelo menos 14 caracteres.', { exact: true }).waitFor()
    await page.getByLabel('Crie uma senha', { exact: true }).fill('senha-de-teste-123')
    await page.getByRole('button', { name: 'Criar conta e continuar', exact: true }).click()
    await page.waitForURL(`${origin}/pais/responsaveis/convite`)
    assert.equal(requests.filter((item) => item.path === '/api/auth/guardian-signup').length, 2)
    console.log(
      'OK: componentes reais; fragmento privado, aceite repetível e cadastro. Transporte controlado; autoridade/SQL qualificados separadamente.',
    )
  },
)
