import assert from 'node:assert/strict'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { comApoiosAmpliados } from './fixtures/medir-apoios.mjs'
import { arquivosDoQuarto } from './fixtures/morada-real.mjs'
import { botao, depois, esperar, percorrerTelas, tocar } from './fixtures/percorrer-telas.mjs'

/**
 * O Meu espaço nas sete faixas no Chromium: a página, conquistas, dias seguidos, do meu jeito, o
 * diário, os certificados, o ranking, o personagem e o quarto. Confere o de sempre (`fixtures/percorrer-telas.mjs`) e, com
 * `--fotos`, guarda tudo em `.cache/fase1-familias/espaco/`.
 */
async function conferirMeusBlocos(page) {
  const faixa = new URL(page.url()).searchParams.get('faixa')
  const cartao = page.getByRole('region', { name: 'Meus blocos' })
  await cartao.waitFor({ state: 'attached' })
  const ouvir = cartao.getByRole('button', { name: 'Ouvir', exact: true })
  if (faixa === 'faisca' || faixa === 'explorador') await ouvir.waitFor()
  else assert.equal(await ouvir.count(), 0)
  // A lista muda de altura conforme os blocos liberados. A ação acompanha o pé do cartão.
  if (faixa === 'faisca' && page.viewportSize().width === 390) {
    const abrir = cartao.getByRole('link', { name: 'Abrir o Estúdio' })
    const conferirRodape = async () => {
      const caixa = await cartao.boundingBox()
      const acao = await abrir.boundingBox()
      assert.deepEqual([acao.x - caixa.x, caixa.width - acao.width, acao.height], [20, 40, 68])
      assert.equal(caixa.y + caixa.height - acao.y - acao.height, 22)
    }
    await conferirRodape()
    const primeira = cartao.locator('details > summary').first()
    await primeira.click()
    await conferirRodape()
    await primeira.click()
  }
  // O modo de apoio também precisa ampliar a área clicável das extensões.
  if (page.viewportSize().width === 390) {
    const altura = await cartao.evaluate(async (el) => {
      const root = document.documentElement
      const atributo = 'data-sz-large-controls'
      const antes = root.getAttribute(atributo)
      root.setAttribute(atributo, 'true')
      const linha = el.querySelector('summary')
      const minimo =
        parseFloat(getComputedStyle(linha).getPropertyValue('--fx-toque')) *
        parseFloat(getComputedStyle(root).fontSize)
      // O tema faz uma transição de tamanho. Medir no mesmo quadro lê o tamanho anterior.
      await Promise.all(linha.getAnimations().map((animacao) => animacao.finished))
      const medida = linha.getBoundingClientRect().height
      if (antes === null) root.removeAttribute(atributo)
      else root.setAttribute(atributo, antes)
      return { minimo, medida }
    })
    assert.ok(altura.medida >= altura.minimo)
  }
  const abertos = cartao.locator('details[open]')
  assert.equal(await abertos.count(), 1)
  const cabecalhos = cartao.locator('summary')
  await cabecalhos.first().click()
  assert.equal(await abertos.count(), 0)
  await cabecalhos.nth(1).click()
  assert.ok(await abertos.locator('.kz-gaveta li b').first().isVisible())
  await cabecalhos.nth(1).click()
  await cabecalhos.first().click()
  assert.equal(
    await cartao
      .locator('.kz-gaveta li')
      .evaluateAll((itens) => itens.every((item) => item.scrollWidth <= item.clientWidth + 1)),
    true,
  )
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
}

async function conferirCartaoDaFaisca(page) {
  const cartao = page.locator('.kz-eu-faisca')
  if (page.viewportSize().width <= 390) {
    await comApoiosAmpliados(page, async () => {
      const linha = page.locator('.kz-linha:has(> #protetor-de-dias)')
      await linha.waitFor()
      assert.ok(
        await linha.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        'O Protetor de dias saiu do cartão',
      )
    })
  }
  const opcao = page.locator('.kz-jeito__bloco .kz-escolha').first()
  assert.equal(await opcao.evaluate((el) => getComputedStyle(el).borderRadius), '24px')
  const porta = page.locator('.kz-porta--mao').first()
  const desenho = porta.locator('[data-tool-art="pinta"]')
  assert.equal((await desenho.boundingBox()).width, 74)
  assert.equal(await porta.evaluate((el) => getComputedStyle(el).borderRadius), '32px')
  await cartao.getByRole('button', { name: 'Ouvir meu nome' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  const largura = page.viewportSize().width
  if (largura === 390 || largura >= 1024) {
    const nomes = page.locator('.kz-jeito__bloco .kz-chaves--lado .kz-nome')
    assert.ok((await nomes.count()) >= 2)
    for (const nome of await nomes.all()) {
      const estilo = await nome.evaluate((el) => {
        const { fontFamily, fontWeight, letterSpacing } = getComputedStyle(el)
        return [fontFamily.split(',')[0].replaceAll('"', ''), fontWeight, letterSpacing]
      })
      assert.deepEqual(estilo, ['Nunito', '900', 'normal'])
    }
    const chaves = page.locator('.kz-jeito__bloco .kz-chave')
    assert.ok((await chaves.count()) >= 2)
    for (const chave of await chaves.all()) {
      const { width, height } = await chave.boundingBox()
      assert.deepEqual([width, height], [92, 52])
    }
  }
  if (largura === 390 && (await page.locator('#vou-viajar').count())) {
    const pergunta = page.locator('#vou-viajar-pergunta')
    assert.equal(await pergunta.evaluate((el) => getComputedStyle(el).fontSize), '23px')
    const dias = page.locator('.kz-quantos button')
    assert.equal(await dias.count(), 6)
    assert.equal((await dias.first().boundingBox()).height, 72)
  }
  if (largura >= 1280) {
    const portas = cartao.locator('.kz-eu-faisca__botoes > .kz-botao')
    assert.equal((await portas.first().boundingBox()).height, 84)
    const chamada = page.locator('[aria-labelledby="primeiro-adesivo"]')
    if (await chamada.count()) {
      assert.equal((await chamada.locator('.kz-figura').boundingBox()).width, 170)
      assert.equal((await chamada.locator('.kz-botao').boundingBox()).height, 84)
    }
    return
  }
  if (largura < 640) {
    const cartoes = page.locator('.kz-porta--mao')
    assert.ok((await cartoes.count()) >= 2)
    for (const porta of await cartoes.all()) {
      const texto = await porta.locator('.kz-porta__texto').boundingBox()
      const arte = await porta.locator('.kz-porta__arte').boundingBox()
      assert.ok(texto.y >= arte.y + arte.height, 'o nome deve ficar abaixo da arte')
    }
  }
  const rosto = await cartao.locator('.kz-eu-faisca__rosto').boundingBox()
  assert.equal(rosto.width, 140)
  assert.equal(rosto.height, 140)
  const botoes = await cartao
    .locator('.kz-eu-faisca__botoes > .kz-botao')
    .evaluateAll((lista) => lista.map((el) => el.getBoundingClientRect().toJSON()))
  assert.equal(botoes.length, 3)
  if (largura < 736) {
    const faixaDeBotoes = await cartao.locator('.kz-eu-faisca__botoes').boundingBox()
    for (const botao of botoes) assert.equal(botao.width, faixaDeBotoes.width)
    if (largura >= 640) return
    const mais = page.getByRole('button', { name: 'Ver mais', exact: true }).first()
    if (await mais.isVisible()) {
      const medalhas = await page.locator('.kz-medalhas').boundingBox()
      assert.ok((await mais.boundingBox()).y >= medalhas.y + medalhas.height)
    }
  } else {
    assert.ok(botoes.every(({ y }) => y === botoes[0].y))
  }
}

async function conferirApelido(page) {
  await page.evaluate(() => document.fonts.ready)
  const { searchParams } = new URL(page.url())
  // A largura depende das métricas da fonte e da coluna. Verifique as medidas do
  // estilo também em 1280, a largura de computador usada pelo CI.
  const medidas = {
    explorador: { inicial: [58, 20, 23.2], principal: [70, 24, 31.5] },
    construtor: { inicial: [52, 18, 20.8], principal: [62, 21, 27.9] },
    inventor: { inicial: [50, 17, 20], principal: [58, 19, 26.1] },
  }[searchParams.get('faixa')]
  if (medidas && page.viewportSize().width >= 1280) {
    const mudar = page.getByRole('link', { name: 'Mudar meu personagem' })
    const dadosDoBotao = await mudar.evaluate((el) => {
      const estilo = getComputedStyle(el)
      return {
        medidas: [
          Math.round(el.getBoundingClientRect().height),
          Number.parseFloat(estilo.fontSize),
          Number.parseFloat(estilo.paddingInlineStart),
        ],
        cabe: el.scrollWidth <= el.clientWidth + 1,
      }
    })
    assert.ok(dadosDoBotao.cabe, 'o nome da ação cabe no botão')
    assert.deepEqual(
      dadosDoBotao.medidas,
      searchParams.get('cena') === 'vazia' ? medidas.inicial : medidas.principal,
      'Mudar meu personagem só assume o tamanho principal após a primeira conquista',
    )
  }
  const dados = await page.locator('.kz-eu__apelido').evaluate((linha) => {
    const titulo = linha.querySelector('h2').getBoundingClientRect()
    const caixa = linha.getBoundingClientRect()
    return {
      altura: titulo.height,
      texto: Number.parseFloat(getComputedStyle(linha.querySelector('h2')).lineHeight),
      centro: titulo.y + titulo.height / 2 - (caixa.y + caixa.height / 2),
    }
  })
  assert.ok(Math.abs(dados.altura - dados.texto) < 0.1, 'o apelido conserva a altura da fonte')
  assert.ok(Math.abs(dados.centro) < 0.1, 'o apelido fica centralizado na linha de Ouvir')
}

async function conferirPreferencias(page) {
  await page.evaluate(() => document.fonts.ready)
  const opcoes = page.locator('.kz-jeito .kz-escolhas--linha > button')
  assert.equal(await opcoes.count(), 2)
  const faixa = new URL(page.url()).searchParams.get('faixa')
  const raio = { explorador: 20, construtor: 18, inventor: 17 }[faixa] ?? 16
  const cantos = await opcoes.evaluateAll((itens) =>
    itens.map((el) => getComputedStyle(el).borderRadius),
  )
  assert.deepEqual(cantos, [`${raio}px`, `${raio}px`])
  const [a, b] = await Promise.all([opcoes.first().boundingBox(), opcoes.last().boundingBox()])
  if (page.viewportSize().width === 1440) {
    assert.equal(a.y, b.y, 'as duas opções de Início ficam lado a lado')
    assert.ok(Math.abs(a.width - b.width) < 1)
  }
  if (page.viewportSize().width <= 390) {
    assert.ok(b.y >= a.y + a.height, 'no celular as opções ocupam uma linha cada')
  }
}

const mudarNome = depois(tocar(/^(mudar )?meu nome$/i), (p) => p.getByRole('dialog').waitFor())

const nomeInvalido = depois(mudarNome, async (p) => {
  const janela = p.getByRole('dialog')
  await janela.getByRole('textbox').first().fill('Nome composto sobrenome completo')
  await janela.getByRole('button', { name: 'Guardar', exact: true }).click()
  await janela
    .getByText(/Vamos escolher outro/)
    .first()
    .waitFor()
})

const CERTIFICADOS = [
  ['certificados', 'cheia', 'Certificados', esperar('O robô explorador')],
  ['certificados', 'um', 'CertificadosUm', esperar('O robô explorador')],
  ['certificados', 'conferindo', 'CertificadosConferindo', esperar('O robô explorador')],
  ['certificados', 'vazia', 'CertificadosVazio', esperar('O primeiro vai aparecer aqui!')],
  ['certificados', 'falha', 'CertificadosNao', esperar('Os certificados não vieram agora')],
  [
    'certificados',
    'cheia',
    'CertificadoAberto',
    depois(tocar('Mostrar o certificado de O robô explorador'), esperar('terminou o curso')),
  ],
]
const RANKING = [
  ['ranking', 'cheia', 'Ranking'],
  [
    'ranking',
    'cheia',
    'RankingMes',
    depois((p) => p.getByRole('tab', { name: 'Ranking do mês' }).click(), esperar('980 XP')),
  ],
  ['ranking', 'vazia', 'RankingVazio'],
  ['ranking', 'falha', 'RankingPausa'],
  [
    'ranking',
    'desligado',
    'RankingDesligado',
    async (page) => {
      if (new URL(page.url()).searchParams.get('faixa') !== 'faisca') return
      const { width, height } = page.viewportSize()
      if (width !== 1440 || height !== 900) return
      await page.evaluate(() => document.fonts.ready)
      const titulo = page.getByText('Aqui você brinca no seu ritmo', { exact: true })
      const voltar = page.getByRole('link', { name: 'Ir para o Início', exact: true })
      assert.equal(Math.round((await titulo.boundingBox()).y), 486)
      assert.equal(Math.round((await voltar.boundingBox()).y), 621)
    },
  ],
  ['ranking', 'fora', 'RankingFora'],
  ['ranking', 'conferir', 'RankingConferir'],
]
// As partes chegam com a tela; a cena 3D, um pouco depois.
async function conferirCategorias(p) {
  const { width, height } = p.viewportSize()
  if (width >= 432 && height >= 512) return
  const conferir = async () => {
    const voltar = await p.locator('.kz-editor__comeco .kz-quadrado').first().boundingBox()
    const acoes = await p.locator('.kz-editor__fim button').first().boundingBox()
    assert.ok(voltar.x + voltar.width <= acoes.x, 'Desfazer cobre o botão Voltar')
    const botoes = p.locator('.kz-familias:not([data-grandes]) > button')
    const fora = await botoes.evaluateAll((itens) =>
      itens.filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent),
    )
    assert.deepEqual(fora, [], 'Os nomes das categorias ultrapassam os botões')
    if (height < 512) {
      const categoria = p.locator('.kz-familias > button').first()
      await categoria.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await categoria.click({ trial: true })
    }
  }
  await conferir()
  await comApoiosAmpliados(p, conferir)
}
const montado = depois(esperar('Me surpreenda'), (p) => p.waitForTimeout(900))
async function conferirMesaDoPersonagem(page) {
  const { width, height } = page.viewportSize()
  if (
    new URL(page.url()).searchParams.get('faixa') === 'explorador' &&
    [390, 834, 1440].includes(width)
  ) {
    const prateleira = page.locator('[data-montando="personagem"] .kz-prateleira').first()
    const medidas = await prateleira.evaluate((grade) => {
      const arte = grade.querySelector('.kz-peca__figura:has(> img)')
      return {
        colunas: getComputedStyle(grade).gridTemplateColumns.split(' ').length,
        altura: arte?.getBoundingClientRect().height,
      }
    })
    assert.equal(medidas.colunas, width === 834 ? 4 : 3)
    assert.equal(medidas.altura, 84)
  }
  if ((width === 390 && height === 844) || (width === 834 && height === 1112)) {
    if (new URL(page.url()).searchParams.get('faixa') === 'faisca') return
    const pe = page.locator('[data-montando="personagem"] .kz-montar__pe')
    const medidas = await pe.evaluate((barra) => {
      const botoes = [...barra.querySelectorAll('button')].map((b) => b.getBoundingClientRect())
      const caixa = barra.getBoundingClientRect()
      return {
        posicao: getComputedStyle(barra).position,
        antes: botoes[0].top - caixa.top,
        depois: caixa.bottom - botoes.at(-1).bottom,
        ladoALado: botoes[0].top === botoes[1].top,
      }
    })
    assert.deepEqual(medidas, { posicao: 'static', antes: 0, depois: 0, ladoALado: width === 834 })
    const palco = await page.locator('[data-montando="personagem"] .kz-montar__palco').boundingBox()
    assert.equal(palco.height, width === 390 ? 340 : 520)
    const botoes = page.locator('.kz-partes-do-personagem button')
    if (width === 390 && (await botoes.count()) >= 3) {
      const [primeiro, segundo, terceiro] = await Promise.all(
        [0, 1, 2].map((i) => botoes.nth(i).boundingBox()),
      )
      assert.equal(primeiro.y, segundo.y)
      assert.ok(terceiro.y >= primeiro.y + primeiro.height)
      const tipos = page.locator('.kz-filtros-personagem .kz-filtro--lista')
      if (await tipos.count()) {
        const grupo = await tipos.boundingBox()
        const campo = await tipos.locator('select').boundingBox()
        assert.ok(
          Math.abs(grupo.height - campo.height) < 1,
          'o seletor de tipos só ocupa uma linha',
        )
      }
    }
    return
  }
  if (width !== 1440 || height !== 900) return
  await page.evaluate(() => document.fonts.ready)
  const painel = page.locator('[data-montando="personagem"] .kz-montar__painel')
  const caixa = await painel.boundingBox()
  const faixa = new URL(page.url()).searchParams.get('faixa')
  const pronto = await botao(page, 'Pronto!').first().boundingBox()
  const surpresa = await botao(page, 'Me surpreenda').first().boundingBox()
  const foto = await botao(page, 'Tirar foto').first().boundingBox()
  assert.equal(Math.round(surpresa.y), Math.round(foto.y))
  assert.ok(foto.y + foto.height <= caixa.y + caixa.height)
  if (faixa === 'explorador') {
    const desfazer = botao(page, 'Desfazer').first()
    const figura = await desfazer.locator('.kz-ladrilho').boundingBox()
    assert.ok(Math.abs(figura.width - 58 * 0.64) < 0.02)
    assert.equal(figura.height, figura.width)
  }
  if (faixa === 'faisca') {
    assert.equal(caixa.width, 640)
    assert.equal(pronto.height, 84)
    assert.equal(Math.round(surpresa.y), 764)
    assert.equal(Math.round(foto.x - surpresa.x - surpresa.width), 16)
  }
}
const experimentar = depois(
  montado,
  tocar('Roupa'),
  (p) =>
    p
      .getByRole('button', { name: /custa \d+ moedas/ })
      .first()
      .click(),
  esperar('Só experimentando'),
)
const querer = depois(
  experimentar,
  (p) => p.getByRole('button', { name: /^Quero por / }).click(),
  (p) => p.getByRole('dialog').waitFor(),
)
const conferirNomes = (seletor) => async (page) => {
  const conferir = async () => {
    const escolhas = page.locator(seletor)
    assert.ok((await escolhas.count()) > 0)
    const cabe = await escolhas.evaluateAll((botoes) =>
      botoes.every((botao) => botao.scrollWidth <= botao.clientWidth + 1),
    )
    assert.ok(cabe, 'o nome da opção do personagem sai do cartão')
  }
  await conferir()
  await comApoiosAmpliados(page, conferir)
}

const PERSONAGEM = [
  ['personagem', 'abrindo', 'PersonagemAbrindo', esperar('Chamando o seu personagem')],
  [
    'personagem',
    'guardando',
    'PersonagemGuardando',
    depois(montado, tocar('Me surpreenda'), esperar('Guardando')),
  ],
  ['personagem', 'cheia', 'Personagem', depois(montado, conferirCategorias)],
  [
    'personagem',
    'cheia',
    'PersonagemRoupa',
    depois(montado, tocar('Roupa'), conferirMesaDoPersonagem),
  ],
  [
    'personagem',
    'cheia',
    'PersonagemProva',
    depois(experimentar, async (page) => {
      if (page.viewportSize().width >= 416 || page.viewportSize().height >= 672) return
      await comApoiosAmpliados(page, async () => {
        const opcoes = page.locator('.kz-montar__painel .kz-familias button')
        for (const opcao of await opcoes.all()) {
          await opcao.click({ trial: true })
        }
      })
    }),
  ],
  ['personagem', 'cheia', 'PersonagemQuer', querer],
  ['personagem', 'sem-moedas', 'PersonagemMoedas', querer],
  [
    'personagem',
    'vazia',
    'PersonagemPecas',
    depois((p) => p.getByRole('dialog').waitFor(), conferirNomes('dialog[open] .kz-escolha')),
  ],
  [
    'personagem',
    'cheia',
    'PersonagemFoto',
    depois(
      montado,
      tocar('Tirar foto'),
      esperar('Faça uma pose!'),
      (p) => p.waitForTimeout(700),
      conferirNomes('.kz-familias--poses > .kz-escolha'),
    ),
  ],
  [
    'personagem',
    'nao-guardou',
    'PersonagemFalta',
    depois(montado, tocar('Me surpreenda'), (p) => p.getByRole('dialog').waitFor()),
  ],
  ['personagem', 'falha', 'PersonagemNaoAbriu', esperar('O personagem não abriu')],
]
// O quarto: a cena 3D chega um pouco depois do painel.
const noQuarto = depois(esperar('O que vai entrar?'), (p) => p.waitForTimeout(1200))
const janela = (p) => p.getByRole('dialog').waitFor()
/** Abre a parte do quarto: na Faísca ela mora em "Ver mais". */
const parte = (nome) => async (p) => {
  if (!(await botao(p, nome).count())) await botao(p, 'Ver mais').click()
  await botao(p, nome).first().click()
}
const mexer = depois(noQuarto, parte('No quarto'), async (p) => {
  const achar = p.getByRole('button', { name: /^Achar: / }).first()
  if (await achar.count()) await achar.click()
  await p
    .getByRole('button', { name: /^Mexer: / })
    .first()
    .click()
  await botao(p, 'Tirar do quarto').waitFor()
})
/** O nome da cama não pode ficar espremido entre a miniatura, Ouvir e Fechar. */
async function conferirPeca(page) {
  const antes = page.viewportSize()
  if (antes.width !== 390) return
  await page.evaluate(() => document.fonts.ready)
  try {
    for (const tamanho of [antes, { width: 320, height: 640 }]) {
      await page.setViewportSize(tamanho)
      await page.waitForFunction(
        ({ width, height }) => innerWidth === width && innerHeight === height,
        tamanho,
      )
      const { nome, painel, espaco } = await page.evaluate(() => {
        const caixa = (seletor) => document.querySelector(seletor).getBoundingClientRect()
        return {
          nome: caixa('.kz-montar__painel > .kz-item .kz-item__texto').width,
          painel: caixa('.kz-montar__painel').width,
          espaco: caixa('.kz-editor__fim').left - caixa('.kz-editor__comeco > :first-child').right,
        }
      })
      assert.ok(nome >= painel / 2, 'o nome do móvel ficou sem espaço')
      assert.ok(espaco >= 4, 'as ações do editor cobrem o botão de voltar')
    }
  } finally {
    await page.setViewportSize(antes)
  }
}
const pecaEspecial = (nome, acao) =>
  depois(noQuarto, parte('No quarto'), async (p) => {
    const achar = p.getByRole('button', { name: new RegExp('^Achar: ' + nome) })
    if (await achar.count()) await achar.click()
    await p.getByRole('button', { name: new RegExp('^Mexer: ' + nome) }).click()
    await botao(p, acao).waitFor()
    if (acao === 'Mais alto') {
      const conferir = async () => {
        const botoes = p.locator('fieldset.kz-dois > .kz-botao')
        assert.equal(await botoes.count(), 4)
        assert.ok(
          await botoes.evaluateAll((itens) =>
            itens.every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
          'a ação de mover o quadro sai do botão',
        )
      }
      await conferir()
      await comApoiosAmpliados(p, conferir)
    }
  })
const comprar = depois(
  noQuarto,
  parte('Móveis'),
  (p) =>
    p
      .getByRole('button', { name: /moedas/ })
      .first()
      .click(),
  janela,
)
const mudar = depois(mexer, tocar('Girar a peça'))
/** A mesa larga reserva a cena 3D entre as duas fileiras. Na Faísca há só a de baixo. */
async function conferirMesaDoQuarto(page) {
  await page.evaluate(() => document.fonts.ready)
  const mesa = await page.locator('.kz-montar[data-montando="quarto"]').evaluate((raiz) => {
    const caixa = (seletor) => raiz.querySelector(seletor)?.getBoundingClientRect()
    const palco = caixa('.kz-montar__palco')
    const painel = caixa('.kz-montar__painel')
    const cima = caixa('.kz-montar__em-cima')
    const baixo = caixa('.kz-montar__em-baixo')
    const cartao = caixa('.kz-familias[data-grandes] > .kz-escolha')
    const seletor = '.kz-editor__fim > .kz-botao--figura'
    const desfazer = raiz.querySelector(seletor)
    const estilo = desfazer && getComputedStyle(desfazer)
    return {
      largura: raiz.clientWidth,
      faisca: !!raiz.closest('[data-band="faisca"]'),
      painel: painel.width,
      pronto: caixa('.kz-editor__fim > .kz-botao--terminar').height,
      desfazer: caixa(seletor)?.width,
      seta: caixa(`${seletor} .kz-ladrilho > svg`)?.width,
      espacos: estilo && [estilo.paddingInlineStart, estilo.columnGap, estilo.paddingInlineEnd],
      figura: caixa(`${seletor} .kz-ladrilho`)?.width,
      cartao: cartao && [cartao.width, cartao.height],
      cenaLivre: cima?.height && baixo ? baixo.top - cima.bottom : null,
      cabe: !baixo || (baixo.top >= palco.top && baixo.bottom <= palco.bottom + 1),
    }
  })
  if (
    page.viewportSize().width === 1440 &&
    page.viewportSize().height === 917 &&
    new URL(page.url()).searchParams.get('faixa') === 'construtor'
  ) {
    const paredes = page.locator('.kz-montar__em-cima .kz-abas button')
    assert.deepEqual(
      await paredes.evaluateAll((itens) =>
        itens.map((i) => Math.round(i.getBoundingClientRect().y)),
      ),
      [183, 183, 183],
      'altura de De pé, Cortadas e Baixas no Quarto',
    )
  }
  if (mesa.largura === 390 && page.viewportSize().height >= 736) {
    if (await page.locator('[data-band="explorador"]').count()) {
      const girar = await page.getByRole('button', { name: 'Girar o quarto' }).boundingBox()
      const foto = await page.getByRole('button', { name: 'Tirar foto' }).boundingBox()
      assert.ok(foto.y >= girar.y + girar.height, 'Tirar foto fica abaixo de Girar o quarto')
    }
    const cima = page.locator('.kz-montar__em-cima')
    const grade = cima.locator('.kz-montar__ferramentas > .kz-botao')
    if ((await grade.count()) && !(await cima.locator('.kz-lembrete').count())) {
      const paredes = await cima.locator('.kz-abas').boundingBox()
      const botao = await grade.boundingBox()
      assert.ok(botao.y >= paredes.y + paredes.height, 'Grade deve ficar abaixo das paredes')
      assert.ok(Math.abs(botao.x + botao.width / 2 - 195) < 1, 'Grade deve ficar centralizada')
      assert.ok(await grade.evaluate((e) => parseFloat(getComputedStyle(e).fontSize) > 0))
    }
  }
  if (!mesa.faisca && [390, 834].includes(mesa.largura)) {
    assert.ok(
      Math.abs(mesa.seta - mesa.desfazer * 0.46) < 0.02,
      'A seta de Desfazer acompanha o tamanho do botão compacto',
    )
  }
  if (!mesa.faisca && mesa.largura === 834 && page.viewportSize().height >= 1024) {
    const selo = page.locator('.kz-montar .kz-editor__guardado .kz-selo--feito')
    assert.ok(
      await selo.evaluate((el) => {
        const barra = el.closest('.kz-barra')
        const fim = barra.querySelector('.kz-editor__fim')
        return (
          parseFloat(getComputedStyle(el).fontSize) > 0 &&
          el.getBoundingClientRect().right <= fim.getBoundingClientRect().left
        )
      }),
      'Guardado deve caber por extenso antes dos comandos do Quarto',
    )
    if (mesa.cenaLivre !== null)
      assert.ok(
        Math.abs(mesa.cenaLivre - ((560 * 860) / 1200 + 28)) < 1,
        'o espaço da cena corresponde à prancha de tablet',
      )
  }
  assert.ok(mesa.cabe, 'as ferramentas saíram da cena')
  if (mesa.cenaLivre !== null) assert.ok(mesa.cenaLivre > 0, 'as ferramentas se sobrepõem')
  if (mesa.faisca && mesa.largura >= 1216) {
    assert.equal(mesa.painel, 440)
    assert.equal(mesa.pronto, 84)
    // O arredondamento do texto varia um pixel entre plataformas. A figura
    // e os espaços da proposta devem ter as mesmas medidas em todas.
    assert.deepEqual(mesa.espacos, ['14px', '12px', '24px'])
    assert.equal(mesa.figura, 44)
    assert.ok(Math.abs(Math.round(mesa.desfazer) - 188) <= 1, 'largura do Desfazer fora do padrão')
    assert.deepEqual(mesa.cartao, [186, 172])
  }
}

const QUARTO = [
  [
    'quarto',
    'cheia',
    'Quarto',
    depois(noQuarto, conferirMesaDoQuarto, conferirCategorias, async (page) => {
      const paredes = page.getByRole('tab', { name: 'De pé' })
      if (!(await paredes.count())) return
      assert.equal(await paredes.getAttribute('aria-selected'), 'true')
      const grade = botao(page, 'Grade')
      assert.equal(await grade.getAttribute('aria-pressed'), 'false')
      await grade.click()
      assert.equal(await grade.getAttribute('aria-pressed'), 'true')
      await grade.click()
      await page.getByRole('tab', { name: 'Cortadas' }).click()
      await paredes.click()
      assert.equal(await paredes.getAttribute('aria-selected'), 'true')
    }),
  ],
  ['quarto', 'primeira', 'QuartoPrimeiraVez', (p) => p.waitForTimeout(1500)],
  ['quarto', 'cheia', 'QuartoLoja', depois(noQuarto, parte('Móveis'))],
  ['quarto', 'cheia', 'QuartoTema', depois(noQuarto, parte('Tema'))],
  ['quarto', 'cheia', 'QuartoConstruir', depois(noQuarto, parte('Construir'), conferirCategorias)],
  [
    'quarto',
    'cheia',
    'QuartoLista',
    depois(noQuarto, parte('No quarto'), async (page) => {
      const lista = page.locator('.kz-montar__painel .kz-lista')
      await lista.waitFor()
      await page.evaluate(() => document.fonts.ready)
      const linhas = await lista.locator('.kz-item').evaluateAll((itens) =>
        itens.map((item) => {
          const texto = item.querySelector('.kz-item__texto').getBoundingClientRect()
          const acao = item.querySelector('button').getBoundingClientRect()
          return {
            largura: item.clientWidth,
            sobra: item.scrollWidth - item.clientWidth,
            desnivel: Math.abs(texto.top + texto.height / 2 - acao.top - acao.height / 2),
          }
        }),
      )
      assert.ok(linhas.length)
      for (const linha of linhas) {
        assert.equal(linha.sobra, 0, 'a peça ultrapassa a lista')
        if (linha.largura >= 392) assert.ok(linha.desnivel < 1, 'a ação desceu na lista larga')
      }
    }),
  ],
  ['quarto', 'cheia', 'QuartoPeca', depois(mexer, conferirPeca, (p) => p.waitForTimeout(600))],
  ['quarto', 'cheia', 'QuartoQuer', comprar],
  [
    'quarto',
    'cheia',
    'QuartoNaMao',
    depois(comprar, tocar('Quero!'), (p) => botao(p, 'Parar').waitFor()),
  ],
  ['quarto', 'sem-moedas', 'QuartoMoedas', comprar],
  ['quarto', 'duas-versoes', 'QuartoMudou', depois(mudar, janela)],
  ['quarto', 'nao-guardou', 'QuartoNaoGuardou', depois(mudar, janela)],
  ['quarto', 'falha', 'QuartoNaoAbriu', esperar('O quarto não abriu')],
]
const DO_EXPLORADOR = [
  ['espaco', 'cheia', 'Espaco', conferirApelido],
  ['espaco', 'vazia', 'EspacoNovo', conferirApelido],
  ['espaco', 'cheia', 'MeuNome', mudarNome],
  ['espaco', 'cheia', 'MeuNomeErro', nomeInvalido],
  ['conquistas', 'cheia', 'Conquistas', conferirMeusBlocos],
  ['conquistas', 'vazia', 'ConquistasVazio'],
  ['dias', 'cheia', 'Dias'],
  ['dias', 'ferias', 'Ferias'],
  ['jeito', 'cheia', 'Jeito', conferirPreferencias],
  ...CERTIFICADOS,
  ...RANKING,
  ...PERSONAGEM,
  ...QUARTO,
  ['quarto', 'parede', 'QuartoParede', pecaEspecial('Quadro de montanhas', 'Mais alto')],
  ['quarto', 'em-cima', 'QuartoEmCima', pecaEspecial('Rádio portátil', 'Pôr no chão')],
]
const COM_DIARIO = [
  ...DO_EXPLORADOR,
  ['diario', 'cheia', 'Diario'],
  ['diario', 'vazia', 'DiarioVazio'],
]
const ROTEIROS = {
  faisca: [
    ['espaco', 'cheia', 'Espaco', depois(conferirCartaoDaFaisca, conferirMeusBlocos)],
    ['espaco', 'vazia', 'EspacoNovo', conferirCartaoDaFaisca],
    ['espaco', 'ferias', 'Ferias'],
    ['espaco', 'cheia', 'MeuNome', mudarNome],
    ['espaco', 'cheia', 'MeuNomeErro', nomeInvalido],
    ...CERTIFICADOS,
    ...RANKING,
    ...PERSONAGEM,
    ...QUARTO,
    [
      'personagem',
      'cheia',
      'PersonagemMais',
      depois(montado, tocar('Mais partes'), esperar('Menos partes')),
    ],
  ],
  explorador: [
    ...DO_EXPLORADOR,
    [
      'quarto',
      'cheia',
      'QuartoGuardarTudo',
      depois(noQuarto, parte('No quarto'), tocar('Guardar tudo na caixa'), janela),
    ],
    ['quarto', 'cheia', 'QuartoFoto', depois(noQuarto, tocar('Tirar foto'), janela)],
  ],
  construtor: DO_EXPLORADOR,
  inventor: COM_DIARIO,
  arquiteto: COM_DIARIO,
  visionario: COM_DIARIO,
  realizador: COM_DIARIO,
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/espaco-browser.tsx',
    emPartes: true,
    artifacts: 'espaco',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: arquivosDoQuarto(process.env.MORADA_QA_DIR),
  },
  (navegador) =>
    percorrerTelas(
      navegador,
      Object.entries(ROTEIROS).flatMap(([faixa, lista]) =>
        lista.map((roteiro) => [faixa, ...roteiro]),
      ),
    ),
)
console.log('O Meu espaço conferido no navegador.')
