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
  mariana: e.conversaDaMariana(),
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
  ['lista-guardado', '/recados?variacao=guardado'],
  ['lista-vazia', '/recados?variacao=vazio'],
  ['lista-falha', '/recados?variacao=falha'],
  ['lista-sem-crianca', '/recados?variacao=sem-crianca'],
  ['conversa', `/recados/${FAROL}`],
  ['conversa-crianca', `/recados/crianca/${THEO}/${NOITE}`],
  ['conversa-crianca-pedido', `/recados/crianca/${SOFIA}/${CONTADOR}`],
]

const escritas = []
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
      if (caminho.includes('unread')) return send({ count: 1 })
      if (caminho === `/api/members/teacher-threads/${FAROL}`) return send(EXEMPLO.mariana)
      if (caminho === `/api/members/teacher-threads/${FAROL}/read`) {
        escritas.push('lido')
        return send({ ok: true })
      }
      if (caminho === `/api/members/teacher-threads/${FAROL}/messages`) {
        const nova = await corpo(request)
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
      for (const largura of [1440, 390]) {
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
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
            await main.getByRole('group', { name: 'Assunto' }).getByRole('button').count(),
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
            await deQuem.getByRole('button', { name: 'Theo' }).click()
            await main.getByText('Escolha uma conversa para ler').waitFor()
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
            // Carregar mais: só a fonte que ainda tem página.
            await main.getByRole('button', { name: 'Carregar mais recados' }).click()
            await lista.getByText('O farol antigo').waitFor()
            assert.equal(escritas.at(-1), `mais:${JSON.stringify({ criancas: { [THEO]: 1 } })}`)
            // Cancelar o pedido entregue, pelo estado visto.
            const sofia = main.getByRole('region', { name: 'O contador não para' })
            await sofia.getByText('Pedido de segunda').waitFor()
            await sofia.getByText('Se já resolveu sem ajuda').waitFor()
            await sofia.getByRole('button', { name: 'Cancelar o pedido' }).click()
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
          await main.getByText('As suas conversas com a equipe não vieram.').waitFor()
          await main.getByText('As conversas de Sofia não vieram.').waitFor()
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
            .getByText(
              'Conversa de Theo com a equipe. Você acompanha, só a equipe e Theo escrevem.',
            )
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
        if (aberta && largura === 390)
          assert.equal(await lista.isVisible(), false, `${onde}: a lista some no celular`)
        if (largura === 390) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        if (!(largura === 1440 && ['lista', 'conversa'].includes(nome)))
          await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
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
