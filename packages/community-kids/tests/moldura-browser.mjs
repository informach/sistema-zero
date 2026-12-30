import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { comApoiosAmpliados, conferirOuvirNaJanela } from './fixtures/medir-apoios.mjs'

/**
 * A moldura do Kids nas sete faixas: o menu do lado, o alto e a barra do celular e a conta, medidos
 * e fotografados no computador, no tablet em pé e no celular. Só algumas: `FAIXA=inventor,faisca`.
 */
const LARGURA_DO_MENU = {
  faisca: 276,
  explorador: 268,
  construtor: 260,
  inventor: 252,
  arquiteto: 240,
  visionario: 236,
  realizador: 232,
}
const faixas = process.env.FAIXA ? process.env.FAIXA.split(',') : Object.keys(LARGURA_DO_MENU)
const perguntaAntes = ['faisca', 'explorador', 'construtor']

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/moldura-browser.tsx',
    artifacts: 'moldura',
    sessionId: '33333333-3333-4333-8333-333333333333',
    async api(_pedido, url, send) {
      if (url.pathname.endsWith('/unread-count')) return send({ count: 2 })
      return send({ error: { code: 'UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const janela = page.locator('dialog[open]')
    const visivel = (alvo) => alvo.filter({ visible: true })
    const conta = visivel(page.getByRole('button', { name: /^Menu da conta/ }))
    const navegacao = visivel(page.getByRole('navigation', { name: 'Navegação principal' }))
    for (const faixa of faixas) {
      const conferirNomes = async (nomes) => {
        const fora = await nomes.evaluateAll(
          (itens) =>
            itens.filter((item) => {
              const estilo = getComputedStyle(item)
              return (
                Math.abs(parseFloat(estilo.lineHeight) / parseFloat(estilo.fontSize) - 1.35) >=
                0.001
              )
            }).length,
        )
        assert.equal(fora, 0, `Altura dos nomes do menu em ${faixa} ${page.viewportSize().width}`)
      }
      const foto = (nome) => page.screenshot({ path: join(artifacts, `${faixa}-${nome}.png`) })
      const abrir = async (rota, largura, altura, jogo = '&jogo') => {
        await page.setViewportSize({ width: largura, height: altura })
        await page.goto(`${origin}${rota}?faixa=${faixa}${jogo}`)
        await page.getByRole('heading', { name: 'Página de exemplo' }).waitFor()
        await visivel(page.locator('.kz-contagem')).first().waitFor({ state: 'attached' })
        // A faixa chega à raiz depois do primeiro quadro.
        await page.waitForFunction((f) => document.documentElement.dataset.band === f, faixa)
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
          false,
          `${faixa} ${largura}: a página rola de lado`,
        )
        const recolhido = rota === '/quarto' || (rota === '/pinta' && faixa === 'faisca')
        assert.equal(
          await navegacao.count(),
          recolhido ? 0 : 1,
          `${faixa} ${largura} ${rota}: navegação`,
        )
        if (!recolhido) {
          const el = visivel(page.locator('.kids-menu .kz-menu__item')).first()
          const { altura, compacta } = await el.evaluate((item) => {
            const estilo = getComputedStyle(item)
            return {
              altura: parseFloat(estilo.lineHeight) / parseFloat(estilo.fontSize),
              compacta: innerWidth < 640 && item.closest('.kz-menu--barra')?.children.length >= 6,
            }
          })
          assert.ok(
            Math.abs(altura - (compacta ? 1.15 : 1.35)) < 0.001,
            `Entrelinha do menu em ${faixa} ${largura}`,
          )
          const nomes = visivel(
            page.locator(
              '.kids-menu:is(.kz-lateral, .kz-menu--barra:not(:has(> :nth-child(6)))) .kz-menu__nome',
            ),
          )
          await conferirNomes(nomes)
          if (faixa === 'faisca' && largura >= 390 && largura < 640) {
            const cabem = await page
              .locator('.kids-menu.kz-menu--barra .kz-menu__item')
              .evaluateAll((itens) =>
                itens.every((item) => item.scrollWidth <= item.clientWidth + 1),
              )
            assert.ok(cabem, 'o nome de cada atalho deve caber no botão da barra')
          }
        }
        if (recolhido) {
          await page.getByRole('button', { name: 'Mostrar menu' }).waitFor()
          assert.equal(await page.locator('#kids-app-sidebar').getAttribute('aria-hidden'), 'true')
        }
      }
      const mostrarMenu = async () => {
        await page.getByRole('button', { name: 'Mostrar menu' }).click()
        await navegacao.waitFor()
        assert.equal(await navegacao.count(), 1, `${faixa}: um menu após abrir pela alça`)
      }
      const dedo = async (nome) => {
        const pequenos = await visivel(
          page.locator('.kz-menu :is(a, button, summary)'),
        ).evaluateAll((nos) =>
          nos
            .map((no) => ({ nome: no.textContent, caixa: no.getBoundingClientRect() }))
            .filter(({ caixa }) => caixa.height < 36 || caixa.width < 44)
            .map(({ nome, caixa }) => `${nome} ${caixa.width}x${caixa.height}`),
        )
        assert.deepEqual(pequenos, [], `${faixa} ${nome}: alvo pequeno`)
      }

      // A ação principal tem o porte grande da faixa na tela que a criança mostra ao adulto.
      const adulto = { explorador: [334, 70], construtor: [295, 62], inventor: [269, 58] }[faixa]
      if (adulto) {
        await abrir('/', 1440, 900, '&adulto')
        await page.getByRole('button', { name: 'Chamar um adulto', exact: true }).last().click()
        await janela.waitFor()
        await conferirNomes(janela.locator('.kz-menu__nome'))
        await page.evaluate(() => document.fonts.ready)
        const principal = janela.getByRole('button', { name: 'Um adulto está aqui' })
        const secundaria = janela.getByRole('button', { name: 'Não precisa mais' })
        const a = await principal.boundingBox()
        const b = await secundaria.boundingBox()
        assert.equal(a.height, adulto[1])
        assert.ok(Math.abs(a.width - adulto[0]) <= 2)
        assert.ok(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2)) < 1)
        await foto('chame-adulto')
        await secundaria.click()
        await janela.waitFor({ state: 'hidden' })
      }

      // ── Computador ──
      await abrir('/', 1440, 900)
      if (faixa === faixas[0]) await assertFonts()
      const menu = page.locator('#kids-app-sidebar')
      assert.equal(Math.round((await menu.boundingBox()).width), LARGURA_DO_MENU[faixa])
      if (faixa === 'faisca') {
        const desenho = menu.locator('.kz-menu__item .kz-ladrilho > svg').first()
        assert.deepEqual(
          await desenho.evaluate((el) => {
            const { width, height } = el.getBoundingClientRect()
            return [width, height, getComputedStyle(el).strokeWidth]
          }),
          [29, 29, '2.5px'],
          'Desenho do menu da Faísca',
        )
        // A base do menu acompanha a janela, inclusive em páginas mais altas.
        for (const height of [1112, 900]) {
          await page.setViewportSize({ width: 1440, height })
          const base = await menu
            .locator('.kz-lateral__miolo > div.kz-menu__lista')
            .evaluate((el) =>
              Array.from(
                el.querySelectorAll('.kz-menu__item'),
                (item) => window.innerHeight - item.getBoundingClientRect().bottom,
              ),
            )
          assert.deepEqual(base.slice(-3), [192, 116, 22])
        }
      }
      await dedo('computador')
      await foto('computador')
      await conta.click()
      await janela.waitFor()
      await conferirNomes(janela.locator('.kz-menu__nome'))
      if (faixa === 'faisca') {
        const medidas = await janela.evaluate((el) => [
          el.offsetWidth,
          el.offsetHeight,
          ...Array.from(el.querySelectorAll('.kz-item'), (item) => item.offsetHeight),
        ])
        assert.deepEqual(medidas, [880, 641, 88, 88, 88])
      }
      await foto('conta')
      await janela.getByRole('button', { name: 'Sair', exact: true }).click()
      if (perguntaAntes.includes(faixa)) {
        await page.getByText('Quer sair agora?').waitFor()
        await foto('sair')
        await janela.getByRole('button', { name: 'Sair', exact: true }).click()
      }
      await page.getByText('Não deu para sair agora').waitFor()
      await foto('nao-saiu')
      await janela.getByRole('button', { name: 'Continuar aqui' }).click()
      assert.equal(await janela.count(), 0)
      await conta.click()
      if (faixa === 'faisca') {
        await janela.getByRole('button', { name: 'Só para adultos' }).click()
        await foto('adultos')
      }
      await janela.getByRole('button', { name: 'Esquecer este aparelho' }).click()
      await page.getByText('Esquecer este aparelho?').waitFor()
      await foto('esquecer')
      await page.keyboard.press('Escape')
      assert.equal(await janela.count(), 0)

      // ── Um grupo aberto e a alça ──
      if (!['faisca', 'explorador'].includes(faixa)) {
        await navegacao.getByText('Criar', { exact: true }).click()
        await navegacao.getByRole('link', { name: 'Pinta' }).waitFor()
        const grupo = await navegacao.locator('details[open]').evaluate((menu) => {
          const topo = menu.querySelector('summary').getBoundingClientRect()
          const itens = Array.from(menu.querySelectorAll('li a'), (el) =>
            el.getBoundingClientRect(),
          )
          return {
            inicio: Math.round(itens[0].top - topo.bottom),
            alturas: itens.map((item) => item.height),
            passos: itens.slice(1).map((item, i) => item.top - itens[i].top),
          }
        })
        const altura = faixa === 'construtor' ? 44 : faixa === 'inventor' ? 42 : 40
        assert.equal(
          grupo.inicio,
          faixa === 'construtor' ? 6 : faixa === 'realizador' ? 4 : 5,
          faixa,
        )
        assert.deepEqual(grupo.alturas, Array(7).fill(altura), faixa)
        assert.deepEqual(grupo.passos, Array(6).fill(altura + 2), faixa)
        await foto('grupo')
      }
      await abrir('/quarto', 1440, 900)
      await foto('recolhido')
      await mostrarMenu()
      await foto('alca')

      // ── Na galeria, só a Faísca começa com o menu recolhido ──
      await abrir('/pinta', 1440, 900)
      if (faixa === 'faisca') await mostrarMenu()
      await page.getByRole('button', { name: 'Abrir criação' }).click()
      await page.waitForFunction(
        () => document.getElementById('kids-app-sidebar').offsetWidth === 0,
      )

      // Na tela deitada a altura mínima do editor não pode empurrar o último
      // cartão da galeria para baixo da barra. O menu e a sua medição são reais.
      for (const [rota, classe] of [
        ['/molda/cenarios', 'sz-tool-bands'],
        ['/pinta', 'kz-galeria'],
      ]) {
        await page.setViewportSize({ width: 812, height: 375 })
        await page.goto(`${origin}${rota}?faixa=${faixa}`)
        await page.waitForFunction((f) => document.documentElement.dataset.band === f, faixa)
        const barra = page.locator('.kids-menu.kz-menu--barra')
        await barra.waitFor()
        await page.evaluate(() => document.fonts.ready)
        await page.locator('main').evaluate((main, classe) => {
          const quadro = document.createElement('div')
          quadro.className = 'flex min-h-[34rem] w-full flex-1 flex-col overflow-hidden'
          const lista = document.createElement('div')
          lista.className = 'min-h-0 flex-1 overflow-y-auto'
          const raiz = document.createElement('div')
          raiz.className = 'flex min-h-0 flex-1 flex-col'
          if (classe === 'sz-tool-bands') raiz.classList.add('mcn-raiz')
          const galeria = document.createElement('div')
          galeria.className = classe
          galeria.style.paddingTop = '36rem'
          const ultimo = document.createElement('button')
          ultimo.textContent = 'Criar'
          ultimo.style.minHeight = '5rem'
          galeria.append(ultimo)
          lista.append(galeria)
          raiz.append(lista)
          quadro.append(raiz)
          main.replaceChildren(quadro)
        }, classe)
        await page.waitForFunction(() => {
          const menu = document.querySelector('.kids-menu.kz-menu--barra')
          return (
            menu &&
            // A barra pode ter a medida certa antes de o main abandonar a altura
            // mínima do editor. Role apenas com a área real da galeria disponível.
            getComputedStyle(document.querySelector('main')).minHeight === '0px' &&
            getComputedStyle(document.querySelector('main > .overflow-hidden')).minHeight ===
              '0px' &&
            parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue(
                '--sz-lesson-tabs-height',
              ),
            ) === Math.ceil(menu.getBoundingClientRect().height)
          )
        })
        const ultimo = page.locator('main button')
        await ultimo.evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
        const alvo = await ultimo.boundingBox()
        assert.ok(
          alvo.y + alvo.height <= (await barra.boundingBox()).y + 1,
          `${faixa} ${rota}: botão atrás da barra`,
        )
        await ultimo.click({ trial: true })
      }

      // ── Tablet em pé e celular ──
      for (const [nome, largura, altura] of [
        ['tablet', 820, 1180],
        ['celular', 390, 844],
        ['celular-pequeno', 320, 640],
      ]) {
        // Com o Arquipélago (só da equipe) são seis lugares, e o celular pequeno não tem espaço.
        await abrir('/', largura, altura, nome === 'celular-pequeno' ? '' : '&jogo')
        await dedo(nome)
        if (largura >= 390) {
          const faisca = faixa === 'faisca'
          const tablet = largura === 820
          const topo = await page.locator('.kz-topo').boundingBox()
          const miolo = await page
            .locator('.kids-pagina')
            .first()
            .evaluate((el) => {
              const css = getComputedStyle(el)
              return [parseFloat(css.paddingTop), parseFloat(css.paddingLeft)]
            })
          assert.equal(topo.height, faisca ? (tablet ? 76 : 68) : 64, faixa)
          if (faisca) {
            const apoios = await page
              .getByRole('button', { name: 'Apoios', exact: true })
              .boundingBox()
            assert.equal(apoios.width, 56)
            assert.equal(apoios.x, tablet ? 732 : 318)
            assert.equal(apoios.y, tablet ? 108 : 90)
            if (!tablet) {
              await page.goto(`${origin}/?faixa=${faixa}&jogo&alto=inicio`)
              await page.getByRole('heading', { name: 'Oi, Debinha!' }).waitFor()
              await page.evaluate(() => document.fonts.ready)
              const ouvir = await page.locator('.kz-cabecalho__titulo > .kz-ouvir').boundingBox()
              assert.equal(ouvir.x, 250)
              assert.equal(ouvir.y, apoios.y)
            }
          }
          const margem = faisca ? 32 : 28
          assert.deepEqual(miolo, tablet ? [margem, margem] : [faisca ? 22 : 20, 16], faixa)
        }
        const cortados = await navegacao
          .locator('.kz-menu__nome')
          .evaluateAll((nos) =>
            nos.filter((no) => no.scrollWidth > no.clientWidth + 1).map((no) => no.textContent),
          )
        assert.deepEqual(cortados, [], `${faixa} ${nome}: nome cortado na barra`)
        await foto(nome)
        if (nome === 'celular-pequeno') {
          if (faixa === 'faisca') {
            await conta.click()
            await janela.waitFor()
            await comApoiosAmpliados(page, () => conferirOuvirNaJanela(page))
            await page.keyboard.press('Escape')
          }
          continue
        }
        await conta.click()
        await janela.waitFor()
        await conferirNomes(janela.locator('.kz-menu__nome'))
        await foto(`${nome}-conta`)
        await page.keyboard.press('Escape')
        if (!['faisca', 'explorador'].includes(faixa)) {
          await navegacao.getByRole('button', { name: 'Criar' }).click()
          await janela.getByRole('link', { name: 'Pinta' }).waitFor()
          await foto(`${nome}-gaveta`)
          if (nome === 'tablet') {
            // O tablet girou: a barra saiu, e a gaveta não fica presa sobre a página.
            await page.setViewportSize({ width: altura, height: largura })
            await janela.waitFor({ state: 'detached' })
          }
        }
      }
    }
  },
)
console.log(`Moldura conferida no navegador: ${faixas.join(', ')}.`)
