import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'
import {
  CORRIDA,
  FAROL,
  FP_FAROL,
  GAME,
  NO_MURAL,
  POST_CORRIDA,
  POST_FAROL,
  POST_NO_MURAL,
  POST_PIZZA,
  POST_TARTARUGA,
  PRO_GAME,
  PYTHON_GAME,
  proArtifact,
  TARTARUGA,
  VIEWER,
} from './fixtures/mural-data.mjs'

/** D2: a frase da extensão em construção (a mesma do core). */
const UNRELEASED =
  'Este projeto usa uma ferramenta que ainda está em construção e não pode ser publicado nem copiado por enquanto. O projeto foi preservado.'

// C4 (Sistema Zero Escola, S03), P2 aba "Mural da turma": os jogos esperando a professora com o
// nome do cadastro e o apelido do mural, o jogo que mudou depois do envio em texto, aprovar com a
// versão que ela vê, não aprovar com o motivo, tirar do mural e jogar (o jogo conferido pelo BFF
// abre num quadro; a recusa aparece em texto). O BFF é falso: não qualifica o serviço das escolas,
// o hub nem o Members, que têm provas próprias. Revisão do C4: o número da aba conta o jogo que
// mudou (a lista diz em texto) e ele pode ser não aprovado, sem aprovar nem jogar. D2: o jogo de
// Python pede o ambiente ao BFF do mural (só o envio) e o do Pro abre o artefato isolado que o BFF
// compilou; o jogo com a extensão em construção (o Multiplayer escondido) recusa em texto.
const decisions = []
/** D2: os pedidos de jogar, do ambiente e do Pro, com o corpo (a prova confere o que saiu). */
const plays = []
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
      const game = /^\/api\/escola\/mural\/([0-9a-f-]+)\/(jogar|ambiente|pro)$/.exec(url.pathname)
      if (game && request.method === 'POST')
        plays.push({ id: game[1], op: game[2], body: await bodyOf(request) })
      if (url.pathname === `/api/escola/mural/${POST_FAROL}/jogar` && request.method === 'POST')
        return send({ post: FAROL, project: GAME, viewerId: VIEWER })
      if (url.pathname === `/api/escola/mural/${POST_PIZZA}/jogar` && request.method === 'POST')
        return send(
          { error: { code: 'SCHOOL_WALL_UNRELEASED_EXTENSION', message: UNRELEASED } },
          409,
        )
      if (url.pathname === `/api/escola/mural/${POST_TARTARUGA}/jogar` && request.method === 'POST')
        return send({ post: TARTARUGA, project: PYTHON_GAME, viewerId: VIEWER })
      // O BFF falso não tem os bytes do catálogo do ambiente: 503 (a prova confere o pedido).
      if (
        url.pathname === `/api/escola/mural/${POST_TARTARUGA}/ambiente` &&
        request.method === 'POST'
      )
        return send({ error: { code: 'SCHOOL_WALL_RUNTIME_UNAVAILABLE' } }, 503)
      if (url.pathname === `/api/escola/mural/${POST_CORRIDA}/jogar` && request.method === 'POST')
        return send({ post: CORRIDA, project: PRO_GAME, viewerId: VIEWER })
      if (url.pathname === `/api/escola/mural/${POST_CORRIDA}/pro` && request.method === 'POST')
        return send({ artifact: proArtifact(`http://${request.headers.host}`) })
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
    // D2: no mural também o jogo de Python e o do Pro.
    assert.equal(await page.getByRole('button', { name: 'Tirar do mural' }).count(), 3)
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
    await pizza.getByText(UNRELEASED).waitFor()
    await farol.getByRole('button', { name: 'Jogar' }).click()
    await page.locator('iframe[title="O farol que pisca"]').waitFor({ timeout: 60_000 })
    await capture('mural-turma-jogo')
    await farol.getByRole('button', { name: 'Fechar o jogo' }).click()
    assert.equal(await page.locator('iframe[title="O farol que pisca"]').count(), 0)

    // D2: o Python pede o ambiente ao BFF do mural, só com o envio; o BFF falso não tem o catálogo
    // e responde 503, e a tela diz em texto.
    const tartaruga = page.locator('.escola-row', { hasText: 'A tartaruga que desenha' })
    await tartaruga.getByRole('button', { name: 'Jogar' }).click()
    await tartaruga.getByText('Não deu para abrir este jogo agora.').waitFor({ timeout: 60_000 })
    assert.deepEqual(
      plays.filter((play) => play.id === POST_TARTARUGA),
      [
        { id: POST_TARTARUGA, op: 'jogar', body: {} },
        { id: POST_TARTARUGA, op: 'ambiente', body: {} },
      ],
    )

    // D2: o Pro abre no quadro isolado, com o artefato que o BFF compilou da versão do envio.
    const corrida = page.locator('.escola-row', { hasText: 'A corrida no Pro' })
    await corrida.getByRole('button', { name: 'Jogar' }).click()
    const frame = page.locator('iframe[src$="/index.html"]')
    await frame.waitFor({ timeout: 60_000 })
    assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts allow-pointer-lock')
    assert.ok((await frame.getAttribute('src'))?.includes(`/v1/artifacts/`))
    assert.deepEqual(
      plays.filter((play) => play.id === POST_CORRIDA).map((play) => [play.op, play.body]),
      [
        ['jogar', {}],
        ['pro', {}],
      ],
    )
    await capture('mural-turma-jogo-pro')
    await corrida.getByRole('button', { name: 'Fechar o jogo' }).click()

    // Tirar do mural pede a confirmação.
    const noMural = page.locator('.escola-row', { hasText: 'A chave do farol' })
    await noMural.getByRole('button', { name: 'Tirar do mural' }).click()
    await noMural.getByRole('button', { name: 'Sim, tirar do mural' }).click()
    await page.getByText('"A chave do farol" saiu do mural.').waitFor()
    assert.equal(decisions.at(-1)?.body.decision, 'retirar')
    console.log(
      'OK: P2 mural da turma com aprovar, não aprovar, tirar e jogar (Clássico, Python e Pro).',
    )
  },
)
