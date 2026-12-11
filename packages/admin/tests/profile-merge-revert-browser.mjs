import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runConsoleBrowser } from './fixtures/run-console-browser.mjs'

// Componentes/fontes/CSS reais. Fontes HTTP controladas não qualificam autoridade ou SQL.
const sid = '33333333-aaaa-4333-8333-333333333333',
  runId = randomUUID(),
  caseId = randomUUID(),
  sourceId = randomUUID(),
  targetId = randomUUID(),
  nonce = randomUUID(),
  prepareCalls = [],
  confirms = []
let recent = false,
  confirmed = false,
  prepared,
  hold = false
const held = Promise.withResolvers(),
  release = Promise.withResolvers()
function view() {
  const now = new Date().toISOString(),
    summary = {
      runId,
      origin: 'taken_provisional',
      state: 'failed',
      source: { profileId: sourceId, name: 'Perfil escolar conferido' },
      target: { profileId: targetId, name: 'Perfil familiar conferido' },
      institutionName: 'Escola sintética da prova',
      inventory: ['members', 'hub', 'institutions'].map((peer) => ({
        peer,
        moves: { projects: 2 },
        kept: { xp_events: 1 },
      })),
      steps: ['auth_fence', 'members', 'hub', 'auth_link', 'institutions'].map((step) => ({
        step,
        state: 'done',
      })),
      createdAt: prepared,
      consentedAt: prepared,
      finishedAt: prepared,
    }
  return {
    policy: 'profile_merge_staff_revert_v1',
    caseId,
    requestId: prepareCalls.at(-1).requestId,
    operator: { userId: '11111111-aaaa-4111-8111-111111111111', sessionId: sid },
    state: confirmed ? 'confirmed' : 'prepared',
    reason: 'recovery',
    note: prepareCalls.at(-1).note,
    reviewed: summary,
    current: { ...summary, state: confirmed ? 'reverting' : 'failed' },
    nonce,
    inspectionHash: 'a'.repeat(64),
    preparedAt: prepared,
    expiresAt: new Date(Date.parse(prepared) + 900000).toISOString(),
    confirmedAt: confirmed ? now : null,
    window: { checkedAt: now, validUntil: new Date(Date.parse(now) + 2000).toISOString() },
  }
}
await runConsoleBrowser({
  entry: 'tests/fixtures/profile-merge-revert-browser.tsx',
  artifactName: 'juncao-reversao-nominal-f17',
  async handle({ url, method, headers, body, send }) {
    assert.equal(method, 'POST')
    assert.equal(headers['x-sz-session'], sid)
    if (url.pathname === '/api/session/step-up') {
      assert.equal(body.password, 'senha-sintetica-da-prova')
      recent = true
      return send({ ok: true })
    }
    if (url.pathname.endsWith('/prepare')) {
      prepareCalls.push(body)
      assert.equal(body.runId, runId)
      if (!recent)
        return send(
          {
            error: {
              code: 'PARENT_REAUTH_REQUIRED',
              message: 'Confirme sua identidade antes de continuar.',
            },
          },
          403,
        )
      prepared = new Date(Date.now() - 100).toISOString()
      return send({ case: view() })
    }
    if (url.pathname.endsWith('/confirm')) {
      confirms.push(body)
      assert.equal(body.caseId, caseId)
      assert.equal(body.nonce, nonce)
      assert.equal(body.acknowledged, true)
      confirmed = true
      return send({ error: { code: 'UNAVAILABLE', message: 'Resposta perdida na prova.' } }, 503)
    }
    assert.ok(url.pathname.endsWith('/read'))
    assert.equal(body.caseId, caseId)
    if (hold) {
      held.resolve()
      await release.promise
    }
    return send({ case: view() })
  },
  async verify({ page, artifacts }) {
    await page.getByLabel('Referência da junção', { exact: true }).fill(runId)
    await page
      .getByLabel('Justificativa da conferência', { exact: true })
      .fill('Recuperação conferida no atendimento sintético.')
    const prepare = page.getByRole('button', { name: 'Conferir os perfis', exact: true })
    await prepare.click()
    await page.getByLabel('Senha da sua conta', { exact: true }).fill('senha-sintetica-da-prova')
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await page.getByText('Identidade confirmada.', { exact: false }).waitFor()
    assert.equal(prepareCalls.length, 1, 'Step-up não repete o comando.')
    await prepare.click()
    await page.getByText('Perfil escolar conferido', { exact: true }).waitFor()
    await page.getByText(runId, { exact: true }).waitFor()
    assert.deepEqual(prepareCalls[0], prepareCalls[1], 'Conservar pedido após step-up.')
    const confirm = page.getByRole('button', { name: 'Confirmar reversão', exact: true })
    assert.equal(await confirm.isDisabled(), true)
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await confirm.scrollIntoViewIfNeeded()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      const bounds = await confirm.boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
      await page.screenshot({ path: join(artifacts, `conferencia-${width}.png`), fullPage: true })
    }
    await page.getByRole('checkbox').check()
    await confirm.click()
    await page.getByText('A confirmação pode ter sido registrada.', { exact: false }).waitFor()
    assert.equal(await confirm.isDisabled(), true)
    assert.equal(confirms.length, 1)
    const read = page.getByRole('button', { name: 'Consultar estado atual', exact: true })
    await read.click()
    await page.getByText('Confirmação registrada.', { exact: false }).waitFor()
    assert.equal(await confirm.count(), 0)
    assert.equal(confirms.length, 1, 'Consulta não repete o efeito.')
    hold = true
    await read.click()
    await held.promise
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    release.resolve()
    await page
      .getByText('A sessão mudou. Reabra esta página para continuar.', { exact: true })
      .waitFor()
    assert.equal(await page.getByText('Perfil escolar conferido', { exact: true }).count(), 0)
    await page.screenshot({ path: join(artifacts, 'sessao-encerrada-320.png'), fullPage: true })
  },
})
