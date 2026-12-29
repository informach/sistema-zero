import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// O Aprender (Mesa da família, lote 4) sem a moldura, com o CSS e as fontes reais: guardar e tirar
// da "Minha lista" (privada; o Members é a autoridade e testa a gravação), o filtro "Na minha
// lista", a busca e o celular sem rolagem para o lado. As telas inteiras, ao lado das pranchas,
// ficam em `mesa-cursos-browser.mjs`.
const writes = []

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/learn-browser.tsx',
    artifacts: 'aprender',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      const saved = url.pathname.match(/^\/api\/members\/courses\/([^/]+)\/saved$/)
      if (saved && (request.method === 'PUT' || request.method === 'DELETE')) {
        writes.push({ slug: decodeURIComponent(saved[1]), method: request.method })
        return send(
          request.method === 'PUT'
            ? { saved: true, savedAt: new Date().toISOString() }
            : { saved: false },
        )
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/aprender`)
    const main = page.locator('#conteudo')
    await main.getByRole('heading', { name: 'Continue assistindo' }).waitFor()
    await assertFonts()
    const lista = main.locator('section').filter({
      has: page.getByRole('heading', { name: 'Minha lista', exact: true }),
    })
    await lista.getByText('Educação financeira').first().waitFor()
    // O curso fora do acesso leva ao pacote na mesma aba (o cadeado que mostra valor).
    const todos = main.locator('#todos-os-cursos')
    const pacote = todos.getByRole('link', { name: /Ver opções/ })
    assert.equal(await pacote.getAttribute('target'), null)
    assert.equal(await pacote.getAttribute('href'), '/pacote?curso=tecnologia-avulso')
    await page.screenshot({ path: join(artifacts, 'aprender-1280.png'), fullPage: true })

    // O botão muda antes da resposta. Aguarde também a confirmação da escrita.
    const gravacao = (method) =>
      page.waitForResponse(
        (r) => r.url().endsWith('/saved') && r.request().method() === method && r.ok(),
      )
    const guardou = gravacao('PUT')
    // Guardar pelo marcador da capa: o PUT no caminho do curso e a "Minha lista" ganha o curso.
    await main
      .getByRole('button', { name: 'Guardar Transformando o vilão em aliado na Minha lista' })
      .first()
      .click()
    await main
      .getByRole('button', { name: 'Tirar Transformando o vilão em aliado da Minha lista' })
      .first()
      .waitFor()
    await guardou
    assert.deepEqual(writes, [{ slug: 'transformando-o-vilao-em-aliado', method: 'PUT' }])
    await lista.getByText('Transformando o vilão em aliado').first().waitFor()

    const tirou = gravacao('DELETE')
    // Tirar: o DELETE, e o curso sai da lista.
    await main
      .getByRole('button', { name: 'Tirar Educação financeira da Minha lista' })
      .first()
      .click()
    await main
      .getByRole('button', { name: 'Guardar Educação financeira na Minha lista' })
      .first()
      .waitFor()
    await tirou
    assert.deepEqual(writes.at(-1), { slug: 'educacao-financeira', method: 'DELETE' })

    // O filtro "Na minha lista" mora na URL e deixa na tabela só o que está guardado.
    await todos.getByRole('button', { name: 'Na minha lista' }).click()
    await page.waitForURL((url) => url.searchParams.get('acesso') === 'lista')
    assert.equal(await todos.locator('tbody tr').count(), 1)
    await todos.getByRole('button', { name: 'Todos' }).click()

    // A busca troca os blocos pelos resultados.
    await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('financeira')
    await main.getByRole('heading', { name: 'Resultados para “financeira”' }).waitFor()
    assert.equal(await main.getByRole('heading', { name: 'Continue assistindo' }).count(), 0)
    await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('')

    await page.goto(`${origin}/aprender`)
    await page.setViewportSize({ width: 390, height: 844 })
    await main.getByRole('heading', { name: 'Continue assistindo' }).waitFor()
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'o Aprender não rola para o lado no celular',
    )
    await page.screenshot({ path: join(artifacts, 'aprender-390.png'), fullPage: true })

    // O campo pode cortar a dica mesmo quando a página inteira cabe na tela.
    await page.setViewportSize({ width: 320, height: 568 })
    await assertFonts()
    const busca = page.getByRole('searchbox', { name: 'Buscar curso' })
    const medidas = await busca.evaluate((input) => {
      const estilo = getComputedStyle(input, '::placeholder')
      const contexto = document.createElement('canvas').getContext('2d')
      contexto.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`
      const largura =
        input.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight)
      return { dica: contexto.measureText(input.placeholder).width, largura }
    })
    // Reservar espaço para navegadores em que a barra de rolagem ocupa parte da largura.
    assert.ok(
      medidas.dica + 16 <= medidas.largura,
      `dica de ${medidas.dica}px no campo de ${medidas.largura}px a 320px`,
    )
  },
)
console.log('learn-browser: ok')
