import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Mesa da família, lote 2: "A semana das crianças" no Início, com o CSS e as fontes reais. As
// leituras (`children-stats`, uso, limites) já vêm feitas do servidor (`HomeChild`, fixture
// `home-children.ts`): aqui, o que a tela mostra, a leitura que falhou ("Não deu para ler agora",
// nunca zero) e o celular sem rolar para o lado.
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/home-family-browser.tsx',
    artifacts: 'inicio-familia',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, _url, send) {
      // O cartão não lê nada no navegador.
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/`)
    await page.getByRole('heading', { name: 'A semana das crianças' }).waitFor()
    const theo = page.getByRole('article', { name: 'Theo', exact: true })
    await theo.getByText('Cadê Todo Mundo?', { exact: true }).waitFor()
    await assertFonts()
    await theo.getByText('1 curso em andamento').waitFor()
    await theo.getByText(/^Hoje 25 min de 1 h · 4 de 7 dias na semana$/).waitFor()
    assert.equal(
      await theo
        .getByRole('progressbar', { name: 'Progresso de Theo em Cadê Todo Mundo?' })
        .getAttribute('aria-valuenow'),
      '33',
    )
    await theo.getByRole('button', { name: 'Abrir o Kids de Theo' }).waitFor()
    assert.equal(
      await theo.getByRole('link', { name: 'Ver a semana de Theo' }).getAttribute('href'),
      `/minha-familia/crianca/${THEO}`,
    )

    // A Lia: a semana não carregou. Nada de zero; os limites continuam valendo.
    const lia = page.getByRole('article', { name: 'Lia Oliveira dos Santos' })
    await lia.getByText('Não deu para ler agora').waitFor()
    await lia.getByText('A semana de Lia Oliveira dos Santos não carregou.').waitFor()
    await lia.getByRole('button', { name: 'Tentar de novo' }).waitFor()
    assert.equal(
      await lia
        .getByRole('link', { name: 'Ver limites de Lia Oliveira dos Santos' })
        .getAttribute('href'),
      `/minha-familia/crianca/${LIA}?aba=limites`,
    )
    assert.equal(await lia.getByText(/em andamento|Praticou/).count(), 0)
    await page.screenshot({ path: join(artifacts, 'inicio-semana-1280.png'), fullPage: true })

    const handoff = lia.getByRole('button', { name: 'Abrir o Kids de Lia Oliveira dos Santos' })
    for (const width of [320, 375, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await theo
        .getByText('Cadê Todo Mundo? · Aula 2 de 3 · Hoje 25 min de 1 h', { exact: true })
        .waitFor()
      assert.equal(
        await handoff.evaluate((el) => {
          const card = el.closest('article')?.getBoundingClientRect()
          const rect = el.getBoundingClientRect()
          return (
            card &&
            rect.left >= card.left &&
            rect.right <= card.right &&
            el.scrollWidth <= el.clientWidth + 1
          )
        }),
        true,
        `O botão com nome comprido deve caber no cartão a ${width}px`,
      )
    }
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'o Início não rola para o lado no celular',
    )
    await page.screenshot({ path: join(artifacts, 'inicio-semana-390.png'), fullPage: true })
  },
)
