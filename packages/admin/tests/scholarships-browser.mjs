import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// P1-09: a tela "Bolsas" do Admin no navegador, com o BFF simulado pelo servidor da prova (os
// contratos e a decisão real são provados nas baterias do Members, do Gateway e do BFF).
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
const temp = mkdtempSync(join(tmpdir(), 'sz-scholarships-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/bolsas')
mkdirSync(artifacts, { recursive: true })

const ADMIN = 'a0000000-0000-4000-8000-000000000001'
const OTHER = 'a0000000-0000-4000-8000-000000000002'
const JUSTIFICATION = 'Justificativa restrita da equipe sobre a família.'
const at = '2027-01-10T15:00:00.000Z'
const programs = []
const awards = []
const history = new Map()
const nominations = []
const approvals = []
let loseNominationReply = true
let conflictOnApprove = true
const errors = []

function program(body) {
  return {
    id: randomUUID(),
    owner: body.owner,
    name: body.program.name,
    criteria: body.program.criteria,
    eligibility: body.program.eligibility,
    scope: body.program.scope,
    renewal: body.program.renewal,
    state: 'draft',
    version: 1,
    budgets: [],
    counts: { pending: 0, active: 0 },
    createdAt: at,
    updatedAt: at,
  }
}
function award(programId, requestedBy, profileIds) {
  const source = programs.find((entry) => entry.id === programId)
  assert.ok(source)
  const item = {
    id: randomUUID(),
    programId,
    programName: programs.find((entry) => entry.id === programId)?.name ?? 'Bolsa',
    familyId: randomUUID(),
    profileIds,
    scope: structuredClone(source.scope),
    renewal: structuredClone(source.renewal),
    state: 'pending',
    version: 1,
    requestedBy,
    decidedBy: null,
    decidedAt: null,
    period: null,
    renewalsUsed: 0,
    renewable: false,
    createdAt: at,
    updatedAt: at,
  }
  awards.push(item)
  history.set(item.id, [
    { operationId: randomUUID(), kind: 'award_nominate', actorUserId: requestedBy, at },
  ])
  return item
}
const counts = (entry) => ({
  pending: awards.filter((item) => item.programId === entry.id && item.state === 'pending').length,
  active: awards.filter((item) => item.programId === entry.id && item.state === 'active').length,
})

let server, browser
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/scholarships-browser.tsx',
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
      const path = url.pathname
      if (path === '/api/scholarships/programs' && req.method === 'GET')
        return send(programs.map((entry) => ({ ...entry, counts: counts(entry) })))
      if (path === '/api/scholarships/programs' && req.method === 'POST') {
        assert.deepEqual(body.owner, { kind: 'platform' })
        assert.equal(body.program.scope.periodMonths, 6)
        const created = program(body)
        programs.push(created)
        return send(created)
      }
      const budget = path.match(/^\/api\/scholarships\/programs\/([^/]+)\/budgets$/)
      if (budget) {
        const entry = programs.find((item) => item.id === budget[1])
        assert.equal(body.expectedVersion, entry.version)
        entry.budgets.push({
          id: randomUUID(),
          programId: entry.id,
          ...body.budget,
          placesReserved: 0,
          amountReservedCents: 0,
          version: 1,
        })
        entry.version += 1
        return send(entry)
      }
      const state = path.match(/^\/api\/scholarships\/programs\/([^/]+)\/state$/)
      if (state) {
        const entry = programs.find((item) => item.id === state[1])
        entry.state = body.state
        entry.version += 1
        // Indicação de outra pessoa da equipe já esperando a análise.
        if (body.state === 'active') {
          award(entry.id, OTHER, [randomUUID()])
          // O programa muda após a indicação: a análise deve conservar seis meses e duas renovações.
          entry.scope = {
            ...entry.scope,
            benefits: { ...entry.scope.benefits, game: true },
            periodMonths: 3,
          }
          entry.renewal = { kind: 'none' }
        }
        return send(entry)
      }
      if (path === '/api/scholarships/awards' && req.method === 'POST') {
        assert.equal(body.justification, JUSTIFICATION)
        nominations.push(body.operationId)
        if (!awards.some((item) => item.requestedBy === ADMIN))
          award(body.programId, ADMIN, body.profileIds)
        if (loseNominationReply) {
          loseNominationReply = false
          return send({ error: { message: 'Resposta temporariamente indisponível.' } }, 503)
        }
        return send(awards.find((item) => item.requestedBy === ADMIN))
      }
      if (path === '/api/scholarships/awards') {
        const filter = url.searchParams.get('filter')
        const closed = ['rejected', 'canceled', 'revoked', 'ended']
        const items = awards.filter((item) =>
          filter === 'closed'
            ? closed.includes(item.state)
            : filter === 'expiring'
              ? false
              : item.state === filter,
        )
        return send({ items, nextCursor: null })
      }
      const decision = path.match(/^\/api\/scholarships\/awards\/([^/]+)\/decisions\/([a-z]+)$/)
      if (decision) {
        const item = awards.find((entry) => entry.id === decision[1])
        assert.equal(decision[2], 'approve')
        assert.notEqual(item.requestedBy, ADMIN)
        approvals.push(body.operationId)
        if (conflictOnApprove) {
          conflictOnApprove = false
          return send({ error: { code: 'SCHOLARSHIP_VERSION_CONFLICT', message: 'Versão.' } }, 409)
        }
        Object.assign(item, {
          state: 'active',
          version: item.version + 1,
          decidedBy: ADMIN,
          decidedAt: at,
          period: { index: 1, startsAt: at, endsAt: '2027-07-10T15:00:00.000Z' },
        })
        const entry = programs.find((p) => p.id === item.programId)
        entry.budgets[0].placesReserved += 1
        history
          .get(item.id)
          .push({ operationId: body.operationId, kind: 'award_approve', actorUserId: ADMIN, at })
        return send(item)
      }
      const detail = path.match(/^\/api\/scholarships\/awards\/([^/]+)\/(history|restricted)$/)
      if (detail) {
        const item = awards.find((entry) => entry.id === detail[1])
        if (detail[2] === 'history') return send(history.get(item.id))
        return send({
          award: item,
          notes: [{ kind: 'nomination', text: JUSTIFICATION, authorUserId: item.requestedBy, at }],
        })
      }
      if (path === '/api/scholarships/finance')
        return send({
          generatedAt: at,
          programs: programs.map((entry) => ({
            programId: entry.id,
            name: entry.name,
            ownerKind: 'platform',
            state: entry.state,
            activeAwards: counts(entry).active,
            pendingAwards: counts(entry).pending,
            budgets: entry.budgets.map((item) => ({
              budgetId: item.id,
              startsOn: item.startsOn,
              endsOn: item.endsOn,
              placesLimit: item.placesLimit,
              placesReserved: item.placesReserved,
              amountLimitCents: item.amountLimitCents,
              amountReservedCents: item.amountReservedCents,
            })),
          })),
        })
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
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/bolsas`)
  await page.getByRole('heading', { name: 'Bolsas', exact: true }).waitFor()
  await page.getByText('Nenhum programa ainda.', { exact: false }).waitFor()

  // Programa novo: campos obrigatórios e criação em preparação, sem orçamento.
  await page.getByRole('button', { name: 'Novo programa', exact: true }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Criar programa', exact: true }).click()
  await dialog.getByText('Preencha nome, critérios', { exact: false }).waitFor()
  await dialog.getByLabel('Nome que a família vê').fill('Bolsa Jornada Sistema Zero')
  await dialog
    .getByLabel('Critérios educacionais')
    .fill('Criança com interesse em criação e família sem condição de pagar.')
  await dialog.getByLabel('Quem pode receber').fill('Famílias diretas')
  await dialog.getByLabel('Renovações pela equipe').selectOption('2')
  await dialog.getByRole('button', { name: 'Criar programa', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  const card = page.locator('[data-program]').first()
  await card.getByText('Em preparação', { exact: true }).waitFor()
  await card.getByText('Sem orçamento', { exact: false }).waitFor()

  // Orçamento de uma vaga e abertura do programa.
  await card.getByRole('button', { name: 'Novo orçamento', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Início da janela').fill('2027-01-01')
  await dialog.getByLabel('Fim da janela (dia não incluído)').fill('2028-01-01')
  await dialog.getByLabel('Vagas (deixe vazio para não limitar por vagas)').fill('1')
  await dialog.getByRole('button', { name: 'Criar orçamento', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  await card.getByText('0 de 1', { exact: true }).waitFor()
  await card.getByRole('button', { name: 'Abrir para indicações', exact: true }).click()
  await card.getByText('Aberto', { exact: true }).waitFor()

  // Indicação: resposta perdida e nova tentativa com a mesma operação.
  await page.getByRole('button', { name: 'Indicar criança', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Perfis da mesma família').fill(randomUUID())
  await dialog.getByLabel('Justificativa').fill(JUSTIFICATION)
  await dialog.getByRole('button', { name: 'Indicar', exact: true }).click()
  await dialog.getByText('Resposta temporariamente indisponível.', { exact: false }).waitFor()
  await dialog.getByRole('button', { name: 'Indicar', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(nominations.length, 2)
  assert.equal(nominations[0], nominations[1])

  // Análise: a própria indicação não pode ser aprovada; a de outra pessoa sim, após conflito.
  await page.getByRole('tab', { name: 'Em análise', exact: true }).click()
  const own = page.locator(`[data-award="${awards.find((item) => item.requestedBy === ADMIN).id}"]`)
  const others = page.locator(
    `[data-award="${awards.find((item) => item.requestedBy === OTHER).id}"]`,
  )
  await own.waitFor()
  assert.equal(await own.getByRole('button', { name: 'Aprovar', exact: true }).isDisabled(), true)
  await others.getByRole('button', { name: 'Aprovar', exact: true }).click()
  dialog = page.getByRole('dialog')
  const terms = dialog.getByRole('region', { name: 'Termos da indicação' })
  await terms.getByText('6 meses', { exact: true }).waitFor()
  await terms.getByText('Até 2 renovações', { exact: false }).waitFor()
  await terms.getByText('Todos os cursos da Jornada do Criador', { exact: true }).waitFor()
  assert.equal(programs[0].scope.periodMonths, 3)
  assert.equal(programs[0].renewal.kind, 'none')
  assert.equal((await terms.innerText()).includes('Arquipélago Vagalume'), false)
  assert.equal((await terms.innerText()).includes(JUSTIFICATION), false)
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await terms.evaluate((element) => element.scrollWidth <= element.clientWidth),
      true,
      `termos da aprovação cortados em ${width}px`,
    )
    await page.screenshot({
      path: join(artifacts, `bolsas-aprovacao-termos-${width}.png`),
      fullPage: true,
    })
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  await dialog.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await dialog.getByText('Outra pessoa da equipe mudou este registro', { exact: false }).waitFor()
  await dialog.getByRole('button', { name: 'Aprovar', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(approvals.length, 2)
  assert.equal(approvals[0], approvals[1])

  // Ativa: histórico com o texto restrito só no bloco da administração.
  await page.getByRole('tab', { name: 'Ativas', exact: true }).click()
  const active = page.locator('[data-state="active"]').first()
  await active.getByText('Ativa', { exact: true }).waitFor()
  await active.getByRole('button', { name: 'Histórico', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByText('Aprovação', { exact: true }).waitFor()
  await dialog
    .getByRole('region', { name: 'Termos da indicação' })
    .getByText('6 meses', { exact: true })
    .waitFor()
  await dialog.locator('[data-restricted]').getByText(JUSTIFICATION, { exact: true }).waitFor()
  await dialog.getByRole('button', { name: 'Fechar', exact: true }).first().click()
  await dialog.waitFor({ state: 'detached' })

  // Resumo financeiro: só totais; a justificativa não aparece em lugar nenhum da tela.
  await page.getByRole('tab', { name: 'Resumo financeiro', exact: true }).click()
  await page.locator('[data-finance]').first().getByText('1 de 1', { exact: true }).waitFor()
  assert.equal((await page.locator('body').innerText()).includes(JUSTIFICATION), false)

  for (const tab of ['Programas', 'Em análise', 'Resumo financeiro'])
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.getByRole('tab', { name: tab, exact: true }).click()
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `rolagem horizontal em ${tab} com ${width}px`,
      )
      await page.screenshot({
        path: join(artifacts, `bolsas-${tab.toLowerCase().replaceAll(' ', '-')}-${width}.png`),
        fullPage: true,
      })
    }
  assert.deepEqual(errors, [])
  console.log(
    'OK: programa, orçamento, abertura, indicação retomada pela mesma operação, aprovação só por outra pessoa com conflito de versão, histórico restrito, resumo financeiro sem texto restrito e cinco larguras.',
  )
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
