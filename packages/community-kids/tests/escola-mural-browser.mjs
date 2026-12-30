import assert from 'node:assert/strict'
import { join } from 'node:path'
import { captureWidths, runSchoolTabletBrowser, SESSAO } from './fixtures/school-tablet-runner.mjs'
import {
  POST_FAROL,
  POST_MEU_MUDOU,
  POST_NAVE,
  POST_PRO,
  POST_TARTARUGA,
  wallApi,
  wallProArtifact,
} from './fixtures/school-wall-data.mjs'

// C4 (K5): o Mural da escola no tablet com o BFF do mural (transporte controlado: NÃO é aceite do
// serviço das escolas, do hub nem do Members, que têm provas próprias). Os jogos aprovados com o
// apelido do crachá, as abas Todos, Minha turma e Meus (com a situação), "Publicar meu jogo" leva à
// aula, jogar abre o jogo conferido pelo BFF e a recusa aparece em texto. Toda chamada leva a prova
// da sessão do crachá. Revisão do C4: "Ver mais" traz a segunda página com o cursor e o próprio
// envio que mudou depois do envio também pode sair. D2: o jogo de Python pede o ambiente ao BFF do
// mural (só o envio, com a prova da sessão) e o do Pro abre o artefato isolado que o BFF compilou.
/** A origem da prova (o artefato do Pro é servido por ela); conhecida só depois de subir. */
let proofOrigin = 'http://127.0.0.1'
await runSchoolTabletBrowser(
  {
    artifacts: 'escola-k5-mural',
    // O executor chama `overrides(path, method, body, search)`; o BFF falso do mural lê a busca.
    overrides: (path, method, _body, search) => wallApi(path, method, search, proofOrigin),
  },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    proofOrigin = origin
    await page.goto(`${origin}/escola/mural`)
    await page.getByRole('heading', { name: 'Mural da Escola Ipê Amarelo' }).waitFor()
    await page.getByText('O farol que pisca').waitFor()
    assert.equal(await page.getByText('Cometa B.').count(), 1)
    assert.equal(await page.getByText('Estrela M.').count(), 1)
    assert.equal(await page.getByText('O mural da escola ainda não abriu').count(), 0)
    assert.equal(await page.getByRole('button', { name: 'Jogar' }).count(), 2)
    await captureWidths(page, artifacts, assertFonts, 'mural')

    // Revisão do C4: "Ver mais" leva o cursor do hub e soma a segunda página à primeira (o BFF
    // falso só devolve "O robô que dança" com o cursor `CURSOR_TODOS`).
    await page.setViewportSize({ width: 1024, height: 1000 })
    await page.getByRole('button', { name: 'Ver mais' }).click()
    await page.getByText('O robô que dança').waitFor()
    // D2: a segunda página traz também o jogo de Python e o do Pro.
    await page.getByText('A tartaruga que desenha').waitFor()
    await page.getByText('A corrida no Pro').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Jogar' }).count(), 5)
    assert.equal(await page.getByRole('button', { name: 'Ver mais' }).count(), 0)

    // "Publicar meu jogo" explica o caminho pela aula (a professora olha antes).
    await page.getByRole('button', { name: 'Publicar meu jogo' }).click()
    await page.getByText(/Mandar para o mural da escola/).waitFor()

    // Minha turma e Meus (com a situação e o motivo da professora).
    await page.getByRole('tab', { name: 'Minha turma' }).click()
    await page.waitForFunction(() => document.querySelectorAll('main li').length === 1)
    await page.getByRole('tab', { name: 'Meus' }).click()
    await page.getByText('Esperando a professora').waitFor()
    await page.getByText('A professora não aprovou').waitFor()
    await page.getByText('Falta o farol apagar quando recomeça.').waitFor()
    // Revisão do C4: o envio que mudou depois do envio também sai ("Tirar meu envio").
    await page.getByText('Mudou depois do envio. Mande de novo pela aula.').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Tirar meu envio' }).count(), 2)
    await page
      .locator('li', { hasText: 'A pista de corrida' })
      .getByRole('button', { name: 'Tirar meu envio' })
      .click()
    await page.getByText(/Seu envio saiu do mural/).waitFor()
    assert.ok(posts.some((p) => p.path === `/api/escola/mural/${POST_MEU_MUDOU}/cancelar`))
    await page.screenshot({
      path: join(artifacts, 'mural-meus-1024.png'),
      fullPage: true,
      animations: 'disabled',
    })
    const lists = posts.filter((p) => p.path === '/api/escola/mural')
    assert.ok(lists.length >= 3, 'a lista foi lida em cada aba')
    assert.equal(
      lists.every((p) => p.session === SESSAO),
      true,
      'toda leitura leva a prova da sessão',
    )

    // Jogar: o recusado diz em texto; o aprovado abre num quadro.
    await page.getByRole('tab', { name: 'Todos' }).click()
    await page.getByText('A nave que desvia').waitFor()
    await page.getByRole('button', { name: 'Jogar' }).nth(1).click()
    await page.getByText(/Não deu para abrir este jogo agora/).waitFor()
    assert.ok(posts.some((p) => p.path === `/api/escola/mural/${POST_NAVE}/jogar`))
    await page.getByRole('button', { name: 'Voltar ao mural' }).click()
    await page.getByRole('button', { name: 'Jogar' }).first().waitFor()
    await page.getByRole('button', { name: 'Jogar' }).first().click()
    await page.locator('iframe[title="O farol que pisca"]').waitFor({ timeout: 60_000 })
    const play = posts.find((p) => p.path === `/api/escola/mural/${POST_FAROL}/jogar`)
    assert.equal(play?.method, 'POST')
    assert.equal(play?.session, SESSAO)
    await captureWidths(page, artifacts, assertFonts, 'mural-jogo')

    // D2: o Python. O BFF falso não tem os bytes do catálogo do ambiente (responde 503): a prova
    // confere que o player pediu o ambiente ao BFF do mural, só com o envio e a prova da sessão,
    // nunca à aula nem à página pública, e que a recusa aparece em texto.
    await page.getByRole('button', { name: 'Voltar ao mural' }).click()
    await page.getByRole('button', { name: 'Ver mais' }).click()
    await page.locator('li', { hasText: 'A tartaruga que desenha' }).getByRole('button').click()
    const runtimePath = `/api/escola/mural/${POST_TARTARUGA}/ambiente`
    // A recusa só aparece depois da resposta do BFF ao pedido do ambiente (gravado antes dela).
    await page.getByText(/Não deu para abrir este jogo agora/).waitFor({ timeout: 60_000 })
    const runtime = posts.find((p) => p.path === runtimePath)
    assert.equal(runtime?.method, 'POST')
    assert.equal(runtime?.session, SESSAO)
    assert.deepEqual(runtime?.body, {})
    assert.ok(posts.some((p) => p.path === `/api/escola/mural/${POST_TARTARUGA}/jogar`))
    assert.equal(
      posts.some((p) => p.path.startsWith('/api/members/') || p.path.includes('public-runtime')),
      false,
      'o mural nunca pede o ambiente da aula nem o da página pública',
    )

    // D2: o Pro abre no quadro isolado, com o artefato que o BFF compilou da versão do envio.
    // "Voltar ao mural" guarda a lista que já estava na tela: a segunda página continua ali, sem
    // pedir de novo, e o "Ver mais" some porque o hub não mandou outro cursor.
    const listReads = posts.filter((p) => p.path === '/api/escola/mural').length
    await page.getByRole('button', { name: 'Voltar ao mural' }).click()
    await page.locator('li', { hasText: 'A corrida no Pro' }).getByRole('button').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Ver mais' }).count(), 0)
    assert.equal(posts.filter((p) => p.path === '/api/escola/mural').length, listReads)
    await page.locator('li', { hasText: 'A corrida no Pro' }).getByRole('button').click()
    const artifact = wallProArtifact(origin).url
    await page.locator(`iframe[src="${artifact}"]`).waitFor({ timeout: 60_000 })
    assert.equal(
      await page.locator(`iframe[src="${artifact}"]`).getAttribute('sandbox'),
      'allow-scripts allow-pointer-lock',
    )
    // O aviso de abertura vem antes do iframe, sobre a própria superfície do jogo.
    const contraste = await page.locator('#k5-jogo').evaluate((titulo) => {
      const quadro = titulo.closest('section').querySelector('.aspect-video')
      const fundo = getComputedStyle(quadro).backgroundColor
      const texto = getComputedStyle(quadro.querySelector('[role="status"]') ?? quadro).color
      function luminancia(cor) {
        const [r, g, b] = cor.match(/\d+/g).map((canal) => {
          const c = Number(canal) / 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const a = luminancia(fundo)
      const b = luminancia(texto)
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    })
    assert.ok(contraste >= 4.5, `contraste ao abrir o jogo Pro: ${contraste}`)
    const pro = posts.find((p) => p.path === `/api/escola/mural/${POST_PRO}/pro`)
    assert.equal(pro?.method, 'POST')
    assert.equal(pro?.session, SESSAO)
    assert.deepEqual(pro?.body, {})
    await captureWidths(page, artifacts, assertFonts, 'mural-jogo-pro')
    console.log(
      'OK: K5 mural da escola com os jogos aprovados, as abas, o jogo aberto, o Python e o Pro.',
    )
  },
)
