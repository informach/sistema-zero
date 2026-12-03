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

// Actual Console UI, CSS and fonts. Only HTTP is synthetic; Auth/DB has separate integration tests.
const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const admin = createRequire(new URL('../package.json', import.meta.url)),
  studio = createRequire(new URL('../../studio/package.json', import.meta.url))
const { chromium } = studio('playwright-core'),
  postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
const from = resolve(here, '../src/app/globals.css')
const css = (
  await postcss([admin('@tailwindcss/postcss')({ base: resolve(here, '..') })]).process(
    readFileSync(from, 'utf8'),
    { from },
  )
).css
const fonts = await loadConsoleBrowserFonts(),
  artifacts = resolve(root, '.cache/fase1-familias/responsabilidade-inicial')
mkdirSync(artifacts, { recursive: true })
writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
const temp = mkdtempSync(join(tmpdir(), 'sz-guardianship-policy-browser-'))
const actor = '22222222-2222-4222-8222-222222222222',
  timestamp = '2026-11-30T12:00:00.000Z'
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
let server, browser, page
function makeDocument(command) {
  const body = {
    policyVersion: command.policyVersion,
    textVersion: command.textVersion,
    textBody: command.textBody,
    rules: { ...command.rules, permissions: [...command.rules.permissions].sort() },
  }
  return {
    ...body,
    id: command.requestId,
    bodySha256: createHash('sha256').update(JSON.stringify(body)).digest('hex'),
    state: 'draft',
    createdBy: actor,
    createdAt: timestamp,
    publication: null,
  }
}
function publishDocument(document, requestId) {
  if (head && documents.has(head)) documents.get(head).state = 'superseded'
  const receipt = {
    id: randomUUID(),
    requestId,
    policyId: document.id,
    bodySha256: document.bodySha256,
    reviewedBy: actor,
    reviewedAt: timestamp,
    previousPolicyId: head,
  }
  document.state = 'published'
  document.publication = receipt
  head = document.id
  return receipt
}
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/guardianship-policies-browser.tsx',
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
    const send = (value, status = 200) => {
      if (!res.destroyed) {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(value))
      }
    }
    try {
      if (url.pathname.startsWith('/api/')) {
        let raw = ''
        for await (const chunk of req) raw += chunk
        const body = raw ? JSON.parse(raw) : null
        requests.push({ path: url.pathname, method: req.method, body })
        assert.equal(url.searchParams.get('audience'), 'kids')
        if (url.pathname === '/api/guardianship-policies' && req.method === 'GET') {
          if (failLoad) {
            failLoad = false
            return send({ error: { code: 'UNAVAILABLE' } }, 503)
          }
          return send({
            policies: [...documents.values()].filter(
              (document) =>
                !url.searchParams.has('state') || document.state === url.searchParams.get('state'),
            ),
            nextCursor: null,
          })
        }
        if (url.pathname === '/api/guardianship-policies' && req.method === 'POST') {
          if (!documents.has(body.requestId)) documents.set(body.requestId, makeDocument(body))
          if (loseDraftReply) {
            loseDraftReply = false
            return send({ error: { code: 'UNAVAILABLE' } }, 503)
          }
          return send(documents.get(body.requestId), 201)
        }
        const match = /^\/api\/guardianship-policies\/([^/]+)(?:\/(publish|withdraw))?$/.exec(
          url.pathname,
        )
        if (match) {
          const document = documents.get(match[1])
          if (!document) return send({ error: { code: 'GUARDIANSHIP_POLICY_NOT_FOUND' } }, 404)
          if (!match[2]) return send({ document, currentPolicyId: head })
          if (match[2] === 'publish') {
            assert.equal(body.confirmation, 'reviewed_guardianship_policy')
            assert.equal(body.reviewedBodySha256, document.bodySha256)
            if (conflict) {
              conflict = false
              const external = makeDocument({
                ...document,
                requestId: randomUUID(),
                policyVersion: 'test-external',
                textVersion: 'external-v1',
              })
              documents.set(external.id, external)
              publishDocument(external, randomUUID())
              return send({ error: { code: 'GUARDIANSHIP_POLICY_CONFLICT' } }, 409)
            }
            if (!receipts.has(body.requestId)) {
              assert.equal(body.expectedPublishedPolicyId, head)
              receipts.set(body.requestId, publishDocument(document, body.requestId))
            }
            if (losePublishReply) {
              losePublishReply = false
              return send({ error: { code: 'UNAVAILABLE' } }, 503)
            }
            return send(receipts.get(body.requestId))
          }
          assert.equal(body.expectedBodySha256, document.bodySha256)
          assert.equal(body.reason, 'normative_review')
          document.state = 'withdrawn'
          if (head === document.id) head = null
          if (loseWithdrawReply) {
            loseWithdrawReply = false
            return send({ error: { code: 'UNAVAILABLE' } }, 503)
          }
          return send(document)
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
      if (url.pathname !== '/admin/responsabilidade-inicial') {
        res.writeHead(404)
        return res.end()
      }
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end(
        '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
      )
    } catch (cause) {
      errors.push(String(cause))
      if (!res.headersSent) send({ error: { code: 'FIXTURE_FAILED' } }, 500)
      else res.destroy()
    }
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({ headless: true })
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (cause) => errors.push(cause.message))
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/responsabilidade-inicial`)
  await assertConsoleBrowserFonts(page)
  await page.getByText('As políticas não carregaram', { exact: true }).waitFor()
  assert.equal(await page.getByText('Nenhuma política encontrada', { exact: true }).count(), 0)
  await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click()
  await page.getByText('Nenhuma política encontrada', { exact: true }).waitFor()
  const dialog = page.getByRole('dialog')
  async function capture(prefix) {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      if (await dialog.count()) {
        assert.equal(
          await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
          true,
        )
        await dialog.evaluate((element) => {
          for (const body of element.querySelectorAll('div'))
            if (getComputedStyle(body).overflowY === 'auto') body.scrollTop = 0
        })
      }
      await page.screenshot({ path: join(artifacts, `${prefix}-${width}.png`), fullPage: true })
    }
  }
  await page.getByRole('button', { name: 'Nova política', exact: true }).click()
  await dialog.getByLabel('Versão da política', { exact: true }).fill('test-v1')
  await dialog.getByLabel('Versão do texto', { exact: true }).fill('text-v1')
  await dialog
    .getByLabel('Texto completo apresentado à família', { exact: true })
    .fill(
      'Texto sintético para a prova visual. Nenhuma política operacional aprovada.\n\n<script>window.unsafeGuardian=true</script> permanece texto literal.',
    )
  await dialog
    .getByLabel('Tratamento da declaração', { exact: true })
    .selectOption('accept_scoped_declaration')
  await dialog.getByLabel('Acompanhar o progresso', { exact: true }).check()
  await dialog.getByLabel('Organizar atividades e administrar o perfil', { exact: true }).check()
  await dialog
    .getByLabel('Validade da responsabilidade aceita', { exact: true })
    .selectOption('limited')
  await dialog.getByLabel('Prazo', { exact: true }).fill('90')
  await dialog.getByLabel('Unidade do prazo', { exact: true }).selectOption('seconds')
  await capture('rascunho')
  await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  assert.equal(await dialog.getByLabel('Versão da política', { exact: true }).isDisabled(), true)
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  await page.getByRole('button', { name: 'Conferir rascunho pendente', exact: true }).click()
  await dialog.getByRole('button', { name: 'Conferir gravação', exact: true }).click()
  await page
    .getByText('Rascunho salvo. Leia o texto e confira as permissões antes de publicar.', {
      exact: true,
    })
    .waitFor()
  const drafts = requests.filter(
    (item) => item.path === '/api/guardianship-policies' && item.method === 'POST',
  )
  assert.equal(drafts.length, 2)
  assert.deepEqual(drafts[0].body, drafts[1].body)
  const originalId = drafts[0].body.requestId
  await page.getByRole('button', { name: 'Revisar esta versão', exact: true }).click()
  const review = dialog.getByRole('checkbox', { name: /Li o texto completo/ })
  await review.waitFor()
  assert.equal(
    await dialog
      .getByRole('button', { name: 'Publicar política revisada', exact: true })
      .isDisabled(),
    true,
  )
  await capture('revisao')
  assert.equal(await page.evaluate(() => window.unsafeGuardian), undefined)
  await review.check()
  await dialog.getByRole('button', { name: 'Publicar política revisada', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await review.waitFor()
  assert.equal(await review.isChecked(), false)
  await dialog.getByText(/Declarações anteriores conservarão a versão aceita/).waitFor()
  await review.check()
  await dialog.getByRole('button', { name: 'Publicar política revisada', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: 'Conferir publicação', exact: true }).click()
  await dialog.getByRole('button', { name: 'Retirar política', exact: true }).waitFor()
  const publications = requests.filter((item) => item.path.endsWith('/publish'))
  assert.equal(publications.length, 3)
  assert.notEqual(publications[0].body.requestId, publications[1].body.requestId)
  assert.deepEqual(publications[1].body, publications[2].body)
  await dialog.getByRole('button', { name: 'Preparar outra versão', exact: true }).click()
  assert.equal(await dialog.getByLabel('Prazo', { exact: true }).inputValue(), '90')
  assert.equal(await dialog.getByLabel('Unidade do prazo', { exact: true }).inputValue(), 'seconds')
  assert.equal(
    await dialog
      .getByLabel('Prazo', { exact: true })
      .evaluate((element) => element.validity.stepMismatch),
    false,
  )
  await dialog.getByLabel('Versão da política', { exact: true }).fill('test-v2')
  await dialog.getByLabel('Versão do texto', { exact: true }).fill('text-v2')
  await dialog.getByRole('button', { name: 'Salvar rascunho', exact: true }).click()
  await page.getByRole('button', { name: 'Revisar esta versão', exact: true }).click()
  await review.waitFor()
  await review.check()
  await dialog.getByRole('button', { name: 'Publicar política revisada', exact: true }).click()
  await dialog.getByRole('button', { name: 'Retirar política', exact: true }).waitFor()
  const currentId = head
  assert.notEqual(currentId, originalId)
  assert.equal(documents.get(originalId).state, 'superseded')
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  await page.getByLabel('Situação', { exact: true }).selectOption('superseded')
  // The filter also includes the synthetic concurrent policy: select the original version by its row.
  await page
    .locator('li')
    .filter({ hasText: 'Política test-v1' })
    .getByRole('button', { name: 'Revisar política', exact: true })
    .click()
  await dialog.getByText(/as provas vinculadas deixem de autorizar suas permissões/).waitFor()
  await dialog.getByLabel('Motivo da retirada', { exact: true }).selectOption('normative_review')
  await dialog.getByRole('button', { name: 'Retirar política', exact: true }).click()
  await dialog.getByRole('alert').waitFor()
  await dialog.getByRole('button', { name: 'Conferir retirada', exact: true }).click()
  await dialog.getByText('Retirada', { exact: true }).waitFor()
  const withdrawals = requests.filter((item) => item.path.endsWith('/withdraw'))
  assert.equal(withdrawals.length, 2)
  assert.deepEqual(withdrawals[0].body, withdrawals[1].body)
  assert.equal(head, currentId)
  assert.equal(documents.get(currentId).state, 'published')
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  await page.getByLabel('Situação', { exact: true }).selectOption('')
  await page.getByText('Política test-v2', { exact: true }).waitFor()
  await capture('lista')
  const callsBefore = requests.length
  await page.getByRole('button', { name: 'Selecionar Adultos', exact: true }).click()
  await page.getByText('Responsabilidade na Comunidade dos Criadores', { exact: true }).waitFor()
  assert.equal(requests.length, callsBefore)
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
    'OK: Console real, texto literal, permissões, revisão, CAS, três retomadas, substituição sem retirar outra versão, cinco larguras e lente.',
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
