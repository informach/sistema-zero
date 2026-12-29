import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * A entrada do Kids no Chromium, a mesma para todas as faixas: os perfis salvos, o código, o número
 * secreto, a ajuda e os recados que abrem sem login. Confere que nada passa da largura, que não há imagem quebrada, um só botão
 * amarelo e alvos de 44px. `--fotos` guarda cada tela em `.cache/fase1-familias/entrada/`.
 */
const fotos = process.argv.includes('--fotos')
const so = process.argv
  .find((arg) => arg.startsWith('--so='))
  ?.slice(5)
  .split(',')
const TELAS = [
  'familia',
  'quem',
  'dupla',
  'prazo',
  'codigo',
  'ajuda',
  'suporte',
  'jogo',
  'perfis',
].filter((tela) => !so || so.includes(tela))
const LARGURAS = [1440, 1024, 834, 820, 768, 390, 320]
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/entrada-browser.tsx',
    artifacts: 'entrada',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, url, send) => {
      if (url.pathname.endsWith('/redeem'))
        return send({ error: { code: 'STUDY_ACCESS_REQUIRED' } }, 403)
      if (url.pathname.endsWith('/enter'))
        return send({ error: { code: 'STUDY_PIN_INVALID' } }, 403)
      return send({ ok: true }, 200)
    },
  },
  async ({ page, origin, artifacts }) => {
    const foto = async (nome) => {
      if (!fotos) return
      await page.waitForTimeout(400)
      await page.screenshot({ path: join(artifacts, `${nome}.png`) })
    }
    const conferir = async (nome) => {
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => i.getAttribute('src')?.slice(0, 80)),
        amarelos: document.querySelectorAll('.kz-botao--seguir').length,
        pequenos: [
          ...document.querySelectorAll(
            'button, a.kz-botao, a.kz-entrada__marca, a.kz-entrada__cartao, a.kz-entrada__link-ajuda, nav a, summary',
          ),
        ]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44)
          })
          .map((el) => (el.getAttribute('aria-label') ?? el.textContent)?.trim().slice(0, 40)),
        texto: document.body.textContent ?? '',
      }))
      assert.ok(medida.sobra <= 0, `${nome}: passa ${medida.sobra}px da largura`)
      assert.deepEqual(medida.quebradas, [], `${nome}: imagem quebrada`)
      assert.ok(medida.amarelos <= 1, `${nome}: ${medida.amarelos} botões amarelos`)
      assert.deepEqual(medida.pequenos, [], `${nome}: alvo menor que 44px`)
      assert.ok(!medida.texto.includes('—'), `${nome}: travessão na tela`)
      await foto(nome)
    }
    const conferirEntrar = async (completo) => {
      const entrar = page.getByRole('button', { name: 'Entrar', exact: true })
      await entrar.waitFor()
      assert.equal(await entrar.isEnabled(), completo)
      const estilo = await entrar.evaluate((el) => {
        const css = getComputedStyle(el)
        return [css.opacity, css.backgroundColor, css.color]
      })
      assert.deepEqual(estilo, [completo ? '1' : '0.55', 'rgb(27, 92, 243)', 'rgb(255, 255, 255)'])
    }
    const abrir = async (tela, largura) => {
      await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
      await page.goto(`${origin}/?tela=${tela}`)
      await page.locator(`[data-tela="${tela}"]`).waitFor({ state: 'attached' })
      // O Zappy animado pode seguir buscando arquivos: a tela está pronta com a letra e as imagens.
      await page.evaluate(() => document.fonts.ready)
      await page.waitForFunction(() => [...document.images].every((img) => img.complete))
    }
    for (const tela of TELAS)
      for (const largura of LARGURAS) {
        await abrir(tela, largura)
        if (['dupla', 'quem', 'codigo', 'prazo'].includes(tela)) {
          const familia = page.getByRole('link', { name: /Sou responsável/ })
          assert.equal(
            await familia.getAttribute('href'),
            tela === 'codigo' ? 'https://familia.example/login' : '/login/responsavel',
          )
          assert.equal(await page.getByText('Quem vai entrar?').count(), 0)
          assert.equal(await page.getByRole('link', { name: 'Voltar', exact: true }).count(), 0)
        }
        await conferir(`${tela}-${largura}`)
        if (tela === 'codigo') {
          await page.getByRole('textbox', { name: 'Código de acesso' }).fill('K7M')
          // A transição de cor pode continuar depois que o React já preencheu as casas.
          await page.waitForFunction(
            () => {
              const cheias = document.querySelectorAll('.kz-entrada__casa[data-cheia]')
              return (
                cheias.length === 3 &&
                [...cheias].every(
                  (el) => getComputedStyle(el).backgroundColor === 'rgb(255, 255, 255)',
                )
              )
            },
            undefined,
            { timeout: 3000 },
          )
          const casas = await page
            .locator('.kz-entrada__casa')
            .evaluateAll((itens) => itens.map((el) => getComputedStyle(el).backgroundColor))
          assert.deepEqual(casas, [
            ...Array(3).fill('rgb(255, 255, 255)'),
            ...Array(7).fill('rgb(233, 238, 246)'),
          ])
          await page.getByRole('button', { name: 'Chamar um adulto' }).click()
          const janela = page.getByRole('dialog')
          await janela.locator('.kz-ouvir__palavra').waitFor()
          await janela.locator('img').evaluate((img) => img.decode())
          await conferir(`adulto-${largura}`)
          assert.ok(await janela.evaluate((el) => el.scrollWidth <= el.clientWidth))
          if (largura >= 1024) {
            const acoes = await janela
              .locator('.kz-acoes .kz-botao')
              .evaluateAll((itens) =>
                itens.map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]),
              )
            // A largura do texto varia até 2 px entre os sistemas. A altura, o
            // alinhamento e o espaço entre as duas ações continuam exatos.
            assert.equal(acoes.length, 2)
            const [[x, y, w, h], [voltarX, voltarY, voltarW, voltarH]] = acoes
            assert.ok(Math.abs(w - 401) <= 2, `largura da primeira ação: ${w}`)
            assert.ok(Math.abs(voltarW - 211) <= 2, `largura de voltar: ${voltarW}`)
            assert.deepEqual([h, voltarH, voltarY - y, voltarX - x - w], [84, 84, 0, 18])
          }
          await page.keyboard.press('Escape')
          await janela.waitFor({ state: 'hidden' })
        }
        if (tela === 'ajuda') {
          const perguntas = await page
            .locator('summary')
            .evaluateAll((itens) => itens.map((el) => el.getBoundingClientRect()))
          assert.equal(perguntas.length, 7)
          if (largura === 1440) {
            perguntas.forEach(({ x, y, width, height }, i) => {
              assert.deepEqual([x, Math.round(y), width, height], [374, 810 + i * 62, 692, 52])
            })
          }
          for (const [pergunta, link] of [
            ['Como preparo o acesso?', 'Sistema Zero Família'],
            ['Perdi minha senha de responsável', 'Esqueci minha senha'],
          ]) {
            await page.getByText(pergunta, { exact: true }).click()
            const destino = page.getByRole('link', { name: link, exact: true })
            await destino.waitFor()
            assert.ok((await destino.boundingBox()).height >= 44, link)
          }
          await conferir(`ajuda-aberta-${largura}`)
        }
      }

    for (const largura of LARGURAS) {
      await abrir('dupla', largura)
      const rosto = page.locator('[data-entry-focus] img').first()
      const diametro = largura < 640 ? 104 : 168
      await rosto.waitFor()
      assert.equal((await rosto.boundingBox()).width, diametro)
      // Mantém o pedido em voo até medir a mudança de estado do cartão.
      let liberar
      const pendente = new Promise((resolve) => {
        liberar = resolve
      })
      await page.route(
        '**/api/study/enter',
        async (route) => {
          await pendente
          await route.fulfill({ status: 403, json: { error: { code: 'STUDY_PIN_REQUIRED' } } })
        },
        { times: 1 },
      )
      await page.getByRole('button', { name: /Debinha/ }).click()
      try {
        await page.getByText('Entrando…').waitFor()
        await conferir(`entrando-${largura}`)
      } finally {
        liberar()
      }
      await page.getByLabel('Seu número secreto', { exact: true }).waitFor({ state: 'attached' })
      await page.route(
        '**/api/study/enter',
        (route) => route.fulfill({ status: 429, json: { error: { code: 'TOO_MANY_ATTEMPTS' } } }),
        { times: 1 },
      )
      for (const tecla of ['1', '2', '3', '4'])
        await page.getByRole('button', { name: tecla }).click()
      await page.getByRole('button', { name: 'Entrar' }).click()
      await page.getByRole('heading', { name: 'Vamos esperar um pouquinho.' }).waitFor()
      await conferir(`pin-espera-${largura}`)

      // O número secreto: o teclado da tela, o número recusado e a volta com o campo vazio.
      await abrir('quem', largura)
      await page.getByRole('button', { name: /Lia/ }).click()
      for (const tecla of ['1', '2', '3']) await page.getByRole('button', { name: tecla }).click()
      await conferirEntrar(false)
      const voltar = page.getByRole('button', { name: 'Voltar', exact: true })
      const ajuda = page.getByRole('link', { name: 'Preciso de ajuda', exact: true })
      for (const acao of [voltar, ajuda]) {
        assert.equal((await acao.boundingBox()).height, 48, 'porte da ação no pé da entrada')
        assert.equal(
          await acao.evaluate((el) => getComputedStyle(el).backgroundColor),
          'rgba(0, 0, 0, 0)',
        )
      }
      await conferir(`numero-${largura}`)
      await page.keyboard.press('4')
      await conferirEntrar(true)
      await page.getByRole('button', { name: 'Entrar' }).click()
      await page.getByRole('heading', { name: 'Não foi esse número.' }).waitFor()
      await conferir(`numero-errado-${largura}`)
      await page.keyboard.press('Enter')
      assert.equal(await page.getByRole('textbox', { name: 'Seu número secreto' }).inputValue(), '')

      await voltar.click()
      const perfil = page.getByRole('button', { name: /Lia/ })
      await perfil.waitFor()
      assert.ok(
        await perfil.evaluate((el) => el === document.activeElement),
        'o foco volta ao perfil escolhido',
      )
      await perfil.click()
      assert.equal(await page.getByRole('textbox', { name: 'Seu número secreto' }).inputValue(), '')

      // O código colado com o hífen: o erro fica nas casas e o que foi digitado não se perde.
      await abrir('codigo', largura)
      await conferirEntrar(false)
      await page.getByRole('textbox', { name: 'Código de acesso' }).fill('abcde-fghjk')
      await conferirEntrar(true)
      await conferir(`codigo-cheio-${largura}`)
      await page.getByRole('button', { name: 'Entrar' }).click()
      await page.getByRole('heading', { name: 'Esse código não abriu.' }).waitFor()
      assert.equal(
        await page.getByRole('textbox', { name: 'Código de acesso' }).inputValue(),
        'ABCDE-FGHJK',
      )
      await conferir(`codigo-errado-${largura}`)
    }
  },
)
console.log('Entrada conferida no navegador.')
