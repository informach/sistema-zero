import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Serviço de IA (05/12/2026): a página "Fornecedores de IA" do Admin no navegador, com o BFF
// simulado pelo servidor da prova. Fotos em 1440 e 1024 (o Admin não tem tema escuro); confere o
// que é salvo e que a equipe só vê.
const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const admin = createRequire(new URL('../package.json', import.meta.url))
const studio = createRequire(new URL('../../studio/package.json', import.meta.url))
const { chromium } = studio('playwright-core')
const postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
const from = resolve(here, '../src/app/globals.css')
console.log('ai providers: compile real stylesheet')
const css = (
  await postcss([admin('@tailwindcss/postcss')({ base: resolve(here, '..') })]).process(
    readFileSync(from, 'utf8'),
    { from },
  )
).css
console.log('ai providers: stylesheet compiled')
const temp = mkdtempSync(join(tmpdir(), 'sz-ai-providers-browser-'))
const artifacts = resolve(process.env.SZ_ARTIFACTS ?? join(root, '.cache/servico-ia/admin'))
mkdirSync(artifacts, { recursive: true })

const uses = [
  'zappy',
  'studio-builder',
  'studio-description',
  'pensa',
  'voice',
  'helpdesk',
  'marketing',
]
const slugs = {
  zappy: 'openai/gpt-4.1-mini',
  'studio-builder': 'openai/gpt-4.1',
  'studio-description': 'openai/gpt-4.1-mini',
  pensa: 'openai/gpt-4.1',
  voice: 'openai/gpt-transcribe',
  helpdesk: 'anthropic/claude-sonnet-4.5',
  marketing: 'openai/gpt-4.1',
}
const envModels = Object.fromEntries(
  uses.map((u) => {
    const slug = slugs[u]
    const [owner, name] = slug.split('/')
    return [
      u,
      {
        openai: owner === 'openai' ? [name] : [],
        anthropic: owner === 'anthropic' ? [name.replace('.', '-')] : [],
        openrouter: [slug],
      },
    ]
  }),
)
const blankUse = () => ({
  order: null,
  models: { openai: null, anthropic: null, openrouter: null },
})
let settings = {
  providers: {
    openai: { enabled: true, monthlyLimitUsd: 190, creditResetDay: 1 },
    anthropic: { enabled: true, monthlyLimitUsd: 190, creditResetDay: 12 },
    openrouter: { enabled: true, monthlyLimitUsd: null, creditResetDay: 1 },
  },
  defaultOrder: ['openai', 'anthropic', 'openrouter'],
  uses: Object.fromEntries(uses.map((u) => [u, blankUse()])),
  prices: {},
}
const prices = {
  'openai:gpt-4.1': { input: 2, output: 8 },
  'openai:gpt-4.1-mini': { input: 0.4, output: 1.6 },
  'openai:gpt-4o-mini': { input: 0.15, output: 0.6 },
  'anthropic:claude-haiku-4-5': { input: 1, output: 5 },
  'anthropic:claude-sonnet-4-5': { input: 3, output: 15 },
  'openrouter:openai/gpt-4.1': { input: 2, output: 8 },
}
const chainsFor = (s) =>
  Object.fromEntries(
    uses.map((u) => {
      const order = s.uses[u].order ?? s.defaultOrder
      return [
        u,
        order
          .filter((p) => s.providers[p].enabled)
          .flatMap((p) => (s.uses[u].models[p] ?? envModels[u][p]).map((m) => `${p}:${m}`)),
      ]
    }),
  )
let version = 1
let delayNextSave = false
let acknowledgeSave = null
let failSpend = false
const view = () => ({
  version,
  settings,
  defaults: settings,
  prices: { ...prices, ...settings.prices },
  chains: chainsFor(settings),
  envModels,
  keys: { openai: true, anthropic: true, openrouter: true },
  updatedAt: '2026-12-05T13:10:00.000Z',
  updatedBy: 'a0000000-0000-4000-8000-000000000001',
})
const period = { periodStart: '2026-12-01T03:00:00.000Z', periodEnd: '2027-01-01T03:00:00.000Z' }
const spend = {
  providers: [
    {
      provider: 'openai',
      hasKey: true,
      enabled: true,
      ...period,
      confirmedUsd: 41.27,
      uncertainUsd: 0.38,
      reservedUsd: 0.06,
      limitUsd: 190,
      pausedUntil: null,
      pauseReason: null,
      calls: 3812,
      unknownCostCalls: 0,
    },
    {
      provider: 'anthropic',
      hasKey: true,
      enabled: true,
      periodStart: '2026-11-12T03:00:00.000Z',
      periodEnd: '2026-12-12T03:00:00.000Z',
      confirmedUsd: 190,
      uncertainUsd: 0,
      reservedUsd: 0,
      limitUsd: 190,
      pausedUntil: '2026-12-05T14:30:00.000Z',
      pauseReason: 'quota',
      calls: 912,
      unknownCostCalls: 0,
    },
    {
      provider: 'openrouter',
      hasKey: true,
      enabled: true,
      ...period,
      confirmedUsd: 3.12,
      uncertainUsd: 0,
      reservedUsd: 0,
      limitUsd: null,
      pausedUntil: null,
      pauseReason: null,
      calls: 204,
      unknownCostCalls: 0,
    },
  ],
  byUse: [
    {
      use: 'zappy',
      provider: 'openai',
      model: 'gpt-4.1-mini',
      calls: 2410,
      failures: 3,
      spentUsd: 18.4,
    },
    { use: 'pensa', provider: 'openai', model: 'gpt-4.1', calls: 620, failures: 1, spentUsd: 14.9 },
    {
      use: 'helpdesk',
      provider: 'anthropic',
      model: 'claude-sonnet-4-5',
      calls: 340,
      failures: 0,
      spentUsd: 9.7,
    },
    {
      use: 'voice',
      provider: 'openai',
      model: 'gpt-transcribe',
      calls: 512,
      failures: 4,
      spentUsd: 2.1,
    },
    {
      use: 'marketing',
      provider: 'openrouter',
      model: 'openai/gpt-4.1',
      calls: 61,
      failures: 0,
      spentUsd: 1.3,
    },
  ],
}
const puts = []
const errors = []

let server, browser
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/ai-providers-browser.tsx',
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
    if (url.pathname === '/api/ai/settings' && req.method === 'GET') return send(view())
    if (url.pathname === '/api/ai/settings' && req.method === 'PUT') {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = JSON.parse(raw)
      puts.push(body)
      if (body.expectedVersion !== version)
        return send(
          { error: { code: 'AI_SETTINGS_CONFLICT', message: 'A configuração foi alterada.' } },
          409,
        )
      settings = body.settings
      version++
      if (delayNextSave) {
        delayNextSave = false
        await new Promise((resolve) => {
          acknowledgeSave = resolve
        })
      }
      return send(view())
    }
    if (url.pathname === '/api/ai/spend')
      return failSpend
        ? send({ error: { code: 'SERVICE_UNAVAILABLE', message: 'Gasto indisponível' } }, 503)
        : send(spend)
    if (url.pathname === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(css)
    }
    if (url.pathname.startsWith('/api/'))
      return send({ error: { message: 'Rota não prevista pela prova' } }, 404)
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(
      `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`,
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
  const base = `http://127.0.0.1:${server.address().port}/admin/ia-fornecedores`
  for (const width of [1440, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(base)
    await page.getByRole('heading', { name: 'Fornecedores de IA' }).waitFor()
    await page.getByText('Sem crédito: fora da fila').waitFor()
    await page.screenshot({ path: join(artifacts, `fornecedores-${width}.png`), fullPage: true })
    await page.close()
  }

  const stale = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  stale.on('pageerror', (error) => errors.push(error.message))
  await stale.goto(base)
  await stale.getByText('Sem crédito: fora da fila').waitFor()

  // Interação: Claude primeiro na ordem padrão, Pensa personalizado, teto novo na OpenAI.
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(base)
  await page.getByRole('heading', { name: 'Fornecedores de IA' }).waitFor()
  const salvar = page.getByRole('button', { name: 'Salvar' })
  assert.equal(await salvar.isDisabled(), true, 'sem mudança, Salvar fica desligado')
  await page
    .getByRole('list', { name: 'Ordem padrão dos fornecedores' })
    .getByRole('button', { name: 'Subir Claude (Anthropic)' })
    .click()
  await page.getByLabel('Como Pensa escolhe o fornecedor').selectOption('custom')
  const pensa = page.locator('div.rounded-lg.border.p-3', { hasText: 'Fila salva' }).nth(3)
  await pensa
    .getByLabel('Modelo Claude (Anthropic) para Pensa', { exact: true })
    .fill('claude-haiku-4-5')
  await pensa.getByLabel('Modelo OpenAI para Pensa', { exact: true }).fill('gpt-x-sem-preco')
  await page
    .getByText('Sem preço conhecido: cadastre o preço para contabilizar o uso e aplicar o teto')
    .waitFor()
  const models = pensa.getByLabel('Modelo OpenAI para Pensa', { exact: true })
  await models.fill('gpt-4.1,')
  assert.equal(
    (await models.inputValue()).trimEnd(),
    'gpt-4.1,',
    'digitar a vírgula não apaga o segundo modelo',
  )
  await models.fill('gpt-4.1, gpt-4.1-mini')
  assert.equal(await models.inputValue(), 'gpt-4.1, gpt-4.1-mini')
  await models.fill('-')
  assert.equal(await models.inputValue(), '-', 'nenhum modelo é diferente de seguir o padrão')
  await models.fill('gpt-x-sem-preco')
  await page.getByLabel('Teto do mês (US$)').first().fill('-1')
  assert.equal(await salvar.isDisabled(), true, 'teto inválido bloqueia salvar o rascunho')
  await page.getByLabel('Teto do mês (US$)').first().fill('150')
  await page.screenshot({ path: join(artifacts, 'fornecedores-editando.png'), fullPage: true })
  await page.getByRole('switch').first().click()
  delayNextSave = true
  await salvar.click()
  await page.waitForFunction(() => document.querySelector('button') !== null)
  const acknowledgementDeadline = Date.now() + 5000
  while (!acknowledgeSave && Date.now() < acknowledgementDeadline)
    await new Promise((resolve) => setTimeout(resolve, 10))
  assert.ok(acknowledgeSave, 'the save must reach its controlled ACK gate')
  assert.equal(
    await page.getByLabel('Teto do mês (US$)').first().isDisabled(),
    true,
    'campo fica bloqueado até confirmar gravação',
  )
  acknowledgeSave()
  acknowledgeSave = null

  await page.getByText('Configuração salva').waitFor()
  assert.equal(puts.length, 1)
  const saved = puts[0].settings
  assert.deepEqual(saved.defaultOrder, ['anthropic', 'openai', 'openrouter'])
  assert.deepEqual(saved.uses.pensa.models.anthropic, ['claude-haiku-4-5'])
  assert.deepEqual(saved.uses.pensa.models.openai, ['gpt-x-sem-preco'])
  assert.equal(saved.providers.openai.monthlyLimitUsd, 150)
  await page.screenshot({ path: join(artifacts, 'fornecedores-salvo.png'), fullPage: true })
  assert.equal(puts[0].expectedVersion, 1)
  assert.equal(settings.providers.openai.enabled, false)
  await stale.getByLabel('Teto do mês (US$)').first().fill('275')
  await stale.getByRole('button', { name: 'Salvar', exact: true }).click()
  await stale
    .getByRole('alert')
    .filter({ hasText: 'Outra pessoa alterou a configuração.' })
    .waitFor()
  assert.equal(
    await stale.getByLabel('Teto do mês (US$)').first().inputValue(),
    '275',
    'conflito preserva o rascunho',
  )
  assert.equal(settings.providers.openai.enabled, false, 'rascunho antigo não reativa fornecedor')
  assert.equal(puts[1].expectedVersion, 1)
  await stale.getByRole('button', { name: 'Descartar e atualizar', exact: true }).click()
  await stale.waitForFunction(
    () => document.querySelector('[role="switch"]')?.getAttribute('aria-checked') === 'false',
  )
  assert.equal(await stale.getByRole('switch').first().isChecked(), false)
  await stale.close()
  failSpend = true
  await page.getByRole('button', { name: 'Atualizar', exact: true }).click()
  await page
    .getByRole('alert')
    .filter({ hasText: 'Não foi possível conferir o gasto atual.' })
    .waitFor()
  assert.equal(await page.getByText('Gasto neste mês:').count(), 3)
  failSpend = false
  await page.getByLabel('Teto do mês (US$)').first().fill('151')
  await salvar.click()
  await page.getByRole('button', { name: 'Atualizar', exact: true }).waitFor()
  await page.waitForFunction(
    () =>
      ![...document.querySelectorAll('[role="alert"]')].some((el) =>
        el.textContent.includes('Não foi possível conferir o gasto atual.'),
      ),
  )
  assert.equal(settings.providers.openai.monthlyLimitUsd, 151)
  await page.close()

  // A equipe vê, mas não salva.
  const staff = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  await staff.goto(`${base}?papel=staff`)
  await staff.getByText('Só a administração muda esta configuração.').waitFor()
  assert.equal(await staff.getByRole('button', { name: 'Salvar' }).count(), 0)
  await staff.close()

  assert.deepEqual(errors, [])
  console.log(`ok: fotos em ${artifacts}`)
} finally {
  await browser?.close()
  acknowledgeSave?.()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), resolve(tmpdir()))
  assert.equal(basename(temp).startsWith('sz-ai-providers-browser-'), true)
  rmSync(temp, { recursive: true, force: true })
}
