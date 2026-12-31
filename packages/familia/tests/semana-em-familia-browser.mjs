import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

let invite = true
let started = false
let count = 0
let prepare = true
let publico = 'just_me'
let marco = false
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-inicio-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'semana',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      if (url.pathname === '/api/familia/pendencias') return send({ count: 0, items: [] })
      if (url.pathname.includes('unread')) return send({ count: 0 })
      if (url.pathname === '/api/familia/conta/assinatura/familia') {
        if (request.method === 'GET') return send({ state: 'absent' })
        let raw = ''
        for await (const chunk of request) raw += chunk
        prepare = false
        return send({ state: 'present', requestId: JSON.parse(raw).requestId })
      }
      if (url.pathname !== '/api/familia/experimentar') return send({}, 404)
      const allowed = invite
      if (request.method === 'POST') {
        assert.equal(request.headers['x-sz-viewer'], '66666666-aaaa-4666-8666-666666666666')
        let text = ''
        for await (const chunk of request) text += chunk
        const { action } = JSON.parse(text)
        if (action === 'show') {
          count++
          invite = false
        }
        if (action === 'activate') started = true
      }
      return send(
        started
          ? {
              state: 'active',
              publico,
              ideia: 'chave',
              startedAt: new Date().toISOString(),
              endsAt: new Date(Date.now() + 604800000).toISOString(),
            }
          : { state: 'available', invite: allowed, prepare, publico, marco, ideia: 'chave' },
      )
    },
  },
  async ({ page, origin, artifacts }) => {
    await page.clock.install()

    const show = page.getByText('Ver como funcionam os 7 dias')
    const start = page.getByText('Ativar meus 7 dias', { exact: true })
    const dialog = page.getByRole('dialog')
    await page.goto(`${origin}/?variacao=sem-crianca`)
    await page.waitForLoadState('networkidle')
    await page.clock.fastForward(13000)
    assert.equal(await dialog.count(), 0)
    assert.equal(await show.count(), 0)
    assert.equal(count, 0)
    marco = true
    await page.reload()
    await show.waitFor()
    await page.clock.fastForward(13000)
    assert.equal(await dialog.count(), 0)
    await page.screenshot({ path: join(artifacts, 'convite.png') })
    await show.click()
    await dialog.getByText('Agora não', { exact: true }).click()
    await page.reload()
    await page.waitForLoadState('networkidle')
    assert.equal(await show.count(), 0)
    assert.equal(count, 1)
    for (const audience of ['just_me', 'child_later', 'me_and_child_now']) {
      publico = audience
      started = false
      invite = true
      prepare = true
      await page.goto(
        `${origin}/?variacao=${audience === 'me_and_child_now' ? 'primeira-vaga' : 'sem-crianca'}`,
      )
      await show.click()
      await page.getByText('Preparar minha família', { exact: true }).click()
      await start.waitFor()
      assert.equal(started, false)
      await start.click()
      await page.getByText('Abrir roteiro').click()
      await page.getByRole('button', { name: 'Dia 1', exact: true }).waitFor()
      assert.equal(started, true)
      if (audience !== 'me_and_child_now') {
        assert.equal(await dialog.getByText('Adicionar uma criança').count(), 0)
        await dialog.getByText('O desafio da chave').waitFor()
      }
    }
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      for (let i = 1; i <= 7; i++) {
        const day = page.getByRole('button', { name: `Dia ${i}`, exact: true })
        await day.click()
        assert.equal(await day.getAttribute('aria-pressed'), 'true')
        assert.ok(await page.getByRole('dialog').evaluate((e) => e.scrollWidth <= e.clientWidth))
      }
      await page.screenshot({ path: join(artifacts, `dia-${width}.png`) })
    }
    await page.keyboard.press('Escape')
    await page.getByText('Abrir roteiro').click()
    assert.equal(count, 4)
  },
)
