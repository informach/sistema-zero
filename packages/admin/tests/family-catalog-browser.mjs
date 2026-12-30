import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { EventEmitter, once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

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
const temp = mkdtempSync(join(tmpdir(), 'sz-family-catalog-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/catalogo')
mkdirSync(artifacts, { recursive: true })
const source = JSON.parse(
  execFileSync(
    'bun',
    [
      '--eval',
      "import { familyCatalogSourceView } from './packages/catalog/src/domain/pricing/family-catalog.ts'; console.log(JSON.stringify(familyCatalogSourceView(() => crypto.randomUUID(), new Date('2026-11-29T12:00:00.000Z'))))",
    ],
    { cwd: root, encoding: 'utf8' },
  ),
)
const librarySource = JSON.parse(
  execFileSync(
    'bun',
    [
      '--eval',
      `
import {familyCatalogSourceView} from './packages/catalog/src/domain/pricing/family-catalog.ts';
import {activityLibraryCommercialIdentityText} from './packages/core/src/activity-library/index.ts';
import {sha256Hex} from './packages/core/src/security/hash.ts';
const identity={libraryId:'00000000-0000-4000-8000-000000000011',slug:'matematica-livre',title:'Matemática criativa',metadataVersion:1};
console.log(JSON.stringify(familyCatalogSourceView(()=>crypto.randomUUID(),new Date('2027-01-10T15:00:00Z'),{...identity,fingerprint:sha256Hex(activityLibraryCommercialIdentityText(identity))})))
`,
    ],
    { cwd: root, encoding: 'utf8' },
  ),
)
const libraryMetadata = {
  libraryId: librarySource.library.libraryId,
  slug: librarySource.library.slug,
  title: librarySource.library.title,
  metadataVersion: librarySource.library.metadataVersion,
}
const nextLibrary = {
  ...libraryMetadata,
  libraryId: '00000000-0000-4000-8000-000000000012',
  slug: 'biblia-livre',
  title: 'Bíblia e histórias',
}
// Estado comercial simulado: uma oferta sem revisão e outra com revisão em rascunho.
const annual = source.offers.find(
  (offer) => offer.productKey === 'familia-completa' && offer.months === 12,
)
const monthly = source.offers.find(
  (offer) => offer.productKey === 'familia-completa' && offer.months === 1,
)
assert.ok(annual, 'A fonte oficial precisa incluir a assinatura familiar anual.')
assert.ok(monthly, 'A fonte oficial precisa incluir a assinatura familiar mensal.')
assert.equal(annual.benefits.digitalCatalog, true)
assert.equal(monthly.benefits.digitalCatalog, true)
const ids = { annual: randomUUID(), monthly: randomUUID(), monthlyProduct: randomUUID() }
const draftRevisionId = randomUUID()
const state = {
  generatedAt: '2026-11-29T12:00:00.000Z',
  sourceSha256: source.sourceSha256,
  offers: [
    {
      offerId: ids.annual,
      productId: ids.monthlyProduct,
      code: annual.code,
      name: annual.name,
      offerStatus: 'draft',
      productStatus: 'draft',
      offerVersion: 1,
      offerPriceCents: annual.priceCents,
      latestRevision: 0,
      head: null,
      revisions: [],
      publications: [],
    },
    {
      offerId: ids.monthly,
      productId: ids.monthlyProduct,
      code: monthly.code,
      name: monthly.name,
      offerStatus: 'draft',
      productStatus: 'draft',
      offerVersion: 1,
      offerPriceCents: monthly.priceCents,
      latestRevision: 1,
      head: null,
      revisions: [
        {
          id: draftRevisionId,
          revision: 1,
          state: 'draft',
          priceCents: monthly.priceCents,
          sourceSha256: source.sourceSha256,
          termsVersion: 'termos-v1',
          termsUrl: 'https://termos.example.invalid/v1',
          guaranteeDays: 7,
          createdAt: '2026-11-29T12:00:00.000Z',
          createdBy: randomUUID(),
        },
      ],
      publications: [],
    },
  ],
  approvals: [],
  quotes: { open: 0, claimed: 0, expired: 0 },
}
const writes = []
let loseApprovalReply = true
const loadEvents = new EventEmitter()
const requests = [],
  errors = [],
  receipts = new Map()
let failLoad = true,
  losePreparationReply = true,
  deferLoad = false,
  pendingLoad
let server, browser
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/family-catalog-browser.tsx',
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
      if (url.pathname.endsWith('/source')) {
        if (failLoad) {
          failLoad = false
          return send({ error: { message: 'Fonte temporariamente indisponível' } }, 503)
        }
        if (deferLoad) {
          pendingLoad = () => send(source)
          loadEvents.emit('held')
          return
        }
        return send(source)
      }
      if (url.pathname.endsWith('/libraries/search'))
        return send({
          request: body,
          libraries: [body.afterLibraryId ? nextLibrary : libraryMetadata],
          nextLibraryId: body.afterLibraryId ? null : libraryMetadata.libraryId,
        })
      if (url.pathname.endsWith('/source/library')) return send(librarySource)
      if (url.pathname.endsWith('/family-prices/state')) {
        const selectedProductId = url.searchParams.get('productId')
        const selected = [...receipts.values()].find(
          (item) => item.library && item.products[0].id === selectedProductId,
        )
        if (selected)
          return send({
            ...state,
            approvals: [],
            pagination: { nextOfferId: null, nextApprovalId: null },
            offers: selected.offers.map((item) => ({
              offerId: item.id,
              productId: item.productId,
              code: item.code,
              name: librarySource.offers.find((offer) => offer.code === item.code).name,
              offerStatus: 'draft',
              productStatus: 'draft',
              offerVersion: 0,
              offerPriceCents: librarySource.offers.find((offer) => offer.code === item.code)
                .priceCents,
              latestRevision: 0,
              head: null,
              revisions: [],
              publications: [],
            })),
          })
        return send(state)
      }
      if (url.pathname.endsWith('/family-prices/revisions') && req.method === 'POST') {
        writes.push({ kind: 'revision', body })
        return send({ id: body.revisionId })
      }
      if (url.pathname.endsWith('/revoke')) {
        writes.push({ kind: 'revoke', path: url.pathname, body })
        const approval = state.approvals.find((item) => url.pathname.includes(item.id))
        Object.assign(approval, {
          state: 'revoked',
          revokedAt: '2026-11-29T12:05:00.000Z',
          revokedBy: approval.createdBy,
          revokeReason: body.reason,
        })
        return send(approval)
      }
      if (url.pathname.endsWith('/family-prices/approvals')) {
        writes.push({ kind: 'approval', body })
        // Resposta perdida na primeira gravação: a nova tentativa reaproveita os mesmos ids.
        if (loseApprovalReply) {
          loseApprovalReply = false
          return send(
            { error: { message: 'Resposta do aceite indisponível. Tente de novo.' } },
            503,
          )
        }
        if (!state.approvals.some((item) => item.id === body.approvalId))
          state.approvals.push({
            id: body.approvalId,
            kind: body.kind,
            scope: body.scope,
            sourceSha256: source.sourceSha256,
            revisionIds: body.revisionIds,
            offerIds: [ids.monthly],
            documentUrl: body.documentUrl,
            documentSha256: body.documentSha256,
            createdBy: randomUUID(),
            createdAt: '2026-11-29T12:00:00.000Z',
            state: 'active',
            revokedAt: null,
            revokedBy: null,
            revokeReason: null,
          })
        return send({ id: body.approvalId })
      }
      if (url.pathname.endsWith('/publish') || url.pathname.endsWith('/withdraw')) {
        writes.push({ kind: url.pathname.split('/').at(-1), path: url.pathname, body })
        if (url.pathname.endsWith('/publish')) {
          const offer = state.offers[1]
          offer.head = {
            revisionId: draftRevisionId,
            revision: 1,
            state: 'published',
            priceCents: monthly.priceCents,
            termsVersion: 'termos-v1',
          }
          offer.revisions[0].state = 'published'
        } else {
          state.offers[1].head.state = 'withdrawn'
          state.offers[1].revisions[0].state = 'withdrawn'
        }
        return send({ ok: true })
      }
      if (url.pathname.endsWith('/prepare')) {
        const selectedSource = body.librarySelection ? librarySource : source
        assert.equal(body.expectedSourceSha256, selectedSource.sourceSha256)
        if (body.librarySelection)
          assert.deepEqual(body.librarySelection, {
            libraryId: librarySource.library.libraryId,
            expectedFingerprint: librarySource.library.fingerprint,
          })
        if (!receipts.has(body.operationId)) {
          const products = [...new Set(selectedSource.offers.map((offer) => offer.productKey))].map(
            (key) => ({ key, id: randomUUID(), created: true }),
          )
          receipts.set(body.operationId, {
            operationId: body.operationId,
            sourceSha256: selectedSource.sourceSha256,
            preparedAt: '2026-11-29T12:00:00.000Z',
            ...(selectedSource.library ? { library: selectedSource.library } : {}),
            products,
            offers: selectedSource.offers.map((offer) => ({
              id: randomUUID(),
              productId: products.find((product) => product.key === offer.productKey).id,
              code: offer.code,
              created: true,
            })),
          })
        }
        // Falha de transporte depois da escrita: a UI deve consultar a mesma operação.
        if (losePreparationReply) {
          losePreparationReply = false
          return send(
            { error: { message: 'Resposta temporariamente indisponível. Tente de novo.' } },
            503,
          )
        }
        return send(receipts.get(body.operationId))
      }
      return send({ error: { message: 'Rota não prevista pela prova' } }, 404)
    }
    if (url.pathname === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(css)
    }
    if (
      url.pathname.startsWith('/images/') ||
      url.pathname.endsWith('.webp') ||
      url.pathname.endsWith('.svg')
    ) {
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => {
    errors.push(error.message)
    console.error(error.message)
  })
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/catalogo/familias`)
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  await page.getByRole('heading', { name: 'O que cada compra entrega', exact: true }).waitFor()
  const sourceTable = page.locator('table').filter({ hasText: 'Preço proposto' })
  assert.equal(source.offers.length, 4)
  assert.equal(await sourceTable.locator('tbody tr').count(), source.offers.length)
  await page.getByRole('heading', { name: 'Revisões de preço', exact: true }).waitFor()
  await page.getByText('Pagamento único · 12 meses', { exact: true }).first().waitFor()
  await page
    .getByText('Avatar e quarto fazem parte do perfil em todos os planos.', { exact: false })
    .waitFor()
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    const mobileCoverage = sourceTable
      .locator('tbody tr')
      .first()
      .locator('p')
      .filter({ hasText: 'Dois adultos e até 2 crianças.' })
    assert.equal(await mobileCoverage.isVisible(), width < 768)
    await page.screenshot({ path: join(artifacts, `catalogo-${width}.png`), fullPage: true })
  }
  // Revisões: criar a partir da fonte, publicar com aceites e retirar com motivo.
  await page.setViewportSize({ width: 1024, height: 1000 })
  await page.getByRole('button', { name: 'Nova revisão', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Versão dos termos').fill('termos-v2')
  await dialog.getByLabel('Endereço dos termos (https)').fill('https://termos.example.invalid/v2')
  await dialog.getByLabel('SHA-256 dos termos').fill('a'.repeat(64))
  await dialog.getByRole('button', { name: 'Criar revisão', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  const revisionWrite = writes.find((write) => write.kind === 'revision')
  assert.deepEqual(
    { ...revisionWrite.body, revisionId: undefined },
    {
      offerId: ids.annual,
      expectedPreviousRevision: 0,
      sourceCode: annual.code,
      terms: {
        version: 'termos-v2',
        sha256: 'a'.repeat(64),
        documentUrl: 'https://termos.example.invalid/v2',
      },
      guaranteeDays: 7,
      revisionId: undefined,
    },
  )
  await page.getByRole('button', { name: 'Publicar revisão 1', exact: true }).click()
  await dialog
    .getByLabel('Documento do aceite de preço (https)')
    .fill('https://aceites.example.invalid/preco')
  await dialog.getByLabel('SHA-256 do aceite de preço').fill('b'.repeat(64))
  await dialog
    .getByLabel('Documento da qualificação da entrega (https)')
    .fill('https://aceites.example.invalid/entrega')
  await dialog.getByLabel('SHA-256 da qualificação da entrega').fill('c'.repeat(64))
  await page.screenshot({ path: join(artifacts, 'publicar-revisao.png'), fullPage: true })
  await dialog.getByRole('button', { name: 'Registrar aceites e publicar', exact: true }).click()
  await dialog.getByRole('alert').filter({ hasText: 'Resposta do aceite' }).waitFor()
  await dialog.getByRole('button', { name: 'Registrar aceites e publicar', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  const approvalWrites = writes.filter((write) => write.kind === 'approval')
  assert.equal(approvalWrites.length, 3)
  assert.equal(approvalWrites[0].body.approvalId, approvalWrites[1].body.approvalId)
  assert.deepEqual(
    approvalWrites.map((write) => [write.body.kind, write.body.scope]),
    [
      ['pricing', 'homologation'],
      ['pricing', 'homologation'],
      ['delivery_qualification', 'homologation'],
    ],
  )
  const published = writes.find((write) => write.kind === 'publish')
  assert.equal(published.path, `/api/catalog/family-prices/revisions/${draftRevisionId}/publish`)
  assert.deepEqual(
    [published.body.pricingApprovalRecordRef, published.body.deliveryQualificationRecordRef],
    [approvalWrites[1].body.approvalId, approvalWrites[2].body.approvalId],
  )
  assert.equal(published.body.expectedHeadId, null)
  assert.deepEqual(approvalWrites[2].body.revisionIds, [draftRevisionId])
  await page.getByText('Revisão 1, publicada', { exact: false }).waitFor()
  await page.getByRole('button', { name: 'Retirar', exact: true }).click()
  await dialog.getByLabel('Motivo da retirada').fill('Termos em revisão.')
  await dialog.getByRole('button', { name: 'Retirar revisão', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(writes.find((write) => write.kind === 'withdraw').body.reason, 'Termos em revisão.')
  await page.getByText('Revisão 1, retirada', { exact: false }).waitFor()
  // Aceite registrado por engano: revogar pelo Admin, com motivo.
  await page.getByText('Aceites registrados nesta página (2)', { exact: true }).click()
  await page.getByRole('button', { name: 'Revogar', exact: true }).first().click()
  await dialog.getByLabel('Motivo da revogação').fill('Documento substituído.')
  await dialog.getByRole('button', { name: 'Revogar aceite', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  const revoke = writes.find((write) => write.kind === 'revoke')
  assert.equal(
    revoke.path,
    `/api/catalog/family-prices/approvals/${approvalWrites[1].body.approvalId}/revoke`,
  )
  assert.deepEqual(revoke.body, { reason: 'Documento substituído.' })
  await page.getByText('Revogado: Documento substituído.', { exact: true }).waitFor()
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, `revisoes-${width}.png`), fullPage: true })
  }
  assert.equal(
    requests
      .filter((request) => request.path.startsWith('/api/'))
      .every((request) => request.audience === 'kids'),
    true,
  )
  await page.setViewportSize({ width: 1024, height: 1000 })
  await page.getByRole('button', { name: 'Preparar rascunhos', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Preparar rascunhos', exact: true })
    .click()
  await page.getByRole('alert').filter({ hasText: 'Resposta temporariamente' }).waitFor()
  await page.getByRole('button', { name: 'Preparar rascunhos', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Preparar rascunhos', exact: true })
    .click()
  await page.getByText('Preparação confirmada', { exact: true }).waitFor()
  const preparations = requests.filter((request) => request.path.endsWith('/prepare'))
  assert.equal(preparations.length, 2)
  assert.deepEqual(preparations[0].body, preparations[1].body)
  assert.equal(receipts.size, 1)
  assert.equal(
    preparations.every((request) => request.audience === 'kids'),
    true,
  )
  await page.screenshot({ path: join(artifacts, 'preparacao-confirmada.png'), fullPage: true })
  // Seleção por nomes reais na UI; transporte simulado não qualifica o produtor Members.
  await page.getByRole('button', { name: 'Buscar bibliotecas', exact: true }).click()
  await page.getByText('Matemática criativa', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Próxima página de bibliotecas', exact: true }).click()
  await page.getByText('Bíblia e histórias', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Voltar ao início da busca', exact: true }).click()
  await page
    .getByRole('button', { name: 'Conferir preços de Matemática criativa', exact: true })
    .click()
  await page
    .getByText(/R\$\s*19,90/)
    .first()
    .waitFor()
  await page
    .getByText(/R\$\s*199,00/)
    .first()
    .waitFor()
  await page.getByRole('button', { name: 'Preparar biblioteca selecionada', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Preparar biblioteca', exact: true })
    .click()
  await page
    .getByText(
      'Biblioteca preparada. As duas ofertas estão selecionadas na gestão de revisões abaixo.',
      { exact: true },
    )
    .waitFor()
  const selectedTable = page.locator('table').filter({ hasText: 'Revisão vigente' })
  // O recibo confirma a preparação antes de o GET das revisões da biblioteca terminar.
  // A tabela anterior também tem duas linhas. Esperar as duas ofertas certas.
  assert.equal(librarySource.offers.length, 2)
  for (const { code } of librarySource.offers) {
    await selectedTable.locator(`tbody tr[data-offer="${code}"]`).waitFor()
  }
  assert.equal(await selectedTable.locator('tbody tr').count(), 2)
  const libraryPreparation = requests.filter((request) => request.path.endsWith('/prepare')).at(-1)
  assert.deepEqual(libraryPreparation.body.librarySelection, {
    libraryId: librarySource.library.libraryId,
    expectedFingerprint: librarySource.library.fingerprint,
  })
  assert.equal(receipts.size, 2)
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.screenshot({
      path: join(artifacts, `biblioteca-selecionada-${width}.png`),
      fullPage: true,
    })
    const dimensions = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }))
    assert.equal(
      dimensions.document <= dimensions.viewport,
      true,
      `Biblioteca selecionada em ${width}px: documento=${dimensions.document}, viewport=${dimensions.viewport}`,
    )
  }
  await page.getByRole('button', { name: 'Ver todas as ofertas', exact: true }).click()
  deferLoad = true
  const held = once(loadEvents, 'held', { signal: AbortSignal.timeout(15_000) })
  const sourceRequest = page.waitForRequest((request) =>
    request.url().includes('/family-prices/source'),
  )
  await page.getByRole('button', { name: 'Atualizar tabela', exact: true }).click()
  await sourceRequest
  await held
  await page.getByRole('button', { name: 'Selecionar Adultos', exact: true }).click()
  await page.getByText('O catálogo das famílias fica no Kids', { exact: true }).waitFor()
  if (pendingLoad) pendingLoad()
  assert.equal(
    await page.getByRole('button', { name: 'Conferir preparação', exact: true }).count(),
    0,
  )
  deferLoad = false
  await page.getByRole('button', { name: 'Abrir no Kids', exact: true }).click()
  await page.getByRole('heading', { name: 'O que cada compra entrega', exact: true }).waitFor()
  assert.equal(await page.getByText('Preparação confirmada', { exact: true }).count(), 0)
  const consoleTheme = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    foreground: getComputedStyle(document.body).color,
    primary: getComputedStyle(document.documentElement).getPropertyValue('--primary'),
  }))
  await page.emulateMedia({ colorScheme: 'dark' })
  assert.deepEqual(
    await page.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      foreground: getComputedStyle(document.body).color,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--primary'),
    })),
    consoleTheme,
  )
  await page.screenshot({ path: join(artifacts, 'catalogo-tema-console.png'), fullPage: true })
  assert.deepEqual(errors, [])
  console.log(
    'OK: tabela oficial com 4 ofertas base + 2 por biblioteca, catálogo digital incluído, UI com transporte simulado, pesquisa/paginação/seleção, revisões (criar, aceites com retomada, publicar, retirar), erro/retomada, mesma operação após perda de resposta, cinco larguras e isolamento entre comunidades.',
  )
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
