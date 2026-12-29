import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// P1-14: os pedidos de ajuda das crianças na tela real dos Recados do Família (Mesa da família,
// lote 6; antes em `/minha-familia/recados`), CSS e fontes reais. A central de ajuda da criança
// continua no Kids: `packages/community-kids/tests/help-routing-browser.mjs`. Transporte
// controlado: NÃO é aceite do roteamento, do Auth ou do SQL (provas próprias).
const EXEMPLO = JSON.parse(
  execFileSync(
    'bun',
    [
      '-e',
      `import * as e from './tests/fixtures/recados-exemplo.ts'
process.stdout.write(JSON.stringify({
  ids: { CONTA: e.CONTA, THEO: e.THEO, SOFIA: e.SOFIA, NOITE: e.NOITE, CONTADOR: e.CONTADOR, GUARDADO: e.GUARDADO },
  guardado: e.pedidoGuardado(),
  cancelado: e.conversaDaCrianca(e.CONTADOR, { title: 'O contador não para', contextType: 'general', workflowStatus: 'resolved', lastMessageAt: '2026-12-14T19:30:00.000Z', createdAt: '2026-12-14T19:30:00.000Z', lastMessageSequence: 2, withdrawable: false }),
}))`,
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  ),
)
const { CONTA, THEO, SOFIA, NOITE, CONTADOR, GUARDADO } = EXEMPLO.ids
const posts = []
const leituras = []
async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/help-routing-browser.tsx',
    artifacts: 'ajuda-recados-pais',
    sessionId: CONTA,
    async api(request, url, send) {
      if (request.method === 'POST') posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === `/api/familia/children/${SOFIA}/pedidos-de-ajuda/${GUARDADO}/cancelar`)
        return send({ ...EXEMPLO.guardado, state: 'canceled', pendingReason: null, body: null })
      if (url.pathname === `/api/familia/children/${SOFIA}/recados/${CONTADOR}/cancelar`)
        return send(EXEMPLO.cancelado)
      if (url.pathname === '/api/familia/recados') {
        leituras.push(
          JSON.parse(Buffer.from(url.searchParams.get('cursor'), 'base64url').toString()),
        )
        return send({
          itens: [],
          seguinte: { criancas: {} },
          falhas: { adulto: false, criancas: [], pedidos: [] },
        })
      }
      return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    async function capture(name) {
      for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 })
        await assertFonts()
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `rolagem lateral em ${name} com ${width}px`,
        )
        await page.screenshot({
          path: join(artifacts, `${name}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
    }
    await page.goto(`${origin}/recados`)
    const lista = page.getByRole('region', { name: 'Conversas' })
    // Origem e quem atende: o assunto e a criança em cada linha, e o pedido que espera a equipe.
    await lista.getByText('Projeto enviado · Theo').first().waitFor()
    await lista.getByText('Na aula 3 de Desafio do Primeiro Jogo').waitFor()
    const guardado = page.getByRole('region', { name: 'Preciso de ajuda' })
    await guardado.getByText('Guardado com a família').waitFor()
    await guardado.getByText(/ainda não chegou à equipe/).waitFor()
    await capture('pais-recados')

    await page.setViewportSize({ width: 1440, height: 1000 })
    // O pedido guardado: cancela pela versão, e a lista relê os pedidos da Sofia.
    await guardado.getByRole('button', { name: 'Cancelar o pedido' }).click()
    await guardado.getByRole('button', { name: 'Sim, cancelar pedido' }).click()
    await page.getByText('Pedido cancelado.', { exact: true }).waitFor()
    assert.deepEqual(posts.at(-1), {
      path: `/api/familia/children/${SOFIA}/pedidos-de-ajuda/${GUARDADO}/cancelar`,
      body: { expectedVersion: 1 },
    })
    assert.deepEqual(leituras.at(-1), { pedidos: [SOFIA] })
    // O pedido já entregue, que a equipe ainda não respondeu: pelo estado que o responsável viu.
    const contador = page.getByRole('region', { name: 'O contador não para' })
    await contador.getByRole('button', { name: 'Cancelar o pedido' }).click()
    await contador.getByRole('button', { name: 'Sim, cancelar pedido' }).click()
    await lista
      .getByRole('link', { name: /O contador não para/ })
      .getByText('Aguardando a equipe')
      .waitFor({ state: 'detached' })
    assert.deepEqual(posts.at(-1), {
      path: `/api/familia/children/${SOFIA}/recados/${CONTADOR}/cancelar`,
      body: { expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' } },
    })

    // A conversa da criança: só para ler, com quem escreve e o "falado".
    await page.goto(`${origin}/recados/crianca/${THEO}/${NOITE}`)
    await page
      .getByText('Você pode ler esta conversa. Só Theo e a equipe podem responder.')
      .first()
      .waitFor()
    await page.getByText('Experimente deixar a chave num lugar mais escondido.').last().waitFor()
    await page.getByText('falado', { exact: true }).waitFor()
    assert.equal(await page.getByRole('textbox').count(), 0)
    await capture('pais-recados-conversa')
    console.log(
      'OK: pedidos das crianças nos Recados (origem, guardado e entregue cancelados, conversa só para ler), em cinco larguras sem rolagem lateral.',
    )
  },
)
