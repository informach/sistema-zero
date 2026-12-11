import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runConsoleBrowser } from './fixtures/run-console-browser.mjs'

// Componentes, fontes e CSS reais; respostas controladas não qualificam Auth/Payments/SQL.
const sid = '33333333-aaaa-4333-8333-333333333333',
  operationId = randomUUID(),
  familyId = randomUUID(),
  target = { orderId: randomUUID(), chargeId: randomUUID(), subscriptionId: randomUUID() },
  inspectCalls = [],
  retryCalls = []
let firstQueue = true,
  recent = false,
  loseReply = true,
  staff = false,
  hold = false
const held = Promise.withResolvers(),
  release = Promise.withResolvers()
const item = {
  operationId,
  familyId,
  target,
  state: 'needs_review',
  requestedAt: new Date(Date.now() - 3600000).toISOString(),
  attempts: 2,
  nextAttemptAt: null,
  workerActive: false,
  issue: 'cancellation_unavailable',
}
await runConsoleBrowser({
  entry: 'tests/fixtures/family-renewal-review-browser.tsx',
  artifactName: 'renovacao-operacional-f47',
  async handle({ url, method, body, headers, send }) {
    assert.equal(method, 'POST')
    assert.equal(headers['x-sz-session'], sid)
    if (url.pathname === '/api/payments/mensalidade-familia/renovacoes') {
      if (firstQueue) {
        firstQueue = false
        return send(
          { error: { code: 'UNAVAILABLE', message: 'Fonte indisponível na prova.' } },
          503,
        )
      }
      if (hold) {
        held.resolve()
        await release.promise
      }
      return send({ items: [item], nextCursor: null })
    }
    if (url.pathname === '/api/payments/mensalidade-familia/renovacoes/conferir') {
      inspectCalls.push(body)
      assert.equal(body.operationId, operationId)
      if (!recent)
        return send(
          { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Confirme sua identidade.' } },
          403,
        )
      return send({
        inspectionId: body.requestId,
        inspectionHash: 'a'.repeat(64),
        snapshot: item,
        contract: 'matched',
        checkedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 600000).toISOString(),
        canRetry: !staff,
      })
    }
    if (url.pathname === '/api/session/step-up') {
      assert.equal(body.password, 'senha-somente-da-fixture')
      recent = true
      return send({ ok: true })
    }
    assert.equal(url.pathname, '/api/payments/mensalidade-familia/renovacoes/retomar')
    retryCalls.push(body)
    assert.equal(body.confirmed, true)
    assert.equal(body.operationId, operationId)
    assert.equal(body.inspectionId, inspectCalls.at(-1).requestId)
    if (loseReply) {
      loseReply = false
      return send({ error: { code: 'UNAVAILABLE', message: 'Resposta perdida na prova.' } }, 503)
    }
    return send({
      operationId,
      inspectionId: body.inspectionId,
      requestId: body.requestId,
      state: 'accepted',
      acceptedAt: new Date().toISOString(),
    })
  },
  async verify({ page, origin, artifacts }) {
    await page.getByText('Fonte indisponível na prova.').waitFor()
    assert.equal(await page.getByText('Nenhum pedido precisa de conferência.').count(), 0)
    await page.getByRole('button', { name: 'Atualizar pedidos', exact: true }).click()
    await page.getByRole('button', { name: /^Conferir pedido de / }).click()
    await page.getByRole('button', { name: 'Ler conferência atual', exact: true }).click()
    await page.getByLabel('Senha da sua conta', { exact: true }).fill('senha-somente-da-fixture')
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await page.getByText('Identidade confirmada.', { exact: false }).waitFor()
    assert.equal(inspectCalls.length, 1, 'Reautenticação não repete a inspeção nem a decisão.')
    assert.equal(retryCalls.length, 0)
    await page.getByRole('button', { name: 'Ler conferência atual', exact: true }).click()
    await page.getByText('O contrato corresponde ao pedido original.', { exact: true }).waitFor()
    assert.deepEqual(
      inspectCalls[0],
      inspectCalls[1],
      'A inspeção recusada repete seu mesmo nonce.',
    )
    const confirm = page.getByRole('button', {
      name: 'Confirmar retomada do pedido original',
      exact: true,
    })
    assert.equal(await confirm.isDisabled(), true)
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await confirm.scrollIntoViewIfNeeded()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      const bounds = await confirm.boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
      await page.screenshot({ path: join(artifacts, `inspecao-${width}.png`), fullPage: true })
    }
    await page.getByRole('checkbox').check()
    await confirm.click()
    await page.getByText('Resposta perdida na prova.', { exact: true }).waitFor()
    await confirm.click()
    await page.getByText('Retomada registrada.', { exact: false }).waitFor()
    assert.equal(retryCalls.length, 2)
    assert.deepEqual(
      retryCalls[0],
      retryCalls[1],
      'Resposta perdida conserva a intenção e o nonce.',
    )
    assert.equal(await confirm.count(), 0)
    staff = true
    await page.goto(`${origin}/?role=staff`)
    await page.getByRole('button', { name: /^Conferir pedido de / }).click()
    await page.getByRole('button', { name: 'Ler conferência atual', exact: true }).click()
    await page
      .getByText('A administração pode retomar o processamento após a conferência.', {
        exact: true,
      })
      .waitFor()
    assert.equal(await page.getByRole('checkbox').count(), 0)
    assert.equal(await confirm.count(), 0)
    hold = true
    await page.getByRole('button', { name: 'Atualizar pedidos', exact: true }).click()
    await held.promise
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    release.resolve()
    await page
      .getByText('A sessão mudou. Reabra esta página para continuar a conferência.', {
        exact: true,
      })
      .waitFor()
    assert.equal(await page.getByRole('button', { name: /^Conferir pedido de / }).count(), 0)
    assert.equal(retryCalls.length, 2)
    await page.screenshot({ path: join(artifacts, 'sessao-encerrada-320.png'), fullPage: true })
  },
})
