import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'
import { comApoiosAmpliados } from './fixtures/medir-apoios.mjs'
import { conferirAtalho } from './fixtures/medir-atalho.mjs'

/**
 * O Início, o Aprender, a trilha, o curso e a aula das sete faixas no Chromium: cada tela aparece, as
 * imagens existem, nada passa da largura, os botões têm 44 px e há no máximo um botão amarelo.
 * `--fotos` guarda tudo em `.cache/fase1-familias/jornada/`; `--so=inicio,curso` roda só essas
 * telas, `--faixa=faisca` só essa faixa e `--larguras=390,900x640` só esses tamanhos de tela.
 */
const capas = JSON.parse(
  readFileSync(new URL('./design-system/capas.json', import.meta.url), 'utf8'),
)
const arteNoCelular = JSON.parse(
  readFileSync(new URL('./design-system/capas-celular.json', import.meta.url), 'utf8'),
)
const fotos = process.argv.includes('--fotos')
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const so = valor('so')?.split(',')
const nomes = valor('nome')?.split(',')
const soFaixa = valor('faixa')?.split(',')

/** [nome, largura, altura]: a altura, sem dizer, é a do celular ou a do computador. */
const TELAS = (valor('larguras') ?? '1440,768,390').split(',').map((nome) => {
  const [largura, altura = largura < 500 ? 844 : 900] = nome.split('x').map(Number)
  return [nome, largura, altura]
})
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]

const COM_DESAFIO = FAIXAS.slice(0, -1)
const JOVENS = FAIXAS.slice(4)
/**
 * [tela, cena, nome da foto, faixas (todas, sem dizer), o que mais]. `vista`: a trilha em lista ou em
 * caminho; `abrir`: o começo do nome do que se toca antes de conferir, e que abre uma janela;
 * `tocar`: os botões e as respostas a tocar em ordem; `ate`: só nas telas até esta largura.
 */
const RESPONDER = ['Começar', /some/, 'Próxima pergunta', /Som/, 'Próxima pergunta', /Nunca/]
const DA_AULA = ['aula', 'quiz', 'certificado', 'lista', 'retomada']
const ROTEIROS = [
  ['inicio', 'cheia', 'Inicio'],
  ['inicio', 'primeira', 'InicioPrimeira'],
  ['inicio', 'pronto', 'InicioPronto', ['explorador', 'construtor']],
  ['inicio', 'faltou', 'InicioFaltou'],
  ['inicio', 'sem-curso', 'InicioSemCurso'],
  ['inicio', 'ao-vivo', 'InicioAoVivo'],
  ['aprender', 'cheia', 'Aprender'],
  ['aprender', 'pedidos', 'AprenderPedidos'],
  ['aprender', 'sem', 'AprenderSem'],
  ['aprender', 'pronto', 'AprenderPronto'],
  ['para-fazer', 'cheia', 'ParaFazer'],
  ['para-fazer', 'vazio', 'ParaFazerVazio'],
  ['para-fazer', 'faltou', 'ParaFazerNao'],
  ['para-fazer', 'falhou', 'ParaFazerFalha'],
  ['trilha', 'cheia', 'Trilha', null, { vista: 'path' }],
  ['trilha', 'objetivo', 'TrilhaObjetivo', null, { vista: 'path' }],
  ['trilha', 'cheia', 'TrilhaLista', null, { vista: 'list' }],
  ['trilha', 'comeco', 'TrilhaComeco', null, { vista: 'path' }],
  ['trilha', 'bibliotecas', 'TrilhaBib', null, { vista: 'path' }],
  ['trilha', 'bibliotecas', 'TrilhaBibLista', null, { vista: 'list' }],
  ['trilha', 'fim', 'TrilhaFim', null, { vista: 'path' }],
  ['trilha', 'vazia', 'TrilhaVazia'],
  ['trilha', 'cheia', 'Etapa', null, { vista: 'path', abrir: 'Continuar: Guarda-estrelas' }],
  ['trilha', 'cheia', 'EtapaFeita', null, { vista: 'path', abrir: 'Rever: Cadê' }],
  ['trilha', 'bibliotecas', 'EtapaBiblioteca', null, { vista: 'path', abrir: 'Continuar: Formas' }],
  ['trilha', 'fechada', 'EtapaFechada', null, { vista: 'path', abrir: 'Ainda fechada' }],
  ['desafio', 'cheia', 'Desafio', COM_DESAFIO],
  ['desafio', 'cheia', 'EtapaDesafio', ['explorador'], { abrir: 'Tentar: O robô e a luz' }],
  ['curso', 'cheia', 'Curso'],
  ['curso', 'comeco', 'CursoComecar'],
  ['curso', 'modulos', 'CursoModulos'],
  ['curso', 'cheia', 'CursoCaminho', JOVENS, { vista: 'path' }],
  ['curso', 'fim', 'CursoTerminado'],
  ['curso', 'mural', 'CursoPublicar'],
  ['curso', 'espera', 'CursoMural'],
  ['curso', 'preparando', 'CursoPreparando'],
  ['curso-nao-abre', 'cheia', 'CursoNaoAbre'],
  ['aula-trancada', 'cheia', 'AulaTrancada'],
  ['aula', 'cheia', 'Aula'],
  ['aula', 'ajuda', 'AulaAjuda'],
  ['aula', 'ajuda-sem-voz', 'AulaAjudaSemVoz'],
  ['aula', 'video', 'AulaVideo'],
  ['aula', 'antes', 'AulaVideoAntes'],
  ['aula', 'faca', 'AulaFaca'],
  ['aula', 'breve', 'AulaBreve'],
  ['aula', 'material', 'AulaMaterial'],
  ['aula', 'ultima', 'AulaUltima'],
  ['aula', 'cheia', 'AulaGaveta', null, { tocar: ['Aulas'], ate: 1023 }],
  ['aula', 'certa', 'ProjetoIsso'],
  ['aula', 'falta', 'ProjetoFalta'],
  ['aula', 'fim', 'AulaFim'],
  ['aula', 'mural', 'AulaFimMural'],
  ['retomada', 'cheia', 'EsperaAula'],
  ['retomada', 'falhou', 'EsperaAulaNao'],
  ['lista', 'cheia', 'AulaLista'],
  ['lista', 'cheia', 'Avaliar', null, { tocar: ['Avalie este curso'] }],
  ['quiz', 'comeco', 'Quiz'],
  ['quiz', 'comeco', 'QuizPergunta', null, { tocar: RESPONDER.slice(0, 4) }],
  ['quiz', 'quase', 'QuizQuase', null, { tocar: [...RESPONDER, 'Responder'] }],
  ['quiz', 'passou', 'QuizFim', null, { tocar: [...RESPONDER, 'Responder'] }],
  ['quiz', 'pausa', 'QuizEspera'],
  ['certificado', 'pronto', 'AulaCertificado'],
  ['certificado', 'fechado', 'AulaCertificadoNao'],
]

/** A avaliação muda de percurso com a faixa. Abra cada passo no tamanho do aparelho. */
async function avaliarCurso(page, faixa, foto) {
  // Na Faísca a avaliação fica sobre a janela de aulas. Ao fechar, a lista deve continuar aberta.
  const janela = page.locator('dialog[open]:not(.kz-minhas-aulas)')
  const clicar = (name) => janela.getByRole('button', { name, exact: true }).click()
  const conferir = async (nome, titulo) => {
    await janela.getByText(titulo, { exact: true }).first().waitFor()
    await page.waitForTimeout(250)
    const cabe = await janela.evaluate((el) => {
      const caixa = el.getBoundingClientRect()
      return (
        caixa.left >= -1 &&
        caixa.right <= innerWidth + 1 &&
        caixa.top >= -1 &&
        caixa.bottom <= innerHeight + 1 &&
        el.scrollWidth <= el.clientWidth + 1
      )
    })
    assert.ok(cabe, `${nome}: a janela sai da tela`)
    if (nome === 'AvaliarLink') {
      const linhas = await janela.locator('h2').evaluate((titulo) => {
        const palavra = document.createRange()
        palavra.setStart(titulo.firstChild, 0)
        palavra.setEnd(titulo.firstChild, 'Compartilhar'.length)
        return palavra.getClientRects().length
      })
      assert.equal(linhas, 1, 'Compartilhar não deve quebrar no meio da palavra')
    }
    if (fotos) await foto(nome)
  }
  if (faixa === 'faisca') {
    await clicar('Gostei muito')
    await clicar('Pronto!')
  } else {
    const conferirEstrelas = async () => {
      const medidas = await janela.locator('.kz-nota-em-estrelas button').evaluateAll((botoes) =>
        botoes.map((botao) => {
          const { left, right, width } = botao.getBoundingClientRect()
          const caixa = botao.closest('dialog').getBoundingClientRect()
          return left >= caixa.left && right <= caixa.right && width >= 40
        }),
      )
      assert.equal(medidas.length, 5)
      assert.ok(medidas.every(Boolean), 'as cinco estrelas devem caber na janela de avaliação')
    }
    await conferirEstrelas()
    await comApoiosAmpliados(page, conferirEstrelas)
    await clicar(/^4 estrelas/)
    const explorador = faixa === 'explorador'
    if (explorador) {
      await clicar('Continuar')
      await clicar('Foi divertido')
    } else {
      await janela.getByRole('textbox').fill('Gostei de ver a minha ideia funcionando.')
    }
    await conferir('AvaliarPorque', 'Por que você deu essas estrelas?')
    if (explorador) await clicar('Enviar')
    else {
      await clicar('Guardar e continuar')
      const perguntas = janela.locator('.kz-perguntas-rapidas > li')
      await perguntas.first().waitFor()
      for (const [i, name] of ['Sim', 'Sim', 'Sim', 'Não sei'].entries())
        await perguntas.nth(i).getByRole('button', { name, exact: true }).click()
      await conferir('AvaliarPerguntas', 'Conte mais pra gente (se quiser)')
      assert.equal(await janela.locator('.kz-perguntas-rapidas > li').count(), 6)
      await clicar('Guardar e continuar')
    }
  }
  await conferir('AvaliarFoi', 'Valeu por ajudar a gente!')
  if (faixa === 'faisca' || faixa === 'explorador') {
    assert.equal(await janela.getByRole('button', { name: 'Compartilhar' }).count(), 0)
    if (faixa === 'faisca') {
      await clicar('Continuar')
      await janela.waitFor({ state: 'hidden' })
      await page.getByRole('dialog', { name: 'Minhas aulas' }).waitFor()
      assert.equal(await page.getByRole('button', { name: 'Avalie este curso' }).count(), 0)
    }
  } else {
    await clicar('Compartilhar')
    await conferir('AvaliarLink', 'Compartilhar este curso')
    await janela.getByRole('button', { name: 'Copiar' }).waitFor()
  }
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/jornada-browser.tsx',
    artifacts: 'jornada',
    sessionId: '11111111-1111-4111-8111-111111111111',
    emPartes: true,
    api: (req, url, send) => {
      // A barra do Kids consulta os recados mesmo nas páginas de aula e trilha.
      if (req.method === 'GET' && url.pathname === '/api/members/teacher-threads/unread-count')
        return send({ count: 0 })
      return send({ error: { code: 'NOT_USED' } }, 404)
    },
  },
  async ({ novaPagina, origin, artifacts }) => {
    const falhas = []
    const conferir = async (page, faixa, roteiros) => {
      for (const [tela, cena, nome, , { vista, abrir, tocar = [], ate } = {}] of roteiros) {
        for (const [medida, largura, altura] of TELAS) {
          if (ate && largura > ate) continue
          try {
            await page.setViewportSize({ width: largura, height: altura })
            await page.goto(
              `${origin}/?faixa=${faixa}&tela=${tela}&cena=${cena}${vista ? `&vista=${vista}` : ''}`,
            )
            // A aula não tem título de página: o nome dela está no alto, ao lado do X.
            await page
              .locator(
                tela === 'aula'
                  ? '.kz-aula-alto'
                  : DA_AULA.includes(tela)
                    ? '[data-tela] .kz-botao, [data-tela] .kz-recado'
                    : '[data-tela] h1',
              )
              .first()
              .waitFor()
            // A espera só aparece depois de 0,4 s.
            await page.waitForTimeout(tela === 'retomada' ? 900 : 250)
            if (nome === 'ProjetoIsso' || nome === 'ProjetoFalta') {
              await comApoiosAmpliados(page, async () => {
                const resposta = page.locator('.kz-aula-resposta')
                await resposta.waitFor()
                await page.waitForFunction(() => {
                  const aula = document.querySelector('.kids-aula')
                  const faixa = document.querySelector('.kz-aula-resposta')
                  return parseFloat(getComputedStyle(aula).paddingBottom) >= faixa.offsetHeight
                })
              })
            }
            if (tela === 'desafio' && faixa === 'arquiteto') {
              const conferirOutros = async () => {
                const textos = page.locator('.kz-outros-desafios .kz-apoio')
                assert.ok((await textos.count()) > 0)
                assert.ok(
                  await textos.evaluateAll((itens) =>
                    itens.every((el) => el.scrollWidth <= el.clientWidth + 1),
                  ),
                  'o selo da matéria espreme a descrição do desafio',
                )
              }
              await conferirOutros()
              await comApoiosAmpliados(page, conferirOutros)
            }
            if (tela === 'curso' && largura <= 368) {
              await comApoiosAmpliados(page, async () => {
                const cabe = await page
                  .locator('.kz-aula-agora .kz-apoio')
                  .evaluateAll((tempos) =>
                    tempos.every((tempo) => tempo.scrollWidth <= tempo.clientWidth + 1),
                  )
                assert.ok(cabe, 'a duração da aula não cabe entre o número e o selo')
              })
            }
            if (
              faixa === 'faisca' &&
              ['InicioPrimeira', 'Aprender', 'ParaFazer', 'ParaFazerNao'].includes(nome)
            ) {
              await comApoiosAmpliados(page, async () => {
                const cabe = await page.evaluate(
                  () =>
                    document.documentElement.scrollWidth <= innerWidth &&
                    Array.from(
                      document.querySelectorAll(
                        '.kz-destaque__sobre > p, [data-tela="para-fazer"] li > .kz-botao',
                      ),
                    ).every((item) => item.scrollWidth <= item.clientWidth + 1),
                )
                assert.ok(cabe, 'A mensagem do Zappy e as ações precisam caber com os apoios')
              })
            }
            if (nome === 'AulaUltima' && largura < 368) {
              const concluir = page.locator('.sz-lesson-nav .kz-botao--terminar').first()
              const conferirConclusao = async () => {
                assert.ok(
                  await concluir.evaluate((botao) => botao.scrollWidth <= botao.clientWidth + 1),
                  'O ícone e o texto de concluir a aula devem caber no botão',
                )
              }
              await conferirConclusao()
              await comApoiosAmpliados(page, conferirConclusao)
            }
            if (nome === 'ParaFazerVazio' && !JOVENS.includes(faixa)) {
              const arte = page.locator('.kz-para-fazer-vazio > img')
              await arte.evaluate((img) => img.decode())
              const { proporcao, natural, fim } = await arte.evaluate((img) => ({
                proporcao: img.width / img.height,
                natural: img.naturalWidth / img.naturalHeight,
                fim: img.closest('section').querySelector('a').getBoundingClientRect().bottom,
              }))
              assert.ok(
                Math.abs(proporcao - natural) < 0.04,
                'a arte de Para fazer ficou deformada',
              )
              if (largura >= 1280 && altura >= 900)
                assert.ok(fim < altura, 'a arte empurrou o caminho da trilha para fora da tela')
            }
            if (
              nome === 'Aprender' &&
              ['construtor', 'inventor', 'arquiteto', 'visionario'].includes(faixa)
            ) {
              const desafio = page.locator('section[aria-labelledby^="aprender-desafio-"]').first()
              const escala = await desafio.evaluate((cartao) => {
                const estilo = (seletor) => getComputedStyle(cartao.querySelector(seletor))
                const imagem = cartao.querySelector('.kz-figura').getBoundingClientRect()
                return {
                  titulo: Number.parseFloat(estilo('h2').fontSize),
                  secao: Number.parseFloat(
                    getComputedStyle(
                      document.querySelector(
                        'h2.kz-secao:not([id^="aprender-desafio-"]):not(.kz-destaque__titulo)',
                      ),
                    ).fontSize,
                  ),
                  conta: estilo('.kz-progresso__conta').fontWeight,
                  quadrado: imagem.width === imagem.height,
                  cortado: cartao.scrollWidth > cartao.clientWidth,
                }
              })
              assert.ok(Math.abs(escala.titulo - escala.secao * 0.92) < 0.02)
              assert.equal(escala.conta, '900')
              assert.ok(escala.quadrado && !escala.cortado)
            }
            if (nome === 'Curso' && ['explorador', 'construtor', 'inventor'].includes(faixa)) {
              const premios = page.locator('[aria-labelledby="curso-premios"]')
              const [vertical, horizontal] = await premios.evaluate((el) => {
                const css = getComputedStyle(el)
                return [Number.parseFloat(css.paddingTop), Number.parseFloat(css.paddingLeft)]
              })
              assert.ok(vertical > 0 && Math.abs(vertical - horizontal * 0.75) < 0.01)
            }
            if (nome === 'Aprender' || nome === 'Curso') {
              const capa = page.locator(
                '.kz-destaque:is([data-lugar="aprender"], [data-lugar="curso"])',
              )
              const titulo = capa.locator('.kz-destaque__titulo')
              if (faixa !== 'faisca' && (await titulo.count())) {
                const escala = await titulo.evaluate((el) => {
                  const estilo = getComputedStyle(el)
                  const secao = parseFloat(estilo.getPropertyValue('--fx-secao'))
                  return parseFloat(estilo.fontSize) / (secao * 16)
                })
                assert.ok(
                  Math.abs(escala - (JOVENS.includes(faixa) ? 1.15 : 1.2)) < 0.001,
                  'escala do título da capa',
                )
              }
              for (const barra of await capa.locator('.kz-progresso').all()) {
                assert.equal(await barra.evaluate((el) => getComputedStyle(el).maxWidth), '420px')
              }
              for (const barra of await page
                .locator('[aria-labelledby^="aprender-desafio-"] .kz-progresso')
                .all()) {
                assert.equal(await barra.evaluate((el) => getComputedStyle(el).maxWidth), '380px')
              }
            }
            if (nome === 'ParaFazerFalha') {
              const erro = page.locator('.kz-para-fazer-vazio[role="alert"]')
              await erro.waitFor()
            }
            if (
              faixa === 'faisca' &&
              largura >= 1024 &&
              (nome === 'ParaFazerVazio' || nome === 'ParaFazerFalha')
            ) {
              const caixa = await page.locator('.kz-para-fazer-vazio').boundingBox()
              // ParaFazerVazio reserva 40 px acima, 64 de título, 30 de intervalo e 64 abaixo.
              // A falha sem pedidos usa o mesmo cartão. Em telas baixas, o conteúdo pode crescer.
              assert.equal(caixa.y, 134, 'início do cartão de Para fazer')
              assert.ok(
                caixa.y + caixa.height >= altura - 64,
                'a área do cartão deve ser preenchida',
              )
              if (largura === 1440 && altura === 900) {
                assert.deepEqual(caixa, { x: 328, y: 134, width: 1060, height: 702 })
              }
            }
            if (nome === 'ParaFazerNao' && largura >= 1024 && altura >= 480) {
              const alerta = page.locator('.kz-recado[role="alert"]').first()
              const tentar = alerta.getByRole('button', { name: 'Tentar de novo' })
              const alturaDoBotao =
                { faisca: 84, explorador: 70, construtor: 62, inventor: 58 }[faixa] ?? 52
              assert.equal(
                (await tentar.boundingBox())?.height,
                alturaDoBotao,
                'porte da ação no recado',
              )
              if (!JOVENS.includes(faixa)) {
                const ouvir = await alerta.locator('.kz-ouvir').first().boundingBox()
                assert.ok(ouvir, 'faltou o Ouvir do recado')
                assert.equal(
                  ouvir.width > ouvir.height,
                  faixa === 'faisca',
                  'palavra Ouvir na Faísca',
                )
              }
            }
            if (nome === 'Inicio' && ['explorador', 'faisca'].includes(faixa)) {
              const foto = page.locator('.kz-novidade-inicio .kz-foto')
              if (await foto.count()) {
                const caixa = await foto.boundingBox()
                if (faixa === 'explorador') {
                  assert.equal(caixa.height, largura < 640 ? 160 : 112)
                  if (largura >= 640) assert.equal(caixa.width, 210)
                } else if (largura >= 1024) {
                  assert.deepEqual([caixa.width, caixa.height], [240, 124])
                }
              }
            }
            if (nome === 'Inicio' && !['faisca', 'explorador'].includes(faixa)) {
              const titulos = page.locator(
                '[aria-labelledby="inicio-lancamentos"] .kz-cartaz__texto > .kz-nome:visible',
              )
              const medidas = await titulos.evaluateAll((lista) =>
                lista.map((titulo) => {
                  const coluna = titulo.parentElement
                  const cartao = titulo.closest('.kz-cartaz')
                  return {
                    largura: titulo.getBoundingClientRect().width,
                    disponivel: coluna.getBoundingClientRect().width,
                    intervalo: parseFloat(getComputedStyle(coluna).rowGap),
                    corpo: parseFloat(getComputedStyle(coluna).fontSize),
                    vao: getComputedStyle(cartao).rowGap,
                    borda: getComputedStyle(cartao).paddingTop,
                  }
                }),
              )
              assert.ok(medidas.length > 0)
              for (const item of medidas) {
                assert.equal(item.largura, item.disponivel)
                assert.equal(item.intervalo, item.corpo / 2)
                assert.equal(item.vao, item.borda)
              }
            }
            if (nome === 'Inicio' && faixa === 'explorador' && largura === 1440) {
              const capa = page.locator('.kz-destaque[data-lugar="inicio"]')
              const selo = await capa.locator('.kz-destaque__placas .kz-selo').first().boundingBox()
              const bola = await capa.locator('.kz-partes__bola').first().boundingBox()
              assert.equal(Math.round(selo.height), 33)
              assert.equal(bola.width, 44)
              assert.equal(bola.height, 44)
            }
            if (nome === 'Inicio' && faixa === 'explorador' && largura === 390) {
              const ver = page.getByRole('link', { name: /^Ver o curso / }).first()
              const caixa = await ver.boundingBox()
              await conferirAtalho(ver, 'Ver o curso', '20px', 26, 26 * 0.42, 58 * 0.4)
              assert.equal(caixa.height, 58)
            }
            if (nome === 'TrilhaObjetivo') {
              const resumo = page.locator('.kz-trilha-objetivo summary')
              const texto = page.locator('.kz-trilha-objetivo p')
              await resumo.waitFor()
              assert.equal(await texto.isVisible(), false)
              const abas = page.getByRole('tablist', { name: 'Visualização da trilha' })
              const antes = await abas.boundingBox()
              await resumo.focus()
              await page.keyboard.press('Enter')
              await texto.waitFor()
              assert.match(await texto.innerText(), /dificuldade progressiva/)
              assert.ok((await abas.boundingBox()).y > antes.y)
              await page.keyboard.press('Space')
              await texto.waitFor({ state: 'hidden' })
              assert.equal((await abas.boundingBox()).y, antes.y)
              if (faixa === 'faisca' || faixa === 'explorador') {
                const ouvir = page.locator('.kz-trilha-alto__nome .kz-ouvir__palavra')
                assert.ok((await ouvir.boundingBox()).width > 1)
              }
            }
            if (
              ['Inicio', 'Aprender', 'Curso'].includes(nome) &&
              ['explorador', 'construtor', 'inventor'].includes(faixa) &&
              largura >= 640 &&
              largura < 1024
            ) {
              const figura = page.locator('.kz-destaque[data-lugar] .kz-destaque__figura')
              if (nome !== 'Curso' || (await figura.count())) {
                const escala = await figura.first().evaluate((el) => {
                  const regua = document.createElement('span')
                  regua.style.cssText = 'position:absolute;width:var(--fx-zappy)'
                  el.append(regua)
                  const tamanho = regua.getBoundingClientRect().width
                  regua.remove()
                  return el.getBoundingClientRect().width / tamanho
                })
                assert.ok(Math.abs(escala - (nome === 'Inicio' ? 0.9 : 0.62)) < 0.001)
              }
            }
            if (nome === 'Aprender' && ['explorador', 'construtor', 'inventor'].includes(faixa)) {
              const etapas = page.locator('.kz-etapas-da-capa .kz-bolinhas')
              const medidas = await etapas.evaluate((fila) => {
                const regua = document.createElement('span')
                regua.style.cssText = 'position:absolute;width:var(--fx-ladrilho)'
                fila.append(regua)
                const lado = regua.getBoundingClientRect().width
                regua.remove()
                const atual = fila.querySelector('[data-estado="agora"]')
                return {
                  lado,
                  atual: atual.getBoundingClientRect().width,
                  outra: fila.querySelector('i:not([data-estado="agora"])').getBoundingClientRect()
                    .width,
                  vao: getComputedStyle(fila).columnGap,
                  cabe: fila.scrollWidth <= fila.clientWidth,
                }
              })
              const base = medidas.lado * (largura < 1024 ? 0.74 : 1)
              assert.ok(Math.abs(medidas.atual - base * 1.08) < 0.05)
              assert.ok(Math.abs(medidas.outra - base * 0.84) < 0.05)
              assert.equal(medidas.vao, largura < 1024 ? '3px' : '24px')
              assert.ok(medidas.cabe)
            }
            if (nome === 'Aprender') {
              const outras = page.locator('[aria-labelledby="aprender-outras"]')
              const capa = outras.locator('.kz-outras-capa').first()
              const medidas = await capa.evaluate((foto) => {
                const estilo = getComputedStyle(foto)
                const titulo = foto.nextElementSibling
                const pontos = titulo.querySelector('.kz-bolinhas')
                return {
                  selo:
                    Number.parseFloat(estilo.getPropertyValue('--fx-selo')) *
                    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
                  largura: foto.getBoundingClientRect().width,
                  topo: titulo.getBoundingClientRect().top - foto.getBoundingClientRect().top,
                  ponto:
                    pontos &&
                    Number.parseFloat(getComputedStyle(pontos).getPropertyValue('--kz-lado')),
                }
              })
              const faisca = faixa === 'faisca'
              const escala = JOVENS.includes(faixa) ? 0.95 : 0.9
              const esperado = faisca && largura >= 1024 ? 104 : medidas.selo * escala
              assert.ok(Math.abs(medidas.largura - esperado) < 0.02, JSON.stringify(medidas))
              if (!faisca) assert.equal(medidas.topo, 0)
              if (!JOVENS.includes(faixa)) assert.equal(medidas.ponto, faisca ? 1.125 : 0.9375)
            }
            if (nome === 'Aprender' && JOVENS.includes(faixa)) {
              const passos = page.locator('.kz-passos-aprender > li')
              assert.equal(await passos.count(), 3)
              assert.equal(
                await passos.first().evaluate((el) => getComputedStyle(el, '::after').content),
                'none',
              )
            }
            if (nome === 'Trilha') {
              const icones = page.locator('.kz-trilha-troca .kz-abas button > svg')
              const medidas = await icones.evaluateAll((itens) =>
                itens.map((icone) => {
                  const { width, height } = icone.getBoundingClientRect()
                  return [width, height, Number.parseFloat(getComputedStyle(icone).fontSize)]
                }),
              )
              assert.equal(medidas.length, 2)
              for (const [w, h, fonte] of medidas) {
                assert.equal(w, h)
                assert.ok(Math.abs(w - 1.2 * fonte) < 0.02)
              }
            }
            if (nome === 'Trilha' && faixa === 'faisca' && largura === 390) {
              const apoios = await page.locator('.kz-cabecalho .kz-ouvir--apoios').boundingBox()
              assert.equal(Math.round(apoios.width), 142)
              assert.equal(apoios.y, 94)
              const abas = page.getByRole('tablist', { name: 'Visualização da trilha' })
              const caminho = abas.getByRole('tab', { name: 'Caminho' })
              assert.equal(Math.round((await caminho.boundingBox()).width), 160)
            }
            if (nome === 'Aprender' && ['arquiteto', 'visionario', 'realizador'].includes(faixa)) {
              const progresso = page.locator('.kz-destaque .kz-progresso')
              const conta = await progresso.evaluate((barra) => {
                const texto = barra.querySelector('.kz-progresso__conta')
                return {
                  largura: barra.getBoundingClientRect().width,
                  fonte: getComputedStyle(texto).fontSize,
                  corpo: getComputedStyle(barra).fontSize,
                }
              })
              assert.ok(conta.largura <= 420)
              assert.equal(conta.fonte, conta.corpo)
              const ajuda = page.getByRole('link', { name: 'Ver exemplos e pedir ajuda' })
              await ajuda.waitFor()
              const caixa = await ajuda.boundingBox()
              await conferirAtalho(ajuda, 'Ver exemplos e pedir ajuda', '16px', 20, 6, 0)
              assert.equal(caixa.height, 44)
            }
            if (nome === 'Inicio' && (faixa === 'construtor' || faixa === 'inventor')) {
              const ouvir = await page
                .locator('.kz-cabecalho__titulo > .kz-ouvir')
                .first()
                .boundingBox()
              assert.ok(
                ouvir && ouvir.width === ouvir.height,
                'Ouvir só com ícone deve ser redondo',
              )
            }
            if (nome === 'AulaLista' && faixa === 'faisca') {
              const lista = page.getByRole('dialog', { name: 'Minhas aulas' })
              const avaliar = lista.getByRole('button', { name: 'Avalie este curso' })
              const janela = await lista.boundingBox()
              assert.equal(janela.width, Math.min(880, largura - 28))
              assert.equal((await avaliar.boundingBox()).height, 56)
              if (largura >= 640) {
                const titulo = lista.getByRole('heading', { name: 'Minhas aulas' })
                assert.equal(await titulo.evaluate((e) => getComputedStyle(e).fontSize), '42px')
                const foto = await lista.locator('.kz-foto').first().boundingBox()
                assert.ok(Math.abs(foto.width / foto.height - 1.5) < 0.01)
                if (largura >= 768) assert.equal(foto.width, 150)
              }
            }
            if (nome === 'AulaVideo') {
              const pequena = faixa === 'faisca'
              const altoDaAula = page.locator('.kz-aula-alto')
              const peDaAula = page.locator('.sz-lesson-nav-inner')
              const [cabecalho, rodape, capa, icone] = await Promise.all([
                altoDaAula.boundingBox(),
                peDaAula.boundingBox(),
                page.locator('.kz-aula-reproduzir').boundingBox(),
                page.locator('.kz-aula-reproduzir__icone').boundingBox(),
              ])
              if (altura < 480) {
                await comApoiosAmpliados(page, async () => {
                  const tocar = page.locator('.kz-aula-reproduzir__icone')
                  const barra = page.locator('.sz-lesson-nav-immersive')
                  const botao = await tocar.boundingBox()
                  const pe = await barra.boundingBox()
                  assert.ok(botao.y + botao.height <= pe.y, 'A barra encobre o vídeo')
                  await barra.scrollIntoViewIfNeeded()
                  await peDaAula.locator('.sz-lesson-nav-help').click({ trial: true })
                })
              }
              if (largura === 1440 || largura === 834 || largura === 390) {
                const margem = largura === 1440 ? 60 : largura === 834 ? 28 : 16
                const especial = pequena && largura === 1440
                assert.equal(cabecalho.x, especial ? 170 : margem, 'margem do alto da aula')
                assert.equal(rodape.x, especial ? 80 : margem, 'margem do pé da aula')
                assert.equal(rodape.width, largura - 2 * rodape.x)
                if (altura >= 640) {
                  const lado =
                    { faisca: 104, explorador: 84, construtor: 74, inventor: 70 }[faixa] ?? 62
                  assert.equal(Math.round(icone.width), lado, 'tamanho do play da faixa')
                  assert.equal(icone.width, icone.height)
                  if (pequena || faixa === 'explorador') {
                    // O Vimeo recebe o clique só no círculo. No player nativo a capa toda é clicável.
                    const medidas = await page
                      .locator('.kz-aula-reproduzir__icone')
                      .evaluate((el) => {
                        const botao = document.createElement('button')
                        botao.className = 'kz-aula-iniciar-video'
                        const svg = el.cloneNode(true)
                        svg.removeAttribute('class')
                        botao.append(svg)
                        el.parentElement.parentElement.append(botao)
                        const nativo = getComputedStyle(el)
                        const lado = el.getBoundingClientRect().width
                        const desenho = svg.getBoundingClientRect()
                        const resultado = {
                          largura: desenho.width,
                          altura: desenho.height,
                          traco: getComputedStyle(svg).strokeWidth,
                          larguraNativa: lado - 2 * parseFloat(nativo.paddingLeft),
                          alturaNativa: lado - 2 * parseFloat(nativo.paddingTop),
                        }
                        botao.remove()
                        return resultado
                      })
                    assert.ok(Math.abs(medidas.largura - medidas.larguraNativa) < 0.05)
                    assert.ok(Math.abs(medidas.altura - medidas.alturaNativa) < 0.05)
                    assert.equal(medidas.traco, '2.6px')
                  }
                  const centro = capa.y + capa.height * (pequena ? 0.5 : 0.44)
                  assert.ok(Math.abs(icone.y + icone.height / 2 - centro) < 1, 'play sobre a capa')
                }
              }
              if (largura === 390 && JOVENS.includes(faixa)) {
                const lista = await altoDaAula.getByRole('button', { name: 'Aulas' }).boundingBox()
                const ajuda = await altoDaAula
                  .getByRole('link', { name: 'Como fazer' })
                  .boundingBox()
                assert.ok(lista.x + lista.width < ajuda.x, 'Aulas vem antes de Como fazer')
              }
              if (pequena && largura === 1440) {
                assert.equal(cabecalho.width, 1100)
                assert.equal(
                  (await altoDaAula.locator('.kz-progresso__trilho').boundingBox()).height,
                  24,
                )
              }
              for (const lado of ['left', 'right']) {
                const alca = page.locator(`.kids-shell-row > [data-side="${lado}"]`)
                const caixa = (await alca.count()) ? await alca.boundingBox() : null
                if (largura < (lado === 'left' ? 768 : 1024)) {
                  assert.equal(caixa, null, 'alça por cima da aula no celular ou tablet')
                  continue
                }
                assert.ok(caixa, 'faltou a alça da aula')
                assert.equal(caixa.y, 118)
                assert.equal(caixa.height, pequena ? 60 : 56)
                assert.equal(caixa.width, pequena ? 34 : lado === 'left' ? 30 : 32)
                assert.ok(
                  await alca.evaluate((el) => {
                    const x = el.dataset.side === 'left' ? 43 : innerWidth - 44
                    const y = el.getBoundingClientRect().top + 20
                    return el.contains(document.elementFromPoint(x, y))
                  }),
                  'a área de toque deve alcançar 44px',
                )
              }
            }
            if (nome === 'AulaAjuda' || nome === 'AulaAjudaSemVoz') {
              const comVoz = nome === 'AulaAjuda'
              await page.locator('.sz-lesson-nav-help').first().click()
              const janela = page.locator('.kz-ajuda--aula')
              await janela.waitFor()
              const voz = janela.locator('[data-sz-voice-input]')
              if (comVoz) await voz.waitFor()
              else assert.equal(await voz.count(), 0)
              if (faixa === 'faisca' && largura < 368) {
                const conferirFiguras = async () => {
                  await page.evaluate(() => document.fonts.ready)
                  const figuras = janela.locator('.kz-ajuda__figuras .kz-escolha')
                  assert.equal(await figuras.count(), 3)
                  for (const figura of await figuras.all()) {
                    assert.ok(
                      await figura.evaluate((cartao) => {
                        const largura =
                          cartao.clientWidth -
                          2 * parseFloat(getComputedStyle(cartao).paddingInlineStart)
                        return Array.from(cartao.children).every(
                          (filho) => filho.getBoundingClientRect().width <= largura + 1,
                        )
                      }),
                      'A figura e o texto devem caber entre as margens do cartão de ajuda',
                    )
                  }
                }
                await conferirFiguras()
                await comApoiosAmpliados(page, conferirFiguras)
              }
              if (faixa === 'faisca' || faixa === 'explorador') {
                await janela.locator('.kz-escolha').nth(1).click()
              } else {
                await janela.locator('textarea').fill('Quero entender esta parte.')
                await janela.locator('textarea').blur()
              }
              await page.evaluate(() => document.fonts.ready)
              await page.waitForTimeout(400)
              if (largura === 1440 && altura === 900) {
                const topo = {
                  faisca: 158,
                  explorador: 155,
                  construtor: 252,
                  inventor: 268,
                  arquiteto: 282,
                  visionario: 286,
                  realizador: 289,
                }
                const fechar = await janela.locator('.kz-janela__fechar').boundingBox()
                assert.equal(
                  Math.round(fechar.y),
                  topo[faixa],
                  'posição de Fechar com ou sem ditado',
                )
              }
              if (comVoz && largura < 640 && faixa !== 'faisca') {
                const campo = janela.locator('textarea')
                const medidas = await campo.evaluate((el) => ({
                  altura: el.clientHeight,
                  texto: el.scrollHeight,
                }))
                assert.equal(
                  medidas.altura,
                  medidas.texto,
                  'a dica ou resposta curta cabe no campo',
                )
                const falar = janela.locator('[data-sz-voice-input] button').first()
                await falar.click({ trial: true })
                const original = await campo.inputValue()
                await campo.fill('Quero entender a segunda parte da aula. '.repeat(25))
                const longo = await campo.evaluate((el) => ({
                  altura: el.clientHeight,
                  texto: el.scrollHeight,
                  excesso: el.scrollWidth - el.clientWidth,
                }))
                assert.ok(longo.texto > longo.altura, 'a resposta longa rola dentro do campo')
                assert.equal(longo.excesso, 0)
                await falar.click({ trial: true })
                await campo.fill(original)
                await campo.blur()
                await janela.evaluate((el) => el.scrollTo(0, 0))
              }
              if (largura === 1440 && altura === 900) {
                const acoes = janela.locator('.kz-acoes > button')
                if (faixa === 'faisca') {
                  assert.deepEqual(
                    await janela
                      .locator('.kz-escolha')
                      .evaluateAll((itens) =>
                        itens.map((i) => Math.round(i.getBoundingClientRect().height)),
                      ),
                    [182, 182, 182],
                  )
                }
                if (faixa === 'faisca' || faixa === 'explorador') {
                  // A métrica do texto muda até 2 px entre sistemas. Conferir o espaço
                  // e o alinhamento da dupla diretamente, antes de arredondar as caixas.
                  assert.equal(await acoes.count(), 2)
                  const [a, b, linha] = await Promise.all([
                    acoes.first().boundingBox(),
                    acoes.last().boundingBox(),
                    janela.locator('.kz-acoes').boundingBox(),
                  ])
                  const pequena = faixa === 'faisca'
                  const vao = b.x - (a.x + a.width)
                  assert.ok(Math.abs(vao - (pequena ? 18 : 15.6)) < 0.1, 'espaço entre ações')
                  assert.ok(Math.abs(a.x - (pequena ? 381 : 487)) <= 2, 'início das ações')
                  const fim = b.x + b.width
                  if (pequena) {
                    assert.ok(Math.abs(b.x - 778) <= 1, 'posição da segunda ação')
                    assert.ok(Math.abs(a.x + fim - largura) < 1, 'ações centralizadas')
                  } else {
                    assert.ok(Math.abs(fim - linha.x - linha.width) < 1, 'ações à direita')
                  }
                }
                if (faixa === 'construtor')
                  assert.equal(Math.round((await janela.locator('.kz-ouvir').boundingBox()).y), 288)
              }
            }
            if (cena === 'antes') {
              if (['explorador', 'faisca'].includes(faixa) && largura === 1440 && altura === 900) {
                const caixa = await page.locator('.kz-aula-reproduzir').boundingBox()
                const esperada = faixa === 'faisca' ? 540 : 544.08
                assert.ok(
                  Math.abs(caixa.width - esperada) < 0.05,
                  'largura do vídeo ao lado da atividade',
                )
              }
              if (faixa === 'faisca' && largura === 390) {
                const caminho = page.locator('.kz-falta[data-caminho]')
                const voz = await caminho.locator('.kz-ouvir').boundingBox()
                const trilho = await caminho.locator('.kz-falta__trilho').first().boundingBox()
                assert.ok(
                  Math.abs(voz.y + voz.height / 2 - trilho.y - trilho.height / 2) < 0.05,
                  'Ouvir centralizado na barra de progresso',
                )
              }
              if (faixa === 'faisca' && largura === 1440 && altura === 900) {
                await page.evaluate(() => document.fonts.ready)
                const [ajuda, avancar] = await Promise.all([
                  page.locator('.sz-lesson-nav-help').boundingBox(),
                  page.locator('.sz-lesson-nav-next').boundingBox(),
                ])
                // A largura do texto do avanço varia até 3 px com as métricas da
                // fonte. A margem direita e o vão entre os botões permanecem fixos.
                assert.equal(Math.round(ajuda.width), 190)
                assert.ok(Math.abs(Math.round(avancar.width) - 247) <= 3, 'largura do avanço')
                assert.equal(Math.round(avancar.x - ajuda.x - ajuda.width), 9)
                assert.equal(Math.round(avancar.x + avancar.width), largura - 80)
                assert.equal(ajuda.y, avancar.y)

                const play = await page.locator('.kz-aula-reproduzir__icone').boundingBox()
                assert.equal(Math.round(play.y), 286, 'posição da capa no cartão da Faísca')
              }
              const trilho = page.locator('.kz-falta__trilho[role="progressbar"]')
              await trilho.waitFor()
              // A ação com palavra usa o fundo do quadrado, mas precisa caber no próprio botão.
              const cortados = await page
                .locator('.sz-scene-workspace-actions .kz-painel-botao')
                .evaluateAll((botoes) =>
                  botoes
                    .filter(
                      (b) =>
                        b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1,
                    )
                    .map((b) => b.textContent),
                )
              assert.deepEqual(cortados, [], 'texto maior que o botão da experiência')
              if (faixa === 'faisca' || faixa === 'explorador') {
                const ouvir = page.getByRole('button', { name: 'Ouvir o que falta', exact: true })
                const [barra, botao] = await Promise.all([
                  trilho.boundingBox(),
                  ouvir.boundingBox(),
                ])
                assert.ok(barra && botao, 'Faltou o progresso ou o Ouvir no pé da aula')
                const meio = (caixa) => caixa.y + caixa.height / 2
                assert.ok(Math.abs(meio(barra) - meio(botao)) < 1, 'Ouvir desalinhado do progresso')
              }
              const ver = page
                .locator('.sz-lesson-video-gate')
                .getByRole('button', { name: 'Ver o vídeo', exact: true })
              await ver.waitFor()
              if (largura >= 1280 && altura >= 850) {
                const caixa = await ver.boundingBox()
                assert.ok(
                  caixa && caixa.y >= 0 && caixa.y + caixa.height <= altura,
                  'Ver o vídeo ficou fora da tela',
                )
              } else {
                await ver.evaluate((botao) =>
                  botao.scrollIntoView({ block: 'center', behavior: 'instant' }),
                )
              }
              await ver.click({ trial: true })
              await page
                .locator('.sz-lesson-video-gate-host [inert]')
                .first()
                .waitFor({ state: 'attached' })
            }
            if (cena === 'faca')
              assert.equal(await page.locator('.sz-lesson-video-gate-card').count(), 0)
            if (cena === 'breve') {
              await page
                .getByText('Esta aula ainda está sendo preparada', { exact: true })
                .first()
                .waitFor()
              await page.locator('.kz-falta__espera .lucide-clock').waitFor({ state: 'attached' })
              if (largura === 1440 && altura === 900) {
                const imagem = page.locator('.kz-aula-em-breve > img')
                await imagem.evaluate((img) => img.decode())
                await page.evaluate(() => document.fonts.ready)
                const recado = await page.locator('.kz-aula-em-breve').boundingBox()
                assert.equal(recado.width, faixa === 'faisca' ? 1040 : 920)
                assert.equal((await imagem.boundingBox()).height, faixa === 'faisca' ? 280 : 260)
              }
            }
            if (cena === 'material') {
              const pdf = page.locator('[data-material="file"] .sz-lesson-material-action').first()
              await pdf.getByText('Consultar a apostila ilustrada', { exact: true }).waitFor()
              await pdf.getByText('PDF · 4,9 MB', { exact: true }).waitFor()
              await pdf.getByText('Baixar', { exact: true }).waitFor()
              const nomeInteiro = await pdf
                .locator('.sz-lesson-material-label')
                .evaluate(
                  (el) =>
                    el.scrollWidth <= el.clientWidth && getComputedStyle(el).overflow === 'visible',
                )
              assert.ok(nomeInteiro, 'O título da apostila deve caber mesmo no celular')
              assert.equal(await pdf.locator('.kz-material-capa').count(), 0)
            }
            if (abrir) {
              await page.locator(`[data-tela] [aria-label^="${abrir}"]`).first().click()
              await page.locator('[role="dialog"], dialog[open]').first().waitFor()
              await page.waitForTimeout(250)
            }
            for (const nome of tocar)
              await page
                .getByRole(typeof nome === 'string' ? 'button' : 'radio', { name: nome })
                .first()
                .click()
            if (tocar.length) await page.waitForTimeout(400)
            // A faixa do caminho passa pelo meio de cada selo e de cada baú.
            const fora = await page.evaluate(() =>
              [...document.querySelectorAll('.kz-caminho')].flatMap((caminho) => {
                const curva = caminho.querySelector('.kz-caminho__faixa > path')
                const alto = caminho.getBoundingClientRect()
                return [...caminho.querySelectorAll('.kz-parada-da-trilha')]
                  .filter((parada) => {
                    const r = parada.getBoundingClientRect()
                    const ponto = new DOMPoint(
                      r.left + r.width / 2 - alto.left,
                      r.top + r.height / 2 - alto.top,
                    )
                    return !curva?.isPointInStroke(ponto)
                  })
                  .map((parada) => parada.textContent)
              }),
            )
            assert.deepEqual(fora, [], 'parada fora do caminho')
            if (
              cena === 'cheia' &&
              capas[faixa][tela] &&
              (largura >= 1024 || arteNoCelular[faixa][tela])
            ) {
              const [alturaMinima, texto, arte] = capas[faixa][tela]
              const capa = page.locator(`.kz-destaque[data-lugar="${tela}"][data-com-arte]`)
              assert.equal(await capa.count(), 1, 'capa da página')
              const medidas = await capa.evaluate((el) => {
                const css = getComputedStyle(el)
                const [a, b] = css.gridTemplateColumns.split(' ').map(Number.parseFloat)
                const coluna = el.querySelector('.kz-destaque__arte')
                const imagem = coluna.querySelector('img')
                const caixa = coluna.getBoundingClientRect()
                const foto = imagem?.getBoundingClientRect()
                return {
                  altura: Number.parseFloat(css.minHeight),
                  texto: a,
                  largura: a + b,
                  arte: caixa.height,
                  recuo: foto
                    ? Math.max(
                        Math.abs(caixa.width - foto.width),
                        Math.abs(caixa.height - foto.height),
                      )
                    : 0,
                }
              })
              if (largura < 640) {
                assert.equal(
                  medidas.arte,
                  arteNoCelular[faixa][tela],
                  'altura da ilustração no celular',
                )
              } else {
                const compacto = largura < 1024 && faixa === 'faisca'
                const fracao = compacto ? 0.56 : texto / (texto + arte)
                assert.equal(medidas.altura, compacto ? 320 : alturaMinima, 'altura mínima da capa')
                assert.ok(Math.abs(medidas.texto - medidas.largura * fracao) < 1, 'colunas da capa')
                if (largura < 1024) assert.ok(medidas.recuo < 1, 'a imagem ocupa a coluna inteira')
              }
            }
            // O fim do jogo tem fundo escuro e largura limitada. Suas regras não
            // podem atingir o fim da aula e deixar o título branco ou a aula à vista.
            if (tela === 'aula' && (cena === 'fim' || cena === 'mural')) {
              const fim = await page.locator('.kz-cheia').evaluate((el) => {
                const box = el.getBoundingClientRect()
                return {
                  cobre: box.left === 0 && box.right === innerWidth && box.height === innerHeight,
                  legivel: getComputedStyle(el.querySelector('h2')).color !== 'rgb(255, 255, 255)',
                  pe: el.querySelector('footer').getBoundingClientRect().bottom <= innerHeight + 1,
                }
              })
              assert.deepEqual(fim, { cobre: true, legivel: true, pe: true })
            }
            const visto = await page.evaluate(() => {
              const janelas = [...document.querySelectorAll('[role="dialog"], dialog[open]')]
              const caixa = janelas.at(-1) ?? document.querySelector('[data-tela]')
              const visivel = (el) => {
                const r = el.getBoundingClientRect()
                return r.width > 0 && r.height > 0 && !el.closest('.sr-only, [aria-hidden="true"]')
              }
              const nomeDe = (el) =>
                `${el.tagName} ${(el.getAttribute('aria-label') ?? el.textContent).slice(0, 40)}`
              const passa = [...caixa.querySelectorAll('*')].filter(visivel).find((el) => {
                if (el.closest('svg')) return false
                const { left, right } = el.getBoundingClientRect()
                return left < -1 || right > innerWidth + 1
              })
              return {
                sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                passa: passa ? nomeDe(passa) : null,
                quebradas: [...document.images]
                  .filter((i) => i.complete && i.naturalWidth === 0)
                  .map((i) => i.src),
                pequenos: [...caixa.querySelectorAll('button, a, summary')]
                  .filter(visivel)
                  // O nome do cartaz é o alvo do cartão inteiro (o `::after` cobre o cartão).
                  .filter((el) => !el.closest('h2, h3'))
                  .filter((el) => el.getBoundingClientRect().height < 43.5)
                  .map(nomeDe),
                // Um botão que um cartão de cantos cortados esconde pela metade.
                cortados: [...caixa.querySelectorAll('button, a, summary')]
                  .filter(visivel)
                  .filter((el) => {
                    const r = el.getBoundingClientRect()
                    for (let pai = el.parentElement; pai; pai = pai.parentElement) {
                      if (!['hidden', 'clip'].includes(getComputedStyle(pai).overflowX)) continue
                      const p = pai.getBoundingClientRect()
                      if (r.left < p.left - 1 || r.right > p.right + 1) return true
                    }
                    return false
                  })
                  .map(nomeDe),
                amarelos: [...caixa.querySelectorAll('.kz-botao--seguir')].filter(visivel).length,
                // O título da página continua embaixo da janela aberta.
                titulos: [...document.querySelectorAll('h1')].filter(visivel).length,
              }
            })
            assert.ok(visto.sobra <= 0, `passa ${visto.sobra}px da largura`)
            assert.equal(visto.passa, null, 'um elemento passa da largura')
            assert.deepEqual(visto.quebradas, [], 'imagem quebrada')
            assert.deepEqual(visto.pequenos, [], 'botão com menos de 44 px')
            assert.deepEqual(visto.cortados, [], 'botão cortado pelo cartão')
            assert.ok(visto.amarelos <= 1, `${visto.amarelos} botões amarelos`)
            assert.equal(
              visto.titulos,
              DA_AULA.includes(tela) ? 0 : 1,
              `${visto.titulos} títulos de página`,
            )
          } catch (error) {
            falhas.push(
              `${faixa}/${nome}/${medida}: ${String(error?.message ?? error)
                .split('\n')
                .slice(0, 6)
                .join(' ')}`,
            )
          }
          if (fotos)
            await page.screenshot({
              path: join(artifacts, `${faixa}-${nome}-${medida}.png`),
              // Na aula o pé e a resposta ficam presos à janela, como a criança vê.
              fullPage: !['aula', 'lista', 'retomada'].includes(tela),
            })
          if (nome === 'AulaGaveta' && faixa !== 'faisca') {
            const painel = page.getByRole('dialog', { name: 'Aulas do curso' })
            await painel.waitFor()
            const focoNaLista = () => painel.evaluate((el) => el.contains(document.activeElement))
            assert.ok(await focoNaLista(), 'o foco deve entrar na lista de aulas')
            await page.keyboard.press('Shift+Tab')
            assert.ok(await focoNaLista(), 'Shift+Tab saiu da lista de aulas')
            await page.keyboard.press('Tab')
            assert.ok(await focoNaLista(), 'Tab saiu da lista de aulas')
            const avaliar = painel.getByRole('button', { name: 'Avalie este curso' })
            await avaliar.click()
            const avaliacao = page.locator('dialog[open]')
            await avaliacao.waitFor()
            await page.keyboard.press('Escape')
            await avaliacao.waitFor({ state: 'hidden' })
            assert.ok(await focoNaLista(), 'ao fechar a avaliação, o foco deve voltar à lista')
            await page.keyboard.press('Escape')
            await painel.waitFor({ state: 'hidden' })
            await page.waitForFunction(
              () => document.activeElement?.getAttribute('aria-controls') === 'kids-lesson-outline',
            )
          }
          if (nome === 'Avaliar') {
            try {
              await avaliarCurso(page, faixa, (passo) =>
                page.screenshot({
                  path: join(artifacts, `${faixa}-${passo}-${medida}.png`),
                }),
              )
            } catch (erro) {
              falhas.push(`${faixa}/${nome}/${medida}: ${erro.message.slice(0, 300)}`)
            }
          }
        }
      }
    }
    // Três faixas por vez, cada uma na sua página: uma por vez passava de 50 minutos no CI.
    const fila = FAIXAS.filter((faixa) => !soFaixa || soFaixa.includes(faixa))
    const seguir = async () => {
      for (let faixa = fila.shift(); faixa; faixa = fila.shift()) {
        const antes = Date.now()
        const roteiros = ROTEIROS.filter(
          ([tela, , nome, quais]) =>
            (!nomes || nomes.includes(nome)) &&
            (!so || so.includes(tela)) &&
            (!quais || quais.includes(faixa)),
        )
        // Cada navegação monta a aplicação inteira. Libera o contexto a cada quatro cenas
        // para não acumular centenas de documentos em três abas simultâneas no CI.
        const porPagina = 4
        for (let i = 0; i < roteiros.length; i += porPagina) {
          const page = await novaPagina()
          try {
            page.setDefaultTimeout(8000)
            page.setDefaultNavigationTimeout(30000)
            await conferir(page, faixa, roteiros.slice(i, i + porPagina))
          } finally {
            await page.context().close()
          }
        }
        console.log(`${faixa}: ${Math.round((Date.now() - antes) / 1000)} s`)
      }
    }
    await Promise.all([seguir(), seguir(), seguir()])
    assert.deepEqual(falhas, [])
  },
)
console.log('Do Início à aula das sete faixas, tudo conferidos no navegador.')
