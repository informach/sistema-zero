import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { contrast, rgbToHex } from '../../ui/src/tokens/color.ts'
import { aulaDeExemplo } from './fixtures/aprender-cursos-exemplo.ts'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// As telas de cursos da Mesa da família (lote 4), com o CSS e as fontes reais, a 1440 e a 390 px:
// o Aprender (completo, sem criança e com as leituras que falharam), a trilha (e a que falhou), o
// curso e a aula (e as anotações que falharam). Confere os blocos de cada prancha, as gravações
// (Minha lista, dúvida do curso, as duas anotações, a transcrição com `?parents=1`), "Não deu
// para ler agora" na falha, as abas, a página sem rolagem para o lado, os alvos de 44 px e a letra
// de 15 px. As fotos ficam em `.cache/familia-mesa/cursos/`, ao lado das fotos das pranchas.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THREAD = '77777777-aaaa-4777-8777-777777777777'
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const VIDEO = id(502)
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const CURSO = '/cursos/transformando-o-vilao-em-aliado'
const AULA = `${CURSO}/aulas/${id(105)}`
const TRILHA = '/aprender/trilhas/11111111-1111-4111-8111-111111111111'
const writes = []
const reads = []

/** A página não rola para o lado; se rolar, diz quem passou da janela. */
async function semRolagemLateral(page, onde) {
  const { cabe, largura, quem } = await page.evaluate(() => {
    const janela = window.innerWidth
    const quem = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.right > janela + 1 && quem.length < 5) {
        let pai = el.parentElement
        let rola = false
        while (pai) {
          const style = getComputedStyle(pai)
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') rola = true
          if (style.display === 'none' || style.visibility === 'hidden') rola = true
          pai = pai.parentElement
        }
        if (!rola) quem.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120))
      }
    }
    return {
      cabe: document.documentElement.scrollWidth <= janela,
      largura: document.documentElement.scrollWidth,
      quem,
    }
  })
  assert.equal(cabe, true, `${onde}: a página rola para o lado (${largura}px): ${quem.join(' | ')}`)
}

/**
 * Nenhum alvo de toque menor que 44 px de altura (botões e links de ação) nas peças desta frente.
 * As partes da aula são do member-shell (o mesmo player do Kids) e ficam de fora.
 */
async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.sz-btn, main a.sz-btn-outline, main a.sz-btn-quiet, main input, main select, main textarea, #kids-lesson-outline a',
      ),
    ]
      .filter((el) => !el.closest('.sz-lesson-sections, [data-sz-voice-input]'))
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        return rect.height < 43.5
      })
      .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.ariaLabel || '').trim()}"`)
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra menor que 15 px nas peças desta frente. Por desenho ficam de fora: `sz-tag`,
 * `sz-kicker`, o título das colunas da `sz-tabela` (a moldura), a inicial da criança (decorativa,
 * `aria-hidden`) e as partes da aula (member-shell).
 */
async function letraMinima(page, onde) {
  const pequenas = await page.evaluate(() => {
    const raiz = document.getElementById('conteudo')
    if (!raiz) return ['sem <main>']
    const fora =
      '.sz-tag, .sz-kicker, .sz-tabela th, .sr-only, [aria-hidden="true"], .sz-lesson-sections, [data-sz-voice-input]'
    const achadas = []
    const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement
      if (!el || !node.textContent?.trim() || el.closest(fora)) continue
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const size = Number.parseFloat(getComputedStyle(el).fontSize)
      if (size < 14.9) achadas.push(`${size}px "${node.textContent.trim().slice(0, 40)}"`)
    }
    return [...new Set(achadas)].slice(0, 6)
  })
  assert.deepEqual(pequenas, [], `${onde}: letra menor que 15 px`)
}

const TELAS_DA_PROVA = [
  ['aprender', '/aprender', 'Aprender'],
  ['aprender-sem-crianca', '/aprender?variacao=sem-crianca', null],
  ['aprender-falha', '/aprender?variacao=falha', null],
  ['trilha', TRILHA, 'Trilha'],
  ['trilha-falha', `${TRILHA}?variacao=falha`, null],
  ['curso', CURSO, 'Curso'],
  ['aula', AULA, 'Aula'],
  ['aula-falha', `${AULA}?variacao=falha`, null],
]

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-cursos-browser.tsx',
    // O CSS de produção: a aula usa o tema da aula (a lista de aulas à direita reserva o espaço dela).
    css: 'generated',
    cache: 'familia-mesa',
    artifacts: 'cursos',
    sessionId: MARIANA,
    async api(request, url, send) {
      const caminho = url.pathname
      const corpo = async () => {
        let texto = ''
        for await (const parte of request) texto += parte
        return texto ? JSON.parse(texto) : null
      }
      if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
      if (caminho.includes('unread')) return send({ count: 1 })
      const salvo = /^\/api\/members\/courses\/([^/]+)\/saved$/.exec(caminho)
      if (salvo && request.method !== 'GET') {
        writes.push({ tipo: 'lista', slug: salvo[1], method: request.method })
        return send(
          request.method === 'PUT'
            ? { saved: true, savedAt: new Date().toISOString() }
            : { saved: false },
        )
      }
      if (/^\/api\/members\/courses\/[^/]+\/course-help$/.test(caminho)) {
        writes.push({ tipo: 'duvida', body: await corpo() })
        return send({ threadId: THREAD })
      }
      if (/^\/api\/members\/courses\/[^/]+\/next-step$/.test(caminho) && request.method === 'PUT') {
        const body = await corpo()
        writes.push({ tipo: 'anotacao', body })
        return send({
          nextStep: {
            text: body.text,
            lessonId: body.lessonId,
            spoken: false,
            updatedAt: new Date().toISOString(),
            ...(body.kind ? { kind: body.kind, doneAt: null } : {}),
          },
        })
      }
      // A leitura da aula que o player faz ao abrir (`LessonResume`): a mesma aula da página.
      if (
        request.method === 'GET' &&
        /^\/api\/members\/courses\/[^/]+\/lessons\/[^/]+$/.test(caminho)
      ) {
        return send(aulaDeExemplo().lesson)
      }
      if (/\/lessons\/[^/]+\/transcripts$/.test(caminho)) {
        reads.push(`transcricao${url.search}`)
        return send({
          lessonId: id(105),
          transcripts: [
            {
              blockId: VIDEO,
              lang: 'pt-br',
              paragraphs: [
                'Quando a criança chega irritada no jantar, a primeira frase decide o resto da noite.',
                'Diga sempre do mesmo jeito: estou aqui com você, vamos resolver juntos.',
              ],
            },
          ],
        })
      }
      // As escritas do player da aula (a parte aberta, o lugar no vídeo) não são desta prova.
      if (request.method !== 'GET') return send({})
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    for (const largura of [1440, 390]) {
      await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
      for (const [nome, caminho] of TELAS_DA_PROVA) {
        const onde = `${nome} a ${largura}px`
        await page.goto(`${origin}${caminho}`)
        const main = page.locator('#conteudo')

        if (nome === 'aprender') {
          await main.getByRole('heading', { name: 'Continue assistindo' }).waitFor()
          await assertFonts()
          const abas = main.getByRole('navigation', { name: 'Aprender' })
          assert.equal(await abas.getByRole('link').count(), 5, `${onde}: as cinco abas`)
          assert.equal(
            await abas.getByRole('link', { name: 'Cursos e trilhas' }).getAttribute('aria-current'),
            'page',
          )
          await main.getByText('Sua anotação na aula 4, sexta-feira').waitFor()
          await main
            .getByText('“Testar a frase de acolhimento antes do jantar e contar como foi.”')
            .waitFor()
          await main.getByRole('link', { name: 'Continuar a aula 5' }).waitFor()
          await main.getByText('Sem anotação ainda.', { exact: false }).waitFor()
          await main.getByRole('heading', { name: 'Trilhas para você' }).waitFor()
          await main.getByText('Sugeridas, não obrigatórias').waitFor()
          assert.equal(
            await main
              .getByRole('link', { name: 'Ver a trilha Acompanhar a aprendizagem em casa' })
              .getAttribute('href'),
            TRILHA,
          )
          await main.getByText('Você já fez 2 de 5').first().waitFor()
          await main.getByText('Ainda não começou').first().waitFor()
          await main.getByRole('heading', { name: 'Meus cursos' }).waitFor()
          assert.doesNotMatch(
            await main.innerText(),
            /Escola de Pais|aula[s]? demonstrativa|compra avulsa|assinatura mensal/i,
          )
          const capa = main
            .getByRole('region', { name: 'Meus cursos' })
            .locator('a.sz-capa')
            .first()
          const contraste = await capa.evaluate(async (link) => {
            const foto = link.querySelector('img')
            foto.loading = 'eager'
            await foto.decode()
            const selo = link.querySelector(':scope > span')
            const legenda = link.querySelector('h3').parentElement
            const estilo = getComputedStyle(selo)
            return {
              fundo: estilo.backgroundColor,
              texto: estilo.color,
              sombra: getComputedStyle(legenda, '::before').backgroundImage,
            }
          })
          const opaca = (cor) => {
            assert.match(cor, /^rgb\(/)
            return rgbToHex(cor.match(/\d+/g).map((n) => Number(n) / 255))
          }
          assert.ok(contrast(opaca(contraste.fundo), opaca(contraste.texto)) >= 4.5)
          assert.match(contraste.sombra, /linear-gradient/)
          const secoes = await main.locator('h2').allTextContents()
          assert.ok(secoes.indexOf('Meus cursos') < secoes.indexOf('Trilhas para você'))
          await main.getByRole('heading', { name: 'Minha lista' }).waitFor()
          await main.getByRole('heading', { name: 'Para fazer juntos no Kids' }).waitFor()
          const guia = main.getByRole('link', { name: 'Abrir o guia da faixa de Theo' })
          await guia.waitFor()
          // O botão pode ir para a próxima linha. A faixa não deve partir no meio da palavra.
          const linhasDaFaixa = await guia.evaluate((link) => {
            const texto = link.previousElementSibling.lastChild
            const inicio = texto.textContent.indexOf('Explorador')
            if (inicio < 0) return 0
            const range = document.createRange()
            range.setStart(texto, inicio)
            range.setEnd(texto, inicio + 'Explorador'.length)
            return range.getClientRects().length
          })
          assert.equal(linhasDaFaixa, 1, onde)
          const todos = main.locator('#todos-os-cursos')
          await todos.getByRole('heading', { name: 'Todos os cursos' }).waitFor()
          await todos.getByText('Sem acesso').waitFor()
          assert.equal(
            await todos.getByRole('link', { name: /Ver opções/ }).getAttribute('href'),
            '/pacote?curso=tecnologia-avulso',
          )
          // A capa da prancha (escrita): os cursos para responsáveis primeiro.
          if (largura === 1440) {
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            // Guardar pelo marcador: o PUT no caminho do curso, e "Minha lista" ganha o curso.
            await main
              .getByRole('button', {
                name: 'Guardar Tecnologia para aprender a vida toda na Minha lista',
              })
              .first()
              .click()
            await main
              .getByRole('button', {
                name: 'Tirar Tecnologia para aprender a vida toda da Minha lista',
              })
              .first()
              .waitFor()
            assert.deepEqual(writes.at(-1), {
              tipo: 'lista',
              slug: 'tecnologia-para-aprender-a-vida-toda',
              method: 'PUT',
            })
            // O filtro "Na minha lista" e a busca moram na URL.
            await todos.getByRole('button', { name: 'Na minha lista', exact: true }).click()
            await page.waitForURL((u) => u.searchParams.get('acesso') === 'lista')
            assert.equal(await todos.locator('tbody tr').count(), 2)
            await todos.getByRole('button', { name: 'Todos' }).click()
            await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('vilão')
            await main.getByRole('heading', { name: 'Resultados para “vilão”' }).waitFor()
            assert.equal(
              await main.getByRole('heading', { name: 'Continue assistindo' }).count(),
              0,
            )
            assert.equal(await todos.locator('tbody tr').count(), 1)
            await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('')
            await main.getByRole('heading', { name: 'Continue assistindo' }).waitFor()
            // Um endereço do catálogo antigo não pode deixar a aba Todos vazia.
            await page.goto(`${origin}/aprender?acesso=bloqueados&nivel=iniciante-2d`)
            await todos.getByText('Sem acesso').waitFor()
            const meus = todos.getByRole('button', { name: 'Meus cursos', exact: true })
            await meus.click()
            await page.getByRole('searchbox', { name: 'Buscar curso' }).fill('vilao')
            await todos.getByLabel('Ordem').selectOption('az')
            await page.reload()
            await main.getByRole('heading', { name: 'Resultados para “vilao”' }).waitFor()
            assert.equal(await meus.getAttribute('aria-pressed'), 'true')
            assert.equal(await todos.getByLabel('Ordem').inputValue(), 'az')
            assert.equal(await todos.locator('tbody tr').count(), 1)
            await page.goto(`${origin}${caminho}`)
            await main.getByRole('heading', { name: 'Continue assistindo' }).waitFor()
          }
        }
        if (nome === 'aprender-sem-crianca') {
          await main.getByRole('heading', { name: 'Minha lista' }).waitFor()
          assert.equal(
            await main.getByRole('heading', { name: 'Para fazer juntos no Kids' }).count(),
            0,
          )
          assert.equal(
            await main.getByRole('navigation', { name: 'Aprender' }).getByRole('link').count(),
            4,
          )
        }
        if (nome === 'aprender-falha') {
          await main.getByText('Não deu para ler o catálogo de cursos agora.').waitFor()
          assert.ok((await main.getByText('Não deu para ler agora').count()) >= 3)
          assert.ok((await main.getByRole('button', { name: 'Tentar de novo' }).count()) >= 3)
          assert.equal(await main.getByText('Nenhum curso publicado ainda.').count(), 0)
          assert.equal(await main.getByText(/^0 de /).count(), 0)
        }
        if (nome === 'trilha') {
          await main.getByRole('heading', { name: 'O caminho sugerido' }).waitFor()
          await main
            .getByRole('navigation', { name: 'Caminho' })
            .getByRole('link', { name: 'Aprender' })
            .waitFor()
          await main.getByText('Sugerida, não obrigatória. Pule o que você já sabe.').waitFor()
          await main.getByText('Faixa Realizador').first().waitFor()
          const passos = main.locator('ol > li')
          assert.equal(await passos.count(), 5)
          assert.deepEqual(await passos.locator('.sz-tag').allTextContents(), [
            'Feito',
            'Feito',
            'Em andamento',
            'A fazer',
            'A fazer',
          ])
          assert.equal(await passos.nth(2).getAttribute('aria-current'), 'step')
          await main.getByText('Curso · 8 aulas').waitFor()
          await main.getByText('com Júlio · 1 de 8 aulas').waitFor()
          await main.getByText('Atividade da Biblioteca').waitFor()
          assert.equal(
            await main.getByRole('link', { name: 'Continuar a trilha' }).getAttribute('href'),
            '/cursos/curso-13',
          )
          await main.getByRole('link', { name: /Ver na Biblioteca/ }).waitFor()
          await main.getByRole('heading', { name: 'Como usar esta trilha' }).waitFor()
          await main.getByRole('heading', { name: 'Outras trilhas' }).waitFor()
          await main.getByRole('link', { name: 'Criação de Jogos' }).waitFor()
        }
        if (nome === 'trilha-falha') {
          await main.getByText('Não deu para ler agora').waitFor()
          await main.getByRole('button', { name: 'Tentar de novo' }).waitFor()
        }
        if (nome === 'curso') {
          await main
            .getByRole('heading', { name: 'Transformando o vilão em aliado', level: 1 })
            .waitFor()
          await main.getByText('Curso para você').waitFor()
          await main.getByText('com Helena. Sete aulas', { exact: false }).waitFor()
          await main.getByText('4 de 7 aulas concluídas').waitFor()
          await main.getByRole('link', { name: 'Continuar de onde parei' }).waitFor()
          assert.equal(
            await main
              .getByRole('button', { name: 'Tirar Transformando o vilão em aliado da Minha lista' })
              .getAttribute('aria-pressed'),
            'true',
          )
          await main.getByRole('heading', { name: 'Aulas' }).waitFor()
          await main.getByText('Módulo único').waitFor()
          assert.equal(await main.getByText('Concluída', { exact: true }).count(), 4)
          await main.getByText('Onde você parou: “Testar a frase', { exact: false }).waitFor()
          await main.getByText('Continue aqui').waitFor()
          await main
            .getByText('Para receber o certificado com seu nome completo, conclua as 7 aulas.')
            .waitFor()
          await main.getByRole('heading', { name: 'Materiais de apoio' }).waitFor()
          await main.getByRole('heading', { name: 'Avaliar o curso' }).waitFor()
          await main.getByRole('button', { name: 'Avaliar', exact: true }).waitFor()
          const duvida = main.getByLabel('Sua dúvida sobre este curso')
          assert.equal(
            await duvida.getAttribute('placeholder'),
            'Escreva sem identificar crianças ou outras pessoas',
          )
          if (largura === 1440) {
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            await duvida.fill('Como uso a frase quando são duas crianças?')
            await main.getByRole('button', { name: 'Enviar dúvida' }).click()
            await main.getByText('Dúvida enviada.').waitFor()
            assert.equal(
              await main.getByRole('link', { name: 'Ver em Recados' }).getAttribute('href'),
              `/recados/${THREAD}`,
            )
            const enviada = writes.at(-1)
            assert.equal(enviada.tipo, 'duvida')
            assert.equal(enviada.body.body, 'Como uso a frase quando são duas crianças?')
            assert.match(enviada.body.requestId, /^[0-9a-f-]{36}$/)
            await page.goto(`${origin}${caminho}`)
            await main.getByRole('heading', { name: 'Aulas' }).waitFor()
          }
        }
        if (nome === 'aula') {
          await page.getByRole('link', { name: 'Voltar ao curso' }).waitFor()
          await page.getByText('Transformando o vilão em aliado · Aula 5 de 7').waitFor()
          await page.getByRole('button', { name: 'Texto maior' }).waitFor()
          const lista = page.getByRole('button', { name: 'Aulas do curso' })
          await page.waitForFunction(
            () =>
              document
                .querySelector('[aria-controls="kids-lesson-outline"]')
                ?.hasAttribute('aria-expanded') === true,
          )
          assert.equal(
            await lista.getAttribute('aria-expanded'),
            largura === 1440 ? 'true' : 'false',
          )
          await page.getByText('Parte 2 de 4').waitFor()
          await page.getByText('Você pode voltar a qualquer parte').waitFor()
          await page.getByText('Com legendas').waitFor()
          const ondeParei = page.getByRole('textbox', { name: 'Onde parei' })
          assert.equal(
            await ondeParei.inputValue(),
            'Testar a frase de acolhimento antes do jantar e contar como foi.',
          )
          assert.equal(
            await page
              .getByRole('textbox', { name: 'Uma coisa para tentar esta semana' })
              .getAttribute('placeholder'),
            'Por exemplo: o que vou fazer diferente amanhã',
          )
          assert.equal(
            await page.getByRole('button', { name: 'Guardar a ideia' }).isDisabled(),
            true,
          )
          if (largura === 390) {
            await page.setViewportSize({ width: 320, height: 740 })
            await semRolagemLateral(page, 'aula a 320px')
            // Um rodapé fixo pode cortar um botão mesmo se a página inteira não rolar.
            const acoes = page.locator('.sz-lesson-nav-inner button')
            await acoes.first().waitFor()
            const cortes = await acoes.evaluateAll((buttons) =>
              buttons
                .filter((button) => {
                  const rect = button.getBoundingClientRect()
                  return rect.right > innerWidth || rect.left < 0 || rect.height < 43.5
                })
                .map((button) => button.textContent),
            )
            assert.deepEqual(cortes, [])
            await page.screenshot({ path: join(artifacts, 'aula-320.png') })
            // No celular pequeno o vídeo aparece ao abrir, sem rolar: o alto da aula não o empurra
            // para trás da barra de baixo.
            await page.setViewportSize({ width: 360, height: 640 })
            const visivel = await page.evaluate(() => {
              window.scrollTo(0, 0)
              const video = document.querySelector('video').getBoundingClientRect()
              const barra = document.querySelector('.sz-lesson-nav-inner').getBoundingClientRect()
              return (Math.min(video.bottom, barra.top) - video.top) / video.height
            })
            await page.screenshot({ path: join(artifacts, 'aula-360.png') })
            assert.ok(
              visivel > 0.7,
              `só ${Math.round(visivel * 100)}% do vídeo aparece em 360 × 640`,
            )
            await page.setViewportSize({ width: 390, height: 844 })
            await lista.click()
            const painel = page.getByRole('complementary', { name: 'Aulas do curso' })
            await painel.getByText('4 de 7 concluídas').waitFor()
            await painel.getByText('Parte 2 · você está aqui').waitFor()
            await page.screenshot({ path: join(artifacts, 'aula-lista-390.png') })
            await painel.getByRole('button', { name: 'Recolher a lista de aulas' }).click()
            assert.equal(await lista.getAttribute('aria-expanded'), 'false')
          } else {
            const painel = page.getByRole('complementary', { name: 'Aulas do curso' })
            await painel.getByText('4 de 7 concluídas').waitFor()
            await painel.getByText('Parte 1 · feita').waitFor()
            await painel.getByText('Parte 2 · você está aqui').waitFor()
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            // A transcrição: lida só agora, com `?parents=1` (curso para responsáveis).
            assert.equal(reads.length, 0)
            await page.getByRole('button', { name: 'Ler a transcrição' }).click()
            await page
              .getByText('a primeira frase decide o resto da noite', { exact: false })
              .waitFor()
            assert.deepEqual(reads, ['transcricao?parents=1'])
            await page.screenshot({
              path: join(artifacts, 'aula-transcricao-1440.png'),
              fullPage: true,
            })
            // A ideia para casa: o PUT com `kind: 'ideia'`.
            await page
              .getByRole('textbox', { name: 'Uma coisa para tentar esta semana' })
              .fill('Dizer a frase no café')
            await page.getByRole('button', { name: 'Guardar a ideia' }).click()
            await page.getByText('Ideia guardada.').waitFor()
            assert.deepEqual(writes.at(-1).body, {
              text: 'Dizer a frase no café',
              lessonId: id(105),
              spoken: false,
              kind: 'ideia',
            })
            // Onde parei: o PUT sem `kind`, e a aula fecha (volta ao curso).
            await ondeParei.fill('Parei na parte 2, antes do vídeo.')
            await page.getByRole('button', { name: 'Salvar e sair' }).click()
            await page.waitForURL((u) => u.pathname === CURSO)
            assert.deepEqual(writes.at(-1).body, {
              text: 'Parei na parte 2, antes do vídeo.',
              lessonId: id(105),
              spoken: false,
            })
            await page.goto(`${origin}${caminho}`)
            await page.getByText('Parte 2 de 4').waitFor()
          }
        }
        if (nome === 'aula-falha') {
          await page.getByText('Parte 2 de 4').waitFor()
          await page.getByText('Não deu para ler agora').waitFor()
          assert.equal(await page.getByRole('textbox', { name: 'Onde parei' }).count(), 0)
        }

        if (largura === 390) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
      }
    }
    for (const largura of [1440, 390, 320, 768]) {
      // Libere o processo de renderização entre larguras, inclusive em máquinas com pouca memória.
      const tela = await page.context().newPage()
      const erros = []
      tela.on('pageerror', (e) => erros.push(e))
      tela.setDefaultTimeout(15000)
      try {
        await tela.setViewportSize({ width: largura, height: 900 })
        for (const nome of [
          'compra',
          'meus',
          'retomar',
          'dupla',
          'concluido',
          'formacao',
          'estudo',
          'kids',
          'lista',
          'busca',
          'falha-lista',
        ]) {
          const filtro =
            nome === 'meus'
              ? '&acesso=liberados'
              : nome === 'lista' || nome === 'falha-lista'
                ? '&acesso=lista'
                : ''
          await tela.goto(
            `${origin}/aprender?variacao=familia-${nome === 'meus' ? 'compra' : nome}${filtro}`,
          )
          const main = tela.locator('#conteudo')
          const busca = main.getByRole('searchbox', { name: 'Buscar curso' })
          await busca.waitFor()
          const cursos = main.locator('#todos-os-cursos article')
          if (nome === 'meus') {
            await main.getByRole('heading', { name: 'Meus cursos', exact: true }).waitFor()
            assert.equal(await cursos.count(), 1)
            assert.equal(await main.getByRole('link', { name: /Ver opções/ }).count(), 0)
            await cursos
              .first()
              .getByRole('link', { name: /Começar o curso/ })
              .waitFor()
          } else if (nome === 'busca') {
            await busca.fill('Vivi')
            await cursos.filter({ hasText: 'vilão' }).waitFor({ state: 'detached' })
            assert.equal(await cursos.count(), 1)
            await busca.fill('telas')
            await cursos.filter({ hasText: 'vilão' }).waitFor()
            assert.equal(await cursos.count(), 1)
          } else if (nome === 'falha-lista') {
            await main.getByText(/Não deu para ler a sua lista agora/).waitFor()
            assert.equal(await cursos.count(), 0)
          } else {
            assert.equal(await cursos.count(), nome === 'lista' ? 1 : 2)
            assert.equal(await main.getByText(/Conhecer a assinatura/).count(), 0)
            const bloqueado = ['compra', 'retomar', 'concluido'].includes(nome)
            const acesso = { name: /Ver opções de acesso/ }
            assert.equal(await cursos.getByRole('link', acesso).count(), bloqueado ? 1 : 0, nome)
            if (bloqueado) {
              assert.equal(
                await cursos.last().getByRole('link', acesso).getAttribute('href'),
                '/pacote?curso=transformando-o-vilao-em-aliado',
              )
            }
            if (['retomar', 'kids', 'estudo', 'dupla'].includes(nome)) {
              assert.ok(
                (
                  await cursos
                    .first()
                    .getByRole('link', { name: /Continuar a aula 3/ })
                    .getAttribute('href')
                ).endsWith(id(103)),
              )
              await main.getByText(/Avisar antes de guardar/).waitFor()
            }
            if (nome === 'dupla') assert.equal(await main.getByText(/Acesso até/).count(), 2)
            if (nome === 'compra') {
              await cursos
                .first()
                .getByRole('link', { name: /Começar o curso/ })
                .waitFor()
            }
            if (nome === 'concluido')
              await main.getByRole('link', { name: 'Meus certificados' }).waitFor()
            assert.equal(
              await main.getByRole('link', { name: /Ver atividades para/ }).count(),
              nome === 'kids' ? 2 : 0,
            )
          }
          await tela.evaluate(async () => {
            await Promise.all(Array.from(document.images).map((i) => i.decode()))
          })
          await semRolagemLateral(tela, nome)
          await alvosDeToque(tela, nome)
          await letraMinima(tela, nome)
          if (largura < 768)
            await tela.setViewportSize({
              width: largura,
              height: await tela.evaluate(() => document.documentElement.scrollHeight),
            })
          await tela.screenshot({
            path: join(artifacts, `familia-${nome}-${largura}.png`),
            fullPage: true,
          })
          if (nome === 'formacao') {
            await cursos
              .filter({ hasText: 'autista' })
              .getByRole('button', { name: /Guardar/ })
              .click()
            if (largura < 768)
              await main.getByRole('button', { name: 'Filtros', exact: true }).click()
            await main.getByRole('button', { name: 'Na minha lista', exact: true }).click()
            await cursos.last().filter({ hasText: 'autista' }).waitFor()
            assert.equal(await cursos.count(), 1)
          }
          await tela.setViewportSize({ width: largura, height: 900 })
        }
        for (const [slug, nome] of [
          ['transformando-o-vilao-em-aliado', 'helena'],
          ['como-ajudar-seu-filho-autista-nas-frustracoes', 'vivi'],
        ]) {
          await tela.goto(`${origin}/cursos/${slug}?variacao=familia-curso`)
          await tela
            .getByRole('link', {
              name: nome === 'vivi' ? 'Continuar de onde parei' : 'Começar a primeira aula',
            })
            .waitFor()
          await tela
            .getByText(nome === 'vivi' ? 'Continue aqui' : 'Comece aqui', { exact: true })
            .waitFor()
          const convite = tela.getByRole('link', { name: 'Levar o assunto à Comunidade' })
          if (nome === 'vivi')
            assert.equal(
              await convite.getAttribute('href'),
              '/comunidade?canal=dia-a-dia-em-casa&de=vivi',
            )
          else assert.equal(await convite.count(), 0)
          const ideia = tela.getByRole('link', { name: 'Ver a ideia em Criar' })
          if (nome === 'vivi') assert.equal(await ideia.getAttribute('href'), '/criar?ideia=vivi')
          else assert.equal(await ideia.count(), 0)
          await tela
            .locator('header img[src^="/entrada/"]')
            .first()
            .evaluate((img) => img.decode())
          await semRolagemLateral(tela, nome)
          if (largura < 768)
            await tela.setViewportSize({
              width: largura,
              height: await tela.evaluate(() => document.documentElement.scrollHeight),
            })
          await tela.screenshot({
            path: join(artifacts, `familia-${nome}-${largura}.png`),
            fullPage: true,
          })
        }
        assert.deepEqual(erros, [])
      } finally {
        await tela.close()
      }
    }
    // As pranchas abertas no mesmo navegador (com a folha da proposta), para olhar lado a lado.
    // Numa aba à parte: os scripts do canvas não rodam fora dele e não contam como erro da tela.
    const prancha = await page.context().newPage()
    for (const nome of ['Aprender', 'Trilha', 'Curso', 'Aula']) {
      await prancha.setViewportSize({ width: 1440, height: 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-cursos: ok')
