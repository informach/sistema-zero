import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertConsoleBrowserFonts,
  loadConsoleBrowserFonts,
} from './fixtures/console-browser-fonts.mjs'

// Real Console components and CSS. Only HTTP is synthetic; this does not qualify Auth decisions.
const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const admin = createRequire(new URL('../package.json', import.meta.url))
const studio = createRequire(new URL('../../studio/package.json', import.meta.url))
const { chromium } = studio('playwright-core')
const postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
const from = resolve(here, '../src/app/globals.css')
const css = (
  await postcss([admin('@tailwindcss/postcss')({ base: resolve(here, '..') })]).process(
    readFileSync(from, 'utf8'),
    { from },
  )
).css
const temp = mkdtempSync(join(tmpdir(), 'sz-assurance-policies-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/verificacao-de-idade')
mkdirSync(artifacts, { recursive: true })
const fonts = await loadConsoleBrowserFonts()
writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
const operatorId = '22222222-2222-4222-8222-222222222222'
const timestamp = '2026-11-30T12:00:00.000Z'
const documents = new Map(),
  receipts = new Map(),
  requests = [],
  errors = []
let head = null,
  failLoad = true,
  loseDraftReply = true,
  losePublishReply = true,
  loseWithdrawReply = true,
  conflict = true
let casePolicy,
  caseAssessment = null,
  caseCommand = null,
  loseAssessmentReply = true,
  loseAssessmentWithdrawal = true
const caseSubject = { kind: 'profile', profileId: '99999999-9999-4999-8999-999999999999' }
function manualCase() {
  if (!casePolicy) {
    const source = [...documents.values()][0]
    assert(source, 'A política sintética anterior precisa estar preparada.')
    const id = randomUUID()
    casePolicy = {
      ...structuredClone(source),
      id,
      policyVersion: 'teste-manual-v1',
      state: 'published',
      methods: source.methods.map((method) => ({ id: randomUUID(), kind: method.kind })),
      publication: {
        id: randomUUID(),
        requestId: randomUUID(),
        policyId: id,
        bodySha256: source.bodySha256,
        reviewedBy: operatorId,
        reviewedAt: timestamp,
        previousPolicyId: null,
      },
    }
  }
  const readAt = new Date().toISOString()
  return {
    subject: caseSubject,
    purpose: 'educational_access',
    label: 'Criança da prova visual',
    readAt,
    profileAgeVersion: 1,
    declaredAgeBand: 'under_13',
    policy: casePolicy,
    qualification: !caseAssessment
      ? { status: 'regularization_required', reason: 'missing' }
      : caseAssessment.state === 'revoked'
        ? { status: 'regularization_required', reason: 'revoked' }
        : {
            status: 'confirmed',
            assessment: caseAssessment,
            validUntil: new Date(Date.parse(readAt) + 2000).toISOString(),
          },
    latest: caseAssessment
      ? {
          assessment: caseAssessment,
          policyId: casePolicy.id,
          profileAgeVersion: 1,
          recordedBy: operatorId,
          requestId: caseCommand.requestId,
        }
      : null,
  }
}
let server, browser, page
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/assurance-policies-browser.tsx',
      '--target',
      'browser',
      '--define',
      'process.env={"NODE_ENV":"production"}',
      '--outfile',
      join(temp, 'fixture.js'),
    ],
    { cwd: resolve(here, '..'), stdio: 'pipe' },
  )
  const js = readFileSync(join(temp, 'fixture.js'))
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local')
    const send = (body, status = 200) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    if (url.pathname.startsWith('/api/')) {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      requests.push({ path: url.pathname, method: req.method, body })
      assert.equal(url.searchParams.get('audience'), 'kids')
      if (url.pathname === '/api/age-assessments/review') {
        assert.equal(url.searchParams.get('subjectKind'), 'profile')
        assert.equal(url.searchParams.get('subjectId'), caseSubject.profileId)
        assert.equal(url.searchParams.get('purpose'), 'educational_access')
        return send(manualCase())
      }
      if (url.pathname === '/api/age-assessments') {
        assert.deepEqual(body.subject, caseSubject)
        assert.equal(body.expectedProfileAgeVersion, 1)
        assert.equal(body.policyId, casePolicy.id)
        assert.equal(
          body.methodRef,
          casePolicy.methods.find((method) => method.kind === 'manual_age_review').id,
        )
        assert.equal(body.outcome, 'verified')
        if (!caseAssessment) {
          caseCommand = body
          caseAssessment = {
            id: randomUUID(),
            subject: caseSubject,
            purpose: 'educational_access',
            methodRef: body.methodRef,
            evidenceRef: randomUUID(),
            policyVersion: casePolicy.policyVersion,
            state: 'confirmed',
            confidence: 'sufficient',
            ageBand: body.ageBand,
            assessedAt: new Date().toISOString(),
            expiresAt: body.expiresAt,
            guardianAuthorityDecisionRef: null,
          }
        } else assert.deepEqual(body, caseCommand)
        if (loseAssessmentReply) {
          loseAssessmentReply = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send(caseAssessment, 201)
      }
      if (url.pathname.startsWith('/api/age-assessments/') && url.pathname.endsWith('/revoke')) {
        assert.equal(url.pathname, `/api/age-assessments/${caseAssessment.id}/revoke`)
        assert.equal(body.assessmentId, caseAssessment.id)
        assert.equal(body.reason, 'incorrect_evidence')
        caseAssessment.state = 'revoked'
        if (loseAssessmentWithdrawal) {
          loseAssessmentWithdrawal = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send(caseAssessment)
      }
      if (url.pathname === '/api/assurance-policies' && req.method === 'GET') {
        if (failLoad) {
          failLoad = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send({
          policies: [...documents.values()].filter((doc) =>
            ['purpose', 'subjectKind', 'state'].every(
              (key) => !url.searchParams.has(key) || doc[key] === url.searchParams.get(key),
            ),
          ),
          nextCursor: null,
        })
      }
      if (url.pathname === '/api/assurance-policies' && req.method === 'POST') {
        if (!documents.has(body.requestId))
          documents.set(body.requestId, {
            id: body.requestId,
            purpose: body.purpose,
            subjectKind: body.subjectKind,
            policyVersion: body.policyVersion,
            rules: body.rules,
            bodySha256: createHash('sha256').update(JSON.stringify(body.rules)).digest('hex'),
            methods: body.rules.methods.map((kind) => ({ id: randomUUID(), kind })),
            state: 'draft',
            publication: null,
            createdBy: operatorId,
            createdAt: timestamp,
          })
        if (loseDraftReply) {
          loseDraftReply = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send(documents.get(body.requestId), 201)
      }
      const match = /^\/api\/assurance-policies\/([^/]+)(?:\/(publish|withdraw))?$/.exec(
        url.pathname,
      )
      if (match) {
        const doc = documents.get(match[1])
        if (!doc) return send({ error: { code: 'ASSURANCE_POLICY_NOT_FOUND' } }, 404)
        if (!match[2]) return send({ document: doc, currentPolicyId: head })
        if (match[2] === 'publish') {
          assert.equal(body.confirmation, 'reviewed_policy_rules')
          assert.equal(body.reviewedBodySha256, doc.bodySha256)
          if (conflict) {
            conflict = false
            head = randomUUID()
            return send({ error: { code: 'ASSURANCE_POLICY_CONFLICT' } }, 409)
          }
          if (!receipts.has(body.requestId)) {
            assert.equal(body.expectedPublishedPolicyId, head)
            const receipt = {
              id: randomUUID(),
              requestId: body.requestId,
              policyId: doc.id,
              bodySha256: doc.bodySha256,
              reviewedBy: operatorId,
              reviewedAt: timestamp,
              previousPolicyId: head,
            }
            receipts.set(body.requestId, receipt)
            doc.state = 'published'
            doc.publication = receipt
            head = doc.id
          }
          if (losePublishReply) {
            losePublishReply = false
            return send({ error: { code: 'UNAVAILABLE' } }, 503)
          }
          return send(receipts.get(body.requestId))
        }
        assert.equal(body.expectedBodySha256, doc.bodySha256)
        assert.equal(body.reason, 'correction')
        doc.state = 'withdrawn'
        head = null
        if (loseWithdrawReply) {
          loseWithdrawReply = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send(doc)
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    }
    if (url.pathname === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(fonts.css + css)
    }
    if (fonts.assets.has(url.pathname)) {
      res.writeHead(200, { 'content-type': 'font/woff2' })
      return res.end(fonts.assets.get(url.pathname))
    }
    if (url.pathname.startsWith('/images/') || /\.(svg|webp)$/.test(url.pathname)) {
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({
    headless: true,
    ...(process.env.SZ_CHECK_CHROMIUM
      ? { executablePath: process.env.SZ_CHECK_CHROMIUM }
      : process.platform === 'win32'
        ? { channel: 'chrome' }
        : {}),
  })
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (cause) => errors.push(cause.message))
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/verificacao-de-idade`)
  await assertConsoleBrowserFonts(page)
  await page.getByText('As regras não carregaram', { exact: true }).waitFor()
  assert.equal(await page.getByText('Nenhuma regra encontrada', { exact: true }).count(), 0)
  await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click()
  await page.getByText('Nenhuma regra encontrada', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Nova regra', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Finalidade', { exact: true }).selectOption('educational_access')
  await dialog.getByLabel('Quem será avaliado', { exact: true }).selectOption('profile')
  await dialog.getByLabel('Identificação da versão', { exact: true }).fill('2026.12-teste-visual')
  await dialog.getByLabel('Prazo máximo da avaliação', { exact: true }).fill('30')
  await dialog.getByLabel('Declaração de idade', { exact: true }).check()
  await dialog.getByLabel('Revisão humana pela equipe', { exact: true }).check()
  await dialog.getByLabel('Até 12 anos', { exact: true }).check()
  await dialog.getByLabel('13 a 15 anos', { exact: true }).check()
  await dialog
    .getByLabel('Quando a avaliação for inconclusiva', { exact: true })
    .selectOption('restricted_education')
  await dialog
    .getByLabel('Justificativa e orientação de aplicação', { exact: true })
    .fill(
      'Política sintética para a prova visual.\n<script>window.unsafeAssurance=true</script> é texto literal. Nenhuma regra operacional aprovada.',
    )
  async function capture(prefix) {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      if (await dialog.count())
        assert.equal(
          await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
          true,
        )
      await page.screenshot({ path: join(artifacts, `${prefix}-${width}.png`), fullPage: true })
    }
  }
  await capture('rascunho')
  await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  assert.equal(
    await dialog.getByLabel('Identificação da versão', { exact: true }).isDisabled(),
    true,
  )
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  await page.getByRole('button', { name: 'Conferir rascunho pendente', exact: true }).click()
  assert.equal(
    await dialog.getByLabel('Identificação da versão', { exact: true }).inputValue(),
    '2026.12-teste-visual',
  )
  await dialog.getByRole('button', { name: 'Conferir gravação', exact: true }).click()
  await page
    .getByText('Versão salva. Confira as regras antes de publicá-la.', { exact: true })
    .waitFor()
  const drafts = requests.filter(
    (item) => item.method === 'POST' && item.path === '/api/assurance-policies',
  )
  assert.equal(drafts.length, 2)
  assert.deepEqual(drafts[0].body, drafts[1].body)
  await page.getByRole('button', { name: 'Revisar esta versão', exact: true }).click()
  const review = dialog.getByLabel(/Revisei os métodos/)
  await review.waitFor()
  assert.equal(
    await dialog.getByRole('button', { name: 'Publicar regra revisada', exact: true }).isDisabled(),
    true,
  )
  await capture('revisao')
  await review.check()
  await dialog.getByRole('button', { name: 'Publicar regra revisada', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await review.waitFor()
  assert.equal(await review.isChecked(), false)
  await review.check()
  await dialog.getByRole('button', { name: 'Publicar regra revisada', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: 'Conferir publicação', exact: true }).click()
  await dialog.getByLabel('Motivo da retirada', { exact: true }).waitFor()
  await dialog
    .getByText(/As avaliações vinculadas a esta regra deixarão de qualificar novas ações/)
    .waitFor()
  const publishes = requests.filter((item) => item.path.endsWith('/publish'))
  assert.equal(publishes.length, 3)
  assert.notEqual(publishes[0].body.requestId, publishes[1].body.requestId)
  assert.deepEqual(publishes[1].body, publishes[2].body)
  await dialog.getByLabel('Motivo da retirada', { exact: true }).selectOption('correction')
  await dialog.getByRole('button', { name: 'Retirar regra', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: 'Conferir retirada', exact: true }).click()
  await dialog.getByText('Retirada', { exact: true }).waitFor()
  const withdrawals = requests.filter((item) => item.path.endsWith('/withdraw'))
  assert.equal(withdrawals.length, 2)
  assert.deepEqual(withdrawals[0].body, withdrawals[1].body)
  assert.equal(await page.evaluate(() => window.unsafeAssurance), undefined)
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  await capture('lista')
  const beforeLens = requests.length
  await page.getByRole('button', { name: 'Selecionar Adultos', exact: true }).click()
  await page.getByText('Verificação na Comunidade dos Criadores', { exact: true }).waitFor()
  assert.equal(requests.length, beforeLens)
  await page.getByRole('button', { name: 'Abrir Comunidade dos Criadores', exact: true }).click()
  await page.getByRole('button', { name: 'Revisar regras', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Verificar idade', exact: true }).click()
  await dialog
    .getByLabel('Finalidade da avaliação', { exact: true })
    .selectOption('educational_access')
  await dialog.getByText('Criança da prova visual', { exact: true }).waitFor()
  assert.equal(
    await dialog.getByRole('button', { name: 'Registrar avaliação', exact: true }).isDisabled(),
    true,
  )
  await dialog.getByLabel('Resultado da revisão', { exact: true }).selectOption('verified')
  await dialog.getByLabel('Validade em minutos', { exact: true }).fill('10')
  await dialog
    .getByLabel('Resumo privado da revisão', { exact: true })
    .fill('Procedimento sintético para a prova da interface, sem documento ou pessoa reais.')
  await dialog.getByRole('checkbox', { name: /Conferi a pessoa/ }).check()
  await capture('avaliacao')
  await dialog.getByRole('button', { name: 'Registrar avaliação', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  assert.equal(await dialog.getByLabel('Resultado da revisão', { exact: true }).isDisabled(), true)
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  await page.getByRole('button', { name: 'Conferir avaliação pendente', exact: true }).click()
  await dialog
    .getByText('O registro foi localizado. Confira a situação atual abaixo.', { exact: true })
    .waitFor()
  assert.equal(
    requests.filter((item) => item.path === '/api/age-assessments' && item.method === 'POST')
      .length,
    1,
  )
  await dialog.getByLabel('Motivo da retirada', { exact: true }).selectOption('incorrect_evidence')
  await dialog.getByRole('button', { name: 'Retirar avaliação', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: 'Conferir retirada', exact: true }).click()
  await dialog
    .getByText('Retirada confirmada. O histórico foi preservado.', { exact: true })
    .waitFor()
  const assessmentWithdrawals = requests.filter(
    (item) => item.path.startsWith('/api/age-assessments/') && item.path.endsWith('/revoke'),
  )
  assert.equal(assessmentWithdrawals.length, 2)
  assert.deepEqual(assessmentWithdrawals[0].body, assessmentWithdrawals[1].body)
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  const theme = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    primary: getComputedStyle(document.documentElement).getPropertyValue('--primary'),
  }))
  await page.emulateMedia({ colorScheme: 'dark' })
  assert.deepEqual(
    await page.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--primary'),
    })),
    theme,
  )
  assert.deepEqual(errors, [])
  console.log(
    'OK: Console real, regras estruturadas, revisão explícita, CAS, retomada de três comandos, cinco larguras, avaliação manual e isolamento de lente.',
  )
} catch (cause) {
  if (page) {
    await page.screenshot({ path: join(artifacts, 'falha.png'), fullPage: true })
    writeFileSync(join(artifacts, 'falha.html'), await page.content())
  }
  throw cause
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
