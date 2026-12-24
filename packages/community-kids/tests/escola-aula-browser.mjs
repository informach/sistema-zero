import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  AULA,
  captureWidths,
  runSchoolTabletBrowser,
  SESSAO,
} from './fixtures/school-tablet-runner.mjs'

// C2 (Sistema Zero Escola): a aula da Jornada no tablet com o player comum. O player chama os
// caminhos de sempre e o documento do tablet manda tudo ao BFF do crachá (`/api/escola/membros/*`),
// com a prova da sessão. A regra real da aula decide: com o quiz por fazer, "Concluir aula" fica
// travado e o rodapé diz o que falta. "Chamar a professora" manda o recado da atividade.
// A aula não tem partes de autor: o player comum monta duas, o texto e "Faça o quiz", e o quiz abre
// pela apresentação ("Hora do desafio!" e "Começar!"), como no Kids de casa.
await runSchoolTabletBrowser(
  { artifacts: 'escola-c2-aula', overrides: () => null },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/aula/${AULA}`)
    await page.getByText('O farol acende quando a chave está com você.').waitFor()
    await page.getByRole('button', { name: 'Próxima parte' }).click()
    await page.getByText('Hora do desafio!').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Concluir aula' }).isDisabled(), true)
    await page.getByText('Passe no quiz da aula para concluir').first().waitFor()
    await page.getByRole('button', { name: 'Começar!' }).click()
    await page.getByText('Quando o farol acende?').waitFor()
    const navigation = posts.find(
      (p) =>
        p.path === `/api/escola/membros/lessons/${AULA}/navigation` && p.body?.sectionId === 'q1',
    )
    assert.ok(navigation, 'a troca de parte foi gravada pelo BFF do crachá')
    assert.equal(navigation.session, SESSAO)
    await captureWidths(page, artifacts, assertFonts, 'aula')
    await page.getByRole('button', { name: 'Chamar a professora' }).click()
    await page.getByText(/A professora foi chamada/).waitFor()
    const resume = posts.find(
      (p) => p.path === `/api/escola/membros/courses/a-chave-do-farol/lessons/${AULA}`,
    )
    assert.ok(resume, 'o player leu a aula pelo BFF do crachá')
    assert.equal(resume.session, SESSAO)
    const ajuda = posts.find((p) => p.path.endsWith('/ajuda'))
    assert.equal(ajuda.session, SESSAO)
    assert.equal(
      posts.some((p) => p.path.startsWith('/api/members/')),
      false,
      'nada vai para o BFF do Kids de casa',
    )
    await captureWidths(page, artifacts, assertFonts, 'aula-chamou')
    console.log('OK: C2 aula no player comum pelo BFF do crachá, sem rolagem lateral.')
  },
)

// C2b: a aula com o projeto Python do Estúdio no tablet. O ambiente Python sai pelo BFF do crachá
// (`/api/escola/membros/.../studio-runtime`, com a prova da sessão) e o bloco fica pronto, sem o
// "Não foi possível preparar o ambiente Python". O projeto é guardado pela sessão do crachá. D3: a
// galeria da aula escolhe entre os trabalhos desta aula (aqui não há editor do Pinta, então ela diz
// que não há trabalho guardado) e nada vai para a galeria de casa.
// A aula, o vínculo do projeto, a decisão do ambiente, os rascunhos e a análise da linguagem são
// respondidos na página (`fixtures/school-tablet-python-lesson.ts`, o mesmo módulo da montagem em
// happy-dom de `school-lesson-player.test.tsx`). O servidor da prova só grava esses pedidos: a
// resposta dele é descartada e não é o 503 de fora da prova (o diagnóstico lista só o que falta).
const AULA_PYTHON = 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2'
const BLOCO_PYTHON = 'e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2'
const ANSWERED_ON_PAGE = [
  `/api/escola/membros/courses/a-chave-do-farol/lessons/${AULA_PYTHON}`,
  `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-context`,
  `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-runtime`,
  `/api/escola/aulas/${AULA_PYTHON}/rascunhos/`,
  '/api/escola/python-language',
]
await runSchoolTabletBrowser(
  {
    artifacts: 'escola-c2b-python',
    overrides: (path) =>
      ANSWERED_ON_PAGE.some((prefix) => path === prefix || path.startsWith(prefix))
        ? { body: { answeredOnPage: true } }
        : null,
  },
  async ({ page, origin, artifacts, assertFonts, posts }) => {
    await page.goto(`${origin}/escola/aula/${AULA_PYTHON}`)
    // D3: a galeria da aula no lugar da galeria de casa.
    await page.getByRole('button', { name: 'Escolher nesta aula' }).waitFor({ timeout: 60_000 })
    // D2: o Python vai ao mural da escola com a mesma régua do Clássico (o botão no bloco).
    await page.getByRole('button', { name: 'Mandar para o mural da escola' }).waitFor()
    const runtimePath = `/api/escola/membros/lessons/${AULA_PYTHON}/blocks/${BLOCO_PYTHON}/studio-runtime`
    // O Estúdio carrega antes de pedir o ambiente. No CI o "Carregando o Estúdio..." pode durar mais
    // que a espera, e o texto do ambiente ainda não apareceu, então ele sozinho não é sinal: esperar
    // o pedido chegar ao BFF do crachá e só então esperar o ambiente ficar pronto.
    const deadline = Date.now() + 90_000
    while (!posts.some((p) => p.path === runtimePath) && Date.now() < deadline)
      await page.waitForTimeout(250)
    await page.waitForFunction(
      () =>
        !document.body.innerText.includes('Carregando o Estúdio') &&
        !document.body.innerText.includes('Abrindo o Estúdio') &&
        !document.body.innerText.includes('Preparando o jogo'),
      undefined,
      { timeout: 60_000 },
    )
    const runtime = posts.find((p) => p.path === runtimePath)
    assert.ok(runtime, 'o ambiente Python foi pedido pelo BFF do crachá')
    assert.equal(runtime.method, 'POST')
    assert.equal(runtime.session, SESSAO)
    assert.equal(runtime.body.subject.id, `sz-lesson-studio-${SESSAO}-${BLOCO_PYTHON}`)
    // Pronto, e continua pronto: o erro de preparar o ambiente não aparece.
    await page.waitForTimeout(1_000)
    assert.equal(await page.getByText(/Não foi possível preparar o ambiente Python/).count(), 0)
    assert.equal(await page.getByText(/Seu acesso mudou/).count(), 0)
    assert.equal(await page.getByRole('button', { name: /Compartilhar/ }).count(), 0)
    // D3: a galeria abre a lista DESTA aula; a aula não tem editor do Pinta, então não há o que
    // escolher, e nada vai para a galeria de casa nem para a entrega.
    await page.getByRole('button', { name: 'Escolher nesta aula' }).click()
    await page
      .getByText('Ainda não há trabalho guardado nesta aula. Faça a parte do Pinta e volte aqui.')
      .waitFor({ timeout: 30_000 })
    assert.equal(await page.getByRole('button', { name: /Escolher no/ }).count(), 0)
    assert.equal(
      posts.some(
        (p) => p.path.endsWith('/gallery-delivery') || p.path.startsWith('/api/creations'),
      ),
      false,
      'a galeria do tablet não vai à galeria de casa',
    )
    await page.keyboard.press('Escape')
    assert.equal(
      posts.some((p) => p.path.startsWith('/api/members/') || p.path.startsWith('/api/studio/')),
      false,
      'nada vai para o BFF do Kids de casa',
    )
    // O editor do Estúdio é do computador e do tablet (a largura do celular fica fora da prova).
    for (const width of [1440, 1024, 768]) {
      await page.setViewportSize({ width, height: 1000 })
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `rolagem lateral na aula com Python com ${width}px`,
      )
      await page.screenshot({
        path: join(artifacts, `aula-python-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
    }
    console.log(
      'OK: C2b Python pronto no tablet pelo BFF do crachá; D3 galeria com os trabalhos da aula.',
    )
  },
)
