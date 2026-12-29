import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { EventEmitter, once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Real UI and design tokens; HTTP fixtures exercise transport failures, not Auth qualification.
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
const temp = mkdtempSync(join(tmpdir(), 'sz-consent-policies-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/autorizacoes')
mkdirSync(artifacts, { recursive: true })
const operatorId = '22222222-aaaa-4222-8222-222222222222'
const timestamp = '2026-11-30T06:00:00.000Z'
const documents = new Map(),
  receipts = new Map(),
  requests = [],
  errors = []
const events = new EventEmitter()
let head = null,
  failLoad = true,
  loseDraftReply = true,
  losePublishReply = true,
  loseWithdrawReply = true,
  conflict = true
let deferLoad = false,
  pendingLoad
let deferDraft = false,
  pendingDraft,
  replayState = null
let server, browser, page
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/consent-policies-browser.tsx',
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
      if (!res.destroyed) {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(body))
      }
    }
    if (url.pathname.startsWith('/api/')) {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      requests.push({
        path: url.pathname,
        method: req.method,
        audience: url.searchParams.get('audience'),
        body,
      })
      assert.equal(url.searchParams.get('audience'), 'kids')
      if (url.pathname === '/api/consent-policies' && req.method === 'GET') {
        if (failLoad) {
          failLoad = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        const reply = () =>
          send({
            policies: [...documents.values()].filter(
              (doc) =>
                (!url.searchParams.has('purpose') ||
                  doc.policy.purpose === url.searchParams.get('purpose')) &&
                (!url.searchParams.has('contextKind') ||
                  doc.policy.contextKind === url.searchParams.get('contextKind')),
            ),
            nextCursor: null,
          })
        if (deferLoad) {
          pendingLoad = reply
          events.emit('held')
          return
        }
        return reply()
      }
      if (url.pathname === '/api/consent-policies' && req.method === 'POST') {
        if (!documents.has(body.requestId))
          documents.set(body.requestId, {
            policy: {
              id: body.requestId,
              purpose: body.purpose,
              contextKind: body.contextKind,
              policyVersion: body.policyVersion,
              textVersion: body.textVersion,
              textSha256: createHash('sha256').update(body.textBody).digest('hex'),
              state: 'draft',
            },
            textBody: body.textBody,
            createdBy: operatorId,
            createdAt: timestamp,
            publication: null,
          })
        if (deferDraft) {
          pendingDraft = () => send(documents.get(body.requestId), 201)
          events.emit('draft-held')
          return
        }
        if (replayState) {
          const doc = documents.get(body.requestId)
          doc.policy.state = replayState
          doc.publication = { id: randomUUID(), publishedBy: operatorId, publishedAt: timestamp }
          head = replayState === 'published' ? doc.policy.id : null
          replayState = null
        }
        if (loseDraftReply) {
          loseDraftReply = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send(documents.get(body.requestId), 201)
      }
      const match = /^\/api\/consent-policies\/([^/]+)(?:\/(publish|withdraw))?$/.exec(url.pathname)
      if (match) {
        const doc = documents.get(match[1])
        if (!doc) return send({ error: { code: 'CONSENT_POLICY_NOT_FOUND' } }, 404)
        if (req.method === 'GET')
          return send({
            document: doc,
            currentPolicyId: head,
            withdrawal:
              [...receipts.values()].find(
                (item) => item.policyId === match[1] && item.withdrawnBy,
              ) ?? null,
          })
        if (match[2] === 'publish') {
          assert.equal(body.reviewed, true)
          assert.equal(body.textSha256, doc.policy.textSha256)
          if (conflict) {
            conflict = false
            head = randomUUID()
            return send({ error: { code: 'CONSENT_POLICY_PUBLICATION_CONFLICT' } }, 409)
          }
          if (!receipts.has(body.requestId)) {
            assert.equal(body.expectedCurrentPolicyId, head)
            receipts.set(body.requestId, {
              id: randomUUID(),
              requestId: body.requestId,
              policyId: match[1],
              textSha256: body.textSha256,
              reviewedBy: operatorId,
              publishedAt: timestamp,
              previousPolicyId: head,
            })
            head = match[1]
            doc.policy.state = 'published'
            const receipt = receipts.get(body.requestId)
            doc.publication = { id: receipt.id, publishedBy: operatorId, publishedAt: timestamp }
          }
          if (losePublishReply) {
            losePublishReply = false
            return send({ error: { code: 'UNAVAILABLE' } }, 503)
          }
          return send(receipts.get(body.requestId))
        }
        if (match[2] === 'withdraw') {
          assert.equal(body.reason, 'text_correction')
          if (!receipts.has(body.requestId)) {
            receipts.set(body.requestId, {
              id: randomUUID(),
              requestId: body.requestId,
              policyId: match[1],
              textSha256: body.textSha256,
              withdrawnBy: operatorId,
              withdrawnAt: timestamp,
              reason: body.reason,
            })
            doc.policy.state = 'withdrawn'
            head = null
          }
          if (loseWithdrawReply) {
            loseWithdrawReply = false
            return send({ error: { code: 'UNAVAILABLE' } }, 503)
          }
          return send(receipts.get(body.requestId))
        }
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    }
    if (url.pathname === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(css)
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
  page.on('pageerror', (cause) => {
    errors.push(cause.message)
    console.error(cause.message)
  })
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/autorizacoes`)
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  await page.getByText('Nenhuma versão encontrada', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Nova versão', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Finalidade', { exact: true }).selectOption('live_camera')
  await dialog.getByLabel('Aplicação', { exact: true }).selectOption('workshop_session')
  await dialog.getByLabel('Versão das regras', { exact: true }).fill('2026.12')
  await dialog.getByLabel('Versão do texto', { exact: true }).fill('1')
  await dialog
    .getByLabel('Texto apresentado à família', { exact: false })
    .fill(
      'A câmera é opcional nesta oficina.\n\nEste texto de teste inclui <script>window.unsafeConsent = true</script> como texto literal.',
    )
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    assert.equal(
      await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, `rascunho-${width}.png`), fullPage: true })
  }
  await page.setViewportSize({ width: 1024, height: 1000 })
  await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
  await page.getByRole('button', { name: 'Revisar agora', exact: true }).waitFor()
  const creates = requests.filter(
    (item) => item.method === 'POST' && item.path === '/api/consent-policies',
  )
  assert.equal(creates.length, 2)
  assert.deepEqual(creates[0].body, creates[1].body)
  assert.equal(documents.size, 1)
  await page.getByRole('button', { name: 'Revisar agora', exact: true }).click()
  const publish = dialog.getByRole('button', { name: 'Publicar versão revisada', exact: true })
  const review = dialog.getByRole('checkbox')
  await review.waitFor()
  assert.equal(await publish.isDisabled(), true)
  assert.equal(await page.evaluate(() => 'unsafeConsent' in window), false)
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    assert.equal(
      await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, `revisao-${width}.png`), fullPage: true })
  }
  await page.setViewportSize({ width: 1024, height: 1000 })
  await review.check()
  await publish.click()
  await dialog.getByRole('alert').filter({ hasText: 'versão publicada mudou' }).waitFor()
  await review.waitFor()
  assert.equal(await review.isChecked(), false)
  assert.equal(await publish.isDisabled(), true)
  await review.check()
  await publish.click()
  await dialog.getByRole('alert').filter({ hasText: 'Não conseguimos confirmar' }).waitFor()
  await publish.click()
  const reason = dialog.getByLabel('Motivo da retirada', { exact: true })
  await reason.waitFor()
  const publications = requests.filter((item) => item.path.endsWith('/publish'))
  assert.equal(publications.length, 3)
  assert.notEqual(publications[0].body.requestId, publications[1].body.requestId)
  assert.deepEqual(publications[1].body, publications[2].body)
  const withdraw = dialog.getByRole('button', { name: 'Retirar publicação', exact: true })
  assert.equal(await withdraw.isDisabled(), true)
  await reason.selectOption('text_correction')
  await withdraw.click()
  await dialog.getByRole('alert').filter({ hasText: 'Não conseguimos confirmar' }).waitFor()
  await withdraw.click()
  await dialog.getByText('Retirada em', { exact: false }).waitFor()
  const withdrawals = requests.filter((item) => item.path.endsWith('/withdraw'))
  assert.equal(withdrawals.length, 2)
  assert.deepEqual(withdrawals[0].body, withdrawals[1].body)
  await page.screenshot({ path: join(artifacts, 'retirada-confirmada.png'), fullPage: true })
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, `lista-${width}.png`), fullPage: true })
  }
  // Closing a pending draft must not allow another editor to replace its state.
  await page.getByRole('button', { name: 'Nova versão', exact: true }).click()
  await dialog.getByLabel('Versão das regras', { exact: true }).fill('2026.12-pendente')
  await dialog.getByLabel('Versão do texto', { exact: true }).fill('2')
  await dialog
    .getByLabel('Texto apresentado à família', { exact: false })
    .fill('Outro texto em gravação.')
  deferDraft = true
  const draftHeld = once(events, 'draft-held', { signal: AbortSignal.timeout(15_000) })
  await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
  await draftHeld
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  assert.equal(
    await page.getByRole('button', { name: 'Nova versão', exact: true }).isDisabled(),
    true,
  )
  await page.locator('tbody tr').first().getByRole('button').click()
  const clone = dialog.getByRole('button', { name: 'Criar outra versão', exact: true })
  await clone.waitFor()
  assert.equal(await clone.isDisabled(), true)
  deferDraft = false
  pendingDraft()
  await page
    .getByText('Rascunho salvo. Revise o texto antes de publicar.', { exact: true })
    .waitFor()
  await page.waitForFunction(
    () =>
      ![...document.querySelectorAll('button')].find(
        (button) => button.textContent === 'Nova versão',
      )?.disabled,
  )
  assert.equal(
    await dialog.getByRole('heading', { name: 'Revisar autorização', exact: true }).count(),
    1,
  )
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  for (const state of ['published', 'withdrawn']) {
    await page.getByRole('button', { name: 'Nova versão', exact: true }).click()
    await dialog.getByLabel('Versão das regras', { exact: true }).fill(`2026.12-${state}`)
    await dialog.getByLabel('Versão do texto', { exact: true }).fill('3')
    await dialog
      .getByLabel('Texto apresentado à família', { exact: false })
      .fill('Texto que será alterado por outra administração antes do reenvio.')
    replayState = state
    loseDraftReply = true
    await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
    await dialog.getByRole('alert').waitFor()
    await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
    await page
      .getByText(
        state === 'published'
          ? 'Gravação confirmada. Esta versão já está publicada. Confira o estado atual.'
          : 'Gravação confirmada. Esta versão já foi retirada ou substituída. Confira o histórico.',
        { exact: true },
      )
      .waitFor()
  }
  deferLoad = true
  const held = once(events, 'held', { signal: AbortSignal.timeout(15_000) })
  await page.getByRole('button', { name: 'Atualizar versões', exact: true }).click()
  await held
  await page.getByRole('button', { name: 'Selecionar Adultos', exact: true }).click()
  await page.getByText('Autorizações da Comunidade dos Criadores', { exact: true }).waitFor()
  pendingLoad?.()
  assert.equal(await page.getByRole('button', { name: 'Revisar agora', exact: true }).count(), 0)
  deferLoad = false
  await page.getByRole('button', { name: 'Abrir Comunidade dos Criadores', exact: true }).click()
  await page.locator('tbody tr').first().waitFor()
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
    'OK: versões reais da UI, publicação revisada, conflito CAS, três retomadas idempotentes, texto literal seguro, cinco larguras e troca de comunidade.',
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
