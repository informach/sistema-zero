import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { alvosDeToque, letraMinima, semRolagemLateral } from './fixtures/mesa-lote6-medidas.mjs'

// Os Recados da Mesa da família (lote 6), com o CSS e as fontes reais, a 1440 e a 390 px. Confere
// os blocos da prancha (a faixa com "1 novo", "De quem" com Você e as crianças na cor da faixa,
// "Assunto" com os seis, a lista única com "assunto · quem", o dia, a prévia, a aula e "Aguardando a
// equipe", "Carregar mais recados"; a conversa do adulto com "Curso · aula N", "Abrir a aula 2"
// junto da fala da equipe, "Falar em vez de escrever" e "Só você e a equipe veem esta conversa."; os
// cartões das crianças e a conversa delas só para ler, com "falado"), as variações vazia, com falha,
// sem criança e com o pedido guardado, o cancelamento pelo `expected`, a letra de no mínimo 15 px,
// os alvos de 44 px e a página sem rolagem para o lado. As fotos ficam em
// `.cache/familia-mesa/recados/`, ao lado da foto da prancha aberta no mesmo navegador.
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const EXEMPLO = JSON.parse(
  execFileSync(
    'bun',
    [
      '-e',
      `import * as e from './tests/fixtures/recados-exemplo.ts'
process.stdout.write(JSON.stringify({
  ids: { CONTA: e.CONTA, THEO: e.THEO, SOFIA: e.SOFIA, FAROL: e.FAROL, NOITE: e.NOITE, CONTADOR: e.CONTADOR },
  mariana: e.conversaDaMariana(),vivi:e.estudoDoAdulto(true).detalhe,helena:e.estudoDoAdulto(false).detalhe,
  theo: e.conversaDoTheo(),
  antigo: e.conversaDaCrianca('20000000-0000-4000-8000-000000000009', { title: 'O farol antigo', lastMessageAt: '2026-12-01T12:00:00.000Z', createdAt: '2026-12-01T12:00:00.000Z' }),
  cancelado: e.conversaDaCrianca(e.CONTADOR, { title: 'O contador não para', contextType: 'general', workflowStatus: 'resolved', lastMessageAt: '2026-12-14T19:30:00.000Z', createdAt: '2026-12-14T19:30:00.000Z', courseTitle: e.CURSO, lessonLabel: 'aula 3', lastMessageSequence: 2, withdrawable: false }),
}))`,
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  ),
)
const { CONTA, THEO, SOFIA, FAROL, NOITE, CONTADOR } = EXEMPLO.ids

const TELAS_DA_PROVA = [
  ['lista', '/recados'],
  ['primeira', '/recados?variacao=primeira'],
  ['vivi', '/recados?variacao=vivi&de=voce&assunto=lesson_section'],
  ['helena', '/recados?variacao=helena'],
  ['filtrada', `/recados?de=${THEO}&assunto=pinta_recovery`],
  ['sem-resultados', '/recados?de=voce&assunto=general'],
  ['guia', '/recados?variacao=sem-crianca'],
  ['lista-guardado', '/recados?variacao=guardado'],
  ['lista-vazia', '/recados?variacao=vazio'],
  ['lista-falha', '/recados?variacao=falha'],
  ['lista-sem-crianca', '/recados?variacao=sem-crianca'],
  ['conversa', `/recados/${FAROL}`],
  ['conversa-falha', `/recados/${FAROL}?variacao=leitura`],
  ['conversa-envio', `/recados/${FAROL}?variacao=envio`],
  ['conversa-confirmar', `/recados/crianca/${SOFIA}/${CONTADOR}?de=${SOFIA}`],
  ['conversa-crianca', `/recados/crianca/${THEO}/${NOITE}`],
  ['conversa-crianca-pedido', `/recados/crianca/${SOFIA}/${CONTADOR}`],
]

const escritas = []
let falharLeitura = false
let falharEnvio = false
let operacao = null

async function corpo(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  const texto = Buffer.concat(chunks).toString('utf8')
  return texto ? JSON.parse(texto) : null
}
function pedidoDoCursor(url) {
  const raw = url.searchParams.get('cursor') ?? ''
  return JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'))
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-recados-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'recados',
    sessionId: CONTA,
    async api(request, url, send) {
      const caminho = url.pathname
      if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
      const caso = new URL(request.headers.referer ?? url).searchParams.get('variacao')
      if (caminho.includes('unread'))
        return send({ count: ['vazio', 'primeira'].includes(caso) ? 0 : 1 })
      for (const conversa of [EXEMPLO.vivi, EXEMPLO.helena]) {
        if (caminho === `/api/members/teacher-threads/${conversa.id}`) return send(conversa)
        if (caminho === `/api/members/teacher-threads/${conversa.id}/read`)
          return send({ ok: true })
      }

      if (caminho === `/api/members/teacher-threads/${FAROL}`) return send(EXEMPLO.mariana)
      if (caminho === `/api/members/teacher-threads/${FAROL}/read`) {
        if (falharLeitura) {
          falharLeitura = false
          return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        }
        escritas.push('lido')
        return send({ ok: true })
      }
      if (caminho === `/api/members/teacher-threads/${FAROL}/messages`) {
        const nova = await corpo(request)
        if (falharEnvio) {
          falharEnvio = false
          operacao = nova.id
          return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        }
        if (operacao) {
          assert.equal(nova.id, operacao)
          operacao = null
        }
        escritas.push(`resposta:${nova.body}`)
        return send({
          ...EXEMPLO.mariana,
          messages: [
            ...EXEMPLO.mariana.messages,
            {
              ...EXEMPLO.mariana.messages[0],
              id: nova.id,
              sequence: 3,
              body: nova.body,
              helpContext: null,
              createdAt: new Date().toISOString(),
            },
          ],
        })
      }
      if (caminho === `/api/familia/children/${THEO}/recados/${NOITE}`) {
        assert.equal(url.searchParams.get('before'), 'antes-do-farol')
        return send({
          ...EXEMPLO.theo,
          messages: [
            {
              id: '50000000-0000-4000-8000-000000000000',
              authorRole: 'student',
              authorName: null,
              body: 'Comecei o farol hoje.',
              spoken: false,
              createdAt: '2026-12-14T12:00:00.000Z',
            },
          ],
          hasMore: false,
          nextCursor: null,
        })
      }
      if (caminho === '/api/familia/recados') {
        const pedido = pedidoDoCursor(url)
        escritas.push(`mais:${JSON.stringify(pedido)}`)
        return send({
          itens: [{ kind: 'crianca', childId: THEO, conversa: EXEMPLO.antigo }],
          seguinte: { criancas: { [THEO]: null } },
          falhas: { adulto: false, criancas: [], pedidos: [] },
        })
      }
      if (caminho === `/api/familia/children/${SOFIA}/recados/${CONTADOR}/cancelar`) {
        escritas.push(`cancelar:${JSON.stringify(await corpo(request))}`)
        return send(EXEMPLO.cancelado)
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    for (const [nome, caminho] of TELAS_DA_PROVA) {
      for (const largura of [1440, 390, 320]) {
        await page.setViewportSize({ width: largura, height: largura < 768 ? 844 : 1000 })
        falharLeitura = nome === 'conversa-falha'
        falharEnvio = nome === 'conversa-envio'
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: 'Recados' }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')
        const lista = main.getByRole('region', { name: 'Conversas' })
        const aberta = nome.startsWith('conversa')

        if (nome === 'primeira') {
          assert.equal(
            await main.getByRole('link', { name: 'Falar com o suporte' }).getAttribute('href'),
            '/ajuda#falar',
          )
          assert.equal(
            await main.getByRole('link', { name: 'Conhecer a Comunidade' }).getAttribute('href'),
            '/comunidade',
          )
          assert.equal(await main.getByText(/criança/i).count(), 0)
        }
        if (nome === 'vivi' || nome === 'helena') {
          await lista.getByText(EXEMPLO[nome].title).waitFor()
          if (largura === 1440) {
            const a = main.getByRole('link', { name: 'Abrir a aula 2' })
            assert.equal(
              await a.getAttribute('href'),
              `/cursos/${EXEMPLO[nome].messages[0].helpContext.courseSlug}/aulas/${EXEMPLO[nome].lessonId}#section=${EXEMPLO[nome].messages[0].helpContext.sectionId}`,
            )
          }
        }
        if (nome === 'guia') {
          await main.locator('summary').click()
          await main.getByText('Onde começar uma conversa?').waitFor()
        }
        if (nome === 'sem-resultados')
          await main.getByRole('button', { name: 'Ver todos os recados' }).waitFor()
        if (nome === 'filtrada') {
          assert.equal(await lista.getByRole('listitem').count(), 1)
          assert.ok(
            (await lista.getByRole('link').getAttribute('href')).endsWith(
              `?de=${THEO}&assunto=pinta_recovery`,
            ),
          )
          assert.equal(await main.getByText('Noite no farol, versão 2').count(), 0)
          assert.equal(await main.getByText('O contador não para').count(), 0)
        }
        if (nome === 'conversa-confirmar') {
          if (largura < 768)
            assert.equal(
              await main
                .getByRole('link', { name: /Recados/ })
                .first()
                .getAttribute('href'),
              `/recados?de=${SOFIA}`,
            )
          await main.getByRole('button', { name: 'Cancelar o pedido' }).click()
          await main.getByRole('button', { name: 'Manter pedido' }).waitFor()
        }
        if (nome === 'conversa-falha') {
          await main.getByRole('button', { name: 'Marcar como lida' }).waitFor()
          assert.equal(await main.getByText('1 novo', { exact: true }).count(), 1)
        }
        if (nome === 'conversa-envio') {
          const campo = main.getByRole('textbox', { name: 'Sua resposta' })
          await campo.fill('Testei de outra forma e funcionou!')
          await main.getByRole('button', { name: 'Enviar resposta' }).click()
          await main.getByText(/Seu texto foi mantido/).waitFor()
          assert.equal(await campo.inputValue(), 'Testei de outra forma e funcionou!')
        }
        if (nome === 'lista') {
          await main.getByText('1 novo', { exact: true }).waitFor()
          const deQuem = main.getByRole('group', { name: 'De quem' })
          assert.deepEqual(await deQuem.getByRole('button').allInnerTexts(), [
            'Todos',
            'Você',
            'Theo',
            'Sofia',
          ])
          assert.equal(
            largura < 768
              ? await main.getByRole('combobox', { name: 'Assunto' }).locator('option').count()
              : await main.getByRole('group', { name: 'Assunto' }).getByRole('button').count(),
            7,
            `${onde}: Todos e os seis assuntos`,
          )
          assert.equal(await lista.getByRole('listitem').count(), 5, `${onde}: os cinco recados`)
          await lista.getByText('Dúvida na aula · você').waitFor()
          await lista.getByText('Na aula 3 de Desafio do Primeiro Jogo').waitFor()
          await lista.getByText('Aguardando a equipe').waitFor()
          await main.getByRole('button', { name: 'Carregar mais recados' }).waitFor()
          // No computador, a conversa mais recente do adulto já aberta à direita, com a linha
          // dela em destaque; aparecer não marca como lida. No celular, só a lista.
          const previa = main.getByRole('region', { name: 'Sobre a aula do farol' })
          if (largura === 1440) {
            await previa.getByRole('textbox', { name: 'Sua resposta' }).waitFor()
            await previa.getByText(/Na aula 2, a chave só aparece/).waitFor()
            const farol = lista.getByRole('link', { name: /Sobre a aula do farol/ })
            assert.notEqual(
              await farol.evaluate((el) => getComputedStyle(el).backgroundColor),
              await lista
                .getByRole('link', { name: /Material do encontro/ })
                .evaluate((el) => getComputedStyle(el).backgroundColor),
              `${onde}: a linha da conversa aberta em destaque`,
            )
            await page.waitForTimeout(300)
            assert.ok(!escritas.includes('lido'), `${onde}: aparecer não marca como lida`)
            await main.getByText('1 novo', { exact: true }).waitFor()
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            // Mexer na conversa é abrir: marca como lida e o "1 novo" some.
            await previa.getByRole('textbox', { name: 'Sua resposta' }).click()
            await main.getByText('1 novo', { exact: true }).waitFor({ state: 'detached' })
            assert.ok(escritas.includes('lido'), `${onde}: mexer marca como lida`)
            // Filtrar é no navegador, e o endereço guarda o filtro. Sem conversa do adulto no
            // filtro, a direita volta a esperar a escolha.
            await previa.getByRole('textbox').fill('Retomar sem perder o texto')
            await deQuem.getByRole('button', { name: 'Theo' }).click()
            await main.getByText('Ver perfil de Theo').waitFor()
            assert.equal(await previa.count(), 0, `${onde}: sem a prévia no filtro de Theo`)
            assert.equal(await lista.getByRole('listitem').count(), 2)
            assert.equal(new URL(page.url()).searchParams.get('de'), THEO)
            await main
              .getByRole('group', { name: 'Assunto' })
              .getByRole('button', { name: 'Ajuda do Pinta' })
              .click()
            assert.equal(await lista.getByRole('listitem').count(), 1)
            await page.screenshot({ path: join(artifacts, 'lista-filtrada-1440.png') })
            await main
              .getByRole('group', { name: 'Assunto' })
              .getByRole('button', { name: 'Todos' })
              .click()
            await deQuem.getByRole('button', { name: 'Todos' }).click()
            await previa.getByRole('textbox').waitFor()
            assert.equal(
              await previa.getByRole('textbox').inputValue(),
              'Retomar sem perder o texto',
            )
            // Carregar mais: só a fonte que ainda tem página.
            await main.getByRole('button', { name: 'Carregar mais recados' }).click()
            await lista.getByText('O farol antigo').waitFor()
            assert.equal(escritas.at(-1), `mais:${JSON.stringify({ criancas: { [THEO]: 1 } })}`)
            // Cancelar o pedido entregue, pelo estado visto.
            const sofia = main.getByRole('region', { name: 'O contador não para' })
            await sofia.getByText('Pedido de segunda').waitFor()
            await sofia.getByText('Ver perfil de Sofia').waitFor()
            await sofia.getByRole('button', { name: 'Cancelar o pedido' }).click()
            await sofia.getByRole('button', { name: 'Manter pedido' }).click()
            assert.ok(!escritas.some((e) => e.startsWith('cancelar:')))
            await sofia.getByRole('button', { name: 'Cancelar o pedido' }).click()
            await sofia.getByRole('button', { name: 'Sim, cancelar pedido' }).click()
            await main.getByText('Pedido cancelado.').waitFor()
            assert.equal(
              escritas.at(-1),
              `cancelar:${JSON.stringify({ expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' } })}`,
            )
            await page.goto(`${origin}${caminho}`)
            await main.getByRole('button', { name: 'Carregar mais recados' }).waitFor()
          } else {
            assert.equal(await previa.isVisible(), false, `${onde}: no celular, só a lista`)
          }
        }
        if (nome === 'lista-guardado') {
          const cartao = main.getByRole('region', { name: 'Preciso de ajuda' })
          await cartao.getByText('Guardado com a família').waitFor()
          await cartao.getByRole('button', { name: 'Cancelar o pedido' }).waitFor()
          assert.equal(await lista.getByText('Preciso de ajuda · Sofia').count(), 2)
        }
        if (nome === 'lista-vazia') await main.getByText('Ainda não há recados.').waitFor()
        if (nome === 'lista-falha') {
          await main.getByText('Não foi possível carregar suas conversas com a equipe.').waitFor()
          await main.getByText('Não foi possível carregar as conversas de Sofia.').waitFor()
          assert.equal(await main.getByText('Não deu para ler agora').count(), 2)
          assert.equal(await main.getByText(/^\d+ novos?$/).count(), 0, `${onde}: sem número`)
        }
        if (nome === 'lista-sem-crianca') {
          assert.equal(await main.getByRole('group', { name: 'De quem' }).count(), 0)
          assert.equal(await lista.getByRole('listitem').count(), 2)
        }
        if (nome === 'conversa') {
          const conversa = main.getByRole('region', { name: 'Sobre a aula do farol' })
          await conversa.getByText('Desafio do Primeiro Jogo · A Chave do Farol, aula 2').waitFor()
          await conversa.getByRole('link', { name: 'Abrir a aula 2' }).waitFor()
          await conversa.getByText('Só você e a equipe veem esta conversa.').waitFor()
          const falar = conversa.getByRole('button', { name: 'Falar em vez de escrever' })
          assert.equal(
            (await falar.innerText()).trim(),
            'Falar em vez de escrever',
            `${onde}: o rótulo da prancha`,
          )
          assert.ok(escritas.includes('lido'), `${onde}: abrir marca como lida`)
          if (largura === 1440) {
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            await conversa
              .getByRole('textbox', { name: 'Sua resposta' })
              .fill('Funcionou, obrigada!')
            await conversa.getByRole('button', { name: 'Enviar resposta' }).click()
            await conversa.getByText('Funcionou, obrigada!').waitFor()
            await lista.getByText('Você: Funcionou, obrigada!').waitFor()
            assert.equal(escritas.at(-1), 'resposta:Funcionou, obrigada!')
          } else {
            // No celular, uma coisa por vez: a lista some, a volta aparece.
            assert.equal(await lista.isVisible(), false, `${onde}: a lista some`)
            await main
              .getByRole('link', { name: /Recados/ })
              .first()
              .waitFor()
          }
        }
        if (nome === 'conversa-crianca') {
          const conversa = main.getByRole('region', { name: 'Noite no farol, versão 2' }).first()
          await conversa
            .getByText('Você pode ler esta conversa. Só Theo e a equipe podem responder.')
            .first()
            .waitFor()
          await conversa.getByText('falado', { exact: true }).waitFor()
          assert.equal(await main.getByRole('textbox').count(), 0, `${onde}: só para ler`)
          await conversa.getByRole('button', { name: 'Carregar mensagens anteriores' }).click()
          await conversa.getByText('Comecei o farol hoje.').waitFor()
        }
        if (nome === 'conversa-crianca-pedido') {
          await main
            .getByRole('region', { name: 'O contador não para' })
            .first()
            .getByRole('button', { name: 'Cancelar o pedido' })
            .waitFor()
        }
        if (aberta && largura < 768)
          assert.equal(await lista.isVisible(), false, `${onde}: a lista some no celular`)
        if (largura < 768) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        if (largura < 768) {
          await page.setViewportSize({
            width: largura,
            height: await page.evaluate(() => document.documentElement.scrollHeight),
          })
          await page.evaluate(() => window.scrollTo(0, 0))
        }
        if (!(largura === 1440 && ['lista', 'conversa'].includes(nome)))
          await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
        if (nome === 'conversa-falha') {
          await main.getByRole('button', { name: 'Marcar como lida' }).click()
          await main.getByText('1 novo', { exact: true }).waitFor({ state: 'detached' })
        }
        if (nome === 'conversa-envio') {
          await main.getByRole('button', { name: 'Enviar resposta' }).click()
          await main.getByText('Resposta enviada.').waitFor()
          assert.equal(operacao, null)
          assert.equal(await main.getByRole('textbox').inputValue(), '')
          await page.screenshot({ path: join(artifacts, `enviada-${largura}.png`), fullPage: true })
        }
      }
    }

    // A prancha aberta no mesmo navegador, para olhar lado a lado.
    const prancha = await page.context().newPage()
    await prancha.setViewportSize({ width: 1440, height: 1000 })
    await prancha.goto(pathToFileURL(join(TELAS, 'Recados.dc.html')).href, {
      waitUntil: 'domcontentloaded',
    })
    await prancha.waitForTimeout(300)
    await prancha.screenshot({ path: join(artifacts, 'prancha-Recados.png'), fullPage: true })
    await prancha.close()
  },
)
console.log('mesa-recados: ok')
