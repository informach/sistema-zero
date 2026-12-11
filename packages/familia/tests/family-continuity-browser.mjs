import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Componentes reais, CSS e fontes; transporte controlado, sem confirmar identidade real.
const userId = '11111111-aaaa-4111-8111-111111111111',
  profileId = '22222222-aaaa-4222-8222-222222222222',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  token = 'a'.repeat(64),
  commands = [],
  previewHeld = Promise.withResolvers()
let previews = 0,
  codes = 0,
  holdPreview = false,
  releasePreview

function preview() {
  return {
    state: 'pending',
    profileId,
    label: 'Meu perfil de aprendizagem',
    confirmedBy: 'Responsável da prova',
    expiresAt: new Date(Date.now() + 600000).toISOString(),
  }
}
function ownership() {
  return { userId, profileId, version: 1, confirmedAt: new Date().toISOString() }
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/family-continuity-browser.tsx',
    artifacts: 'continuidade-propria',
    sessionId,
    async api(request, url, send) {
      assert.equal(request.method, 'POST')
      assert.equal(request.headers['x-sz-session'], sessionId)
      let raw = ''
      for await (const chunk of request) raw += chunk
      const command = JSON.parse(raw)
      if (url.pathname === '/api/familia/continuidade/previa') {
        assert.deepEqual(command, { token })
        previews++
        if (holdPreview)
          return await new Promise((done) => {
            releasePreview = () => {
              send(preview())
              done()
            }
            previewHeld.resolve()
          })
        return send(preview())
      }
      if (url.pathname === '/api/familia/continuidade/codigo') {
        assert.deepEqual(command, {})
        codes++
        return send({ sent: true })
      }
      assert.equal(url.pathname, '/api/familia/continuidade/confirmar')
      assert.deepEqual(command, {
        token,
        code: '012345',
        policyVersion: 'family-continuity-v1',
        acknowledgeOwnProfile: true,
      })
      commands.push(command)
      if (commands.length === 1)
        return send({ ...ownership(), userId: '44444444-aaaa-4444-8444-444444444444' })
      if (commands.length === 2) return send({ error: { code: 'UNAVAILABLE' } }, 503)
      return send(ownership())
    },
  },
  async ({ page, origin, artifacts, requests, assertFonts }) => {
    await page.goto(`${origin}/continuidade#convite=${token}`)
    await page.getByRole('link', { name: 'Continuar com minha conta' }).waitFor()
    assert.equal(new URL(page.url()).hash, '')
    assert.equal(previews, 0)
    assert.equal(commands.length, 0)
    for (const link of await page.getByRole('link').all()) {
      const href = await link.getAttribute('href')
      assert.ok(href && !href.includes(token))
      assert.equal(
        new URL(href, origin).searchParams.get('next'),
        '/minha-familia/continuidade/confirmar',
      )
    }
    await page.goto(`${origin}/minha-familia/continuidade/confirmar`)
    await page.getByRole('heading', { name: preview().label }).waitFor()
    assert.equal(previews, 1)
    assert.equal(codes, 0)
    const confirm = page.getByRole('button', { name: 'Confirmar meu acesso próprio', exact: true })
    assert.equal(await confirm.isDisabled(), true)
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      for (const control of await page.getByRole('button').all()) {
        const bounds = await control.boundingBox()
        assert.ok(
          bounds && bounds.x >= 0 && bounds.x + bounds.width <= width && bounds.height >= 44,
        )
      }
      await page.screenshot({ path: join(artifacts, `confirmacao-${width}.png`), fullPage: true })
    }
    await page.getByRole('button', { name: 'Enviar código para meu e-mail' }).click()
    await page.getByText('Código enviado ao e-mail da sua conta.', { exact: true }).waitFor()
    assert.equal(codes, 1)
    assert.equal(commands.length, 0)
    await page.getByRole('checkbox').check()
    await page.getByLabel('Código recebido no seu e-mail', { exact: true }).fill('012345')
    for (let attempt = 1; attempt <= 2; attempt++) {
      await Promise.all([
        page.waitForResponse(
          (response) => new URL(response.url()).pathname === '/api/familia/continuidade/confirmar',
        ),
        confirm.click(),
      ])
      await page
        .getByRole('button', { name: 'Confirmar meu acesso próprio', exact: true, disabled: false })
        .waitFor()
      await page.getByRole('alert').waitFor()
      assert.equal(
        await page.getByRole('heading', { name: 'Seu acesso próprio está confirmado' }).count(),
        0,
      )
      assert.equal(commands.length, attempt)
    }
    await confirm.click()
    await page.getByRole('heading', { name: 'Seu acesso próprio está confirmado' }).waitFor()
    assert.equal(commands.length, 3)
    assert.deepEqual(commands[0], commands[2])
    assert.equal(await page.evaluate(() => sessionStorage.getItem('sz:family-continuity:v1')), null)
    assert.equal(await confirm.count(), 0)
    assert.ok(requests.every((path) => !path.includes(token)))
    await page.screenshot({ path: join(artifacts, 'confirmado-320.png'), fullPage: true })

    await page.goto(`${origin}/continuidade#convite=${token}`)
    await page.getByRole('link', { name: 'Continuar com minha conta' }).waitFor()
    holdPreview = true
    await page.goto(`${origin}/minha-familia/continuidade/confirmar`)
    await previewHeld.promise
    const retiredRequest = page.waitForEvent('requestfailed', {
      predicate: (request) =>
        new URL(request.url()).pathname === '/api/familia/continuidade/previa',
    })
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    await retiredRequest
    await page
      .getByText('A conta mudou em outra aba. Reabra esta página na sua própria conta.', {
        exact: true,
      })
      .waitFor()
    assert.equal(typeof releasePreview, 'function')
    releasePreview()
    await page.evaluate(() => new Promise(requestAnimationFrame))
    assert.equal(await page.getByRole('heading', { name: preview().label }).count(), 0)
    assert.equal(await page.getByRole('button').count(), 0)
    assert.equal(commands.length, 3)
    await page.screenshot({ path: join(artifacts, 'sessao-encerrada-320.png'), fullPage: true })
  },
)
