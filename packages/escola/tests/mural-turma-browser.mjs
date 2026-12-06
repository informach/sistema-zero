import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'
import {
  FAROL,
  FP_FAROL,
  GAME,
  NO_MURAL,
  POST_FAROL,
  POST_NO_MURAL,
  POST_PIZZA,
} from './fixtures/mural-data.mjs'

// C4 (Sistema Zero Escola, S03), P2 aba "Mural da turma": os jogos esperando a professora com o
// nome do cadastro e o apelido do mural, o jogo que mudou depois do envio em texto, aprovar com a
// versão que ela vê, não aprovar com o motivo, tirar do mural e jogar (o jogo conferido pelo BFF
// abre num quadro; a recusa aparece em texto). O BFF é falso: não qualifica o serviço das escolas,
// o hub nem o Members, que têm provas próprias. Revisão do C4: o número da aba conta o jogo que
// mudou (a lista diz em texto) e ele pode ser não aprovado, sem aprovar nem jogar.
const decisions = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/mural-turma-browser.tsx',
    artifacts: 'p2-mural-turma',
    // O jogo traz o player do Estúdio: em pedaços, como a aula (A4).
    splitting: true,
    async api(request, url, send) {
      const decision = /^\/api\/escola\/mural\/([0-9a-f-]+)\/decisao$/.exec(url.pathname)
      if (decision && request.method === 'POST') {
        decisions.push({ id: decision[1], body: await bodyOf(request) })
        const post = decision[1] === POST_NO_MURAL ? NO_MURAL : FAROL
        return send({ post })
      }
      if (url.pathname === `/api/escola/mural/${POST_FAROL}/jogar` && request.method === 'POST')
        return send({ post: FAROL, project: GAME })
      if (url.pathname === `/api/escola/mural/${POST_PIZZA}/jogar` && request.method === 'POST')
        return send(
          {
            error: {
              code: 'SCHOOL_WALL_ONLY_JAVASCRIPT',
              message: 'Por enquanto, só jogos de blocos e JavaScript vão para o mural da escola.',
            },
          },
          409,
        )
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: '5º B · 22 alunos' }).waitFor()
    const tab = page.getByRole('link', { name: 'Mural da turma · 3' })
    assert.equal(await tab.getAttribute('aria-current'), 'page')
    await page.getByRole('heading', { name: 'Esperando você' }).waitFor()
    await page.getByText('Bruno Tavares · no mural como Bruno T. · enviado em 09/03').waitFor()
    await page.getByText('O jogo mudou depois do envio. O aluno precisa mandar de novo.').waitFor()
    await page.getByRole('heading', { name: 'No mural' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Aprovar', exact: true }).count(), 2)
    assert.equal(await page.getByRole('button', { name: 'Tirar do mural' }).count(), 1)
    // Revisão do C4: o jogo que mudou só pode ser não aprovado; a lista diz que ele conta.
    await page.getByText('1 jogo desta lista mudou depois do envio.', { exact: false }).waitFor()
    const mudou = page.locator('.escola-row', { hasText: 'A nave que desvia' })
    assert.deepEqual(await mudou.getByRole('button').allTextContents(), ['Não aprovar'])
    await capture('mural-turma')

    // Não aprovar com o motivo que o aluno lê.
    const pizza = page.locator('.escola-row', { hasText: 'Pizzaria das frações' })
    await pizza.getByRole('button', { name: 'Não aprovar' }).click()
    await pizza.getByLabel('Motivo (opcional, o aluno lê)').fill('Falta o placar.')
    await capture('mural-turma-motivo')
    await pizza.getByRole('button', { name: 'Sim, não aprovar' }).click()
    await page.getByText('"Pizzaria das frações" não foi aprovado.', { exact: false }).waitFor()

    // Aprovar leva a versão que a professora vê.
    const farol = page.locator('.escola-row', { hasText: 'O farol que pisca' })
    await farol.getByRole('button', { name: 'Aprovar', exact: true }).click()
    await page.getByText('"O farol que pisca" está no mural da escola.').waitFor()
    assert.deepEqual(decisions.slice(0, 2), [
      {
        id: POST_PIZZA,
        body: {
          decision: 'recusar',
          revision: 1,
          contentFingerprint: `v2:${'b'.repeat(64)}`,
          reason: 'Falta o placar.',
        },
      },
      { id: POST_FAROL, body: { decision: 'aprovar', revision: 3, contentFingerprint: FP_FAROL } },
    ])
    assert.ok(
      (await page.evaluate(() => window.__escolaRefreshes ?? 0)) >= 2,
      'a página lê de novo depois de decidir',
    )

    // Jogar: a recusa em texto; o jogo do Bruno abre num quadro.
    await pizza.getByRole('button', { name: 'Jogar' }).click()
    await pizza
      .getByText('Por enquanto, só jogos de blocos e JavaScript vão para o mural da escola.')
      .waitFor()
    await farol.getByRole('button', { name: 'Jogar' }).click()
    await page.locator('iframe[title="O farol que pisca"]').waitFor({ timeout: 60_000 })
    await capture('mural-turma-jogo')
    await farol.getByRole('button', { name: 'Fechar o jogo' }).click()
    assert.equal(await page.locator('iframe[title="O farol que pisca"]').count(), 0)

    // Tirar do mural pede a confirmação.
    const noMural = page.locator('.escola-row', { hasText: 'A chave do farol' })
    await noMural.getByRole('button', { name: 'Tirar do mural' }).click()
    await noMural.getByRole('button', { name: 'Sim, tirar do mural' }).click()
    await page.getByText('"A chave do farol" saiu do mural.').waitFor()
    assert.equal(decisions.at(-1)?.body.decision, 'retirar')
    console.log('OK: P2 mural da turma com aprovar, não aprovar, tirar e jogar.')
  },
)
