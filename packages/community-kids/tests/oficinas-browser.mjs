import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { depois, esperar, percorrerTelas, tocar } from './fixtures/percorrer-telas.mjs'

/**
 * As oficinas ao vivo nas sete faixas no Chromium. Confere o de sempre
 * (`fixtures/percorrer-telas.mjs`) e, com `--fotos`, guarda tudo em `.cache/fase1-familias/oficinas/`.
 */
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
/** A barra da chamada fica em cima do pé da aula, sem cobrir o "Próxima parte", e os nomes não se tocam. */
async function barraNoLugar(page) {
  // A rotação muda a altura do pé. Aguarda o ResizeObserver publicar a medida nova.
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => {
    const rodape = document.querySelector('.sz-lesson-nav')
    const altura = getComputedStyle(document.documentElement).getPropertyValue(
      '--sz-lesson-nav-height',
    )
    const fim = document.querySelector('[data-live-controls] nav').getBoundingClientRect().bottom
    const caixa = rodape.getBoundingClientRect()
    return Math.ceil(caixa.height) === Number.parseFloat(altura) && Math.abs(fim - caixa.top) <= 1
  })
  const { sobra, juntos, cortados } = await page.evaluate(() => {
    const caixa = (el) => el.getBoundingClientRect()
    const barra = document.querySelector('[data-live-controls] nav')
    const nomes = [...barra.querySelectorAll('.kz-menu__nome')]
    return {
      sobra: caixa(barra).bottom - caixa(document.querySelector('.sz-lesson-nav')).top,
      cortados: [...barra.querySelectorAll('button')]
        .filter((el) => {
          const { left, right, width, height } = caixa(el)
          return left < -1 || right > innerWidth + 1 || width < 43.5 || height < 43.5
        })
        .map((el) => el.getAttribute('aria-label') ?? el.innerText),
      juntos: nomes
        .filter((nome, i) => i && caixa(nome).left < caixa(nomes[i - 1]).right)
        .map((nome) => nome.textContent),
    }
  })
  assert.ok(sobra <= 1, `a barra da chamada cobre ${Math.round(sobra)}px do pé da aula`)
  assert.deepEqual(cortados, [], 'controle cortado ou menor que 44 px')
  assert.deepEqual(juntos, [], 'nomes encavalados na barra da chamada')
}
/** Aberto, o painel termina em cima da barra: os controles da chamada continuam à mão. */
async function painelNoLugar(page) {
  await page.waitForTimeout(400)
  const sobra = await page.evaluate(() => {
    const caixa = (seletor) => document.querySelector(seletor).getBoundingClientRect()
    return caixa('.kz-painel').bottom - caixa('[data-live-controls] nav').top
  })
  const mensagens = page.locator('.kz-sala__painel > ol')
  if (await mensagens.count()) {
    const lista = await mensagens.boundingBox()
    assert.ok(lista && lista.height >= 80, 'Sem espaço para as mensagens')
  }
  assert.ok(sobra <= 1, `o painel cobre ${Math.round(sobra)}px da barra da chamada`)
}
async function menuDaOficina(page, emChamada = false) {
  const menu = page.locator('#kids-app-sidebar')
  const recolhido = emChamada || page.viewportSize().width < 1024
  await page.waitForFunction((fechado) => {
    const painel = document.querySelector('#kids-app-sidebar')
    if (painel?.getAttribute('aria-hidden') !== String(fechado) || painel.inert !== fechado)
      return false
    const largura = painel.getBoundingClientRect().width
    // Espera a transição de largura terminar, inclusive quando a sala já abriu.
    return fechado
      ? largura <= 1
      : largura > 0 &&
          Math.abs(largura - painel.firstElementChild.getBoundingClientRect().width) <= 1
  }, recolhido)
  if (!recolhido) {
    const [barra, miolo] = await Promise.all([
      menu.boundingBox(),
      page.locator('#main-content').boundingBox(),
    ])
    assert.ok(
      barra && miolo && barra.width > 0 && barra.x + barra.width <= miolo.x + 1,
      'menu sobre o conteúdo da oficina',
    )
  }
}
const entrar = depois(
  tocar('Entrar na oficina'),
  esperar('Pedir ajuda'),
  (page) => menuDaOficina(page, true),
  barraNoLugar,
)
// Gira o aparelho com a sala já aberta, sem reiniciar a chamada entre as medidas.
async function girarNaChamada(page) {
  const antes = page.viewportSize()
  if (antes.width !== 390) return
  try {
    for (const [width, height] of [
      [320, 640],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await barraNoLugar(page)
    }
  } finally {
    await page.setViewportSize(antes)
    await barraNoLugar(page)
  }
}
// A professora avança, o título fica livre e o aviso acompanha quem rolou até a atividade.
async function trocarParte(page) {
  await page.evaluate(() => history.replaceState(null, '', '#placar'))
  const parte = page.locator('.kz-sala__parte')
  await esperar('A turma está na parte 3 de 4')(page)
  const aviso = page.locator('.sz-lesson-live-notice:not(:empty)')
  await aviso.waitFor({ state: 'attached' })
  await page
    .locator('.kz-sala__barra')
    .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  // A rolagem pode atualizar o observador antes de o navegador pintar o destaque.
  // Confira as duas indicações no mesmo quadro, enquanto o aviso ainda tem texto.
  await page.waitForFunction(
    () => {
      const atual = document.querySelector('.kz-sala__parte[data-parte-visivel]')
      const mensagem = document.querySelector('.sz-lesson-live-notice:not(:empty)')
      return (
        atual &&
        mensagem &&
        getComputedStyle(mensagem).display === 'none' &&
        getComputedStyle(atual).backgroundColor !== 'rgba(0, 0, 0, 0)'
      )
    },
    undefined,
    { timeout: 1000 },
  )
  assert.equal(await aviso.isVisible(), false, 'aviso duplicado sobre o título')
  assert.notEqual(
    await parte.evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgba(0, 0, 0, 0)',
    'a parte atual ficou sem destaque',
  )
  // Dá altura para rolar mesmo com a atividade curta da prova.
  const espaco = await page.addStyleTag({ content: '.kz-sala__corpo { min-height: 150vh }' })
  try {
    await page
      .locator('.kz-sala__corpo')
      .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await aviso.waitFor({ state: 'visible', timeout: 2500 })
    assert.equal(await aviso.innerText(), 'A turma está na parte 3')
  } finally {
    await page
      .locator('.kz-sala__barra')
      .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await espaco.evaluate((el) => el.remove())
  }
  await page.locator('[data-parte-visivel]').waitFor()
  await barraNoLugar(page)
}
async function videosNoLugar(page) {
  const antes = page.viewportSize()
  await page.waitForFunction(() => {
    const videos = [...document.querySelectorAll('.sz-live-stage video')]
    return videos.length === 6 && videos.every((v) => v.videoWidth > 0)
  })
  try {
    // Conferir também a volta ao tamanho inicial sem esperar outra pintura.
    for (const viewport of [antes, { width: 320, height: 640 }, antes]) {
      await page.setViewportSize(viewport)
      await barraNoLugar(page)
      const medidas = await page.evaluate(() => {
        const caixa = (seletor) => document.querySelector(seletor).getBoundingClientRect()
        return {
          nomes: caixa('.sz-live-stage-enlarge').left - caixa('.sz-live-stage-labels').right,
          cameras: caixa('.sz-live-stage-camera').left - caixa('.sz-live-stage-peers').right,
          canto:
            caixa('.sz-live-stage').width >= 672
              ? caixa('.sz-live-stage-enlarge').top - caixa('.sz-live-stage-camera').bottom
              : caixa('.sz-live-stage-camera').top - caixa('.sz-live-stage-enlarge').bottom,
        }
      })
      assert.ok(medidas.canto >= 4, 'o botão de ampliar cobre a câmera')
      assert.ok(medidas.nomes >= 4, 'o botão de ampliar cobre o nome')
      assert.ok(medidas.cameras >= 4, 'as miniaturas cobrem a câmera de quem apresenta')
    }
  } finally {
    await page.setViewportSize(antes)
  }
}
// A barra fixa pode cobrir a borda de baixo mesmo com o centro do botão livre.
async function acaoDaAgenda(page) {
  const antes = page.viewportSize()
  if (antes.width !== 390) return
  await page.evaluate(() => document.fonts.ready)
  try {
    for (const tamanho of [antes, { width: 320, height: 640 }]) {
      await page.setViewportSize(tamanho)
      // O Chromium pode manter as caixas da largura anterior até pintar o novo quadro.
      // Medir somente depois da troca, sem afrouxar o teste da borda do botão.
      await page.waitForFunction(
        ({ width, height }) => innerWidth === width && innerHeight === height,
        tamanho,
      )
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      const livre = await page.locator('.kz-oficinas-vazio a').evaluate((link) => {
        const { left, width, bottom } = link.getBoundingClientRect()
        const x = left + width / 2
        return bottom <= innerHeight && link.contains(document.elementFromPoint(x, bottom - 2))
      })
      assert.ok(livre, `ação da agenda coberta em ${tamanho.width}px`)
    }
  } finally {
    await page.setViewportSize(antes)
  }
}
async function conferirPreparacao(page) {
  await menuDaOficina(page)
  await page.evaluate(() => document.fonts.ready)
  const porta = page.locator('[data-live-preparar]')
  const entrar = porta.getByRole('button', { name: 'Entrar na oficina' })
  assert.equal(await page.locator('.kids-aula').count(), 1, 'margens da aula duplicadas')
  const janela = page.viewportSize()
  if (janela.width === 1024 && janela.height === 768) {
    const caixa = await entrar.boundingBox()
    assert.ok(caixa.y + caixa.height <= janela.height, 'a entrada ficou abaixo da primeira tela')
  }
  if (page.viewportSize().width === 1440) {
    const camera = porta.locator('div:has(> video)')
    assert.equal((await camera.boundingBox()).height, 420)
    const faixa = await page.locator('html').getAttribute('data-band')
    const indice = FAIXAS.indexOf(faixa)
    assert.ok(indice >= 0)
    // Da segunda faixa em diante há pranchas de preparação em 1440 px.
    if (indice > 0) {
      const { x, y, width, height } = await entrar.boundingBox()
      const medidas = [
        [1099, 572, 293, 70],
        [1137, 581, 259, 62],
        [1164, 570, 236, 58],
        [1180, 562, 220, 52],
        [1182, 556, 220, 52],
        [1184, 550, 220, 52],
      ]
      assert.deepEqual([x, y, width, height].map(Math.round), medidas[indice - 1])
    }
  }
  await entrar.click({ trial: true })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
}

// O encontro da prancha é amanhã na Faísca e está abrindo nas outras seis faixas.
async function conferirDestaque(page) {
  await esperar('Vamos fazer um robô')(page)
  await page.evaluate(() => document.fonts.ready)
  const faixa = await page.locator('html').getAttribute('data-band')
  const indice = FAIXAS.indexOf(faixa)
  assert.ok(indice >= 0)
  if (faixa === 'inventor') {
    const opcoes = page.getByRole('group', { name: 'Seu jeito de participar' })
    const botoes = opcoes.getByRole('button')
    assert.equal(await botoes.count(), 3)
    if (page.viewportSize().width === 1440) {
      for (const botao of await botoes.all()) {
        assert.equal((await botao.boundingBox()).height, 69)
        const figura = await botao.locator('.kz-ladrilho').boundingBox()
        assert.equal(figura.x - (await botao.boundingBox()).x, 12)
      }
    }
    await botoes.nth(1).press('Space')
    assert.equal(await botoes.nth(1).getAttribute('aria-pressed'), 'true')
    assert.equal(await opcoes.locator('[aria-pressed="true"]').count(), 1)
  }
  if (indice >= 2 && page.viewportSize().width === 1440) {
    const linha = page.locator('[aria-labelledby="oficinas-suas"] .kz-item').first()
    const figura = await linha.locator('.kz-ladrilho').boundingBox()
    const lado = [38, 36, 32, 32, 32][indice - 2] * 1.3
    assert.ok(Math.abs(figura.width - lado) < 0.02)
    assert.equal(figura.width, figura.height)
  }
  const cartao = page.locator('[aria-labelledby="proxima-oficina"]')
  const acao = cartao.getByRole(indice === 0 ? 'button' : 'link', {
    name: indice === 0 ? 'Chamar um adulto' : 'Entrar na sala',
  })
  const imagem = cartao.locator('img')
  await imagem.evaluate((el) => el.decode())
  if (page.viewportSize().width === 1440) {
    assert.equal((await imagem.boundingBox()).height, [286, 282, 282, 252, 212, 212, 212][indice])
    const caixa = await acao.boundingBox()
    assert.equal(caixa.height, [84, 70, 62, 58, 52, 52, 52][indice])
    if (indice === 0) {
      assert.ok(Math.abs(caixa.width - 380) < 1)
    } else {
      // A largura é natural. O arredondamento dos glifos da Nunito varia no
      // Chromium. Medir o texto em uma linha e conferir a régua ao redor dele.
      const medida = await acao.evaluate((botao) => {
        const estilo = getComputedStyle(botao)
        const icone = botao.querySelector(':scope > svg').getBoundingClientRect()
        const palavra = botao.querySelector(':scope > span')
        const trecho = document.createRange()
        trecho.selectNodeContents(palavra)
        return {
          fonte: estilo.fontFamily,
          peso: estilo.fontWeight,
          letra: parseFloat(estilo.fontSize),
          icone: [icone.width, icone.height],
          inicio: icone.left - botao.getBoundingClientRect().left,
          espaco: palavra.getBoundingClientRect().left - icone.right,
          linhas: trecho.getClientRects().length,
          texto: trecho.getBoundingClientRect().width,
          cortado:
            palavra.scrollWidth > palavra.clientWidth || botao.scrollWidth > botao.clientWidth,
        }
      })
      const icone = [26, 24, 22, 20, 20, 20][indice - 1]
      const margem = caixa.height * 0.45
      const espaco = icone * 0.42
      assert.match(medida.fonte, /^"?Nunito"?[, ]/)
      assert.equal(medida.peso, '900')
      assert.equal(medida.letra, [24, 21, 19, 18, 18, 18][indice - 1])
      assert.deepEqual(medida.icone, [icone, icone])
      assert.equal(medida.linhas, 1)
      assert.equal(medida.cortado, false)
      assert.ok(Math.abs(medida.inicio - margem) < 0.1)
      assert.ok(Math.abs(medida.espaco - espaco) < 0.1)
      assert.ok(Math.abs(caixa.width - (medida.texto + icone + espaco + 2 * margem)) < 1)
    }
  }
  if (indice === 0) {
    assert.equal(
      await cartao.getByRole('link', { name: 'Ver o encontro' }).getAttribute('href'),
      '/oficinas/aulas/amanha',
    )
    assert.equal(await cartao.getByText('Entrar na sala').count(), 0)
  } else {
    const abrindo = cartao.getByText('A sala está abrindo', { exact: true })
    assert.deepEqual(
      await abrindo.evaluate((el) => {
        const estilo = getComputedStyle(el)
        return [estilo.backgroundColor, estilo.color]
      }),
      ['rgb(215, 255, 184)', 'rgb(43, 112, 0)'],
    )
  }
  const { width, height } = page.viewportSize()
  if (width === 320 && height === 640) {
    assert.ok(
      await acao.evaluate((botao) => {
        const r = botao.getBoundingClientRect()
        return botao.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 2))
      }),
      'a barra do celular cobre a ação da oficina',
    )
  }
  await acao.click({ trial: true })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
}

// Posição e tamanho da ação de encerramento nas pranchas de 1440 px.
// A proposta da Faísca não tem uma prancha própria de encerramento.
const ACOES_FIM = {
  explorador: [978, 212, 386, 70],
  construtor: [1098, 206, 272, 62],
  inventor: [1128, 179, 248, 58],
  arquiteto: [1147, 164, 231, 52],
  visionario: [1150, 155, 231, 52],
  realizador: [1153, 146, 231, 52],
}

// Primeiro capítulo do índice nas mesmas pranchas.
const PRIMEIRA_PARTE = {
  explorador: [1050, 189, 322, 58],
  construtor: [1047, 193, 331, 52],
  inventor: [1043, 180, 340, 50],
  arquiteto: [1037, 170, 348, 44],
  visionario: [1035, 163, 352, 44],
  realizador: [1033, 157, 357, 44],
}

const conferirRetorno =
  (estado, abrir = false) =>
  async (page) => {
    await menuDaOficina(page)
    await page.evaluate(() => document.fonts.ready)
    const faixa = new URL(page.url()).searchParams.get('faixa')
    const corpo = page.locator('.kz-sala__corpo')
    assert.equal(await corpo.getAttribute('data-revisao'), estado)
    assert.equal(await corpo.locator('.sz-lesson-nav').count(), 0)
    const nome =
      estado === 'gravacao'
        ? 'Abrir o projeto'
        : ['faisca', 'explorador'].includes(faixa)
          ? 'Abrir o jogo do encontro'
          : 'Continuar criando'
    const botao = page.getByRole('button', { name: nome, exact: true })
    await botao.waitFor()
    if (estado === 'gravacao') {
      const capa = corpo.getByRole('button', { name: 'Reproduzir gravação' })
      await capa.waitFor()
      if (page.viewportSize().width === 1440 && PRIMEIRA_PARTE[faixa]) {
        const primeira = corpo.locator('#as-partes + ol button').first()
        const { x, y, width, height } = await primeira.boundingBox()
        assert.deepEqual([x, y, width, height].map(Math.round), PRIMEIRA_PARTE[faixa])
      }
      if (abrir) {
        await capa.click()
        await page.waitForFunction(() => {
          const el = document.querySelector('.kz-gravacao video')
          return el.controls && !el.paused
        })
      }
      const [video, partes] = await corpo
        .locator('.kz-gravacao > .kz-carta')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
      if ((await corpo.boundingBox()).width >= 736) {
        assert.ok(video.right < partes.left && Math.abs(video.top - partes.top) <= 1)
      } else {
        assert.ok(video.bottom < partes.top)
      }
    } else if (page.viewportSize().width === 1440 && ACOES_FIM[faixa]) {
      const { x, y, width, height } = await botao.boundingBox()
      assert.deepEqual([x, y, width, height].map(Math.round), ACOES_FIM[faixa])
    }
    if (!abrir) return
    await botao.click()
    await corpo.locator('.sz-lesson-nav').waitFor()
    await page.getByRole('button', { name: 'Próxima parte' }).first().click()
    await page.locator('#lesson-block-texto-chave').waitFor()
  }

const ROTEIRO = [
  ['agenda', 'proposta', 'OficinasProposta', conferirDestaque],
  ['agenda', 'cheia', 'Oficinas', esperar('Vamos fazer um robô')],
  ['agenda', 'marcada', 'OficinasMarcada', esperar('O robô ganha uma missão')],
  [
    'agenda',
    'vazia',
    'OficinasVazio',
    depois(esperar(/oficina (aparece|por|vai aparecer)/), acaoDaAgenda),
  ],
  ['agenda', 'falha', 'OficinasNao', esperar('As oficinas não vieram agora')],
  ['sala', 'marcada', 'OficinaMarcada', esperar('Para o dia chegar tranquilo')],
  ['sala', 'presencial', 'OficinaPresencial', esperar('Encontro presencial')],
  [
    'sala',
    'aguardando',
    'OficinaAguardandoProfessor',
    depois(tocar('Entrar na oficina'), async (page) => {
      const aviso = page.getByText(/Você está na recepção/).first()
      await aviso.waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.ok(
        await aviso.evaluate((texto) => {
          const palco = texto.closest('.sz-live-stage').getBoundingClientRect()
          const frase = texto.getBoundingClientRect()
          return (
            frase.top >= palco.top &&
            frase.bottom <= palco.bottom &&
            frase.left >= palco.left &&
            frase.right <= palco.right
          )
        }),
        'o quadro cortou o aviso de recepção',
      )
    }),
  ],
  ['sala', 'recepcao', 'OficinaRecepcao', esperar('Entrar na oficina')],
  [
    'sala',
    'aberta',
    'OficinaPreparar',
    depois(esperar('Tudo pronto para entrar?'), conferirPreparacao),
  ],
  [
    'sala',
    'encerrou-na-chamada',
    'OficinaProfessorEncerrou',
    async (page) => {
      await page.evaluate(() => {
        const raiz = document.querySelector('[data-tela]') ?? document.body
        new MutationObserver(() => {
          if (raiz.querySelector('.kz-sala__oscilou, .kz-sala__reconectando'))
            raiz.setAttribute('data-avisou-queda', '')
        }).observe(raiz, { childList: true, subtree: true })
      })
      await tocar('Entrar na oficina')(page)
      await esperar('O encontro terminou. Que criação!')(page)
      assert.equal(await page.locator('[data-avisou-queda]').count(), 0, 'falso aviso de queda')
    },
  ],
  ['sala', 'aberta', 'OficinaAoVivo', depois(entrar, girarNaChamada)],
  ['sala', 'aberta', 'OficinaTrocaDeParte', depois(entrar, trocarParte)],
  ['sala', 'video', 'OficinaDemonstracao', depois(entrar, videosNoLugar)],
  [
    'sala',
    'aberta',
    'OficinaConversa',
    depois(
      entrar,
      async (page) => {
        const conversa = page.getByRole('button', { name: /^Conversa da turma/ })
        const larga = await page.evaluate(
          () => matchMedia('(min-width: 75rem) and (min-height: 42rem)').matches,
        )
        assert.equal(await conversa.getAttribute('aria-expanded'), String(larga))
        if (larga) {
          const [palco, painel] = await Promise.all([
            page.locator('.sz-live-stage').boundingBox(),
            page.locator('.kz-painel').boundingBox(),
          ])
          assert.ok(palco && painel && palco.x + palco.width <= painel.x, 'Conversa sobre o palco')
          const campo = page.locator('.kz-painel textarea')
          const tamanho = page.viewportSize()
          await campo.fill('Minha dúvida')
          await page.setViewportSize({ width: 834, height: 1112 })
          assert.equal(await campo.inputValue(), 'Minha dúvida')
          await page.setViewportSize(tamanho)
          await conversa.click()
          await page.locator('.kz-painel').waitFor({ state: 'hidden' })
        }
        await conversa.click()
      },
      esperar('O meu robô já anda!'),
      painelNoLugar,
    ),
  ],
  [
    'sala',
    'aberta',
    'OficinaMateriais',
    depois(entrar, tocar('Materiais'), esperar('Baixar'), painelNoLugar),
  ],
  [
    'sala',
    'caiu',
    'OficinaReconectando',
    depois(entrar, async (p) => {
      await p.getByText('A internet oscilou').waitFor({ timeout: 20_000 })
      await p.evaluate(() => document.fonts.ready)
      const aviso = p.locator('.kz-sala__oscilou')
      assert.ok(
        await aviso.evaluate((el) => {
          const palco = el.closest('.sz-live-stage').getBoundingClientRect()
          const caixa = el.getBoundingClientRect()
          return (
            caixa.top >= palco.top &&
            caixa.bottom <= palco.bottom &&
            caixa.left >= palco.left &&
            caixa.right <= palco.right
          )
        }),
        'aviso de reconexão cortado pelo vídeo',
      )
    }),
  ],
  [
    'sala',
    'terminou',
    'OficinaFim',
    depois(esperar('O encontro terminou. Que criação!'), conferirRetorno('fim')),
  ],
  [
    'sala',
    'gravacao',
    'OficinaGravacao',
    depois(esperar('As partes'), conferirRetorno('gravacao')),
  ],
  [
    'sala',
    'terminou',
    'OficinaVoltarProjeto',
    depois(esperar('O encontro terminou. Que criação!'), conferirRetorno('fim', true)),
  ],
  [
    'sala',
    'gravacao',
    'OficinaReverProjeto',
    depois(esperar('As partes'), conferirRetorno('gravacao', true)),
  ],
  ['sala', 'cancelada', 'OficinaCancelada', esperar('Este encontro foi cancelado')],
  ['sala', 'venceu', 'OficinaVenceu', esperar('O prazo deste encontro terminou')],
  ['projeto', 'criando', 'ProjetoCriando', esperar('Guardar')],
  ['projeto', 'copias', 'ProjetoCopias', (p) => p.getByText(/Cópias guardadas/).click()],
  ['projeto', 'pedido', 'ProjetoPedido', esperar('Helena quer ajudar no seu projeto')],
  ['projeto', 'ajuda', 'ProjetoAjuda', esperar('Parar ajuda')],
  ['projeto', 'outro', 'ProjetoOutroLugar', esperar('Continuar aqui')],
  ['projeto', 'prazo', 'ProjetoPrazo', esperar('Baixar uma cópia')],
  ['projeto', 'falhou', 'ProjetoFalhou', esperar('Tentar de novo')],
  ['projeto', 'caiu', 'ProjetoCaiu', esperar('Usar a versão da conta')],
  ['projeto', 'nao', 'ProjetoNao', esperar('Seu projeto não abriu agora')],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/oficinas-browser.tsx',
    emPartes: true,
    artifacts: 'oficinas',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async (navegador) => {
    await navegador.page.route('**/gravacao.mp4', (route) =>
      route.fulfill({
        path: fileURLToPath(new URL('../e2e-scenes/fixtures/video.webm', import.meta.url)),
        contentType: 'video/webm',
      }),
    )
    await percorrerTelas(
      navegador,
      FAIXAS.flatMap((faixa) => ROTEIRO.map((roteiro) => [faixa, ...roteiro])),
    )
  },
)
console.log('As oficinas conferidas no navegador.')
