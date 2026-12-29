import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { EventEmitter, once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertKidsBrowserFonts,
  loadKidsBrowserFonts,
} from '../../community-kids/tests/fixtures/kids-browser-fonts.mjs'

// Real parent components and CSS. Transport fixtures do not replace Auth/SQL qualification.
const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..'),
  appRoot = resolve(here, '..')
const app = createRequire(new URL('../package.json', import.meta.url)),
  studio = createRequire(new URL('../../studio/package.json', import.meta.url))
const { chromium } = studio('playwright-core')
const postcss = createRequire(app.resolve('@tailwindcss/postcss'))('postcss')
const from = resolve(appRoot, 'src/app/globals.css')
const css = (
  await postcss([app('@tailwindcss/postcss')({ base: appRoot })]).process(
    readFileSync(from, 'utf8'),
    { from },
  )
).css
const fonts = await loadKidsBrowserFonts()
const temp = mkdtempSync(join(tmpdir(), 'sz-parent-consent-browser-')),
  artifacts = resolve(root, '.cache/fase1-familias/autorizacoes-pais')
mkdirSync(artifacts, { recursive: true })
writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
const parentId = '22222222-aaaa-4222-8222-222222222222',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  firstProfile = '44444444-aaaa-4444-8444-444444444444'
const timestamp = '2026-11-30T12:00:00.000Z'
const records = new Map(),
  receipts = new Map(),
  policies = new Map(),
  requests = [],
  errors = []
const events = new EventEmitter()
let failRead = true,
  globalNegative = true,
  loseWithdrawal = true,
  loseAllow = true,
  conflict = true,
  reauth = false,
  otherNegative = false,
  policyUnavailable = false,
  deferProfile = null,
  pendingRead
let server, browser, page
function policy(kind) {
  if (!policies.has(kind))
    policies.set(kind, {
      id: randomUUID(),
      purpose: 'live_camera',
      contextKind: kind,
      policyVersion: '1',
      textVersion: '1',
      textBody:
        kind === 'platform'
          ? 'Você pode escolher se autoriza o uso da câmera. Esta decisão geral não autoriza automaticamente uma oficina.'
          : 'A câmera é opcional nesta sessão. Microfone, transmissão e gravação têm autorizações separadas.\n\nTexto de teste para conferir leitura, escolha explícita e respeito às negativas.',
      textSha256: '',
    })
  const value = policies.get(kind)
  value.textSha256 = createHash('sha256').update(value.textBody).digest('hex')
  return value
}
function key(profileId, context) {
  return `${profileId}:${context.kind === 'platform' ? 'platform' : `workshop_session:${context.sessionId}`}`
}
function review(profileId, context) {
  const own = records.get(key(profileId, context))
  const negative = profileId === firstProfile && (globalNegative || otherNegative)
  const current = policyUnavailable ? null : policy(context.kind)
  const state =
    own?.decision === 'deny' || negative
      ? 'denied'
      : !current
        ? 'temporarily_unavailable'
        : own?.decision === 'allow' && own.policyId === current.id
          ? 'allowed'
          : 'pending'
  const reasons = {
    denied: 'negative_decision',
    temporarily_unavailable: 'policy_unavailable',
    allowed: 'current_consent',
    pending: 'missing_consent',
  }
  return {
    selection: { profileId, purpose: 'live_camera', context },
    policy: current,
    ownDecision: own
      ? {
          id: own.id,
          decision: own.decision,
          sequence: own.sequence,
          policyId: own.policyId,
          policyVersion: own.policyVersion,
          textVersion: own.textVersion,
          createdAt: own.createdAt,
          expiresAt: null,
        }
      : null,
    effective: { state, reason: reasons[state] },
    custody: 'family_account',
    reauthenticationRequired: reauth,
    canAllow: Boolean(current && own?.decision !== 'deny' && !reauth),
    blockedByGeneralDecision: context.kind !== 'platform' && negative && globalNegative,
  }
}
const generalPolicy = policy('platform')
records.set(key(firstProfile, { kind: 'platform' }), {
  id: randomUUID(),
  decision: 'deny',
  sequence: 1,
  policyId: generalPolicy.id,
  policyVersion: '1',
  textVersion: '1',
  createdAt: timestamp,
})
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/parent-consent-browser.tsx',
      '--target',
      'browser',
      '--define',
      'process.env={"NODE_ENV":"production"}',
      '--outfile',
      join(temp, 'fixture.js'),
    ],
    { cwd: appRoot, stdio: 'pipe' },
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
    const match = /^\/api\/familia\/children\/([^/]+)\/consents$/.exec(url.pathname)
    if (match) {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      requests.push({ profileId: match[1], method: req.method, body })
      assert.equal(req.headers['x-sz-session'], sessionId)
      if (req.method === 'GET') {
        if (failRead) {
          failRead = false
          return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        }
        const kind = url.searchParams.get('contextKind'),
          context =
            kind === 'platform' ? { kind } : { kind, sessionId: url.searchParams.get('contextId') }
        const reply = () => send(review(match[1], context))
        if (deferProfile === match[1]) {
          pendingRead = reply
          events.emit('held')
          return
        }
        return reply()
      }
      assert.equal(body.profileId, match[1])
      if (body.decision === 'allow' && conflict) {
        conflict = false
        const replacement = policy(body.context.kind)
        replacement.id = randomUUID()
        replacement.textVersion = '2'
        replacement.policyVersion = '2'
        replacement.textBody += '\n\nEsta é uma nova versão que exige nova leitura.'
        return send({ error: { code: 'CONSENT_POLICY_UNAVAILABLE' } }, 409)
      }
      if (!receipts.has(body.requestId)) {
        const before = records.get(key(match[1], body.context)),
          selected = policy(body.context.kind)
        assert.equal(body.expectedSequence, before?.sequence ?? 0)
        assert.equal(body.replacesDecisionId, before?.id ?? null)
        const receipt = {
          id: randomUUID(),
          profileId: match[1],
          userId: parentId,
          purpose: body.purpose,
          context: body.context,
          decision: body.decision,
          sequence: body.expectedSequence + 1,
          guardianAuthorizationVersion: 1,
          authorityDecisionRef: randomUUID(),
          policyId: body.policyId,
          policyVersion: selected.policyVersion,
          textVersion: selected.textVersion,
          textSha256: selected.textSha256,
          replacesDecisionId: body.replacesDecisionId,
          createdAt: timestamp,
          expiresAt: null,
        }
        records.set(key(match[1], body.context), receipt)
        receipts.set(body.requestId, receipt)
        if (body.context.kind === 'platform' && body.decision === 'withdraw') globalNegative = false
      }
      if (body.decision === 'withdraw' && loseWithdrawal) {
        loseWithdrawal = false
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
      if (body.decision === 'allow' && loseAllow) {
        loseAllow = false
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
      return send(receipts.get(body.requestId), 201)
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
    if (url.pathname.startsWith('/fonts/')) {
      const base = resolve(appRoot, 'public'),
        file = resolve(base, `.${url.pathname}`)
      if (file.startsWith(base + sep) && existsSync(file)) {
        res.writeHead(200, { 'content-type': 'font/woff2' })
        return res.end(readFileSync(file))
      }
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(
      `<!doctype html><html lang="pt-BR" data-sz-system="familia"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="${sessionId}"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`,
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({ headless: true, executablePath: process.env.QA_CHROMIUM_PATH })
  page = await browser.newPage({ viewport: { width: 1024, height: 1000 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (cause) => {
    errors.push(cause.message)
    console.error(cause.message)
  })
  await page.goto(`http://127.0.0.1:${server.address().port}/minha-familia/consentimentos`)
  await page.getByRole('button', { name: 'Conferir estado atual', exact: true }).click()
  await page.getByRole('button', { name: 'Revisar autorização geral', exact: true }).click()
  const withdraw = page.getByRole('button', { name: 'Retirar minha negativa', exact: true })
  await withdraw.waitFor()
  await withdraw.click()
  await page.getByRole('alert').waitFor()
  await withdraw.click()
  await page.getByText('Sua decisão: retirada.', { exact: true }).waitFor()
  const withdrawals = requests.filter((item) => item.body?.decision === 'withdraw')
  assert.equal(withdrawals.length, 2)
  assert.deepEqual(withdrawals[0].body, withdrawals[1].body)
  await page.getByRole('button', { name: 'Voltar à autorização da atividade', exact: true }).click()
  const allow = page.getByRole('button', { name: 'Autorizar esta versão', exact: true })
  await allow.waitFor()
  await assertKidsBrowserFonts(page)
  assert.equal(await allow.isDisabled(), true)
  assert.equal(
    await allow.evaluate((element) => Number(getComputedStyle(element).opacity) < 1),
    true,
  )
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, `autorizacao-${width}.png`), fullPage: true })
  }
  const checkbox = page.getByRole('checkbox')
  await checkbox.check()
  await allow.click()
  await page.getByRole('alert').filter({ hasText: 'O texto mudou' }).waitFor()
  assert.equal(await checkbox.isChecked(), false)
  assert.equal(await allow.isDisabled(), true)
  await checkbox.check()
  await allow.click()
  await page.getByRole('alert').filter({ hasText: 'Não conseguimos confirmar' }).waitFor()
  await allow.click()
  await page.getByText('Autorizado', { exact: true }).waitFor()
  const allows = requests.filter((item) => item.body?.decision === 'allow')
  assert.equal(allows.length, 3)
  assert.notEqual(allows[0].body.requestId, allows[1].body.requestId)
  assert.deepEqual(allows[1].body, allows[2].body)
  otherNegative = true
  await page.reload()
  await page.getByText('Registrar seu aceite não cancela', { exact: false }).waitFor()
  await page.getByText('Sua decisão: autorizei.', { exact: true }).waitFor()
  reauth = true
  await page.reload()
  const login = page.getByRole('link', { name: 'Confirmar que é você para decidir', exact: true })
  await login.waitFor()
  assert.equal(await allow.count(), 0)
  assert.equal(
    new URL(await login.getAttribute('href'), 'http://local').searchParams.get('next'),
    '/minha-familia/consentimentos',
  )
  reauth = false
  otherNegative = false
  deferProfile = firstProfile
  const held = once(events, 'held', { signal: AbortSignal.timeout(15_000) })
  await page.reload()
  await held
  await page.getByRole('button', { name: 'Abrir Sol', exact: true }).click()
  await page.getByText('Sua decisão: ainda não registrada.', { exact: true }).waitFor()
  pendingRead?.()
  deferProfile = null
  assert.equal(await page.getByText('Sua decisão: autorizei.', { exact: true }).count(), 0)
  policyUnavailable = true
  await page.getByRole('button', { name: 'Abrir Lua', exact: true }).click()
  await page.getByText('Não há um texto publicado', { exact: false }).waitFor()
  assert.equal(await allow.count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Não autorizar', exact: true }).count(), 0)
  await page.getByRole('button', { name: 'Retirar meu aceite', exact: true }).click()
  await page.getByText('Sua decisão: retirada.', { exact: true }).waitFor()
  await page.screenshot({
    path: join(artifacts, 'retirada-sem-texto-publicado.png'),
    fullPage: true,
  })
  assert.deepEqual(errors, [])
  console.log(
    'OK: identidade parental, cinco larguras, negativa geral, retirada e aceite idempotentes, novo texto exige revisão, recência, resposta obsoleta de outro filho e retirada sem texto publicado.',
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
