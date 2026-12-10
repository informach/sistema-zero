import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runConsoleBrowser } from './fixtures/run-console-browser.mjs'

const A = '11111111-1111-4111-8111-111111111111',
  B = '33333333-3333-4333-8333-333333333333',
  operatorId = '22222222-2222-4222-8222-222222222222'
const at = '2026-12-01T12:00:00.000Z',
  sha = 'a'.repeat(64),
  reason = 'Remoção da conta A solicitada e conferida pela equipe.'
const counts = {
  profiles: 2,
  guardianships: 2,
  financialFamilies: 1,
  memberships: 1,
  adultInstitutionLinks: 0,
}
const cases = new Map(),
  operations = new Map(),
  writes = [],
  queries = []
let loseCapture = true,
  loseConfirm = true,
  loseCancel = false,
  expireOnConfirm = false,
  wrongOperator = false,
  failRead = false,
  finalized = false,
  heldRead = null,
  execution = 'enabled'
let held = Promise.withResolvers(),
  release = null
const target = (id) => ({ kind: 'adult_account', accountId: id })
function makeCase(id = randomUUID(), accountId = A) {
  return {
    receipt: {
      id,
      target: target(accountId),
      state: 'draft',
      captureHash: sha,
      scopeHash: sha,
      capturedAt: at,
      expiresAt: '2026-12-31T12:00:00.000Z',
      snapshotState: 'retained',
      cancelledAt: null,
      counts,
    },
    reason,
    canConfirm: true,
  }
}
const inventory = (accountId, cursor) => {
  const operation = operations.get(accountId)
  const own = [...cases.values()]
    .filter(
      (item) =>
        item.receipt.target.accountId === accountId &&
        item.receipt.state === 'draft' &&
        (!cursor || item.receipt.id > cursor),
    )
    .sort((a, b) => a.receipt.id.localeCompare(b.receipt.id))
  const visible = own.slice(0, 20)
  return {
    operatorId: wrongOperator ? B : operatorId,
    target: target(accountId),
    executionState: execution,
    result: operation
      ? { state: 'operation', operation }
      : {
          state: 'cases',
          cases: visible,
          page: { limit: 20, nextCursor: own.length > 20 ? visible.at(-1).receipt.id : null },
        },
  }
}
function preflight(accountId) {
  const empty = { items: [], total: 0, nextCursor: null }
  return {
    executionState: execution,
    preflight: {
      source: 'auth-adult-removal-preflight-v1',
      request: {
        purpose: 'adult_removal_preflight',
        actor: { userId: operatorId, sessionId: B },
        target: target(accountId),
        limit: 100,
        cursors: {
          profiles: null,
          guardianships: null,
          financialFamilies: null,
          memberships: null,
          adultInstitutionLinks: null,
        },
      },
      facts: {
        operator: { userId: operatorId, role: 'superadmin', userVersion: 0 },
        account: {
          accountId,
          role: 'customer',
          status: 'active',
          version: 0,
          createdAt: '2026-11-01T12:00:00.000000Z',
        },
        legacyDeletion: { prepared: false, completed: false },
        profiles: empty,
        guardianships: empty,
        financialFamilies: empty,
        memberships: empty,
        adultInstitutionLinks: empty,
      },
      checkedAt: at,
      validUntil: '2026-12-01T12:00:02.000Z',
      snapshotHash: sha,
    },
  }
}
const lost = (send) =>
  send(
    {
      error: {
        code: 'ADULT_REMOVAL_UNAVAILABLE',
        message: 'Resposta perdida depois do registro simulado.',
      },
    },
    503,
  )
function reset() {
  cases.clear()
  operations.clear()
  writes.length = 0
  queries.length = 0
  loseCapture = false
  loseConfirm = false
  loseCancel = false
  expireOnConfirm = false
  wrongOperator = false
  failRead = false
  finalized = false
  heldRead = null
  execution = 'enabled'
}

await runConsoleBrowser({
  entry: 'tests/fixtures/adult-removal-browser.tsx',
  artifactName: 'remocao-adulta',
  async handle({ url, method, body, send }) {
    const accountId = url.pathname.split('/')[4]
    if (![A, B].includes(accountId)) return send({ error: { message: 'Conta fora da prova' } }, 404)
    if (method === 'GET') {
      queries.push({ accountId, query: url.search })
      if (url.searchParams.has('recovery')) {
        if (failRead) return lost(send)
        const view = inventory(accountId, url.searchParams.get('cursor'))
        if (heldRead === accountId) {
          heldRead = null
          release = () => send(view)
          held.resolve()
          return
        }
        return send(view)
      }
      if (url.searchParams.has('caseId'))
        return send(cases.get(url.searchParams.get('caseId')).receipt)
      const operation = operations.get(accountId)
      assert.equal(operation?.operationId, url.searchParams.get('operationId'))
      return send({
        operation,
        finalization: finalized
          ? {
              operationId: operation.operationId,
              target: operation.target,
              purposeHash: operation.purposeHash,
              detachmentReceiptHash: sha,
              peers: ['members', 'hub'].map((namespace) => ({
                namespace,
                policy: `${namespace}-adult-namespace-v2`,
                receiptHash: sha,
              })),
              deleted: { users: 1 },
              finalizedAt: at,
              state: 'finalized',
              recordHash: sha,
            }
          : null,
        executionState: execution,
      })
    }
    if (body.action === 'preflight') return send(preflight(accountId))
    writes.push({ accountId, body })
    if (body.action === 'capture') {
      if (!cases.has(body.caseId))
        cases.set(body.caseId, { ...makeCase(body.caseId, accountId), reason: body.reason })
      if (loseCapture) {
        loseCapture = false
        return lost(send)
      }
      return send(cases.get(body.caseId).receipt)
    }
    const item = cases.get(body.caseId)
    assert.equal(item.receipt.target.accountId, accountId)
    if (body.action === 'cancel') {
      item.receipt = { ...item.receipt, state: 'cancelled', cancelledAt: at }
      if (loseCancel) {
        loseCancel = false
        return lost(send)
      }
      return send(item.receipt)
    }
    if (expireOnConfirm) {
      expireOnConfirm = false
      item.receipt = { ...item.receipt, snapshotState: 'expired' }
      item.reason = null
      item.canConfirm = false
      return send(
        { error: { code: 'ADULT_REMOVAL_CASE_CONFLICT', message: 'A análise expirou.' } },
        409,
      )
    }
    if (!operations.has(accountId))
      operations.set(accountId, {
        operationId: body.operationId,
        caseId: body.caseId,
        target: target(accountId),
        state: 'confirmed',
        purposeHash: sha,
        confirmedAt: at,
        counts,
      })
    if (loseConfirm) {
      loseConfirm = false
      return lost(send)
    }
    return send(operations.get(accountId))
  },
  async verify({ page, origin, artifacts }) {
    const open = (name = 'A') =>
      page.getByRole('button', { name: `Abrir Conta ${name} da prova`, exact: true }).click()
    const close = () => page.getByRole('button', { name: 'Fechar', exact: true }).click()
    const dialog = page.getByRole('dialog')
    const recorded = () => dialog.getByText('Análise registrada em', { exact: false }).waitFor()
    const fresh = async () => {
      await page.goto(origin)
      await open()
    }

    await open()
    await dialog.getByLabel('Motivo da remoção', { exact: false }).fill(reason)
    await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).click()
    await dialog.getByRole('alert').waitFor()
    await dialog.getByRole('button', { name: 'Repetir o mesmo pedido', exact: true }).click()
    await recorded()
    assert.deepEqual(writes[0].body, writes[1].body, 'Retry precisa preservar corpo e nonce')
    await close()
    await open()
    await recorded()
    assert.equal(writes.length, 2, 'Reabertura não pode capturar outro caso')
    assert.equal(
      await dialog.getByLabel('Motivo da remoção', { exact: false }).inputValue(),
      reason,
    )
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      await page.screenshot({
        path: join(artifacts, `analise-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
    }
    await dialog.getByRole('button', { name: 'Confirmar e bloquear a conta', exact: true }).click()
    await dialog.getByRole('alert').waitFor()
    await fresh()
    await dialog.getByText('Pedido confirmado. A conta está bloqueada.', { exact: false }).waitFor()
    assert.equal(writes.filter((write) => write.body.action === 'confirm').length, 1)
    await dialog.getByText('A execução automática está habilitada', { exact: false }).waitFor()
    assert.deepEqual(
      await page.evaluate(() => ({
        local: Object.keys(localStorage),
        session: Object.keys(sessionStorage),
      })),
      { local: [], session: [] },
    )
    await page.screenshot({
      path: join(artifacts, 'confirmacao-recuperada.png'),
      fullPage: true,
      animations: 'disabled',
    })

    // Execução desligada: a análise abre, mas a confirmação fica desabilitada e nada é enviado.
    reset()
    execution = 'paused'
    const waiting = makeCase()
    cases.set(waiting.receipt.id, waiting)
    await fresh()
    await recorded()
    await dialog
      .getByRole('alert')
      .filter({ hasText: 'A remoção de contas está desligada' })
      .waitFor()
    await dialog
      .getByLabel('Motivo da remoção', { exact: false })
      .fill('Pedido conferido com a família, aguardando a remoção ser ligada.')
    assert.equal(
      await dialog
        .getByRole('button', { name: 'Confirmar e bloquear a conta', exact: true })
        .isDisabled(),
      true,
    )
    assert.equal(writes.filter((write) => write.body.action === 'confirm').length, 0)

    // Conflict is a known rollback: an expired case remains available for explicit cancellation.
    reset()
    const expiring = makeCase()
    cases.set(expiring.receipt.id, expiring)
    expireOnConfirm = true
    loseCancel = true
    await fresh()
    await recorded()
    await dialog.getByRole('button', { name: 'Confirmar e bloquear a conta', exact: true }).click()
    await dialog.getByRole('alert').filter({ hasText: 'Esta análise expirou' }).waitFor()
    assert.equal(
      await dialog
        .getByRole('button', { name: 'Confirmar e bloquear a conta', exact: true })
        .isDisabled(),
      true,
    )
    await dialog
      .getByLabel('Motivo da remoção', { exact: false })
      .fill('Cancelar análise expirada para registrar uma nova revisão.')
    await dialog.getByRole('button', { name: 'Cancelar esta análise', exact: true }).click()
    await dialog.getByRole('alert').waitFor()
    await dialog.getByRole('button', { name: 'Consultar pedido existente', exact: true }).click()
    await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).waitFor()
    await dialog.getByLabel('Motivo da remoção', { exact: false }).fill(reason)
    await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).click()
    await recorded()
    const newCapture = writes.find((write) => write.body.action === 'capture')
    assert.notEqual(
      newCapture.body.caseId,
      expiring.receipt.id,
      'Novo caso não reutiliza ID cancelado',
    )
    assert.equal(writes.filter((write) => write.body.action === 'cancel').length, 1)

    // Pagination is complete and selection is explicit.
    reset()
    for (let i = 1; i <= 21; i++) {
      const id = `40000000-0000-4000-8000-${String(i).padStart(12, '0')}`
      cases.set(id, makeCase(id))
    }
    await fresh()
    const choices = dialog.getByRole('button', { name: /^Revisar análise / })
    await choices.last().waitFor()
    assert.equal(await choices.count(), 21)
    assert.equal(queries.filter((query) => query.query.includes('cursor=')).length, 1)
    assert.equal(writes.length, 0)
    await choices.last().click()
    await recorded()

    // A held response from A is aborted on close and cannot replace B.
    reset()
    const old = makeCase()
    cases.set(old.receipt.id, old)
    held = Promise.withResolvers()
    heldRead = A
    await fresh()
    await held.promise
    await close()
    await open('B')
    await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).waitFor()
    release()
    // Wait for a new B read after releasing A, without arbitrary sleep.
    await dialog.getByRole('button', { name: 'Conferir novamente', exact: true }).click()
    await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).waitFor()
    assert.equal(await dialog.getByText('Conta B da prova', { exact: false }).count(), 1)
    assert.equal(await dialog.getByText('Análise registrada em', { exact: false }).count(), 0)
    assert.equal(writes.length, 0)

    reset()
    wrongOperator = true
    await fresh()
    await dialog.getByRole('alert').filter({ hasText: 'sessão mudou' }).waitFor()
    assert.equal(
      await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).count(),
      0,
    )
    reset()
    failRead = true
    await fresh()
    await dialog.getByRole('alert').waitFor()
    assert.equal(
      await dialog.getByRole('button', { name: 'Registrar a análise', exact: true }).count(),
      0,
    )
    assert.equal(writes.length, 0)
    // Actual recovery page remains reachable after the login disappears from the users list.
    reset()
    const durable = makeCase()
    cases.set(durable.receipt.id, durable)
    loseConfirm = true
    await page.goto(`${origin}/admin/usuarios/remocao/${A}`)
    await recorded()
    await dialog.getByRole('button', { name: 'Confirmar e bloquear a conta', exact: true }).click()
    await dialog.getByRole('alert').waitFor()
    finalized = true
    await page.reload()
    await dialog.getByText('Remoção concluída em', { exact: false }).waitFor()
    await close()
    await page.getByRole('button', { name: 'Consultar pedido existente', exact: true }).click()
    await dialog.getByText('Remoção concluída em', { exact: false }).waitFor()
    assert.equal(writes.filter((write) => write.body.action === 'confirm').length, 1)
    assert.equal(writes.filter((write) => write.body.action === 'capture').length, 0)
    assert.equal(new URL(page.url()).pathname, `/admin/usuarios/remocao/${A}`)
    console.log(
      'Remoção Admin: ACK perdido, reabertura, cancelamento, 21 casos, isolamento de alvo/sessão e identidade responsiva verificados com transporte simulado.',
    )
  },
})
