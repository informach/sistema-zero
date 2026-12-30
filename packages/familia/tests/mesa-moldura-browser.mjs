import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// A moldura da Mesa da família (canvas de 15/12/2026), com o CSS e as fontes reais: o trilho
// marinho de 248 px com o item ativo em pílula branca, o número de decisões em amarelo, o bloco
// Crianças na cor da faixa, o chão azul-claro, as cinco abas do celular (Comunidade no lugar de
// Mais) e as duas experiências, com e sem perfil de criança.
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'

function dashboard(profileId, lessons) {
  return {
    schemaVersion: 1,
    profileId,
    journey: { policyVersion: 1, mode: 'active', level: 'noob', nextLevel: null, curriculum: null },
    gamification: { state: 'not_recorded' },
    counts: { badges: 0, coursesInProgress: 1, coursesCompleted: 0, submissions: 0 },
    week: {
      xpEarned: 0,
      lessonsCompleted: lessons,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: {
      week: [{ skill: 'testar', count: 2 }],
      month: [{ skill: 'testar', count: 2 }],
      highlight: {
        kind: 'sections',
        skill: 'testar',
        count: 2,
        lessonTitle: 'Moedas no caminho',
      },
    },
    learningTopics: [],
    limits: { skills: true, topics: true },
  }
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-moldura-browser.tsx',
    artifacts: 'mesa-moldura',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, url, send) {
      if (url.pathname === '/api/familia/children-stats')
        return send({ children: [dashboard(THEO, 3), dashboard(LIA, 1)] })
      if (url.pathname.endsWith('/usage'))
        return send({ usage: { todaySeconds: 1500, weekSeconds: 4800, activeDays: 3, days: [] } })
      if (url.pathname.endsWith('/controls')) return send({ controls: { dailyLimitMinutes: 60 } })
      if (url.pathname === `/api/familia/children/${LIA}/mural-pedidos`)
        return send({
          profileId: LIA,
          pedidos: [
            {
              id: '77777777-aaaa-4777-8777-777777777777',
              titulo: 'Estação Órbita',
              descricao: null,
              capa: null,
              criadoEm: '2026-12-12T12:00:00.000Z',
            },
          ],
        })
      if (url.pathname === '/api/familia/pendencias')
        return send({
          count: 3,
          items: [
            {
              kind: 'mural',
              profileId: LIA,
              name: 'Lia',
              pedidoId: '77777777-aaaa-4777-8777-777777777777',
              titulo: 'Estação Órbita',
            },
          ],
        })
      if (url.pathname.includes('unread')) return send({ count: 2 })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`${origin}/`)
    const menu = page.locator('#community-sidebar')
    await menu.getByRole('link', { name: /^Minha família/ }).waitFor()
    // O trilho é marinho (#012C73) e tem 248 px.
    const trilho = menu.locator('> div')
    assert.equal(
      await trilho.evaluate((element) => getComputedStyle(element).backgroundColor),
      'rgb(1, 44, 115)',
      'o trilho é marinho',
    )
    const largura = await menu.evaluate((element) => element.getBoundingClientRect().width)
    assert.equal(Math.round(largura), 248)
    // O chão da página é o azul-claro da proposta (#EEF3FA), sem creme.
    assert.equal(
      await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      'rgb(238, 243, 250)',
      'o chão é azul-claro',
    )
    // O item ativo é a pílula branca com a tinta marinho.
    const ativo = menu
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Início' })
    assert.equal(await ativo.getAttribute('aria-current'), 'page')
    const [pilula, tinta] = await ativo.evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.backgroundColor, style.color]
    })
    assert.equal(pilula, 'rgb(255, 255, 255)')
    assert.equal(tinta, 'rgb(1, 44, 115)')
    // As decisões que esperam: o número amarelo em Minha família, lido uma vez.
    await menu.getByRole('link', { name: 'Minha família, 3 decisões esperando por você' }).waitFor()
    // O bloco Crianças: cada criança com a inicial na cor da faixa e o link para a página dela.
    const criancas = menu.getByRole('navigation', { name: 'Crianças' })
    await criancas.getByRole('link', { name: 'Theo' }).waitFor()
    assert.equal(
      await criancas.getByRole('link', { name: 'Lia' }).getAttribute('href'),
      `/minha-familia/crianca/${LIA}`,
    )
    const [corTheo, corLia] = await criancas
      .locator('.sz-av')
      .evaluateAll((elements) =>
        elements.map((element) => getComputedStyle(element).backgroundColor),
      )
    assert.notEqual(corTheo, corLia, 'cada faixa tem a sua cor')
    // O cartão da pessoa no pé, com o apelido público.
    await menu.getByText('Lua Criadora').waitFor()
    await page.getByText('Estação Órbita').waitFor()
    await page.getByRole('region', { name: 'A semana das crianças' }).waitFor()
    await assertFonts()
    await page.screenshot({ path: join(artifacts, 'inicio-com-filhos-1440.png'), fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    const abaComunidade = page.getByRole('link', { name: 'Comunidade' }).last()
    await abaComunidade.waitFor()
    // O nome inteiro cabe na aba (o canvas mostra "Comunidade" sem corte a 390 px).
    assert.equal(
      await abaComunidade
        .locator('span')
        .evaluate((element) => element.scrollWidth <= element.clientWidth),
      true,
      'a aba Comunidade não corta o nome',
    )
    assert.equal(await page.getByRole('link', { name: 'Mais', exact: true }).count(), 0)
    // O avatar da barra marinha abre "Você" (conta, ajuda e mais).
    assert.equal(
      await page.getByRole('link', { name: 'Você: conta, ajuda e mais' }).getAttribute('href'),
      '/mais',
    )
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'o Início não rola para o lado no celular',
    )
    await page.screenshot({ path: join(artifacts, 'inicio-com-filhos-390.png'), fullPage: true })

    // O símbolo da marca cede espaço antes de empurrar o avatar para fora da tela.
    for (const width of [320, 360, 375]) {
      await page.setViewportSize({ width, height: 844 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        true,
        `sem rolagem lateral a ${width}px`,
      )
      const avatar = page.getByRole('link', { name: 'Você: conta, ajuda e mais' })
      assert.ok(await avatar.evaluate((el) => el.getBoundingClientRect().right <= innerWidth))
      const tabs = page.getByRole('navigation', { name: 'Principal' }).getByRole('link')
      assert.equal(await tabs.count(), 5)
      assert.ok(
        await tabs
          .locator('span')
          .evaluateAll((labels) => labels.every((label) => label.scrollWidth <= label.clientWidth)),
        `abas sem cortes a ${width}px`,
      )
    }

    // Fechar o menu conserva a tela anterior, os filtros e o ponto da conversa.
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      const de = '/aprender?acesso=liberados'
      await page.goto(origin + (width < 1024 ? de : '/mais'))
      if (width < 1024) await page.getByRole('link', { name: 'Você: conta, ajuda e mais' }).click()
      const main = page.locator('main')
      await main.getByText('Abrir minha conta').waitFor()
      for (const href of [
        '/conta',
        '/conta/compras',
        '/recados',
        '/ajuda',
        de,
        '/aprender?aba=minha-lista',
        '/conta#identidade',
        '/minha-familia',
      ]) {
        assert.equal(await main.locator(`a[href="${href}"]`).count(), 1, href)
      }
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        true,
      )
      const h = await page.evaluate(() => document.documentElement.scrollHeight)
      if (width < 1024) await page.setViewportSize({ width, height: h })
      await page.screenshot({ path: join(artifacts, `voce-${width}.png`), fullPage: true })
      if (width < 1024) {
        await page.getByRole('link', { name: 'Fechar', exact: true }).click()
        await page.waitForURL(origin + de)
        await main.getByText('Abrir minha conta').waitFor({ state: 'detached' })
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/mais`)
    await page.getByRole('link', { name: 'Fechar', exact: true }).click()
    await page.waitForURL(`${origin}/`)
    // Sem perfil de criança: o Família é todo da pessoa.
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`${origin}/?crianca=nao`)
    await page.getByRole('heading', { name: 'Por onde seguir' }).waitFor()
    assert.equal(await page.locator('a[href="/minha-familia"]').count(), 0)
    assert.equal(await page.getByRole('navigation', { name: 'Crianças' }).count(), 0)
    await page.screenshot({ path: join(artifacts, 'inicio-sem-crianca-1440.png'), fullPage: true })
  },
)
console.log('mesa-moldura: ok')
