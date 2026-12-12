import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// UI, CSS, IndexedDB e editor reais. BFF rotulado: Auth e SQL são qualificados no CI do Members.
const submissions = []
let retry = true
const measures = []
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/pensa-aula-browser.tsx',
    artifacts: 'pensa-aula',
    sessionId: '66666666-6666-4666-8666-666666666666',
    async api(request, url, send) {
      if (url.pathname === '/api/members/preferences' && request.method === 'GET')
        return send({ palette: null, creatorTools: { version: 1, tools: {} } })
      if (url.pathname.endsWith('/pensa-submission')) {
        if (request.method === 'GET') return send({ board: submissions.at(-1)?.board ?? null })
        let text = ''
        for await (const chunk of request) text += chunk
        submissions.push(JSON.parse(text))
        if (retry) {
          retry = false
          return send(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'Resposta perdida da prova' } },
            503,
          )
        }
        return send({ submittedAt: '2026-12-11T15:00:00.000Z' })
      }
      return send({ error: { code: 'UNEXPECTED_QA_ROUTE' } }, 503)
    },
  },
  async ({ page, origin, artifacts, requests, assertFonts }) => {
    const bands = [
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ]
    for (const band of bands)
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 1000 })
        const begin = performance.now()
        const before = requests.filter((url) => url.startsWith('/api/')).length
        await page.goto(`${origin}/?band=${band}&preview=1`)
        const title = page.getByRole('textbox', { name: 'Nome do quadro' })
        await title.waitFor()
        measures.push({
          band,
          width,
          phase: 'preview-ready',
          ms: Math.round(performance.now() - begin),
        })
        assert.equal(await title.inputValue(), 'Modelo da aula')
        assert.equal(await title.isDisabled(), true)
        assert.equal(
          await page.getByRole('button', { name: 'Enviar quadro', exact: true }).count(),
          0,
        )
        assert.equal(
          requests.filter((url) => url.startsWith('/api/')).length,
          before,
          'prévia sem chamadas à conta',
        )
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `${band}/${width}: overflow`,
        )
        await page.screenshot({
          path: join(artifacts, `${band}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
    await assertFonts()
    await page.setViewportSize({ width: 1280, height: 1000 })
    await page.goto(`${origin}/?band=construtor`)
    const title = page.getByRole('textbox', { name: 'Nome do quadro' })
    await title.fill('Trabalho preservado')
    await page.getByText('Guardado neste aparelho', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Ideia', exact: true }).click()
    await page
      .getByRole('textbox', { name: 'O que você está pensando?' })
      .fill('Uma ponte para atravessar o rio')
    await page.getByRole('button', { name: 'Enviar quadro', exact: true }).click()
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page
      .getByText('Aplique o texto e guarde o quadro antes de enviar.', { exact: true })
      .first()
      .waitFor()
    assert.equal(submissions.length, 0)
    await page.getByRole('button', { name: 'Voltar ao quadro' }).click()
    await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
    await page.getByText('Guardado neste aparelho', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Enviar quadro', exact: true }).click()
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page
      .getByText('Não foi possível enviar o quadro. Sua edição continua neste aparelho.', {
        exact: true,
      })
      .first()
      .waitFor()
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.getByText('Quadro enviado em', { exact: false }).waitFor()
    assert.equal(submissions.length, 2)
    assert.deepEqual(submissions[0], submissions[1], 'resposta perdida repete a mesma operação')
    assert.equal(submissions[1].board.nodes[0].text, 'Uma ponte para atravessar o rio')
    await page.getByRole('button', { name: 'Trocar faixa', exact: true }).click()
    assert.equal(await title.inputValue(), 'Trabalho preservado')
    const reopen = performance.now()
    await page.reload()
    await title.waitFor()
    assert.equal(await title.inputValue(), 'Trabalho preservado')
    measures.push({ phase: 'reopen-local-ready', ms: Math.round(performance.now() - reopen) })
    await page.getByRole('button', { name: 'Trocar aluno', exact: true }).click()
    await page.waitForFunction(
      () =>
        document.querySelector('[aria-label="Ferramentas do quadro"]') &&
        [...document.querySelectorAll('input')].some((input) => input.value === 'Modelo da aula'),
    )
    assert.equal(await title.inputValue(), 'Modelo da aula')
    await page.getByRole('button', { name: 'Trocar aluno', exact: true }).click()
    await page.waitForFunction(() =>
      [...document.querySelectorAll('input')].some(
        (input) => input.value === 'Trabalho preservado',
      ),
    )
    await page.getByRole('button', { name: 'Trocar bloco', exact: true }).click()
    await page.waitForFunction(() =>
      [...document.querySelectorAll('input')].some((input) => input.value === 'Modelo da aula'),
    )
    assert.equal(await title.inputValue(), 'Modelo da aula')
    await page.screenshot({ path: join(artifacts, 'trabalho-isolado.png'), fullPage: true })
    // Duas páginas no mesmo contexto compartilham IndexedDB, com edições concorrentes reais.
    await page.getByRole('button', { name: 'Trocar bloco', exact: true }).click()
    await page.waitForFunction(() =>
      [...document.querySelectorAll('input')].some(
        (input) => input.value === 'Trabalho preservado',
      ),
    )
    const second = await page.context().newPage()
    const secondErrors = []
    second.on('pageerror', (error) => secondErrors.push(error.message))
    try {
      await second.goto(`${origin}/?band=construtor`)
      const otherTitle = second.getByRole('textbox', { name: 'Nome do quadro' })
      await otherTitle.waitFor()
      await title.fill('Mudança da primeira aba')
      await page.getByText('Guardado neste aparelho', { exact: true }).waitFor()
      await otherTitle.fill('Mudança da segunda aba')
      await second.getByRole('heading', { name: 'Este quadro mudou em outra janela' }).waitFor()
      assert.equal(
        await otherTitle.inputValue(),
        'Mudança da segunda aba',
        'conflito mantém a edição local',
      )
      await second.screenshot({ path: join(artifacts, 'conflito-duas-abas.png'), fullPage: true })
      await second.getByRole('button', { name: 'Usar a versão guardada', exact: true }).click()
      assert.equal(await otherTitle.inputValue(), 'Mudança da primeira aba')
      await otherTitle.fill('Conflito resolvido')
      await second.getByText('Guardado neste aparelho', { exact: true }).waitFor()
      await page.reload()
      await title.waitFor()
      assert.equal(await title.inputValue(), 'Conflito resolvido')
      assert.deepEqual(secondErrors, [])
    } finally {
      await second.close()
    }
    writeFileSync(
      join(artifacts, 'medidas.json'),
      JSON.stringify(
        {
          environment: 'Chromium remoto, CSS/fontes/editor/IndexedDB reais; BFF isolado',
          measures,
          submissions: submissions.length,
        },
        null,
        2,
      ),
    )
    console.log(
      JSON.stringify({
        result:
          'Pensa aula: 21 apresentações, entrega/retentativa, retomada, troca de faixa/aluno/bloco e concorrência entre abas',
        measures,
      }),
    )
  },
)
