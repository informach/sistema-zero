import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.8 (proposta Família): as boas-vindas do adulto, com o CSS e as fontes reais. O apelido é
// conferido antes do envio com a mesma régua do Auth; a resposta "para quem é" é opcional e decide
// o próximo passo. Transporte controlado: a gravação é do Auth (`tests/welcome.test.ts`).
let falhaDeLeitura = false
const posts = []
const prefs = []

async function conferirEspacos(page) {
  const [primeiro, segundo, terceiro] = await page
    .locator('form section.sz-card')
    .evaluateAll((cards) =>
      cards.map((card) => {
        const { top, bottom } = card.getBoundingClientRect()
        return { top, bottom }
      }),
    )
  const referencia = segundo.top - primeiro.bottom
  const espaco = terceiro.top - segundo.bottom
  assert(
    referencia > 0 && Math.abs(espaco - referencia) < 1,
    `Os três passos devem ter o mesmo espaçamento. Medidas de ${referencia}px e ${espaco}px.`,
  )
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/welcome-browser.tsx',
    artifacts: 'boas-vindas',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      if (request.method === 'POST' && url.pathname === '/api/familia/boas-vindas') {
        assert.equal(request.headers['x-sz-viewer'], '22222222-aaaa-4222-8222-222222222222')
        let raw = ''
        for await (const chunk of request) raw += chunk
        const body = JSON.parse(raw)
        posts.push(body)
        if (body.nickname === 'mariana costa')
          return send(
            {
              error: {
                code: 'ADULT_NICKNAME_REFUSED',
                message: 'Escolha um apelido diferente do seu nome completo.',
              },
            },
            400,
          )
        const first = body.welcomePurposes?.find((p) => p !== 'acompanhar')
        const next =
          body.welcomeAudience === 'me_and_child_now'
            ? '/minha-familia/criancas/nova'
            : first === 'criar'
              ? '/criar'
              : first === 'aprender'
                ? '/aprender'
                : '/'
        return send({ ok: true, next })
      }
      // Lote 7: o passo 3 lê as preferências da conta e grava só o que mudou.
      if (url.pathname === '/api/members/preferences') {
        if (falhaDeLeitura && request.method === 'GET') return send({}, 503)
        if (request.method === 'GET') return send({ platform: { version: 1 } })
        let raw = ''
        for await (const chunk of request) raw += chunk
        prefs.push(JSON.parse(raw))
        return send({ platform: { version: 1, ...JSON.parse(raw).platform } })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/boas-vindas`)
    await page.getByRole('heading', { name: 'Boas-vindas, Mariana!' }).waitFor()
    await assertFonts()
    await conferirEspacos(page)
    await page.screenshot({ path: join(artifacts, 'boas-vindas-1280.png'), fullPage: true })

    // Sem apelido: o erro fica preso ao campo e nada vai ao servidor.
    await page.getByRole('button', { name: 'Ir para o Início' }).click()
    const nickname = page.getByLabel('Apelido público')
    assert.equal(await nickname.getAttribute('aria-invalid'), 'true')
    assert.equal(await nickname.evaluate((el) => el === document.activeElement), true)
    assert.equal(posts.length, 0)

    // Nome completo como apelido: a mesma frase do Auth aparece no campo, antes do envio.
    await nickname.fill('mariana costa')
    await page.getByRole('button', { name: 'Ir para o Início' }).click()
    await page.getByText('Escolha um apelido diferente do seu nome completo.').waitFor()
    assert.equal(posts.length, 0, 'a régua local já barra o nome completo')

    await nickname.fill('Lua Criadora')
    assert.equal(await nickname.getAttribute('aria-invalid'), null, 'o erro sai ao corrigir')
    await page.getByText(/Prévia na Comunidade/).waitFor()
    // Lote 7, passo 3: "Texto maior" vale na hora (o <html> ganha a marca).
    await page.getByRole('switch', { name: 'Texto maior' }).click()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.szTextoMaior), 'true')
    await page.getByText('Acompanhar no Kids', { exact: true }).click()
    assert.equal(await page.getByRole('checkbox', { name: /Acompanhar no Kids/ }).isChecked(), true)

    await page.setViewportSize({ width: 390, height: 844 })
    await conferirEspacos(page)
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'as boas-vindas não rolam para o lado no celular',
    )
    await page.screenshot({ path: join(artifacts, 'boas-vindas-390.png'), fullPage: true })

    await Promise.all([
      page.waitForURL((url) => url.pathname === '/minha-familia/criancas/nova'),
      page.getByRole('button', { name: 'Ir para o cadastro no Kids' }).click(),
    ])
    assert.deepEqual(prefs, [{ platform: { version: 1, largeText: true } }])
    assert.equal(posts.length, 1)
    const [sent] = posts
    assert.equal(sent.nickname, 'Lua Criadora')
    assert.equal(sent.welcomeAudience, 'me_and_child_now')
    // Lote 6: as marcações vão na ordem em que foram marcadas.
    assert.deepEqual(sent.welcomePurposes, ['acompanhar'])
    assert.equal(sent.firstName, 'Mariana')
    assert.equal(sent.expectedVersion, 0)

    async function abrir(next = '') {
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto(`${origin}/boas-vindas${next ? `?next=${encodeURIComponent(next)}` : ''}`)
      await page.getByRole('heading', { name: 'Boas-vindas, Mariana!' }).waitFor()
      await page.getByLabel('Apelido público').fill('Lua Azul')
    }

    async function foto(nome, width) {
      await page.setViewportSize({ width, height: 850 })
      await page.evaluate(async () => {
        document.activeElement?.blur()
        await document.fonts.ready
        await Promise.all(Array.from(document.images, (image) => image.decode()))
      })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nome)
      await page.screenshot({ path: join(artifacts, `${nome}-${width}.png`), fullPage: true })
    }

    async function continuar(acao, destino, publico) {
      const antes = posts.length
      await Promise.all([
        page.waitForURL(origin + destino),
        page.getByRole('button', { name: acao, exact: true }).click(),
      ])
      assert.equal(posts.length, antes + 1)
      assert.equal(posts.at(-1).welcomeAudience, publico)
    }

    await abrir()
    await page.getByText('Aprender para mim', { exact: true }).click()
    await foto('formacao', 1280)
    await foto('formacao', 390)
    await continuar('Ver cursos e trilhas', '/aprender', 'just_me')

    await abrir()
    await page.getByText('Acompanhar no Kids', { exact: true }).click()
    await foto('kids', 1280)
    await foto('kids', 390)
    await page.getByRole('radio', { name: /Mais tarde/ }).check()
    await page.getByText('Aprender para mim', { exact: true }).click()
    await foto('mais-tarde', 1280)
    await foto('mais-tarde', 390)
    await continuar('Ver cursos e trilhas', '/aprender', 'child_later')
    assert.deepEqual(posts.at(-1).welcomePurposes, ['acompanhar', 'aprender'])

    await abrir()
    await page.getByText('Criar um projeto', { exact: true }).click()
    await page.getByText('Aprender para mim', { exact: true }).click()
    await foto('criar', 1280)
    await foto('criar', 390)
    await continuar('Explorar ferramentas', '/criar', 'just_me')
    assert.deepEqual(posts.at(-1).welcomePurposes, ['criar', 'aprender'])

    for (const [nome, next, acao] of [
      ['vivi', '/cursos/como-ajudar-seu-filho-autista-nas-frustracoes/comecar', 'Ir para a aula'],
      ['helena', '/cursos/transformando-o-vilao-em-aliado', 'Abrir meu curso'],
      [
        'assinatura',
        '/conta/assinar?plano=mensal&porta=kids&indicacao=ABC123',
        'Continuar para a assinatura',
      ],
    ]) {
      await abrir(next)
      assert.equal(await page.getByRole('checkbox').count(), 0)
      assert.equal(await page.getByRole('switch').count(), 0)
      if (nome !== 'assinatura')
        await page.getByText(nome === 'vivi' ? /Curso com a Vivi/ : /Curso com a Helena/).waitFor()
      await foto(nome, 1280)
      await foto(nome, 390)
      await page.locator('summary').click()
      assert.equal(await page.getByRole('switch').count(), 3)
      await foto(nome, 320)
      await continuar(acao, next.replace('ABC123', 'abc123'), null)
      assert.equal(posts.at(-1).welcomePurposes, undefined)
    }
    for (const [de, volta] of [
      ['conta', '/conta#voce'],
      ['apelido', '/conta#identidade'],
      ['familia', '/minha-familia'],
    ]) {
      falhaDeLeitura = de === 'conta'
      await page.goto(`${origin}/boas-vindas?de=${de}`)
      const link = page.getByRole('link', { name: /sem salvar/ })
      await link.waitFor()
      assert.equal(await link.getAttribute('href'), volta)
      if (falhaDeLeitura) {
        const tentar = page.getByRole('button', { name: 'Tentar de novo' })
        await tentar.waitFor()
        assert.equal(await page.getByRole('switch').count(), 0)
        falhaDeLeitura = false
        await tentar.click()
      }
      await page.getByRole('switch', { name: 'Texto maior' }).waitFor()
      await foto(`editar-${de}`, 1440)
      await foto(`editar-${de}`, 390)
      await page.getByRole('button', { name: 'Salvar alterações' }).click()
      await page.waitForURL(origin + volta)
      assert.deepEqual(posts.at(-1).welcomePurposes, ['aprender', 'criar', 'acompanhar'])
    }
  },
)
console.log('Boas-vindas: apelido conferido, resposta opcional e próximo passo certo.')
