import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// As ferramentas do Família por dentro (18/12/2026): só o cabeçalho do Família (a seta
// "Voltar para Criar" e o menu das ferramentas) por cima da ferramenta original, com a barra
// dela. Uma seta só, nenhum título do Família, nenhum rodapé da moldura do lote D. Fotos em
// `.cache/familia-mesa/ferramenta-original/`.
await runFamiliaComponentBrowser(
  {
    entry: './tests/fixtures/ferramenta-original-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'ferramenta-original',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    // Quem não tem o Estúdio não guarda músicas na conta.
    api: async (request, url, send) =>
      !url.pathname.startsWith('/api/criacoes')
        ? send({ error: { code: 'NOT_FOUND' } }, 404)
        : request.headers.referer?.includes('conta=guarda')
          ? send({ items: [], nextCursor: null })
          : send({ error: { code: 'FORBIDDEN' } }, 403),
  },
  async ({ page, origin, artifacts }) => {
    for (const ferramenta of ['pinta', 'molda', 'estudio', 'sonora', 'meu-computador']) {
      for (const [largura, altura] of [
        [1440, 900],
        [834, 1112],
        [390, 844],
      ]) {
        await page.setViewportSize({ width: largura, height: altura })
        await page.goto(`${origin}/?ferramenta=${ferramenta}`)
        const cabecalho = page.locator('header.sz-ed-top--nav')
        await cabecalho.waitFor()
        assert.equal(
          await page.locator('header.sz-ed-top').count(),
          1,
          `${ferramenta}: um cabeçalho`,
        )
        assert.equal(
          await page.locator('.sz-ed-bar, .sz-ed-foot').count(),
          0,
          `${ferramenta}: sem a moldura`,
        )
        // A ferramenta montou embaixo (a galeria ou o editor, com a barra dela).
        await page.waitForTimeout(2500)
        const voltar = page.getByRole('link', { name: /Voltar para Criar/ })
        const botoesVoltar = page.getByRole('button', { name: /Voltar para Criar/ })
        assert.equal(
          (await voltar.count()) + (await botoesVoltar.count()),
          1,
          `${ferramenta} ${largura}: uma seta só`,
        )
        const caixa = await cabecalho.boundingBox()
        assert.ok(caixa && caixa.y === 0, `${ferramenta}: o cabeçalho no topo`)
        const abaixo = await page.evaluate(() => {
          const header = document.querySelector('header.sz-ed-top--nav')
          const conteudo = header?.nextElementSibling
          return conteudo ? conteudo.getBoundingClientRect().height : 0
        })
        assert.ok(abaixo > altura / 2, `${ferramenta} ${largura}: a ferramenta ocupa o resto`)
        // Os controles com a altura de toque (18/12/2026: a regra das galerias por faixa lia o
        // `--fx-toque` do Kids, que o Família não tem, e os botões encolhiam até o texto).
        const baixos = await page.evaluate(() =>
          [...document.querySelectorAll('button, input:not([type=hidden]), select')]
            .filter((e) => e instanceof HTMLElement && e.offsetParent)
            .map((e) => [Math.round(e.getBoundingClientRect().height), e.textContent?.trim()])
            .filter(([h]) => h < 36),
        )
        assert.deepEqual(baixos, [], `${ferramenta} ${largura}: controles achatados`)
        await page.screenshot({ path: join(artifacts, `${ferramenta}-${largura}.png`) })
      }
    }
    // No Meu Computador a faixa marinha já fala: nada fica solto em cima da mesa.
    await page.goto(`${origin}/?ferramenta=meu-computador`)
    await page.getByRole('button', { name: 'Arquivos', exact: true }).first().waitFor()
    await page.waitForTimeout(500)
    assert.equal(await page.locator('.kz-alto-do-pc .sz-zappy-ouvir').count(), 0)
    // O seletor tem as seis, cada uma com a sua cor.
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/?ferramenta=sonora`)
    await page.locator('header.sz-ed-top--nav button').first().click()
    await page.waitForTimeout(300)
    const cores = await page.evaluate(() =>
      [...document.querySelectorAll('.sz-ed-menu__item .sz-ed-tile')].map(
        (el) => getComputedStyle(el).backgroundColor,
      ),
    )
    assert.equal(cores.length, 6, 'o seletor tem as seis ferramentas')
    assert.equal(new Set(cores).size, 6, 'cada ferramenta com a sua cor')
    await page.screenshot({ path: join(artifacts, 'seletor-1440.png') })
    // O Sonora diz onde as músicas ficam e não oferece guardar na conta, que recusaria.
    await page.goto(`${origin}/?ferramenta=sonora`)
    await page.getByText('Suas músicas ficam guardadas neste computador.').first().waitFor()
    assert.equal(await page.getByRole('button', { name: 'Guardar na conta' }).count(), 0)
    for (const [largura, altura] of [
      [1440, 900],
      [834, 1112],
      [390, 844],
    ]) {
      await page.setViewportSize({ width: largura, height: altura })
      await page.goto(`${origin}/?ferramenta=sonora&musica=musica-0`)
      const tocar = page.getByRole('button', { name: 'Tocar', exact: true })
      await tocar.waitFor()
      assert.equal(
        await tocar.evaluate((el) => getComputedStyle(el).backgroundColor),
        await page.evaluate(() => {
          const prova = document.querySelector('[data-sz-ferramenta]').appendChild(
            Object.assign(document.createElement('i'), {
              style: 'background: var(--sz-action)',
            }),
          )
          const cor = getComputedStyle(prova).backgroundColor
          prova.remove()
          return cor
        }),
        'no Família, o botão principal é azul',
      )
      await page.waitForTimeout(500)
      await page.screenshot({ path: join(artifacts, `sonora-musica-${largura}.png`) })
      // Mesma mesa do Realizador, dentro do desenho e da conta do Família.
      const botao = (name) => page.getByRole('button', { name, exact: true })
      if (largura < 896) await botao('Mais opções').click()
      await botao('MIDI').click()
      await page.getByRole('button', { name: /Experimentar com um exemplo/ }).click()
      const janela = page.getByRole('dialog', { name: 'Preparar importação' })
      await janela.getByText(/31 notas ·/).waitFor()
      assert.ok(await janela.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await page.screenshot({ path: join(artifacts, `sonora-midi-${largura}.png`) })
      await janela.getByRole('button', { name: 'Cancelar' }).click()
      await page.getByRole('tab', { name: 'Mixagem' }).click()
      await page.getByRole('slider', { name: 'Volume Baixo' }).waitFor()
      await page.getByRole('tab', { name: 'Baixo' }).click()
      const nota = page.locator('.sheet .block').first()
      const larguraNota = () => nota.evaluate((el) => el.getBoundingClientRect().width)
      const antes = await larguraNota()
      await nota.click()
      await botao('Alongar nota').click()
      const depois = await larguraNota()
      assert.ok(depois > antes)
      await botao('Nova parte').click()
      assert.equal(await botao('B').getAttribute('aria-pressed'), 'true')
      await botao('A').click()
      await botao('Copiar pista').click()
      await botao('Copiar para a parte B').click()
      assert.equal(await larguraNota(), depois)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      // O Meu Computador com um programa aberto.
      await page.goto(`${origin}/?ferramenta=meu-computador`)
      await page.locator('.kz-programas button').first().click()
      await page.waitForTimeout(500)
      await page.screenshot({ path: join(artifacts, `meu-computador-programa-${largura}.png`) })
    }
    // Uma música nova usa o Laser do Realizador, com o eco completo inclusive no WAV.
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/?ferramenta=sonora`)
    await page.getByRole('button', { name: 'Nova música', exact: true }).first().click()
    await page.getByRole('textbox', { name: 'Nome da música' }).fill('Efeitos')
    await page.getByRole('button', { name: 'Criar', exact: true }).click()
    await page.getByRole('tab', { name: 'Efeitos', exact: true }).click()
    assert.equal(await page.getByRole('slider', { name: 'Eco', exact: true }).inputValue(), '15')
    const [laser] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Baixar efeito WAV' }).click(),
    ])
    assert.equal((await stat(await laser.path())).size, 44 + 55566 * 4)
    // Com o Estúdio, a conta guarda. Esta é a foto do cartão do Sonora em Criar.
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/?ferramenta=sonora&musica=musica-0&conta=guarda`)
    await page.getByText('Guardado', { exact: true }).first().waitFor()
    await page.waitForTimeout(500)
    await page.screenshot({ path: join(artifacts, 'exemplo-sonora.png') })
    // O editor do Pinta aberto: a barra do Pinta embaixo do cabeçalho, sem o recolhido da faixa.
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/?ferramenta=pinta`)
    await page.getByRole('button', { name: 'Criar novo' }).first().click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: join(artifacts, 'pinta-escolha-1440.png') })
    // O editor por dentro, vetor e pixel: a barra e os painéis do Pinta com a altura de toque (o
    // CSS do Pinta também lia o `--fx-toque` do Kids e os botões encolhiam).
    for (const [tipo, nome] of [
      ['Vetor', 'meu-heroi'],
      ['Pixel art', 'meu-sapo'],
    ]) {
      await page.goto(`${origin}/?ferramenta=pinta`)
      await page.getByRole('button', { name: 'Criar novo' }).first().click()
      const dialogo = page.getByRole('dialog')
      for (const escolha of [new RegExp(tipo), /^Personagem/, /^Médio/]) {
        await dialogo.getByRole('button', { name: escolha }).first().click()
        await dialogo.getByRole('button', { name: 'Continuar', exact: true }).click()
      }
      await dialogo.locator('input').first().fill(nome)
      await dialogo.getByRole('button', { name: 'Começar a desenhar' }).click()
      await page.getByRole('button', { name: 'Baixar' }).waitFor()
      await page.waitForTimeout(1000)
      const achatados = await page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter((e) => e.offsetParent && e.getBoundingClientRect().width >= 50)
          .map((e) => [Math.round(e.getBoundingClientRect().height), e.textContent?.trim()])
          .filter(([h]) => h < 30),
      )
      assert.deepEqual(achatados, [], `pinta ${tipo}: botões achatados no editor`)
      await page.screenshot({
        path: join(artifacts, `pinta-editor-${tipo === 'Vetor' ? 'vetor' : 'pixel'}-1440.png`),
      })
    }
  },
)
console.log('ferramenta-original: ok')
