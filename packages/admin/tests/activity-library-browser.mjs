import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// P1-10: a tela "Bibliotecas" do Admin no navegador, com o BFF simulado pelo servidor da prova (a
// decisão real, a revisão por outra pessoa e o diagnóstico são provados no Members e no BFF).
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
const temp = mkdtempSync(join(tmpdir(), 'sz-activity-library-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/bibliotecas')
mkdirSync(artifacts, { recursive: true })

const ADMIN = 'a0000000-0000-4000-8000-000000000001'
const OTHER = 'a0000000-0000-4000-8000-000000000002'
const at = '2026-12-02T15:00:00.000Z'
const errors = []
const sha = (c) => c.repeat(64)

const library = {
  id: randomUUID(),
  slug: 'matematica-no-3-ano',
  title: 'Matemática no 3º ano',
  description: 'Atividades de criação com números.',
  curriculumFramework: 'BNCC',
  state: 'draft',
  version: 1,
  publishedAt: null,
  publishedActivityCount: 0,
  activityCount: 1,
  updatedAt: at,
}
const material = (audience, title) => ({
  id: randomUUID(),
  sha256: createHash('sha256').update(randomUUID()).digest('hex'),
  mime: 'application/json',
  bytes: 2048,
  audience,
  title,
  licenseRef: 'proprio',
  licenseNote: 'Feito pela equipe.',
  state: 'confirmed',
  createdAt: at,
  confirmedAt: at,
})
const materials = [
  material('learner', 'Projeto base do jogo'),
  material('reviewer', 'Solução do jogo'),
  material('learner', 'Ficha da etapa'),
]
const draft = {
  id: randomUUID(),
  activityId: randomUUID(),
  libraryId: library.id,
  version: 1,
  content: {
    title: 'Regra que muda o jogo',
    description: '',
    objectives: [],
    criteria: [],
    skillsPracticed: [],
    curricularReferences: [],
    startingInstructions: '',
    playtestProcedure: [],
    homeGuide: null,
    professionalGuide: null,
    variants: [],
  },
  state: 'active',
  updatedAt: at,
}
const previews = []
const reviews = []
const revisions = []
const saves = []
const reserves = []
let uploadedBytes = null
let loseReserveReply = true
let previewReady = false
let paginationVolume = null

/** HTTP double only: SQL separately proves ordering and actual authoring/rights. */
function cataloguePage(items, kind, libraryId, url) {
  const limit = Number(url.searchParams.get('limit') ?? 20)
  assert.ok(Number.isInteger(limit) && limit > 0 && limit <= 20)
  const after = url.searchParams.get('after')
  const cursor = after ? JSON.parse(after) : null
  if (cursor) {
    assert.equal(cursor.kind, kind)
    assert.equal(cursor.libraryId, libraryId)
  }
  const key = (item) => item.id ?? item.activityId
  const previous = cursor ? items.findIndex((item) => key(item) === cursor.id) : -1
  assert.ok(!cursor || previous >= 0, 'cursor fora do acervo da prova')
  const start = previous + 1
  const current = items.slice(start, start + limit)
  const hasMore = start + limit < items.length
  const last = current.at(-1)
  paginationVolume?.requests.push({ kind, after, size: current.length })
  return {
    items: current,
    hasMore,
    nextCursor: hasMore
      ? { kind, libraryId, createdAt: at.replace('.000Z', '.000000Z'), id: key(last) }
      : null,
  }
}

let server, browser
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/activity-libraries-browser.tsx',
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
    if (url.pathname === '/r2/put' && req.method === 'PUT') {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const bytes = Buffer.concat(chunks)
      // Como o R2: o corpo precisa bater com o SHA-256 assinado no cabeçalho.
      const declared = req.headers['x-amz-checksum-sha256']
      if (!declared || declared !== createHash('sha256').update(bytes).digest('base64')) {
        res.writeHead(400)
        return res.end()
      }
      uploadedBytes = bytes
      res.writeHead(200)
      return res.end()
    }
    if (url.pathname.startsWith('/api/activity-library')) {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      const path = url.pathname.replace('/api/activity-library', '')
      const method = req.method
      if (path === '/libraries')
        return send(cataloguePage(paginationVolume?.libraries ?? [library], 'libraries', null, url))
      if (path === `/libraries/${library.id}`) return send(library)
      const summary = {
        activityId: draft.activityId,
        libraryId: library.id,
        draftId: draft.id,
        draftVersion: draft.version,
        title: draft.content.title,
        currentRevisionId: revisions.find((r) => r.current)?.id ?? null,
        currentRevisionNumber: revisions.find((r) => r.current)?.number ?? null,
        updatedAt: at,
      }
      if (path === `/libraries/${library.id}/activities/${draft.activityId}`) return send(summary)
      if (path === `/libraries/${library.id}/activities`)
        return send(
          cataloguePage(paginationVolume?.activities ?? [summary], 'activities', library.id, url),
        )
      if (path === `/libraries/${library.id}/state`) {
        assert.equal(body.expectedVersion, library.version)
        assert.equal(body.action, 'publish')
        if (!revisions.some((r) => r.current && r.withdrawal === null))
          return send(
            {
              error: { code: 'LIBRARY_NOT_PUBLISHABLE', message: 'Publique uma atividade antes.' },
            },
            409,
          )
        Object.assign(library, {
          state: 'published',
          version: library.version + 1,
          publishedAt: at,
          publishedActivityCount: 1,
        })
        return send(library)
      }
      if (path === '/materials')
        return send(cataloguePage(paginationVolume?.materials ?? materials, 'materials', null, url))
      if (path === '/materials/reserve') {
        reserves.push(body)
        if (loseReserveReply) {
          loseReserveReply = false
          return send({ error: { code: 'SERVICE_UNAVAILABLE', message: 'Fora.' } }, 503)
        }
        const record = {
          id: randomUUID(),
          sha256: body.sha256,
          mime: body.mime,
          bytes: body.bytes,
          audience: body.audience,
          title: body.title,
          licenseRef: body.licenseRef,
          licenseNote: body.licenseNote,
          state: 'reserved',
          createdAt: at,
          confirmedAt: null,
        }
        materials.unshift(record)
        return send({
          material: record,
          upload: {
            url: `http://127.0.0.1:${server.address().port}/r2/put`,
            method: 'PUT',
            headers: {
              'content-type': record.mime,
              'x-amz-checksum-sha256': Buffer.from(record.sha256, 'hex').toString('base64'),
            },
          },
        })
      }
      if (path === '/materials/confirm') {
        const record = materials.find((m) => m.id === body.materialId)
        assert.equal(body.sha256, record.sha256)
        assert.ok(uploadedBytes)
        assert.equal(createHash('sha256').update(uploadedBytes).digest('hex'), record.sha256)
        Object.assign(record, { state: 'confirmed', confirmedAt: at })
        return send(record)
      }
      if (path === `/drafts/${draft.id}` && method === 'GET') return send(draft)
      if (path === `/drafts/${draft.id}` && method === 'PUT') {
        saves.push(body)
        if (body.expectedVersion !== draft.version)
          return send({ error: { code: 'VERSION_CONFLICT', message: 'Versão.' } }, 409)
        Object.assign(draft, { version: draft.version + 1, content: body.content })
        return send(draft)
      }
      if (path === `/drafts/${draft.id}/previews` && method === 'GET') return send(previews)
      if (path === `/drafts/${draft.id}/previews` && method === 'POST') {
        assert.equal(body.expectedVersion, draft.version)
        const preview = {
          id: randomUUID(),
          draftId: draft.id,
          draftVersion: draft.version,
          libraryVersion: library.version,
          contentSha256: sha(previewReady ? 'b' : 'a'),
          ready: previewReady,
          issues: previewReady
            ? []
            : [
                {
                  code: 'CURRICULAR_REFERENCE_REQUIRED',
                  path: ['curricularReferences'],
                  message: 'A biblioteca pede uma referência da BNCC.',
                },
              ],
          createdAt: new Date(Date.parse(at) + previews.length * 1000).toISOString(),
        }
        previews.unshift(preview)
        if (preview.ready)
          reviews.push({
            id: randomUUID(),
            previewId: preview.id,
            contentSha256: preview.contentSha256,
            reviewerId: OTHER,
            decision: 'approved',
            summary: 'O projeto base não tem a regra e a solução cumpre.',
            criteria: [],
            createdAt: at,
          })
        return send(preview, 201)
      }
      const reviewList = path.match(/^\/previews\/([^/]+)\/reviews$/)
      if (reviewList) return send(reviews.filter((r) => r.previewId === reviewList[1]))
      if (path === `/activities/${draft.activityId}/revisions`) return send(revisions)
      if (path === `/drafts/${draft.id}/publish`) {
        const preview = previews[0]
        const review = reviews.find((r) => r.id === body.reviewId)
        assert.equal(body.previewId, preview.id)
        assert.equal(body.contentSha256, preview.contentSha256)
        assert.equal(review.reviewerId, OTHER)
        assert.equal(body.expectedCurrentRevisionId, null)
        const revision = {
          id: randomUUID(),
          activityId: draft.activityId,
          libraryId: library.id,
          number: 1,
          title: draft.content.title,
          contentSha256: preview.contentSha256,
          previewId: preview.id,
          reviewId: review.id,
          publishedBy: ADMIN,
          approvedBy: OTHER,
          publishedAt: at,
          current: true,
          withdrawal: null,
        }
        revisions.push(revision)
        return send(revision, 201)
      }
      return send({ error: { message: `Rota não prevista pela prova: ${path}` } }, 404)
    }
    if (url.pathname === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(css)
    }
    if (url.pathname.startsWith('/images/') || /\.(webp|svg)$/.test(url.pathname)) {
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
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/bibliotecas`)
  await page.getByRole('heading', { name: 'Bibliotecas de atividades', exact: true }).waitFor()

  async function shoot(name) {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
      const wide = fits
        ? []
        : await page.evaluate(() =>
            [...document.querySelectorAll('body *')]
              .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
              .slice(0, 6)
              .map(
                (el) =>
                  `${el.tagName}.${String(el.className).slice(0, 80)} ${Math.round(el.getBoundingClientRect().right)}`,
              ),
          )
      assert.equal(fits, true, `rolagem horizontal em ${name} com ${width}px: ${wide.join(' | ')}`)
      await page.screenshot({ path: join(artifacts, `${name}-${width}.png`), fullPage: true })
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
  }
  await page.getByRole('button', { name: 'Matemática no 3º ano', exact: true }).waitFor()
  await shoot('bibliotecas-lista')

  // Publicar a biblioteca sem atividade publicada mostra a recusa do servidor.
  await page.getByRole('button', { name: 'Matemática no 3º ano', exact: true }).click()
  await page.getByRole('button', { name: 'Publicar a biblioteca', exact: true }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Publicar', exact: true }).click()
  await page.getByText('Publique uma atividade antes.', { exact: true }).waitFor()
  await dialog.waitFor({ state: 'detached' })

  // Rascunho: critério autoral, objetivo, referência, variante com duas etapas.
  await page.getByRole('button', { name: 'Regra que muda o jogo', exact: true }).click()
  await page.getByText('Versão 1', { exact: false }).waitFor()
  await page.getByRole('button', { name: 'Adicionar critério', exact: true }).click()
  await page.getByLabel('Enunciado', { exact: true }).fill('A regra nova muda o placar.')
  await page.getByLabel('Como se confere', { exact: true }).selectOption('editorial_observation')
  await page.getByLabel('Pede mudança autoral (o projeto base não cumpre)').check()
  await page.getByRole('button', { name: 'Adicionar objetivo', exact: true }).click()
  await page.getByLabel('Resultado observável', { exact: true }).fill('O placar segue a regra.')
  await page.getByRole('group', { name: 'Objetivo 1' }).getByRole('checkbox').check()
  await page.getByLabel('Como experimentar', { exact: true }).fill('Jogar\nConferir o placar')
  await page.getByRole('button', { name: 'Adicionar variante', exact: true }).click()
  await page.getByLabel('Nome da variante', { exact: true }).fill('Em casa no computador')
  await page.getByLabel('Mudanças pedidas', { exact: true }).fill('Criar a regra do placar')
  const baseline = page.getByRole('group', { name: 'Projeto base (o que a criança recebe)' })
  await baseline
    .getByLabel('Arquivo')
    .selectOption({ label: 'Projeto base do jogo (application/json)' })
  const solution = page.getByRole('group', { name: 'Solução (só a revisão vê)' })
  await solution.getByLabel('Arquivo').selectOption({ label: 'Solução do jogo (application/json)' })
  await page.getByRole('button', { name: 'Adicionar etapa', exact: true }).click()
  await page.getByRole('button', { name: 'Adicionar etapa', exact: true }).click()
  const step1 = page.getByRole('group', { name: 'Etapa 1', exact: true })
  await step1.getByLabel('Título da etapa').fill('Construir a regra')
  await page
    .getByRole('group', { name: 'Etapa 1: Construir a regra' })
    .getByLabel('O que a criança faz')
    .selectOption('project')
  const step2 = page.getByRole('group', { name: 'Etapa 2', exact: true })
  await step2.getByLabel('O que a criança faz').selectOption('playtest')
  await page
    .getByRole('group', { name: 'Etapa 2', exact: true })
    .getByLabel('Documento da criança')
    .selectOption({ label: 'Ficha da etapa (application/json)' })
  await page.getByText('Mudanças não salvas', { exact: true }).waitFor()
  await shoot('bibliotecas-rascunho')
  await page.getByRole('button', { name: 'Salvar o rascunho', exact: true }).click()
  await page.getByText('Rascunho salvo.', { exact: true }).waitFor()
  const saved = saves.at(-1)
  assert.equal(saved.expectedVersion, 1)
  assert.equal(saved.content.criteria[0].requiresAuthorialChange, true)
  assert.deepEqual(saved.content.objectives[0].criterionIds, [saved.content.criteria[0].id])
  assert.deepEqual(saved.content.playtestProcedure, ['Jogar', 'Conferir o placar'])
  const savedVariant = saved.content.variants[0]
  assert.equal(savedVariant.baseline.materialId, materials[0].id)
  assert.equal(savedVariant.solution.materialId, materials[1].id)
  assert.equal(savedVariant.steps[0].workspace.kind, 'project')
  assert.equal(savedVariant.steps[0].workspace.start.project.materialId, materials[0].id)
  assert.deepEqual(savedVariant.steps[1].workspace, {
    kind: 'playtest',
    projectStepId: savedVariant.steps[0].id,
  })
  assert.equal(savedVariant.steps[1].learnerDocument.materialId, materials[2].id)

  // Prévia com falta, depois a prévia pronta com a aprovação de outra pessoa e a publicação.
  await page.getByRole('button', { name: 'Gerar a prévia', exact: true }).click()
  await page.getByText('Falta a referência curricular', { exact: true }).waitFor()
  previewReady = true
  await page.getByRole('button', { name: 'Gerar a prévia', exact: true }).click()
  await page.getByText('Prévia aprovada. Pode publicar.', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Publicar a atividade', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Publicar', exact: true }).click()
  await page.getByText('Atividade publicada.', { exact: true }).waitFor()
  await page.getByText('Vigente', { exact: true }).waitFor()
  await shoot('bibliotecas-publicada')

  // A biblioteca agora publica.
  await page.getByRole('button', { name: 'Voltar à biblioteca', exact: true }).click()
  await page.getByRole('button', { name: 'Publicar a biblioteca', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Publicar', exact: true }).click()
  await page.getByText('Biblioteca publicada.', { exact: true }).waitFor()

  // Material: resposta perdida, nova tentativa com o mesmo pedido, envio direto e confirmação.
  await page.getByRole('tab', { name: 'Materiais', exact: true }).click()
  const filePath = join(temp, 'guia-da-familia.pdf')
  writeFileSync(filePath, `%PDF-1.4 guia ${randomUUID()}`)
  await page.getByLabel('Arquivo', { exact: true }).setInputFiles(filePath)
  await page.getByLabel('Para quem', { exact: true }).selectOption('guardian')
  await page.getByLabel('Licença', { exact: true }).fill('CC-BY-4.0')
  await page.getByLabel('Nota da licença', { exact: true }).fill('Escrito pela equipe.')
  await page.getByRole('button', { name: 'Enviar material', exact: true }).click()
  await page.getByText('As bibliotecas não responderam.', { exact: false }).waitFor()
  await page.getByRole('button', { name: 'Enviar material', exact: true }).click()
  await page.getByText('Material enviado e confirmado.', { exact: true }).waitFor()
  assert.equal(reserves.length, 2)
  assert.equal(reserves[0].requestId, reserves[1].requestId)
  assert.equal(
    reserves[1].sha256,
    createHash('sha256').update(readFileSync(filePath)).digest('hex'),
  )
  assert.equal(reserves[1].audience, 'guardian')
  await shoot('bibliotecas-materiais')

  // FAM27: three dynamic catalogues have 201 rows, reached by deliberate bounded clicks.
  // This mode exists only in the HTTP fixture; no production gate/permission is replaced.
  library.title = 'Biblioteca de paginação 201'
  library.activityCount = 201
  draft.content = { ...draft.content, title: 'Atividade de paginação 201' }
  draft.version += 1
  paginationVolume = {
    libraries: [
      ...Array.from({ length: 200 }, (_, index) => ({
        ...library,
        id: randomUUID(),
        slug: `pagina-${index + 1}`,
        title: `Biblioteca de paginação ${index + 1}`,
        activityCount: 0,
        publishedActivityCount: 0,
      })),
      library,
    ],
    activities: [
      ...Array.from({ length: 200 }, (_, index) => ({
        activityId: randomUUID(),
        libraryId: library.id,
        draftId: randomUUID(),
        draftVersion: 1,
        title: `Atividade de paginação ${index + 1}`,
        currentRevisionId: null,
        currentRevisionNumber: null,
        updatedAt: at,
      })),
      {
        activityId: draft.activityId,
        libraryId: library.id,
        draftId: draft.id,
        draftVersion: draft.version,
        title: draft.content.title,
        currentRevisionId: revisions.find((revision) => revision.current)?.id ?? null,
        currentRevisionNumber: revisions.find((revision) => revision.current)?.number ?? null,
        updatedAt: at,
      },
    ],
    materials: Array.from({ length: 201 }, (_, index) =>
      material('guardian', `Material de paginação ${index + 1}`),
    ),
    requests: [],
  }
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/bibliotecas`)
  await page.getByRole('button', { name: 'Biblioteca de paginação 1', exact: true }).waitFor()
  assert.equal(
    paginationVolume.requests.filter((request) => request.kind === 'libraries').length,
    1,
  )
  for (let index = 0; index < 10; index++) {
    await page.getByRole('button', { name: 'Ver mais bibliotecas', exact: true }).click()
    const last = Math.min((index + 2) * 20, 201)
    await page
      .getByRole('button', { name: `Biblioteca de paginação ${last}`, exact: true })
      .waitFor()
  }
  await page.getByRole('button', { name: library.title, exact: true }).click()
  await page.getByRole('button', { name: 'Atividade de paginação 1', exact: true }).waitFor()
  assert.equal(
    paginationVolume.requests.filter((request) => request.kind === 'activities').length,
    1,
  )
  for (let index = 0; index < 10; index++) {
    await page.getByRole('button', { name: 'Ver mais atividades', exact: true }).click()
    const last = Math.min((index + 2) * 20, 201)
    await page
      .getByRole('button', { name: `Atividade de paginação ${last}`, exact: true })
      .waitFor()
  }
  assert.equal(await page.locator('tbody tr').count(), 201)
  await page.getByRole('button', { name: draft.content.title, exact: true }).click()
  await page.getByLabel('Guia da família', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Ver mais materiais', exact: true }).waitFor()
  assert.equal(
    paginationVolume.requests.filter((request) => request.kind === 'materials').length,
    1,
  )
  for (let index = 0; index < 10; index++) {
    await page.getByRole('button', { name: 'Ver mais materiais', exact: true }).click()
    const last = Math.min((index + 2) * 20, 201)
    await page
      .locator('#draft-home-guide')
      .getByRole('option', {
        name: `Material de paginação ${last} (application/json)`,
        exact: true,
      })
      .waitFor({ state: 'attached' })
  }
  const selected = paginationVolume.materials.at(-1)
  await page.getByLabel('Guia da família', { exact: true }).selectOption(selected.id)
  const expectedVersion = draft.version
  await page.getByRole('button', { name: 'Salvar o rascunho', exact: true }).click()
  await page.getByText('Rascunho salvo.', { exact: true }).waitFor()
  assert.equal(saves.at(-1).expectedVersion, expectedVersion)
  assert.deepEqual(saves.at(-1).content.homeGuide, {
    kind: 'home_guide',
    materialId: selected.id,
    sha256: selected.sha256,
  })
  await page.getByRole('tab', { name: 'Materiais', exact: true }).click()
  await page.getByText(selected.title, { exact: true }).waitFor()
  assert.equal(await page.locator('tbody tr').count(), 201)
  for (const kind of ['libraries', 'activities', 'materials']) {
    const requests = paginationVolume.requests.filter((request) => request.kind === kind)
    assert.equal(requests.length, 11, `${kind}: somente uma chamada inicial e dez continuações`)
    assert.ok(requests.every((request) => request.size <= 20))
  }
  await page.getByText(selected.title, { exact: true }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(artifacts, 'bibliotecas-paginacao-201.png'), fullPage: false })

  assert.deepEqual(errors, [])
  console.log(
    'OK: autoria/publicação/upload preservados e cinco larguras; FAM27 alcança biblioteca, atividade e material 201 com onze páginas de até 20, sem fetch-all, e salva a referência escolhida com versão/SHA.',
  )
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
