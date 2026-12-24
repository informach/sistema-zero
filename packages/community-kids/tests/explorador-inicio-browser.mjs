import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * O Início, o Aprender, os pedidos, a trilha, o curso e os desafios do Explorador no Chromium
 * (proposta de 24/12/2026): no máximo um botão amarelo por página, nada passa da largura, nenhuma
 * imagem quebrada e as janelas abrem e fecham. `--fotos` guarda a foto de cada tela em
 * `.cache/fase1-familias/explorador-inicio/`.
 */
const fotos = process.argv.includes('--fotos')
const TELAS = [
  'inicio',
  'primeira',
  'pronto',
  'ao-vivo',
  'aprender',
  'sem-trilhas',
  'pedidos',
  'pedidos-vazio',
  'trilha',
  'lista',
  'curso',
  'mural',
  'desafios',
  'fechado',
  'trancada',
  'topo',
  'fim',
  'avaliar',
]
const LARGURAS = [1440, 820, 390]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/explorador-inicio-browser.tsx',
    artifacts: 'explorador-inicio',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, url, send) =>
      url.pathname.endsWith('/chest/claim')
        ? send({ error: { code: 'UNAVAILABLE' } }, 503)
        : url.pathname.startsWith('/api/auth/') || url.pathname.startsWith('/api/study')
          ? send({ error: { code: 'UNAVAILABLE' } }, 503)
          : send({}, 200),
  },
  async ({ page, origin, artifacts }) => {
    const foto = async (nome, inteira = true) => {
      if (!fotos) return
      // A cor da escolha entra com transição: a foto espera ela assentar.
      await page.waitForTimeout(350)
      await page.screenshot({ path: join(artifacts, `${nome}.png`), fullPage: inteira })
    }
    const abrir = async (tela, largura) => {
      await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
      await page.goto(`${origin}/?tela=${tela}`)
      await page.locator(`[data-tela="${tela}"]`).waitFor()
      await page.waitForLoadState('networkidle')
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => i.getAttribute('src')?.slice(0, 80)),
        amarelos: document.querySelectorAll('.fx-botao--amarelo').length,
        pequenos: [...document.querySelectorAll('main a, main button')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.height > 0 && r.height < 44
          })
          .map((el) => el.textContent?.trim().slice(0, 40)),
        texto: document.querySelector('main')?.textContent ?? '',
      }))
      assert.ok(medida.sobra <= 0, `${tela}/${largura}: passa ${medida.sobra}px da largura`)
      assert.deepEqual(medida.quebradas, [], `${tela}: imagem quebrada`)
      assert.ok(medida.amarelos <= 1, `${tela}: ${medida.amarelos} botões amarelos`)
      assert.deepEqual(medida.pequenos, [], `${tela}/${largura}: alvo menor que 44px`)
      assert.ok(!medida.texto.includes('—'), `${tela}: travessão na tela`)
      await foto(`${tela}-${largura}`)
    }
    for (const tela of TELAS) for (const largura of LARGURAS) await abrir(tela, largura)

    // As janelas: a etapa feita, a de agora, o baú fechado, o baú que não abriu e o desafio.
    const janela = page.locator('dialog[open], .sz-modal[role="dialog"]')
    const ver = async (nome, clicar, esperado) => {
      await clicar()
      await janela.waitFor()
      const texto = await janela.innerText()
      assert.ok(texto.includes(esperado), `${nome}: "${esperado}" não apareceu em: ${texto}`)
      await foto(`janela-${nome}`, false)
      await page.keyboard.press('Escape')
      await janela.waitFor({ state: 'detached' })
    }
    await abrir('lista', 1440)
    await ver(
      'etapa-feita',
      () =>
        page
          .getByRole('link', { name: /O robô explorador/ })
          .first()
          .click(),
      'Você terminou',
    )
    await ver(
      'etapa',
      () =>
        page
          .getByRole('link', { name: /Guarda-estrelas/ })
          .first()
          .click(),
      'Entrar no curso',
    )
    await ver(
      'bau-fechado',
      () => page.getByRole('button', { name: 'Ver o que falta' }).first().click(),
      'Faltam 3 cursos. O próximo é “Guarda-estrelas”.',
    )
    await ver(
      'bau-nao-abriu',
      () =>
        page
          .getByRole('button', { name: /^Abrir/ })
          .first()
          .click(),
      'O prêmio continua lá dentro.',
    )
    await abrir('desafios', 1440)
    await ver(
      'desafio',
      () =>
        page
          .getByRole('link', { name: /O robô e a luz/ })
          .first()
          .click(),
      'É da faixa Construtor. Vale XP em dobro.',
    )

    // Os Apoios valem na hora; o Pronto só fecha.
    await ver(
      'apoios',
      () => page.getByRole('button', { name: 'Apoios' }).click(),
      'Para ficar mais fácil',
    )
    // As que já abrem com a tela.
    for (const [tela, esperado] of [
      ['ajuda', 'Meu jogo não faz o que eu quero'],
      ['ajuda-enviada', 'Seu pedido foi!'],
      ['novidades', 'O caminho ganhou unidades'],
      ['versoes', 'Usar este'],
    ])
      for (const largura of LARGURAS) {
        await page.setViewportSize({ width: largura, height: 900 })
        await page.goto(`${origin}/?tela=${tela}`)
        await janela.waitFor()
        assert.ok((await janela.innerText()).includes(esperado), `${tela}: sem "${esperado}"`)
        const sobra = await janela.evaluate((el) => el.scrollWidth - el.clientWidth)
        assert.ok(sobra <= 0, `${tela}/${largura}: a janela passa ${sobra}px`)
        await foto(`janela-${tela}-${largura}`, false)
      }
    // O pedido só sai com uma resposta tocada ou escrita.
    await page.goto(`${origin}/?tela=ajuda`)
    const pedir = page.getByRole('button', { name: 'Pedir ajuda' })
    assert.equal(await pedir.isDisabled(), true)
    await page.getByRole('button', { name: 'Não entendi' }).click()
    assert.equal(await pedir.isDisabled(), false)

    // A avaliação inteira: estrela com palavra, respostas de tocar e o agradecimento.
    await abrir('avaliar', 1440)
    await page.getByRole('radio', { name: /Muito legal/ }).click()
    await foto('avaliar-nota')
    await page.getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Foi divertido' }).click()
    await foto('avaliar-porque')
    await page.getByRole('button', { name: 'Enviar' }).click()
    await page.getByText('Valeu por ajudar a gente!').waitFor()
    await foto('avaliar-valeu')

    // O menu do perfil, o "Esquecer este aparelho?" e o "não deu para sair".
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/?tela=menu`)
    const abrirMenu = () => page.getByRole('button', { name: /Menu da conta/ }).click()
    await abrirMenu()
    await page.getByRole('link', { name: /Área da família/ }).waitFor()
    await foto('menu', false)
    await page.getByRole('button', { name: 'Esquecer este aparelho' }).click()
    await janela.waitFor()
    await foto('janela-esquecer', false)
    await page.getByRole('button', { name: 'Continuar aqui' }).click()
    await janela.waitFor({ state: 'detached' })
    await abrirMenu()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await page.getByText('Não deu para sair agora.').waitFor()
    await foto('janela-sair-nao', false)
  },
)
console.log('Início, Aprender, trilha, curso e desafios do Explorador conferidos no navegador.')
