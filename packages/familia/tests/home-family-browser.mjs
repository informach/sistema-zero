import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.8 (proposta Família): "A semana do filho" no Início, com o CSS e as fontes reais. A leitura do
// acompanhamento é do Members (`children-stats`, uso e limites); aqui, o que a tela mostra e o que
// some quando uma leitura falha.
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'

function dashboard(profileId, { lessons, skills, inProgress }) {
  return {
    schemaVersion: 1,
    profileId,
    journey: { policyVersion: 1, mode: 'active', level: 'noob', nextLevel: null, curriculum: null },
    gamification: { state: 'not_recorded' },
    counts: { badges: 0, coursesInProgress: inProgress, coursesCompleted: 0, submissions: 0 },
    week: {
      xpEarned: 0,
      lessonsCompleted: lessons,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: { week: skills, month: skills, highlight: null },
    learningTopics: [],
    limits: { skills: true, topics: true },
  }
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/home-family-browser.tsx',
    artifacts: 'inicio-familia',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, url, send) {
      if (url.pathname === '/api/familia/children-stats')
        return send({
          children: [
            dashboard(THEO, {
              lessons: 2,
              inProgress: 1,
              skills: [
                { skill: 'planejar', count: 2 },
                { skill: 'testar', count: 3 },
              ],
            }),
            dashboard(LIA, { lessons: 0, inProgress: 0, skills: [] }),
          ],
        })
      if (url.pathname === `/api/familia/children/${THEO}/usage`)
        return send({ usage: { todaySeconds: 1500, weekSeconds: 4800, activeDays: 3, days: [] } })
      if (url.pathname === `/api/familia/children/${THEO}/controls`)
        return send({ controls: { dailyLimitMinutes: 60 } })
      // A Lia: o tempo de uso não veio; só o pedaço dele some.
      if (url.pathname === `/api/familia/children/${LIA}/usage`)
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      if (url.pathname === `/api/familia/children/${LIA}/controls`)
        return send({ controls: { dailyLimitMinutes: null } })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/`)
    const theo = page.getByRole('region', { name: 'A semana de Theo' })
    await theo.getByText('2 aulas concluídas · 1 h 20 min em 3 dias').waitFor()
    await assertFonts()
    await theo.getByText('1 curso em andamento').waitFor()
    await theo.getByText('25 min').waitFor()
    assert.equal(
      await theo
        .getByRole('progressbar', { name: 'Tempo de hoje de Theo' })
        .getAttribute('aria-valuenow'),
      '42',
    )
    await theo.getByRole('button', { name: 'Abrir o Kids de Theo' }).waitFor()

    // "Praticou": cada habilidade abre o que conta como registro dela e leva ao progresso.
    await theo.getByText('Testar e corrigir').click()
    const opened = theo.locator('details[open]')
    assert.equal(await opened.count(), 1, 'abre só a habilidade tocada')
    await opened.getByText(/Conta como registro:/).waitFor()
    assert.equal(
      await opened.getByRole('link', { name: 'Ver no progresso' }).getAttribute('href'),
      `/minha-familia/crianca/${THEO}?aba=progresso`,
    )

    const lia = page.getByRole('region', { name: 'A semana de Lia' })
    await lia.getByText('Lia ainda não praticou nesta semana.').waitFor()
    await lia.getByText('Sem leitura agora.').waitFor()
    await page.screenshot({ path: join(artifacts, 'inicio-semana-1280.png'), fullPage: true })

    // O aviso de quem deixou a criança para depois fecha e fica fechado neste aparelho.
    const notice = page.getByRole('complementary', {
      name: 'Quando quiser, seu filho também pode criar jogos',
    })
    await notice.waitFor()
    await notice.getByRole('button', { name: 'Fechar o aviso' }).click()
    assert.equal(await notice.count(), 0)
    await page.reload()
    await page.getByRole('region', { name: 'A semana de Theo' }).waitFor()
    assert.equal(
      await page.getByRole('complementary', { name: /seu filho também pode criar jogos/ }).count(),
      0,
    )

    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'o Início não rola para o lado no celular',
    )
    await page.screenshot({ path: join(artifacts, 'inicio-semana-390.png'), fullPage: true })
  },
)
