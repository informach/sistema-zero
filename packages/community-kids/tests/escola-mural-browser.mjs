import assert from 'node:assert/strict'
import { join } from 'node:path'
import { captureWidths, runSchoolTabletBrowser, SESSAO } from './fixtures/school-tablet-runner.mjs'
import { POST_FAROL, POST_MEU_MUDOU, POST_NAVE, wallApi } from './fixtures/school-wall-data.mjs'

// C4 (K5): o Mural da escola no tablet com o BFF do mural (transporte controlado: NÃO é aceite do
// serviço das escolas, do hub nem do Members, que têm provas próprias). Os jogos aprovados com o
// apelido do crachá, as abas Todos, Minha turma e Meus (com a situação), "Publicar meu jogo" leva à
// aula, jogar abre o jogo conferido pelo BFF e a recusa aparece em texto. Toda chamada leva a prova
// da sessão do crachá. Revisão do C4: "Ver mais" traz a segunda página com o cursor e o próprio
// envio que mudou depois do envio também pode sair.
await runSchoolTabletBrowser(
  {
    artifacts: 'escola-k5-mural',
    // O executor chama `overrides(path, method, body, search)`; o BFF falso do mural lê a busca.
    overrides: (path, method, _body, search) => wallApi(path, method, search),
  },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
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
    assert.equal(await page.getByRole('button', { name: 'Jogar' }).count(), 3)
    assert.equal(await page.getByRole('button', { name: 'Ver mais' }).count(), 0)

    // "Publicar meu jogo" explica o caminho pela aula (a professora olha antes).
    await page.getByRole('button', { name: 'Publicar meu jogo' }).click()
    await page.getByText(/Mandar para o mural da escola/).waitFor()

    // Minha turma e Meus (com a situação e o motivo da professora).
    await page.getByRole('button', { name: 'Minha turma' }).click()
    await page.waitForFunction(() => document.querySelectorAll('main li').length === 1)
    await page.getByRole('button', { name: 'Meus' }).click()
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
    await page.getByRole('button', { name: 'Todos' }).click()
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
    console.log('OK: K5 mural da escola com os jogos aprovados, as abas e o jogo aberto.')
  },
)
