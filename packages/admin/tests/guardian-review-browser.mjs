import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runConsoleBrowser } from './fixtures/run-console-browser.mjs'

// HTTP controlado, componentes/fontes/CSS reais. Autoridade e efeitos são provados no PostgreSQL.
const sid = '33333333-aaaa-4333-8333-333333333333',
  nominalId = randomUUID(),
  endId = randomUUID(),
  preparationProfileId = randomUUID(),
  preparationPersonId = randomUUID(),
  rows = new Map(),
  decisions = [],
  proofCalls = [],
  preparations = [],
  reviewedAt = '2026-12-11T12:10:00.000Z'
let recent = false,
  firstQueue = true,
  lostNominal = true,
  staleEnding = true,
  lostDecline = true,
  lostPreparation = true
function receipt(caseId, changes = {}) {
  return {
    caseId,
    profileId: randomUUID(),
    profileLabel: 'Lia',
    targetUserId: randomUUID(),
    reason: 'recovery',
    operation: 'recognize_guardianship',
    state: 'pending_review',
    permissions: ['read_progress', 'organize_activities'],
    version: 1,
    createdAt: '2026-12-11T12:00:00.000Z',
    expiresAt: '2026-12-18T12:00:00.000Z',
    reviewedAt: null,
    completedAt: null,
    resultGuardianVersion: null,
    ...changes,
  }
}
rows.set(nominalId, receipt(nominalId))
rows.set(
  endId,
  receipt(endId, {
    profileLabel: 'Nina',
    reason: 'dispute',
    operation: 'end_guardianship',
    permissions: [],
  }),
)
const error = (send, code, status, message) => send({ error: { code, message } }, status)
await runConsoleBrowser({
  entry: 'tests/fixtures/guardian-review-browser.tsx',
  artifactName: 'responsaveis-admin',
  handle: async ({ url, method, body, headers, send }) => {
    assert.equal(headers['x-sz-session'], sid, 'Toda chamada sensível preserva o SID do documento.')
    if (method === 'GET' && url.pathname === '/api/guardian-review-cases/lookup') {
      const kind = url.searchParams.get('kind')
      assert(['profile', 'person'].includes(kind))
      return send({
        kind,
        q: url.searchParams.get('q'),
        items: [
          {
            id: kind === 'profile' ? preparationProfileId : preparationPersonId,
            label: kind === 'profile' ? 'Lia da preparação' : 'Conta destinatária',
            hint: kind === 'profile' ? 'Nascimento: 01/01/2015' : 'destinataria@example.test',
          },
        ],
        nextCursor: null,
      })
    }
    if (method === 'GET' && url.pathname === '/api/guardian-review-cases/preview') {
      assert.equal(url.searchParams.get('profileId'), preparationProfileId)
      assert.equal(url.searchParams.get('targetUserId'), preparationPersonId)
      return send({
        profileId: preparationProfileId,
        targetUserId: preparationPersonId,
        profileLabel: 'Lia da preparação',
        targetLabel: 'Conta destinatária',
        birthDate: '2015-01-01',
        parentalStage: 'minor',
        expectedGuardianVersion: null,
        targetActive: true,
        currentGuardian: false,
        hasConfirmedAuthority: false,
        permissions: [],
      })
    }
    if (method === 'POST' && url.pathname === '/api/guardian-review-cases') {
      assert.deepEqual(Object.keys(body).sort(), [
        'expectedGuardianVersion',
        'operation',
        'permissions',
        'profileId',
        'reason',
        'requestId',
        'targetUserId',
      ])
      assert.equal(body.profileId, preparationProfileId)
      assert.equal(body.targetUserId, preparationPersonId)
      assert.equal(body.expectedGuardianVersion, null)
      assert.equal(body.operation, 'recognize_guardianship')
      assert.deepEqual(body.permissions, ['read_progress'])
      if (preparations.length) assert.deepEqual(body, preparations[0])
      preparations.push(body)
      if (!rows.has(body.requestId))
        rows.set(
          body.requestId,
          receipt(body.requestId, {
            profileId: preparationProfileId,
            targetUserId: preparationPersonId,
            profileLabel: 'Lia da preparação',
            permissions: ['read_progress'],
          }),
        )
      if (lostPreparation) {
        lostPreparation = false
        return error(
          send,
          'FAMILY_AUTHORITY_UNAVAILABLE',
          503,
          'Resposta da preparação indisponível.',
        )
      }
      return send(rows.get(body.requestId), 201)
    }
    if (method === 'GET' && url.pathname === '/api/guardian-review-cases') {
      if (firstQueue) {
        firstQueue = false
        return error(
          send,
          'FAMILY_AUTHORITY_UNAVAILABLE',
          503,
          'Fila temporariamente indisponível.',
        )
      }
      return send({
        cases: [...rows.values()]
          .filter((row) => row.state === 'pending_review')
          .map((row) => ({ receipt: row, canAccept: false })),
        nextCursor: null,
      })
    }
    if (url.pathname === '/api/session/step-up/request') return send({ ok: true, sent: false })
    if (url.pathname === '/api/session/step-up') {
      proofCalls.push(body)
      if (body.password !== 'prova-controlada')
        return error(send, 'INVALID_CREDENTIALS', 401, 'A senha não confere.')
      recent = true
      return send({ ok: true })
    }
    const match = /^\/api\/guardian-review-cases\/([^/]+)(\/decision)?$/.exec(url.pathname)
    assert(match, 'Rota conhecida na prova')
    const row = rows.get(match[1])
    assert(row)
    if (method === 'GET') {
      if (!recent)
        return error(
          send,
          'PARENT_REAUTH_REQUIRED',
          403,
          'Confirme sua identidade antes de conferir os fatos.',
        )
      return send({
        receipt: row,
        inspectionHash: (row.version === 1 ? 'a' : 'b').repeat(64),
        profile: {
          name: row.profileLabel,
          birthDate: '2015-01-01',
          ageVersion: 1,
          custodyKind: 'family_account',
        },
        target: {
          name:
            row.caseId === nominalId
              ? 'Pessoa destinatária'
              : row.targetUserId === preparationPersonId
                ? 'Conta destinatária'
                : 'Pessoa em disputa',
          active: true,
          guardianVersion: row.caseId === nominalId ? null : 1,
          authorityRef: null,
          permissions: [],
        },
        currentGuardians: [],
        canDecide: row.state === 'pending_review',
      })
    }
    assert.equal(method, 'POST')
    assert(match[2])
    assert.deepEqual(Object.keys(body).sort(), [
      'decision',
      'expectedVersion',
      'inspectionHash',
      'requestId',
      'reviewConfirmed',
    ])
    assert.equal(body.reviewConfirmed, true)
    decisions.push({ id: row.caseId, body })
    if (row.caseId === endId && staleEnding) {
      staleEnding = false
      row.version = 2
      return error(
        send,
        'GUARDIAN_VERSION_CONFLICT',
        409,
        'Os fatos mudaram. Confira a inspeção atual antes de decidir.',
      )
    }
    if (row.state !== 'pending_review') {
      const prior = decisions.filter((item) => item.id === row.caseId).at(-2)
      assert(prior)
      assert.deepEqual(body, prior.body, 'A tentativa com resposta perdida repete corpo e nonce.')
      return send(row)
    }
    assert.equal(body.expectedVersion, row.version)
    assert.equal(body.inspectionHash, (row.version === 1 ? 'a' : 'b').repeat(64))
    if (row.caseId === nominalId) {
      assert.equal(body.decision, 'approve')
      Object.assign(row, { state: 'awaiting_acceptance', version: 2, reviewedAt })
      if (lostNominal) {
        lostNominal = false
        return error(
          send,
          'FAMILY_AUTHORITY_UNAVAILABLE',
          503,
          'Resposta da gravação indisponível.',
        )
      }
    } else {
      assert.equal(body.decision, 'decline')
      Object.assign(row, { state: 'declined', version: 3, reviewedAt, completedAt: reviewedAt })
      if (lostDecline) {
        lostDecline = false
        return error(
          send,
          'FAMILY_AUTHORITY_UNAVAILABLE',
          503,
          'Resposta da gravação indisponível.',
        )
      }
    }
    return send(row)
  },
  verify: async ({ page, artifacts }) => {
    await page
      .getByRole('alert')
      .filter({ hasText: 'Fila temporariamente indisponível.' })
      .waitFor()
    await page.getByRole('button', { name: 'Atualizar fila', exact: true }).click()
    await page.getByRole('button', { name: 'Conferir caso', exact: true }).first().click()
    await page.getByRole('heading', { name: 'Confirme a sua identidade', exact: true }).waitFor()
    assert.equal(decisions.length, 0)
    await page.getByRole('button', { name: 'Fechar', exact: true }).click()
    assert.equal(
      await page.getByRole('heading', { name: 'Confirme a sua identidade', exact: true }).count(),
      0,
    )
    await page.getByRole('button', { name: 'Rever fatos atuais', exact: true }).click()
    await page.getByRole('heading', { name: 'Confirme a sua identidade', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Pedir um código por e-mail', exact: true }).click()
    await page
      .getByRole('status')
      .filter({ hasText: 'O envio do código não foi confirmado.' })
      .waitFor()
    await page.getByLabel('Senha da sua conta', { exact: true }).fill('prova-recusada')
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await page
      .getByRole('status')
      .filter({ hasText: 'A senha não confere. Confira e tente de novo.' })
      .waitFor()
    assert.equal(proofCalls.length, 1, 'A prova recusada não é repetida automaticamente.')
    await page.getByLabel('Senha da sua conta', { exact: true }).fill('prova-controlada')
    await page.getByRole('button', { name: 'Confirmar', exact: true }).click()
    await page.getByText('Pessoa destinatária', { exact: true }).waitFor()
    assert.equal(decisions.length, 0, 'Confirmar identidade não decide o caso.')
    const submit = page.getByRole('button', { name: 'Registrar decisão', exact: true }),
      attestation = page.getByLabel(
        'Conferi a identidade, os documentos e a responsabilidade desta pessoa por este perfil.',
        { exact: true },
      )
    assert.equal(await submit.isDisabled(), true)
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({ path: join(artifacts, `revisao-${width}.png`), fullPage: true })
    }
    await page.getByRole('radio', { name: 'Aprovar a alteração', exact: true }).check()
    assert.equal(await submit.isDisabled(), true)
    await attestation.check()
    await submit.click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Resposta da gravação indisponível.' })
      .waitFor()
    await page.getByRole('button', { name: 'Repetir a mesma decisão', exact: true }).click()
    await page
      .getByRole('status')
      .filter({ hasText: 'O destinatário precisa aceitar pela própria conta' })
      .waitFor()
    assert.equal(rows.get(nominalId).state, 'awaiting_acceptance')
    assert.equal(
      rows.get(nominalId).resultGuardianVersion,
      null,
      'A aprovação não concede gestão antes do aceite.',
    )
    await page.getByRole('button', { name: 'Conferir caso', exact: true }).click()
    await page.getByText('Pessoa em disputa', { exact: true }).waitFor()
    await page.getByRole('radio', { name: 'Não aprovar a alteração', exact: true }).check()
    await attestation.check()
    await submit.click()
    await page.getByRole('status').filter({ hasText: 'Os fatos mudaram.' }).waitFor()
    assert.equal(
      await submit.count(),
      0,
      'Os fatos antigos não podem receber outra decisão após o conflito.',
    )
    await page.getByRole('button', { name: 'Rever fatos atuais', exact: true }).click()
    await page.getByText('Pessoa em disputa', { exact: true }).waitFor()
    await page.getByRole('radio', { name: 'Não aprovar a alteração', exact: true }).check()
    await attestation.check()
    await submit.click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Resposta da gravação indisponível.' })
      .waitFor()
    await page.getByRole('button', { name: 'Repetir a mesma decisão', exact: true }).click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Análise concluída sem aprovar a alteração.' })
      .waitFor()
    assert.equal(decisions.filter((item) => item.id === nominalId).length, 2)
    assert.equal(decisions.filter((item) => item.id === endId).length, 3)
    const profileSearch = page.getByRole('search', { name: 'Perfil a analisar', exact: true }),
      personSearch = page.getByRole('search', {
        name: 'Pessoa cujo vínculo será analisado',
        exact: true,
      })
    await profileSearch.getByRole('textbox').fill('Lia')
    await profileSearch.getByRole('button', { name: 'Buscar', exact: true }).click()
    await page
      .getByRole('list', { name: 'Resultados: Perfil a analisar', exact: true })
      .getByRole('button')
      .click()
    await personSearch.getByRole('textbox').fill('Pessoa')
    await personSearch.getByRole('button', { name: 'Buscar', exact: true }).click()
    await page
      .getByRole('list', { name: 'Resultados: Pessoa cujo vínculo será analisado', exact: true })
      .getByRole('button')
      .click()
    await page
      .getByLabel('Alteração a analisar', { exact: true })
      .selectOption('recognize_guardianship')
    const prepareButton = page.getByRole('button', {
      name: 'Preparar caso para análise',
      exact: true,
    })
    assert.equal(await prepareButton.isDisabled(), true)
    await page.getByRole('checkbox', { name: 'Acompanhar o progresso', exact: true }).check()
    await page
      .getByRole('checkbox', {
        name: 'Conferi que selecionei a pessoa e o perfil corretos.',
        exact: true,
      })
      .check()
    await prepareButton.click()
    await page
      .getByRole('status')
      .filter({ hasText: 'Resposta da preparação indisponível.' })
      .waitFor()
    assert.equal(await profileSearch.getByRole('textbox').isDisabled(), true)
    assert.equal(await personSearch.getByRole('textbox').isDisabled(), true)
    await page.getByRole('button', { name: 'Repetir o mesmo pedido', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Caso preparado para análise.' }).waitFor()
    assert.equal(preparations.length, 2)
    assert.equal(rows.get(preparations[0].requestId).state, 'pending_review')
    assert.equal(decisions.length, 5, 'Preparar não decide nem concede acesso.')
    await page.getByRole('button', { name: 'Registrar decisão', exact: true }).waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, 'preparacao-320.png'), fullPage: true })
    console.log(
      'OK: Admin em cinco larguras, SID documental, identidade recente sem repetir prova, conferência explícita, conflito e resposta perdida com mesmo nonce; fontes HTTP controladas, sem mensagens ou casos reais.',
    )
  },
})
