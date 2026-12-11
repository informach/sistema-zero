import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Componentes, CSS/fontes e HTTP reais; respostas controladas não qualificam Auth/Payments.
const viewerId = '22222222-aaaa-4222-8222-222222222222'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const familyId = '44444444-aaaa-4444-8444-444444444444'
const otherFamilyId = '55555555-aaaa-4555-8555-555555555555'
const target = {
  orderId: '66666666-aaaa-4666-8666-666666666666',
  chargeId: '77777777-aaaa-4777-8777-777777777777',
  subscriptionId: '88888888-aaaa-4888-8888-888888888888',
}
const otherTarget = { ...target, subscriptionId: '99999999-aaaa-4999-8999-999999999999' }
const cursor = {
  createdAt: '2026-12-01T12:00:00.000Z',
  orderId: target.orderId,
  chargeId: target.chargeId,
}
const commands = []
let failDirectory = true,
  needsReauth = true,
  loseReply = true,
  holdRead = false,
  releaseRead = null,
  requested = false
let ownedScenario = false,
  ownedReads = 0
let observedRead
const readHeld = new Promise((resolve) => {
  observedRead = resolve
})
const family = (id, name) => ({
  familyId: id,
  createdAt: '2026-12-01T12:00:00.000Z',
  adults: [
    { nickname: 'Você', isViewer: true },
    { nickname: name, isViewer: false },
  ],
})

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/family-renewal-browser.tsx',
    artifacts: 'renovacao-familiar-f47',
    sessionId,
    async api(request, url, send) {
      assert.equal(request.method, 'POST')
      assert.equal(request.headers['x-sz-session'], sessionId)
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = JSON.parse(raw)
      if (url.pathname === '/api/familia/confirmar') {
        assert.equal(body.password, 'senha-apenas-da-fixture')
        needsReauth = false
        // Contrato real do Auth, sem guardar nem expor uma credencial real.
        return send({ ok: true })
      }
      assert.equal(request.headers['x-sz-viewer'], viewerId)
      if (url.pathname.endsWith('/familias')) {
        if (failDirectory) return send({ error: { code: 'UNAVAILABLE' } }, 503)
        if (ownedScenario) return send({ families: [], nextCursor: null })
        return body.cursor
          ? send({ families: [family(otherFamilyId, 'Bia')], nextCursor: null })
          : send({ families: [family(familyId, 'Ana')], nextCursor: familyId })
      }
      if (url.pathname.endsWith('/contratados')) {
        ownedReads++
        assert.deepEqual(body, {})
        return send({
          items: [
            {
              familyId,
              target,
              label: 'Compra própria anterior',
              paidUntil: null,
              status: 'canceled',
              pauseAvailable: false,
            },
            {
              familyId: otherFamilyId,
              target: otherTarget,
              label: 'Outra compra própria',
              paidUntil: null,
              status: 'renewing',
              pauseAvailable: false,
            },
          ],
          nextCursor: null,
        })
      }
      if (url.pathname.endsWith('/contratos')) {
        const answer = () =>
          send({
            familyId: body.familyId,
            items: [
              {
                target:
                  body.familyId === familyId ? (body.cursor ? otherTarget : target) : otherTarget,
                label:
                  body.familyId === familyId
                    ? body.cursor
                      ? 'Contrato que precisa de conferência'
                      : 'Pacote Família mensal'
                    : 'Pacote da família com Bia',
                paidUntil: '2027-01-01T12:00:00.000Z',
                pauseAvailable: !body.cursor,
                status: body.cursor
                  ? 'needs_review'
                  : requested && body.familyId === familyId
                    ? 'cancellation_pending'
                    : 'renewing',
              },
            ],
            nextCursor: body.familyId === familyId && !body.cursor ? cursor : null,
          })
        if (holdRead && body.familyId === familyId)
          return await new Promise((done) => {
            releaseRead = () => {
              answer()
              done()
            }
            observedRead()
          })
        return answer()
      }
      assert.equal(url.pathname, '/api/familia/conta/renovacao/cancelar')
      assert.deepEqual(Object.keys(body).sort(), [
        'confirmed',
        'familyId',
        'operationId',
        ...(!ownedScenario ? ['reminderDays'] : []),
        'target',
      ])
      assert.equal(body.reminderDays, ownedScenario ? undefined : 30)
      assert.equal(body.confirmed, true)
      assert.equal(body.familyId, ownedScenario ? otherFamilyId : familyId)
      assert.deepEqual(body.target, ownedScenario ? otherTarget : target)
      commands.push(body)
      if (needsReauth) return send({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, 403)
      requested = true
      if (loseReply) {
        loseReply = false
        return send({ error: { code: 'UNAVAILABLE' } }, 503)
      }
      return send({
        operationId: body.operationId,
        familyId: body.familyId,
        target: body.target,
        state: 'requested',
        requestedAt: '2026-12-11T12:00:00.000Z',
        completedAt: null,
        reminderDays: body.reminderDays,
      })
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(origin)
    await page.getByRole('alert').waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Interromper renovação', exact: true }).count(),
      0,
    )
    failDirectory = false
    await page.getByRole('button', { name: 'Conferir famílias de novo' }).click()
    await page.getByLabel('Família', { exact: true }).selectOption(familyId)
    const open = page.getByRole('button', { name: 'Interromper renovação', exact: true })
    await open.waitFor()
    await page.getByRole('button', { name: 'Ver mais contratos' }).click()
    await page.getByText('Contrato que precisa de conferência', { exact: true }).waitFor()
    assert.equal(await open.count(), 1)
    await page.getByLabel('Ao interromper a renovação', { exact: true }).selectOption('30')
    await open.click()
    const dialog = page.getByRole('dialog', { name: 'Interromper a renovação?' })
    const confirm = dialog.getByRole('button', { name: 'Confirmar interrupção', exact: true })
    assert.equal(await confirm.isDisabled(), true)
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      const bounds = await dialog.boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
      await page.screenshot({
        path: join(artifacts, `confirmacao-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
    }
    await dialog.getByRole('checkbox').check()
    await confirm.click()
    await dialog.getByText('Confirme que é você para continuar.', { exact: true }).waitFor()
    assert.equal(commands.length, 1)
    await dialog.getByLabel('Sua senha', { exact: true }).fill('senha-apenas-da-fixture')
    await dialog.getByRole('button', { name: 'Confirmar e continuar', exact: true }).click()
    await dialog.getByRole('checkbox').waitFor()
    assert.equal(await confirm.isDisabled(), true)
    assert.equal(commands.length, 1)
    await dialog.getByRole('checkbox').check()
    await confirm.click()
    await dialog.getByRole('alert').waitFor()
    assert.equal(commands.length, 2)
    assert.equal(await page.getByText('Renovação interrompida', { exact: true }).count(), 0)
    await dialog.getByRole('button', { name: 'Voltar', exact: true }).click()
    await open.click()
    await dialog.getByRole('checkbox').check()
    await confirm.click()
    await dialog.waitFor({ state: 'hidden' })
    await page.getByText('Interrupção em confirmação', { exact: true }).waitFor()
    assert.equal(commands.length, 3)
    assert.deepEqual(commands[1], commands[0])
    assert.deepEqual(commands[2], commands[0])
    await page.getByRole('button', { name: 'Ver mais famílias' }).click()
    holdRead = true
    await page.getByRole('button', { name: 'Atualizar contratos' }).click()
    let barrierTimeout
    try {
      await Promise.race([
        readHeld,
        new Promise((_, reject) => {
          barrierTimeout = setTimeout(
            () => reject(new Error('Leitura não chegou à barreira HTTP')),
            10_000,
          )
        }),
      ])
    } finally {
      clearTimeout(barrierTimeout)
    }
    await page.getByLabel('Família', { exact: true }).selectOption(otherFamilyId)
    await page.getByText('Pacote da família com Bia', { exact: true }).waitFor()
    assert.equal(typeof releaseRead, 'function')
    releaseRead()
    await page.getByRole('button', { name: 'Atualizar contratos' }).click()
    await page.getByText('Pacote da família com Bia', { exact: true }).waitFor()
    assert.equal(await page.getByText('Pacote Família mensal', { exact: true }).count(), 0)
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByText('Pacote da família com Bia', { exact: true }).count(), 0)
    assert.equal(await open.count(), 0)
    assert.equal(ownedReads, 0)
    ownedScenario = true
    holdRead = false
    await page.goto(origin)
    await page
      .getByText('Você não administra a cobrança de nenhuma família.', { exact: false })
      .waitFor()
    assert.equal(ownedReads, 0)
    await page.getByRole('button', { name: 'Contratos que comprei', exact: true }).click()
    await page.getByText('Outra compra própria', { exact: true }).waitFor()
    await page.getByText('Compra própria anterior', { exact: true }).waitFor()
    assert.equal(ownedReads, 1)
    assert.equal(await page.getByLabel('Família', { exact: true }).count(), 0)
    assert.equal(await page.getByText('Você e Ana', { exact: false }).count(), 0)
    assert.equal(await open.count(), 1)
    await open.click()
    await dialog
      .getByText(
        'Se houver período já pago, ele será preservado. Este pedido interrompe as próximas renovações e não solicita estorno.',
        { exact: true },
      )
      .waitFor()
    await dialog.getByRole('checkbox').check()
    await confirm.click()
    await dialog.waitFor({ state: 'hidden' })
    await page.getByText('Interrupção em confirmação', { exact: true }).waitFor()
    assert.equal(commands.length, 4)
    await page.screenshot({
      path: join(artifacts, 'comprador-sem-participacao-320.png'),
      fullPage: true,
      animations: 'disabled',
    })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
  },
)
console.log(
  'PASS renovação familiar: seleção/páginas, comprador sem participação, confirmação/SID, step-up sem autoenvio, resposta perdida e tela estreita',
)
