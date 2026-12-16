import assert from 'node:assert/strict'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.8 (proposta Família, tela "Criar jogos: Mural"): a aba "Da minha família".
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
    // Jogo da criança: abre no Kids, em outra aba.
    const theo = page.getByRole('link', { name: /Fuga da Lava/ })
    assert.equal(
      await theo.getAttribute('href'),
      'https://kids.example.com/jogar/21111111-aaaa-4111-8111-111111111111',
    )
    assert.equal(await theo.getAttribute('target'), '_blank')
    await theo.getByText('Theo · publicado em 3 de dez.').waitFor()
    await theo.getByText('Criança', { exact: true }).waitFor()
    // Jogo do próprio adulto: abre no Família.
    const own = page.getByRole('link', { name: /Labirinto do Robô/ })
    assert.equal(await own.getAttribute('href'), '/jogar/22222222-aaaa-4222-8222-222222222222')
    assert.equal(await own.getAttribute('target'), null)
    await own.getByText('Mariana · seu projeto').waitFor()
    await page.getByText('Paulo · publicado em 2 de out. de 2025').waitFor()
    await page
      .getByText(
        'Só os adultos da sua família veem esta aba. Os projetos de Theo não aparecem para outras famílias.',
      )
      .waitFor()
    await page.screenshot({ path: `${artifacts}/familia-1280.png`, fullPage: true })

    // Sem o endereço do Kids, o jogo da criança fica sem link (nunca um link quebrado).
    await page.goto(`${origin}/?kids=nao`)
    await page.getByRole('heading', { name: 'Fuga da Lava' }).waitFor()
    assert.equal(await page.getByRole('link', { name: /Fuga da Lava/ }).count(), 0)

    await page.goto(`${origin}/?estado=vazio`)
    await page
      .getByText('Ainda não há jogos publicados pela sua família.', { exact: false })
      .waitFor()
    await page
      .getByText('Os projetos das crianças da família não aparecem', { exact: false })
      .waitFor()

    await page.goto(`${origin}/?estado=recusa`)
    await page.getByRole('status').getByText('Esta aba é só dos adultos da família.').waitFor()

    await page.goto(`${origin}/?estado=fora`)
    await page
      .getByRole('status')
      .getByText('Não consegui carregar agora. Tente de novo.')
      .waitFor()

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
