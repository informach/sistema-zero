import assert from 'node:assert/strict'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// A aba "Da minha família" do Mural (desenho da Mesa da família, lote 5). As telas inteiras estão
// em `mesa-comunidade-browser.mjs`; aqui ficam os estados do componente.
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/family-showcase-browser.tsx',
    artifacts: 'mural-familia',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/`)
    const nav = page.getByRole('navigation', { name: 'De quem são os jogos' })
    assert.equal(
      await nav.getByRole('link', { name: 'De adultos' }).getAttribute('href'),
      '/comunidade/mural',
    )
    const family = nav.getByRole('link', { name: 'Da minha família' })
    assert.equal(await family.getAttribute('aria-current'), 'page')
    assert.equal(await family.getAttribute('href'), '/comunidade/mural?aba=familia')
    await assertFonts()

    const games = page.getByRole('listitem').filter({ has: page.getByRole('heading') })
    assert.equal(await games.count(), 3)
    // Jogo da criança: "Jogar no Kids", em outra aba.
    const theo = games.filter({ has: page.getByRole('heading', { name: 'Fuga da Lava' }) })
    const jogarNoKids = theo.getByRole('link', { name: /^Jogar no Kids.*Fuga da Lava/ })
    assert.equal(
      await jogarNoKids.getAttribute('href'),
      'https://kids.example.com/jogar/21111111-aaaa-4111-8111-111111111111',
    )
    assert.equal(await jogarNoKids.getAttribute('target'), '_blank')
    await theo.getByText('Criança · Theo').waitFor()
    await theo.getByText('Publicado ontem · abre no Kids').waitFor()
    // Jogo do próprio adulto: "Jogar" no Família, na mesma aba, sem "Fazer a minha versão".
    const own = games.filter({ has: page.getByRole('heading', { name: /Labirinto do Robô/ }) })
    const jogar = own.getByRole('link', { name: /^Jogar.*Labirinto do Robô/ })
    assert.equal(await jogar.getAttribute('href'), '/jogar/22222222-aaaa-4222-8222-222222222222')
    assert.equal(await jogar.getAttribute('target'), null)
    await own.getByText('Adulto · Mariana').waitFor()
    await own.getByText('Publicado em 28 de novembro').waitFor()
    assert.equal(await page.getByRole('button', { name: /minha versão/ }).count(), 0)
    // Ano só fora do corrente.
    await page.getByText('Publicado em 2 de outubro de 2025').waitFor()
    // O filtro por pessoa: Todos, a própria pessoa primeiro, os outros adultos e as crianças.
    const pessoas = page.getByRole('group', { name: 'Mostrar os jogos de' })
    assert.deepEqual(await pessoas.getByRole('button').allTextContents(), [
      'Todos',
      'Mariana',
      'Paulo',
      'Theo',
    ])
    await page.getByText('Aqui aparece só o que já foi autorizado.', { exact: false }).waitFor()
    await page.screenshot({ path: `${artifacts}/familia-1280.png`, fullPage: true })
    // Sem o endereço do Kids, o jogo da criança fica sem link (nunca um link quebrado).
    await page.goto(`${origin}/?kids=nao`)
    await page.getByRole('heading', { name: 'Fuga da Lava' }).waitFor()
    assert.equal(await page.getByRole('link', { name: /Fuga da Lava/ }).count(), 0)
    await page.goto(`${origin}/?estado=vazio`)
    await page
      .getByText('Ainda não há jogos publicados pela sua família.', { exact: false })
      .waitFor()
    await page.getByText('Aqui aparece só o que já foi autorizado.', { exact: false }).waitFor()
    await page.goto(`${origin}/?estado=recusa`)
    await page.getByRole('status').getByText('Esta aba é só dos adultos da família.').waitFor()
    // Falha nunca vira lista vazia: "Não deu para ler agora" e o "Tentar de novo".
    await page.goto(`${origin}/?estado=fora`)
    await page.getByText('Não deu para ler agora').waitFor()
    await page.getByText('Não consegui carregar agora. Os jogos da família voltam logo.').waitFor()
    await page.getByRole('button', { name: 'Tentar de novo' }).waitFor()
    assert.equal(await page.getByText(/Ainda não há jogos/).count(), 0)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${origin}/`)
    await page.getByRole('heading', { name: 'Fuga da Lava' }).waitFor()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    assert.ok(overflow <= 0, `sem rolagem lateral no celular (${overflow}px)`)
    await page.screenshot({ path: `${artifacts}/familia-390.png`, fullPage: true })
  },
)
console.log('Mural da minha família: ok')
