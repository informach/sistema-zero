import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.8 (proposta Família, tela "Criar jogos"): "Minha Jornada | Acompanhar X" e o mapa da criança,
// só leitura (nenhum posto vira link para as páginas de etapa do adulto).
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'

// O mapa vem do currículo fictício do Kids (estado `coder`), projetado pelo core no Bun: no navegador
// a projeção não roda (usa o hash do Node).
const view = JSON.parse(
  execFileSync(
    'bun',
    [
      '--eval',
      "import { creatorSceneFixture } from '../member-shell/qa/creator-journey-fixtures.ts'; console.log(JSON.stringify(creatorSceneFixture('kids', 'coder').view))",
    ],
    { cwd: resolve(dirname(fileURLToPath(import.meta.url)), '..'), encoding: 'utf8' },
  ),
)
// A Lia não volta na leitura: a tela diz isso.
const theo = {
  schemaVersion: 1,
  profileId: THEO,
  journey: {
    policyVersion: 1,
    mode: view.paused ? 'paused' : 'active',
    level: view.level,
    nextLevel: view.nextLevel,
    curriculum: view,
  },
  gamification: { state: 'not_recorded' },
  counts: { badges: 0, coursesInProgress: 1, coursesCompleted: 3, submissions: 0 },
  week: {
    xpEarned: 0,
    lessonsCompleted: 0,
    quizzesPassed: 0,
    badgesUnlocked: 0,
    submissionsSubmitted: 0,
  },
  skills: { week: [], month: [], highlight: null },
  learningTopics: [],
  limits: { skills: true, topics: true },
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/child-journey-browser.tsx',
    artifacts: 'criar-acompanhar',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, url, send) {
      if (url.pathname === '/api/familia/children-stats') return send({ children: [theo] })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/?acompanhar=${THEO}`)
    const nav = page.getByRole('navigation', { name: 'De quem é a Jornada' })
    assert.equal(
      await nav.getByRole('link', { name: 'Minha Jornada' }).getAttribute('href'),
      '/criar/jornada',
    )
    const theoLink = nav.getByRole('link', { name: 'Acompanhar Theo' })
    assert.equal(await theoLink.getAttribute('aria-current'), 'page')
    assert.equal(await theoLink.getAttribute('href'), `/criar/jornada?acompanhar=${THEO}`)
    await page.getByRole('heading', { name: 'Jornada do Criador · Theo' }).waitFor()
    await assertFonts()
    const steps = page.getByRole('list', { name: 'Etapas da jornada' })
    await steps.getByText('Theo está aqui').waitFor()
    assert.equal(await steps.getByRole('link').count(), 0, 'o mapa da criança não tem links')
    assert.equal(
      await page.getByRole('link', { name: 'Ver o progresso de Theo' }).getAttribute('href'),
      `/minha-familia/crianca/${THEO}?aba=progresso`,
    )
    await page.getByText('O que conta para a próxima conquista', { exact: false }).waitFor()
    await page.screenshot({ path: `${artifacts}/acompanhar-1280.png`, fullPage: true })

    // A Lia não veio na leitura: a tela diz isso e leva ao progresso dela.
    await page.goto(`${origin}/?acompanhar=${LIA}`)
    await page.getByText('Não foi possível ler a Jornada de Lia agora.', { exact: false }).waitFor()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/?acompanhar=${THEO}`)
    await page.getByRole('heading', { name: 'Jornada do Criador · Theo' }).waitFor()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    assert.ok(overflow <= 0, `sem rolagem lateral no celular (${overflow}px)`)
    await page.screenshot({ path: `${artifacts}/acompanhar-390.png`, fullPage: true })
  },
)
console.log('Acompanhar a Jornada do filho: ok')
