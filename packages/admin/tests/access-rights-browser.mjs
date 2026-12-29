import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// P1-03: a tela "Direitos de acesso" do Admin no navegador, com o BFF simulado pelo servidor da
// prova (os contratos do Members são provados nas baterias do pacote).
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
const temp = mkdtempSync(join(tmpdir(), 'sz-access-rights-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/direitos')
mkdirSync(artifacts, { recursive: true })

const profileId = randomUUID()
const state = {
  profileId,
  sources: [],
  grants: [],
  allocations: [],
  works: [],
  decisions: [],
}
const grantOperations = []
const revokes = []
let loseGrantReply = true
const errors = []
let server, browser
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/access-rights-browser.tsx',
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
      if (url.pathname === `/api/access-rights/profiles/${profileId}`) return send(state)
      if (url.pathname === '/api/access-rights/shadow')
        return send({
          since: '2026-11-24T12:00:00.000Z',
          counts: [
            { surface: 'tools_access', outcome: 'legacy_only', total: 3 },
            { surface: 'tools_access', outcome: 'agree_denied', total: 5 },
          ],
          samples: [],
        })
      if (url.pathname === '/api/access-rights/legacy-inventory')
        return send({
          generatedAt: '2026-12-01T12:00:00.000Z',
          totals: {
            kids_journey: { rights: 12, groups: 1 },
            kids_free_tool: { rights: 7, groups: 2 },
            needs_review: { rights: 1, groups: 1 },
          },
          groups: [],
        })
      if (url.pathname === '/api/access-rights/coverage')
        return send(
          state.grants.some((grant) => grant.status === 'active')
            ? { state: 'covered', validUntil: '2026-12-31T02:59:59.000Z' }
            : { state: 'not_covered' },
        )
      if (url.pathname === '/api/access-rights/manual-grants') {
        assert.equal(body.profileId, profileId)
        assert.deepEqual(body.resource, { kind: 'arquipelago', worldRef: 'vagalume' })
        grantOperations.push(body.operationId)
        if (!state.sources.length) {
          const sourceId = randomUUID()
          state.sources.push({
            kind: 'manual',
            id: sourceId,
            version: 1,
            state: 'confirmed',
            updatedAt: '2026-12-01T12:00:00.000Z',
            ending: null,
            manual: {
              reason: body.reason,
              createdAt: '2026-12-01T12:00:00.000Z',
              revokedAt: null,
              revokeReason: null,
            },
          })
          state.grants.push({
            id: randomUUID(),
            source: { kind: 'manual', id: sourceId },
            resource: body.resource,
            actions: body.actions,
            startsAt: '2026-12-01T12:00:00.000Z',
            endsAt: body.endsAt,
            status: 'active',
          })
        }
        // Resposta perdida depois da escrita: o retry usa a mesma operação e não duplica.
        if (loseGrantReply) {
          loseGrantReply = false
          return send({ error: { message: 'Resposta temporariamente indisponível.' } }, 503)
        }
        return send({ operationId: body.operationId, version: 1 })
      }
      const revoke = url.pathname.match(/^\/api\/access-rights\/manual-grants\/([^/]+)\/revoke$/)
      if (revoke) {
        revokes.push(body)
        state.sources[0].state = 'revoked'
        state.sources[0].ending = { cause: body.cause, endedAt: '2026-12-02T12:00:00.000Z' }
        for (const grant of state.grants) grant.status = 'revoked'
        return send({ operationId: body.operationId, version: 2 })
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
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/membros/direitos`)
  await page.getByRole('heading', { name: 'Direitos de acesso', exact: true }).waitFor()
  await page.getByText('Só a regra antiga libera: ', { exact: false }).waitFor()
  await page.locator('[data-class="kids_journey"]').waitFor()

  // Identificador inválido não consulta.
  await page.getByLabel('Perfil da criança').fill('nao-e-um-perfil')
  await page.getByRole('button', { name: 'Consultar perfil', exact: true }).click()
  await page.getByText('Informe o identificador do perfil (UUID).', { exact: true }).waitFor()

  await page.getByLabel('Perfil da criança').fill(profileId)
  await page.getByRole('button', { name: 'Consultar perfil', exact: true }).click()
  await page.getByText('Nenhuma fonte de acesso para este perfil.', { exact: false }).waitFor()
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await page.getByText('Sem cobertura atual.', { exact: true }).waitFor()

  // A tela de Direitos é só consulta: conceder e revogar ficam na ficha da família.
  assert.equal(
    await page.getByRole('button', { name: 'Conceder acesso manual', exact: true }).count(),
    0,
  )
  await page.goto(
    `http://127.0.0.1:${server.address().port}/admin/membros/direitos?perfil=${profileId}`,
  )
  await page.getByText('Nenhuma fonte de acesso para este perfil.', { exact: false }).waitFor()

  // Concessão manual na ficha: motivo obrigatório; resposta perdida; retry com a mesma operação.
  await page.getByRole('button', { name: 'Conceder acesso manual', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Conceder', exact: true }).click()
  await dialog.getByText('Escreva o motivo (pelo menos 3 letras).', { exact: true }).waitFor()
  await dialog.getByLabel('Motivo').fill('Homologação do Arquipélago')
  await dialog.getByRole('button', { name: 'Conceder', exact: true }).click()
  await dialog.getByText('Resposta temporariamente indisponível.', { exact: false }).waitFor()
  await dialog.getByRole('button', { name: 'Conceder', exact: true }).click()
  await dialog.waitFor({ state: 'detached' })
  assert.equal(grantOperations.length, 2)
  assert.equal(grantOperations[0], grantOperations[1])
  const manual = page.locator('[data-source="manual"]')
  await manual.getByText('Concessão da equipe', { exact: true }).waitFor()
  await manual.getByText('Homologação do Arquipélago', { exact: true }).waitFor()
  await manual.getByText('Arquipélago Vagalume', { exact: false }).waitFor()
  await manual.getByText('Vigente', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Conferir', exact: true }).click()
  await page.getByText('Coberto até', { exact: false }).waitFor()

  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `rolagem horizontal em ${width}px`,
    )
    await page.screenshot({ path: join(artifacts, `direitos-${width}.png`), fullPage: true })
  }
  await page.setViewportSize({ width: 1440, height: 1000 })

  // Revogação com causa: o fim comercial abre continuidade; a tela mostra encerrada.
  await manual.getByRole('button', { name: 'Revogar', exact: true }).click()
  const revokeDialog = page.getByRole('dialog')
  await revokeDialog.getByLabel('Causa').selectOption('security_revoked')
  await revokeDialog.getByLabel('Motivo').fill('Conta comprometida')
  await revokeDialog.getByRole('button', { name: 'Revogar', exact: true }).click()
  await revokeDialog.waitFor({ state: 'detached' })
  assert.deepEqual(
    revokes.map((item) => [item.cause, item.reason]),
    [['security_revoked', 'Conta comprometida']],
  )
  await manual.getByText('Revogada por segurança', { exact: true }).waitFor()
  assert.equal(await manual.getByRole('button', { name: 'Revogar', exact: true }).count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'OK: consulta do perfil, cobertura, concessão manual com motivo e retomada pela mesma operação, revogação por segurança, sombra, inventário e cinco larguras.',
  )
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
