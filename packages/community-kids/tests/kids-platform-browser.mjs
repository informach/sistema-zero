import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

const bands = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const widths = [375, 768, 1280]
const records = []
let failPreference = false
const navigations = []
let sharedUnreadReads = 0
let holdLeague = false
let releaseLeague = () => {}
let leagueArrived = () => {}
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/kids-platform-browser.tsx',
    artifacts: 'kids-platform',
    sessionId: '33333333-3333-4333-8333-333333333333',
    async api(req, url, send) {
      if (url.pathname === '/api/members/gamification/league') {
        assert.equal(req.headers['x-sz-session'], '33333333-3333-4333-8333-333333333333')
        if (holdLeague)
          await new Promise((resolve) => {
            releaseLeague = resolve
            leagueArrived()
          })
        return send({ league: { tier: 'ouro', position: 4 } })
      }
      if (url.pathname === '/api/members/lessons/faisca-navigation/navigation') {
        assert.equal(req.method, 'POST')
        assert.equal(req.headers['x-sz-viewer'], '11111111-1111-4111-8111-111111111111')
        assert.equal(req.headers['x-sz-session'], '33333333-3333-4333-8333-333333333333')
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const command = JSON.parse(Buffer.concat(chunks).toString())
        if (command.opening) return send({ ok: true })
        assert.deepEqual(command, { sectionId: 'second' })
        navigations.push(command)
        // Uma falha de rede tem uma repetição automática. Faça as duas falharem
        // para testar a volta à parte anterior e, depois, o novo pedido pelo teclado.
        return navigations.length % 3 !== 0
          ? send({ error: { code: 'UNAVAILABLE' } }, 503)
          : send({ ok: true })
      }
      if (url.pathname === '/api/members/teacher-threads/unread-count') {
        if (
          new URL(req.headers.referer ?? '/', 'http://fixture').searchParams.get('prova') ===
          'recados'
        ) {
          sharedUnreadReads++
          return send({ count: 2 + sharedUnreadReads })
        }
        return send({ count: 0 })
      }
      if (url.pathname === '/api/members/preferences') {
        assert.equal(req.headers['x-sz-viewer'], '11111111-1111-4111-8111-111111111111')
        // "Do meu jeito" confere a cor guardada ao abrir.
        if (req.method === 'GET') return send({ palette: null })
        assert.equal(req.method, 'PUT')
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const command = JSON.parse(Buffer.concat(chunks).toString())
        assert.equal(command.platform.version, 1)
        assert.equal('band' in command, false)
        return failPreference ? send({ error: { code: 'UNAVAILABLE' } }, 503) : send({})
      }
      return send({ error: { code: 'UNSUPPORTED_VISUAL_FIXTURE_ROUTE' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    // O menu do computador e a barra do celular, com o Início dentro.
    for (const width of widths) {
      await page.setViewportSize({ width, height: 1000 })
      for (const band of bands) {
        const before = performance.now()
        await page.goto(`${origin}/?band=${band}`)
        await page.locator('main[data-ready] h1').waitFor()
        await assertFonts()
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
          false,
          `${band}/${width}: horizontal overflow`,
        )
        const navigation = page
          .getByRole('navigation', { name: 'Navegação principal', exact: true })
          .filter({ visible: true })
        assert.equal(await navigation.count(), 1)
        if (width === 375) {
          // Os botões Cancelar dos popovers fechados não são destinos da barra.
          // Medir cada destino mesmo que o CSS o tenha escondido por engano.
          const targets = await navigation
            .locator(':scope > a, :scope > button')
            .evaluateAll((nodes) =>
              nodes.map((n) => ({
                name: n.textContent,
                width: n.getBoundingClientRect().width,
                height: n.getBoundingClientRect().height,
              })),
            )
          assert.equal(targets.length, 5, JSON.stringify(targets))
          assert(
            targets.every((t) => t.width >= 44 && t.height >= 44),
            JSON.stringify(targets),
          )
        }
        const file = `${band}-moldura-${width}.png`
        await page.screenshot({ path: join(artifacts, file), fullPage: true })
        records.push({
          band,
          width,
          msToUIAndFonts: Math.round(performance.now() - before),
          screenshot: file,
          verdict: 'PASS',
        })
      }
    }
    // A janela da etapa pelo teclado: toda etapa abre, o Esc fecha e o foco volta ao selo.
    for (const band of bands) {
      await page.goto(`${origin}/trilha?band=${band}`)
      const etapas = page.locator('main .kz-parada-da-trilha').filter({ visible: true })
      await etapas.first().waitFor()
      for (const etapa of [etapas.first(), etapas.last()]) {
        const botao = etapa.locator('a,button').first()
        await botao.focus()
        await page.keyboard.press('Enter')
        const janela = page.getByRole('dialog')
        await janela.waitFor()
        await page.keyboard.press('Escape')
        await janela.waitFor({ state: 'hidden' })
        assert.equal(await botao.evaluate((node) => node === document.activeElement), true)
      }
    }
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`${origin}/?band=realizador&game=1`)
    await page
      .getByRole('navigation', { name: 'Navegação principal' })
      .filter({ visible: true })
      .getByRole('link', { name: 'Arquipélago' })
      .waitFor()
    await page.goto(`${origin}/?band=construtor`)
    await page.getByRole('button', { name: 'Criar', exact: true }).click()
    await page.getByRole('dialog', { name: 'Criar', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await page.getByRole('dialog').count(), 0)
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement === document.body), false)
    await page
      .getByRole('navigation', { name: 'Navegação principal' })
      .filter({ visible: true })
      .getByRole('link', { name: 'Aprender', exact: true })
      .click()
    await page.waitForURL((url) => url.pathname === '/trilhas')
    await page.goBack()
    await page.locator('main[data-ready]').waitFor()
    await page.goto(`${origin}/perfil?band=faisca`)
    await page.locator('.kz-chaves').first().waitFor()
    await assertFonts()
    const anterior = page.viewportSize()
    for (const width of [320, 360, 768, 1024]) {
      await page.setViewportSize({ ...anterior, width })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        true,
        `Faísca: "Do meu jeito" e o topo com sequência em ${width}px`,
      )
    }
    await page.setViewportSize(anterior)
    await page.goto(`${origin}/perfil?band=realizador`)
    await page.getByRole('switch', { name: 'Botões maiores' }).click()
    await page.getByRole('status').filter({ hasText: 'Guardado.' }).waitFor({ state: 'attached' })
    assert.equal(await page.getByRole('switch', { name: 'Botões maiores' }).isChecked(), true)
    assert.equal(await page.locator('html').getAttribute('data-sz-large-controls'), 'true')
    failPreference = true
    await page.getByRole('switch', { name: 'Menos movimento' }).click()
    await page.getByText('Não guardou agora. Tente de novo.').waitFor()
    assert.equal(await page.getByRole('switch', { name: 'Menos movimento' }).isChecked(), false)
    failPreference = false
    await page.getByRole('switch', { name: 'Menos movimento' }).click()
    await page.getByRole('status').filter({ hasText: 'Guardado.' }).waitFor({ state: 'attached' })
    assert.equal(await page.locator('html').getAttribute('data-sz-reduced-motion'), 'true')
    await page.screenshot({ path: join(artifacts, 'realizador-apoios-mobile.png'), fullPage: true })
    await page.goto(`${origin}/?band=faisca`)
    await page.locator('main[data-ready]').waitFor()
    await assertFonts()
    await page.waitForFunction(() => document.documentElement.dataset.szLargeControls === 'false')
    assert.equal(await page.locator('html').getAttribute('data-sz-large-controls'), 'false')
    // Chromium speech availability depends on host voices; verify actual control when offered.
    const ouvir = page.getByRole('button', { name: 'Ouvir', exact: true }).first()
    const speechOffered = (await ouvir.count()) > 0
    if (speechOffered) {
      await ouvir.click()
      await page.screenshot({ path: join(artifacts, 'faisca-ouvir.png'), fullPage: true })
    }
    await page.setViewportSize({ width: 320, height: 1000 })
    await page.goto(`${origin}/?band=faisca&prova=recados`)
    await page.getByRole('link', { name: 'Recados, 3 novos', exact: true }).waitFor()
    assert.equal(await page.locator('a[href="/recados"]').filter({ hasText: '3 novos' }).count(), 1)
    assert.equal(sharedUnreadReads, 1)
    const refreshedUnread = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/members/teacher-threads/unread-count',
    )
    await page.evaluate(() => window.dispatchEvent(new Event('sz:teacher-unread')))
    await refreshedUnread
    await page.getByRole('link', { name: 'Recados, 4 novos', exact: true }).waitFor()
    assert.equal(await page.locator('a[href="/recados"]').filter({ hasText: '4 novos' }).count(), 1)
    assert.equal(sharedUnreadReads, 2)
    await page.getByRole('button', { name: 'Apoios', exact: true }).click()
    const supports = page.getByRole('dialog', { name: 'Apoios', exact: true })
    await supports.waitFor()
    const supportsWidth = await supports.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }))
    assert.ok(
      supportsWidth.scroll <= supportsWidth.client,
      `Apoios320: ${JSON.stringify(supportsWidth)}`,
    )
    await page.screenshot({ path: join(artifacts, 'faisca-apoios-320.png'), fullPage: true })
    await page.keyboard.press('Escape')
    await supports.waitFor({ state: 'hidden' })
    await page.goto(`${origin}/aula-fim?band=arquiteto`)
    const arqCelebrate = page.getByRole('button', {
      name: 'Comemorar conclusão',
      exact: true,
    })
    await arqCelebrate.click()
    await page.getByText('Liga Ouro', { exact: true }).waitFor()
    const arqDialog = page.getByRole('dialog', { name: 'Aula concluída!', exact: true })
    for (let tab = 0; tab < 4; tab++) {
      await page.keyboard.press('Tab')
      assert.equal(
        await arqDialog.evaluate((element) => element.contains(document.activeElement)),
        true,
      )
    }
    await page.keyboard.press('Escape')
    await arqDialog.waitFor({ state: 'hidden' })
    assert.equal(await arqCelebrate.evaluate((element) => element === document.activeElement), true)
    holdLeague = true
    const reachedLeague = new Promise((resolve) => {
      leagueArrived = resolve
    })
    const leagueRequest = page.waitForRequest(
      (request) => new URL(request.url()).pathname === '/api/members/gamification/league',
    )
    await arqCelebrate.click()
    await leagueRequest
    await reachedLeague
    const leagueCancelled = page.waitForEvent('requestfailed', {
      predicate: (request) =>
        new URL(request.url()).pathname === '/api/members/gamification/league',
    })
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    await leagueCancelled
    releaseLeague()
    holdLeague = false
    assert.equal(await page.getByText('Liga Ouro', { exact: true }).count(), 0)
    await page.screenshot({
      path: join(artifacts, 'arquiteto-celebracao-sessao-320.png'),
      fullPage: true,
    })
    for (const band of bands) {
      const beforeNavigation = navigations.length
      await page.goto(`${origin}/aula-player?band=${band}`)
      // O título imersivo é sr-only; a ação visível e o HTTP abaixo provam a interação.
      await page
        .getByRole('heading', { name: 'Preparar', exact: true })
        .waitFor({ state: 'attached' })
      await page.getByRole('button', { name: 'Mostrar resultado', exact: true }).click()
      const feedback = page.getByTestId('resposta-faixa')
      const next = feedback.getByRole('button', { name: 'Próxima parte', exact: true })
      await next.click()
      await page.getByRole('alert').waitFor()
      await page
        .getByRole('heading', { name: 'Preparar', exact: true })
        .waitFor({ state: 'attached' })
      assert.equal(navigations.length, beforeNavigation + 2)
      // O resultado anterior é desmontado na troca otimista. Use a ação da
      // própria mensagem e espere o registro no servidor, não só a troca local.
      const retry = page.getByRole('alert').getByRole('button', { name: 'Tentar de novo' })
      const registered = page.waitForResponse(
        (r) => r.url().endsWith('/faisca-navigation/navigation') && r.ok(),
      )
      await retry.focus()
      await page.keyboard.press('Enter')
      await registered
      await page
        .getByRole('heading', { name: 'Melhorar', exact: true })
        .waitFor({ state: 'attached' })
      await feedback.waitFor({ state: 'hidden' })
      assert.equal(navigations.length, beforeNavigation + 3)
      await page.getByRole('button', { name: 'Mostrar resultado', exact: true }).click()
      const complete = feedback.getByRole('button', { name: 'Concluir aula', exact: true })
      assert.equal(await complete.isDisabled(), true)
      await page.getByRole('checkbox', { name: 'Permitir concluir na prova' }).check()
      await complete.click()
      await feedback.waitFor({ state: 'hidden' })
      await page.getByText('Aula concluída pela ação real', { exact: true }).waitFor()
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({
        path: join(artifacts, `${band}-aula-navegacao-320.png`),
        fullPage: true,
      })
    }
    await page.goto(`${origin}/aula-fim?band=faisca`)
    const celebrate = page.getByRole('button', { name: 'Comemorar conclusão', exact: true })
    await celebrate.click()
    const celebration = page.getByRole('dialog', { name: 'Você conseguiu!', exact: true })
    await celebration.waitFor()
    await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'dialog')
    await assertFonts()
    const mascotBounds = await celebration.locator('.kz-figura').first().boundingBox()
    assert.ok(mascotBounds && mascotBounds.y >= 0, 'Topo da celebração deve ser alcançável')
    await page.screenshot({
      path: join(artifacts, 'faisca-aula-concluida-topo-320.png'),
      fullPage: true,
    })
    for (let index = 0; index < 6; index++) {
      await page.keyboard.press('Tab')
      assert.equal(
        await celebration.evaluate((element) => element.contains(document.activeElement)),
        true,
      )
    }
    const continueCelebration = celebration.getByRole('link', { name: 'Continuar', exact: true })
    await continueCelebration.scrollIntoViewIfNeeded()
    const continueBounds = await continueCelebration.boundingBox()
    assert.ok(
      continueBounds && continueBounds.y >= 0 && continueBounds.y + continueBounds.height <= 1000,
    )
    await page.screenshot({
      path: join(artifacts, 'faisca-aula-concluida-320.png'),
      fullPage: true,
    })
    await page.keyboard.press('Escape')
    await celebration.waitFor({ state: 'hidden' })
    assert.equal(await celebrate.evaluate((element) => element === document.activeElement), true)
    writeFileSync(
      join(artifacts, 'matrix.json'),
      JSON.stringify(
        {
          boundary:
            'real components/CSS/fonts; controlled transport; not authenticated deployed E2E',
          speechOffered,
          bandNavigation: {
            bands,
            requests: navigations.length,
            failurePreservedSection: true,
            keyboardRecovery: true,
            completionGuard: true,
          },
          faiscaCompletion: {
            focusContained: true,
            escapeRestoresFocus: true,
            scrollAccessible: true,
          },
          sharedUnread: { requests: sharedUnreadReads, presentations: 2, explicitRefreshes: 1 },
          records,
        },
        null,
        2,
      ),
    )
    console.log(
      `Kids platform: ${records.length} moldura combinations, stage dialogs, keyboard, navigation and preference recovery passed`,
    )
  },
)
