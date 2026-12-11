// Componentes reais, transporte controlado. A decisão da equipe e a autoridade são provadas no SQL.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const userId = '22222222-aaaa-4222-8222-222222222222',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  profileId = '44444444-aaaa-4444-8444-444444444444',
  recipientId = '55555555-aaaa-4555-8555-555555555555',
  nominalId = randomUUID(),
  endedId = randomUUID(),
  rows = new Map(),
  commands = [],
  acceptedCommands = new Map(),
  now = new Date(),
  createdAt = new Date(now.getTime() - 120000).toISOString(),
  reviewedAt = new Date(now.getTime() - 60000).toISOString(),
  expiresAt = new Date(now.getTime() + 7 * 86400000 - 120000).toISOString()
let lostAccept = true,
  lostDispute = true,
  reauth = false
function record(caseId, changes = {}) {
  return {
    caseId,
    profileId,
    profileLabel: 'Nina',
    targetUserId: userId,
    reason: 'recovery',
    operation: 'recognize_guardianship',
    state: 'pending_review',
    permissions: ['read_progress', 'organize_activities'],
    version: 1,
    createdAt,
    expiresAt,
    reviewedAt: null,
    completedAt: null,
    resultGuardianVersion: null,
    ...changes,
  }
}
rows.set(nominalId, record(nominalId, { profileId: randomUUID() }))
rows.set(
  endedId,
  record(endedId, {
    profileId: randomUUID(),
    profileLabel: 'Cris',
    operation: 'end_guardianship',
    reason: 'dispute',
    state: 'approved',
    permissions: [],
    version: 2,
    reviewedAt,
    completedAt: reviewedAt,
    resultGuardianVersion: 2,
  }),
)
function own(row) {
  return {
    receipt: {
      ...row,
      ...(row.operation === 'recognize_guardianship' && row.state === 'pending_review'
        ? { profileLabel: 'Responsabilidade em análise' }
        : {}),
    },
    canAccept: row.state === 'awaiting_acceptance' && row.targetUserId === userId,
  }
}
const error = (send, code, status) =>
  send({ error: { code, message: 'Resposta controlada da prova.' } }, status)
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/guardian-review-browser.tsx',
    artifacts: 'responsabilidade-casos',
    sessionId,
    api: async (request, url, send) => {
      assert.equal(request.headers['x-sz-session'], sessionId)
      if (request.method === 'GET' && url.pathname === '/api/familia/guardian-review-cases')
        return send({ cases: [...rows.values()].map(own), nextCursor: null })
      const selected = /^\/api\/familia\/guardian-review-cases\/([^/]+)$/.exec(url.pathname)
      if (request.method === 'GET' && selected) {
        const row = rows.get(selected[1])
        assert(row)
        return send(own(row))
      }
      let raw = ''
      for await (const chunk of request) raw += chunk.toString()
      const body = JSON.parse(raw)
      commands.push({ path: url.pathname, body })
      if (url.pathname === `/api/familia/guardian-review-cases/${nominalId}/accept`) {
        assert.deepEqual(Object.keys(body).sort(), ['expectedVersion', 'requestId'])
        assert.equal(body.expectedVersion, 2)
        const prior = acceptedCommands.get(nominalId)
        if (prior) assert.deepEqual(body, prior)
        else {
          acceptedCommands.set(nominalId, body)
          Object.assign(rows.get(nominalId), {
            state: 'approved',
            version: 3,
            completedAt: now.toISOString(),
            resultGuardianVersion: 1,
          })
        }
        if (lostAccept) {
          lostAccept = false
          return error(send, 'FAMILY_AUTHORITY_UNAVAILABLE', 503)
        }
        return send(rows.get(nominalId))
      }
      if (url.pathname === `/api/familia/children/${profileId}/guardian-disputes`) {
        assert.deepEqual(Object.keys(body).sort(), [
          'expectedGuardianVersion',
          'operation',
          'requestId',
          'targetUserId',
        ])
        assert.equal(body.targetUserId, recipientId)
        assert.equal(body.operation, 'end_guardianship')
        assert.equal(body.expectedGuardianVersion, 1)
        if (!rows.has(body.requestId))
          rows.set(
            body.requestId,
            record(body.requestId, {
              profileLabel: 'Lia',
              targetUserId: recipientId,
              operation: 'end_guardianship',
              reason: 'dispute',
              permissions: [],
            }),
          )
        if (lostDispute) {
          lostDispute = false
          return error(send, 'FAMILY_AUTHORITY_UNAVAILABLE', 503)
        }
        return send(rows.get(body.requestId), 201)
      }
      if (
        url.pathname === `/api/familia/children/${rows.get(endedId).profileId}/guardian-recoveries`
      ) {
        assert.deepEqual(Object.keys(body).sort(), ['expectedGuardianVersion', 'requestId'])
        assert.equal(body.expectedGuardianVersion, 2)
        if (reauth) return error(send, 'PARENT_REAUTH_REQUIRED', 403)
        if (!rows.has(body.requestId))
          rows.set(
            body.requestId,
            record(body.requestId, {
              profileId: rows.get(endedId).profileId,
              profileLabel: 'Cris',
            }),
          )
        return send(own(rows.get(body.requestId)).receipt, 201)
      }
      throw new Error(`Rota inesperada na prova: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/minha-familia/responsaveis`)
    await page.getByText('Responsabilidade em análise', { exact: true }).waitFor()
    assert.equal(
      await page
        .getByRole('button', { name: 'Conferir e aceitar responsabilidade', exact: true })
        .count(),
      0,
    )
    await assertFonts()
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({ path: join(artifacts, `casos-${width}.png`), fullPage: true })
    }
    Object.assign(rows.get(nominalId), { state: 'awaiting_acceptance', version: 2, reviewedAt })
    await page.getByRole('button', { name: 'Atualizar solicitações', exact: true }).click()
    await page
      .getByRole('button', { name: 'Conferir e aceitar responsabilidade', exact: true })
      .click()
    const acceptDialog = page.getByRole('dialog'),
      accept = acceptDialog.getByRole('button', { name: 'Aceitar responsabilidade', exact: true })
    await acceptDialog.getByText(/Nina/).waitFor()
    await acceptDialog
      .getByText('Organizar atividades, cadastro e aparelhos', { exact: true })
      .waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    assert.equal(
      await acceptDialog.getByRole('button').evaluateAll((buttons) =>
        buttons.every((button) => {
          const box = button.getBoundingClientRect()
          return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
        }),
      ),
      true,
      'Todas as ações do diálogo precisam caber na tela, sem recorte.',
    )
    await accept.click()
    await acceptDialog.getByRole('alert').waitFor()
    await accept.click()
    await page.getByText('Responsabilidade confirmada para Nina.', { exact: false }).waitFor()
    assert.equal(
      await page.getByTestId('accepted-count').textContent(),
      'Reconhecimentos confirmados: 1',
    )
    const approvals = commands.filter((item) => item.path.endsWith('/accept'))
    assert.equal(approvals.length, 2)
    assert.deepEqual(approvals[0].body, approvals[1].body)
    await page.setViewportSize({ width: 1024, height: 1000 })
    await page.getByLabel('Responsável a conferir', { exact: true }).selectOption(recipientId)
    await page.getByRole('button', { name: 'Pedir análise da equipe', exact: true }).click()
    const disputeDialog = page.getByRole('dialog'),
      sendDispute = disputeDialog.getByRole('button', { name: 'Enviar para análise', exact: true })
    await sendDispute.click()
    await disputeDialog.getByRole('alert').waitFor()
    await sendDispute.click()
    await page.getByText('Solicitação enviada para análise.', { exact: false }).waitFor()
    const disputes = commands.filter((item) => item.path.endsWith('/guardian-disputes'))
    assert.equal(disputes.length, 2)
    assert.deepEqual(disputes[0].body, disputes[1].body)
    await page.getByRole('button', { name: 'Ver todas as solicitações', exact: true }).click()
    reauth = true
    await page
      .getByRole('button', { name: 'Pedir análise para recuperar gestão', exact: true })
      .click()
    const recoveryDialog = page.getByRole('dialog'),
      recover = recoveryDialog.getByRole('button', { name: 'Enviar para análise', exact: true })
    await recover.click()
    await recoveryDialog
      .getByRole('link', { name: 'Entrar como responsável', exact: true })
      .waitFor()
    reauth = false
    await recover.click()
    await page.getByText('Pedido de recuperação enviado.', { exact: false }).waitFor()
    await page.getByText('Responsabilidade em análise', { exact: true }).waitFor()
    assert.equal(
      await page
        .getByRole('button', { name: 'Conferir e aceitar responsabilidade', exact: true })
        .count(),
      0,
    )
    const recoveries = commands.filter((item) => item.path.endsWith('/guardian-recoveries'))
    assert.equal(recoveries.length, 2)
    assert.deepEqual(recoveries[0].body, recoveries[1].body)
    assert.equal(
      await page.getByTestId('accepted-count').textContent(),
      'Reconhecimentos confirmados: 1',
    )
    console.log(
      'OK: casos de responsabilidade em cinco larguras, identidade privada antes da revisão, aceite nominal, resposta perdida com mesmo nonce, disputa sem retirada e recuperação com reautenticação; transporte controlado, sem mensagens ou casos reais.',
    )
  },
)
