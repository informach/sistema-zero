import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { alvosDeToque, letraMinima, semRolagemLateral } from './fixtures/mesa-lote6-medidas.mjs'

// A Ajuda da Mesa da família (lote 6), com o CSS e as fontes reais, a 1440 e a 390 px. Confere os
// blocos da prancha (o topo marinho com a busca que filtra enquanto a pessoa escreve, a contagem
// dentro da caixa e "Passo a passo · coleção" | "Pergunta · coleção", sem o JavaScript indo ao Como
// fazer; as oito coleções com o ponto colorido e "Ver todos"; "Dúvida sobre uma aula?"; "Falar com
// a equipe" com os três assuntos, "Pedido sobre os seus dados" e "Seus chamados" com Assunto, Tipo
// e Situação; "Nada muda na sua conta sem você" e a tela das crianças com "Mudar em
// Autorizações"), o chamado aberto ali mesmo pelo portal (a fila, os dados e um chamado; voltar
// relê a tabela), as variações com a chave ligada e sem permissão, com falha e vazia, a letra de no
// mínimo 15 px, os alvos de 44 px e a página sem rolagem para o lado. As fotos ficam em
// `.cache/familia-mesa/ajuda/`, ao lado da foto da prancha aberta no mesmo navegador.
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)
const EXEMPLO = JSON.parse(
  execFileSync(
    'bun',
    [
      '-e',
      `import * as a from './tests/fixtures/ajuda-exemplo.ts'
import * as r from './tests/fixtures/recados-exemplo.ts'
process.stdout.write(JSON.stringify({ CHAMADO: a.CHAMADO, CONTA: r.CONTA, THEO: r.THEO, SOFIA: r.SOFIA, chamados: a.chamados() }))`,
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  ),
)
const { CHAMADO, CONTA, THEO, SOFIA } = EXEMPLO

const TELAS_DA_PROVA = [
  ['ajuda', '/ajuda'],
  ['ajuda-ligado', '/ajuda?variacao=ligado'],
  ['ajuda-falha', '/ajuda?variacao=falha'],
  ['ajuda-vazia', '/ajuda?variacao=vazio'],
  ['ajuda-fila', '/ajuda?fila=incidente_tecnico'],
  ['ajuda-dados', '/ajuda?canal=privacidade'],
  ['ajuda-chamado', `/ajuda?chamado=${CHAMADO}`],
]

const leituras = []
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-ajuda-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'ajuda',
    sessionId: CONTA,
    async api(_request, url, send) {
      const caminho = url.pathname
      if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
      if (caminho.includes('unread')) return send({ count: 1 })
      if (caminho === '/api/helpdesk/portal/tickets') {
        leituras.push(url.searchParams.get('limit'))
        return send({ items: EXEMPLO.chamados, total: 2, hasMore: false, nextCursor: null })
      }
      if (caminho.startsWith(`/api/helpdesk/portal/tickets/${CHAMADO}`))
        return send({
          ticket: EXEMPLO.chamados[0],
          messages: [
            {
              authorKind: 'team',
              citations: [],
              id: '71000000-0000-4000-8000-000000000001',
              ticketId: CHAMADO,
              kind: 'portal',
              visibility: 'customer',
              direction: 'outbound',
              fromName: 'Equipe Sistema Zero',
              bodyText: 'Abra Minha família, Theo, Limites, e confira o código do aparelho.',
              createdAt: '2026-12-15T14:00:00.000Z',
            },
          ],
          hasOlder: false,
          olderCursor: null,
          latestCursor: null,
          hasMore: false,
        })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    for (const [nome, caminho] of TELAS_DA_PROVA) {
      for (const largura of [1440, 390]) {
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: 'Em que a gente pode ajudar' }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')
        const falar = main.getByRole('region', { name: 'Falar com a equipe' })
        const tela = main.getByRole('region', { name: 'A equipe pode ver a tela das crianças?' })

        if (nome === 'ajuda') {
          // A busca: sem o JavaScript, o formulário leva ao Como fazer.
          const busca = main.getByRole('search')
          assert.equal(await busca.getAttribute('action'), '/como-fazer')
          const destaque = main.getByRole('region', { name: 'Passo a passo em destaque' })
          assert.equal(await destaque.getByRole('listitem').count(), 8, `${onde}: oito coleções`)
          await destaque.getByRole('link', { name: 'Ver todos' }).waitFor()
          await main.getByText('Dúvida sobre uma aula?').waitFor()
          assert.equal(await falar.getByRole('listitem').count(), 3, `${onde}: três assuntos`)
          await falar.getByRole('link', { name: 'Pedido sobre os seus dados' }).waitFor()
          if (largura === 1440)
            assert.deepEqual(await falar.locator('thead th').allInnerTexts(), [
              'ASSUNTO',
              'TIPO',
              'SITUAÇÃO',
            ])
          const linha = falar.getByRole('row', { name: /Não consigo autorizar o tablet do Theo/ })
          await linha.getByText('Acesso, conta e compra').locator('visible=true').waitFor()
          await linha.getByText('Esperando você').waitFor()
          await main.getByText('Nada muda na sua conta sem você').waitFor()
          assert.equal(await tela.getByText('Desligado', { exact: true }).count(), 2)
          assert.equal(
            await tela
              .getByRole('link', { name: 'Mudar em Autorizações de Theo' })
              .getAttribute('href'),
            `/minha-familia/crianca/${THEO}?aba=autorizacoes`,
          )
          if (largura === 1440) {
            await page.screenshot({
              path: join(artifacts, `${nome}-${largura}.png`),
              fullPage: true,
            })
            await busca.getByRole('searchbox').fill('limite')
            await busca.getByText('3 resultados').waitFor()
            await main.getByText('Passo a passo · Primeiros passos').waitFor()
            await main.getByText('Pergunta · Conta e acesso').waitFor()
            assert.equal(
              await main.getByRole('link', { name: /Passo a passo · Conta e acesso/ }).count(),
              1,
            )
            await page.screenshot({ path: join(artifacts, 'ajuda-busca-1440.png') })
            await busca.getByRole('searchbox').fill('')
            // O assunto abre o portal aqui mesmo, e voltar relê a tabela.
            await falar.getByRole('link', { name: /Incidente técnico ou de dados/ }).click()
            await falar.getByRole('heading', { name: 'Abrir chamado' }).waitFor()
            assert.equal(new URL(page.url()).searchParams.get('fila'), 'incidente_tecnico')
            const antes = leituras.length
            await falar.getByRole('button', { name: 'Voltar aos chamados' }).click()
            await falar.getByRole('heading', { name: 'Seus chamados' }).waitFor()
            assert.equal(leituras.length, antes + 1, `${onde}: voltar relê os chamados`)
            assert.equal(leituras.at(-1), '50')
          }
        }
        if (nome === 'ajuda-ligado') {
          await tela.getByText('Ligado', { exact: true }).waitFor()
          await tela.getByText('Só olha, no máximo 30 minutos, com registro.').waitFor()
          await tela.getByText(/A equipe olhou ontem, Ana/).waitFor()
          await tela.getByText('Sem permissão', { exact: true }).waitFor()
          assert.equal(
            await tela.getByRole('link', { name: 'Mudar em Autorizações de Sofia' }).count(),
            0,
            `${onde}: sem permissão não leva a Autorizações`,
          )
        }
        if (nome === 'ajuda-falha') {
          assert.ok((await main.getByText('Não deu para ler agora').count()) >= 4, onde)
          await falar.getByText(/Os seus chamados não vieram/).waitFor()
          // Os assuntos continuam: abrir um chamado novo não depende da lista.
          assert.equal(await falar.getByRole('listitem').count(), 3)
        }
        if (nome === 'ajuda-vazia') {
          await falar.getByText(/Nenhum chamado ainda/).waitFor()
          assert.equal(await tela.count(), 0, `${onde}: sem criança, sem a tela das crianças`)
        }
        if (nome === 'ajuda-fila')
          await falar.getByRole('heading', { name: 'Abrir chamado' }).waitFor()
        if (nome === 'ajuda-dados') {
          await falar.getByRole('heading', { name: 'Abrir chamado' }).waitFor()
          assert.equal(await falar.getByRole('combobox', { name: 'Canal' }).inputValue(), 'privacy')
        }
        if (nome === 'ajuda-chamado')
          await falar.getByText(/confira o código do aparelho/).waitFor()

        // O portal é o compartilhado do member-shell (com o Kids): as medidas valem para a Ajuda.
        const fora = ['ajuda-fila', 'ajuda-dados', 'ajuda-chamado'].includes(nome)
        if (largura === 390) await semRolagemLateral(page, onde)
        if (!fora) {
          await alvosDeToque(page, onde)
          await letraMinima(page, onde)
        }
        if (!(largura === 1440 && nome === 'ajuda'))
          await page.screenshot({ path: join(artifacts, `${nome}-${largura}.png`), fullPage: true })
      }
    }

    const prancha = await page.context().newPage()
    await prancha.setViewportSize({ width: 1440, height: 1000 })
    await prancha.goto(pathToFileURL(join(TELAS, 'Ajuda.dc.html')).href, {
      waitUntil: 'domcontentloaded',
    })
    await prancha.waitForTimeout(300)
    await prancha.screenshot({ path: join(artifacts, 'prancha-Ajuda.png'), fullPage: true })
    await prancha.close()
    assert.ok(SOFIA)
  },
)
console.log('mesa-ajuda: ok')
