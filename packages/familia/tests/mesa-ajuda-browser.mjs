import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { alvosDeToque, letraMinima, semRolagemLateral } from './fixtures/mesa-lote6-medidas.mjs'

// A Ajuda com as fontes, o portal e a moldura reais. O servidor local simula os chamados.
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
  ['ajuda-acesso', '/ajuda?fila=acesso_conta_compra'],
  ['ajuda-financeiro', '/ajuda?canal=financeiro'],
  ['ajuda-denuncia', '/ajuda?fila=denuncia_comunidade'],
  ['ajuda-dados', '/ajuda?canal=privacidade'],
  ['ajuda-anteriores', '/ajuda?variacao=anteriores'],
  ['ajuda-chamado', `/ajuda?chamado=${CHAMADO}`],
]

const leituras = []
let enviado = null
let chave = null
let falhaDetalhe = false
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
      if (caminho === '/api/helpdesk/portal/tickets' && _request.method === 'POST') {
        let body = ''
        for await (const chunk of _request) body += chunk
        const dados = JSON.parse(body)
        assert.equal(dados.purpose, 'financial')
        assert.ok(!dados.category)
        if (!chave) {
          chave = dados.idempotencyKey
          return send({ error: { code: 'FAIL' } }, 503)
        }
        assert.equal(chave, dados.idempotencyKey)
        chave = null
        enviado = {
          ...EXEMPLO.chamados[0],
          id: '70000000-0000-4000-8000-000000000003',
          purpose: 'financial',
          category: null,
          status: 'new',
          subject: dados.subject,
        }
        return send({
          ticket: enviado,
          message: {
            id: 'm1',
            authorKind: 'customer',
            createdAt: enviado.createdAt,
            bodyText: dados.body,
            citations: [],
            direction: 'inbound',
          },
        })
      }
      if (enviado && caminho.includes(enviado.id))
        return send({ ticket: enviado, messages: [], hasOlder: false, hasMore: false })
      if (caminho === '/api/helpdesk/portal/tickets') {
        if (url.searchParams.get('cursor') === 'mais')
          return send({ items: EXEMPLO.chamados, total: 2, hasMore: false, nextCursor: null })
        leituras.push(url.searchParams.get('limit'))
        return send({
          items: enviado ? [enviado, ...EXEMPLO.chamados] : EXEMPLO.chamados,
          total: enviado ? 3 : 2,
          hasMore: false,
          nextCursor: null,
        })
      }
      if (falhaDetalhe && caminho.endsWith(CHAMADO)) {
        falhaDetalhe = false
        return send({ error: { code: 'FAIL' } }, 503)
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
    const main = page.locator('main')
    async function foto(nome, largura) {
      const onde = `${nome} a ${largura}`
      await semRolagemLateral(page, onde)
      await alvosDeToque(page, onde)
      await letraMinima(page, onde)
      if (largura < 768)
        await page.setViewportSize({
          width: largura,
          height: await page.evaluate(() => document.documentElement.scrollHeight),
        })
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({
        path: join(artifacts, `${nome}-${largura}.png`),
        fullPage: true,
      })
    }
    let fontes = false
    for (const [nome, caminho] of TELAS_DA_PROVA) {
      for (const largura of [1440, 390, 320]) {
        enviado = null
        await page.setViewportSize({ width: largura, height: 900 })
        await page.goto(origin + caminho)
        await main.getByRole('heading', { level: 1 }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const falar = main.locator('#falar')
        const tela = main.getByRole('region', { name: 'Quando a equipe pode ver a tela do Kids?' })
        const chamados = main.locator('#chamados')
        const campo = main.getByRole('searchbox')
        if (nome === 'ajuda') {
          assert.equal(await main.getByRole('search').getAttribute('action'), '/como-fazer')
          assert.equal(
            await main
              .getByRole('region', { name: 'Guias por assunto' })
              .getByRole('listitem')
              .count(),
            8,
          )
          assert.equal(await falar.getByRole('listitem').count(), 4)
          await falar.getByRole('link', { name: 'Pedido sobre os seus dados' }).waitFor()
          await chamados.getByText('Aguardando você', { exact: true }).waitFor()
          assert.equal(await tela.getByText('Desligado', { exact: true }).count(), 2)
          assert.equal(
            await tela.getByRole('link', { name: 'Ver autorizações de Theo' }).getAttribute('href'),
            `/minha-familia/crianca/${THEO}?aba=autorizacoes`,
          )
          await foto(nome, largura)
          await campo.fill('limite')
          await main.getByText('4 resultados').first().waitFor()
          await main.getByText('Passo a passo · Primeiros passos').waitFor()
          await main.getByText('Pergunta · Conta e acesso').waitFor()
          await foto('busca', largura)
          await campo.fill('xxyz')
          await main.getByText('Escolher assunto do chamado').waitFor()
          await foto('sem-resultado', largura)
          await main.getByRole('button', { name: 'Limpar busca' }).click()
          await main.getByText(/Como recupero uma criação/).click()
          await main.getByText(/30 dias/).waitFor()
          await foto('crianca', largura)
          await main.getByText(/Como recupero uma criação/).click()
          await main.getByText(/Como acompanho uma criança/).click()
          await foto('aparelhos', largura)
          await main.getByText(/Como acompanho uma criança/).click()
          await falar.getByRole('link', { name: /Problema técnico/ }).click()
          await main.getByRole('heading', { name: 'Abrir chamado' }).waitFor()
          assert.equal(new URL(page.url()).searchParams.get('fila'), 'incidente_tecnico')
          const antes = leituras.length
          await main.getByRole('button', { name: 'Voltar aos chamados' }).click()
          await chamados.getByRole('heading', { name: 'Seus chamados' }).waitFor()
          await main.getByRole('button', { name: 'Atualizar' }).waitFor()
          assert.equal(leituras.length, antes + 1)
          assert.equal(leituras.at(-1), '50')
          falhaDetalhe = true
          await chamados.getByRole('link', { name: /tablet do Theo/ }).click()
          await falar.getByRole('button', { name: 'Tentar de novo' }).click()
          await falar.getByText(/confira o código/).waitFor()
          await page.goBack()
          await chamados.getByRole('heading', { name: 'Seus chamados' }).waitFor()
          await page.goForward()
          await falar.getByText(/confira o código/).waitFor()
          continue
        }
        if (nome === 'ajuda-ligado') {
          await tela.getByText('Ligado', { exact: true }).waitFor()
          await tela.getByText(/Ana consultou o perfil ontem/).waitFor()
          await tela.getByText('Sem permissão', { exact: true }).waitFor()
          assert.equal(
            await tela.getByRole('link', { name: 'Ver autorizações de Sofia' }).count(),
            0,
          )
        }
        if (nome === 'ajuda-falha') {
          await chamados.getByText(/Você ainda pode abrir/).waitFor()
          assert.equal(await falar.getByRole('listitem').count(), 4)
          await campo.fill('cobranca')
          await main.getByText(/Como confiro uma cobrança/).waitFor()
        }
        if (nome === 'ajuda-vazia') {
          assert.equal(await tela.count(), 0)
          await chamados.getByText(/Você ainda não abriu/).waitFor()
          await foto(nome, largura)
          for (const [label, slug, alvo] of [
            [/Onde encontro o curso/, 'curso', '/aprender?acesso=liberados'],
            [/Posso usar o Família/, 'adulto', '/criar'],
            [/Como tiro uma dúvida/, 'recados', '/recados?de=voce&assunto=lesson_section'],
            [/Como volto a uma criação/, 'criar', '/criar'],
            [/Onde posso trocar/, 'comunidade', '/comunidade'],
          ]) {
            const pergunta = main.locator('summary').filter({ hasText: label })
            await pergunta.click()
            assert.equal(await main.locator(`details[open] a[href="${alvo}"]`).count(), 1)
            await foto(slug, largura)
            await pergunta.click()
          }
          continue
        }
        if (nome === 'ajuda-anteriores') {
          await chamados.getByText('Ver chamados anteriores').click()
          await chamados.getByText('Cobrança de novembro').waitFor()
          assert.equal(await chamados.getByRole('listitem').count(), 2)
        }
        if (nome === 'ajuda-chamado') await falar.getByText(/confira o código/).waitFor()
        const canais = {
          'ajuda-financeiro': 'financial',
          'ajuda-denuncia': 'safety',
          'ajuda-dados': 'privacy',
          'ajuda-acesso': 'support',
          'ajuda-fila': 'support',
        }
        if (canais[nome]) {
          await falar.getByRole('heading', { name: 'Abrir chamado' }).waitFor()
          assert.equal(
            await falar.getByRole('combobox', { name: 'Canal' }).inputValue(),
            canais[nome],
          )
          if (canais[nome] === 'support')
            assert.equal(
              await falar.locator('#support-category').inputValue(),
              nome === 'ajuda-fila' ? 'problema_tecnico' : 'curso_acesso',
            )
        }
        await foto(nome, largura)
        if (nome === 'ajuda-chamado') {
          const titulo = await falar.locator('#support-title').boundingBox()
          assert.ok(titulo.width > largura * 0.5 || largura >= 768, 'título do chamado no celular')
          await falar.locator('#support-reply').fill('Consegui abrir a tela de aparelhos.')
          await falar.getByRole('button', { name: 'Atualizar a conversa' }).click()
          await falar
            .getByRole('button', { name: 'Atualizar a conversa', disabled: false })
            .waitFor()
          assert.equal(
            await falar.locator('#support-reply').inputValue(),
            'Consegui abrir a tela de aparelhos.',
          )
        }
        if (nome === 'ajuda-acesso') {
          await falar.locator('#support-category').selectOption('pagamento_reembolso')
          assert.equal(await falar.locator('#support-purpose').inputValue(), 'financial')
        }
        if (nome === 'ajuda-financeiro') {
          await falar.locator('#support-subject').fill('Dúvida sobre minha renovação')
          await falar.locator('#support-first-message').fill('Onde posso conferir a próxima data?')
          page.once('dialog', (d) => d.dismiss())
          await falar.getByRole('button', { name: 'Cancelar', exact: true }).click()
          assert.equal(
            await falar.locator('#support-subject').inputValue(),
            'Dúvida sobre minha renovação',
          )
          const enviar = falar.getByRole('button', { name: 'Enviar chamado' })
          await enviar.click()
          await falar.getByRole('alert').waitFor()
          assert.equal(
            await falar.locator('#support-first-message').inputValue(),
            'Onde posso conferir a próxima data?',
          )
          await foto('envio-falhou', largura)
          await enviar.click()
          await falar.getByText(/Chamado enviado/).waitFor()
          assert.equal(new URL(page.url()).searchParams.get('chamado'), enviado.id)
          await foto('enviado', largura)
          await falar.getByRole('button', { name: 'Voltar aos chamados' }).click()
          await chamados.getByText('Dúvida sobre minha renovação').waitFor()
        }
      }
    }
    if (process.env.QA_COMPARAR_PRANCHA !== '0') {
      const prancha = await page.context().newPage()
      await prancha.setViewportSize({ width: 1440, height: 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, 'Ajuda.dc.html')).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, 'prancha-Ajuda.png'), fullPage: true })
      await prancha.close()
    }
    assert.ok(SOFIA)
  },
)
console.log('mesa-ajuda: ok')
