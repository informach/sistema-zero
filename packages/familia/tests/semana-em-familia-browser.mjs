import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

let invite = true
let started = false
let count = 0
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
        return send({ state: 'present', requestId: JSON.parse(raw).requestId })
      }
      if (url.pathname !== '/api/familia/experimentar') return send({}, 404)
      const popup = invite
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
              startedAt: new Date().toISOString(),
              endsAt: new Date(Date.now() + 604800000).toISOString(),
            }
          : { state: 'available', invite: popup },
      )
    },
  },
  async ({ page, origin, artifacts }) => {
    await page.clock.install()
    await page.goto(`${origin}/?variacao=em-dia`)
    await page.getByText('Conhecer o presente').waitFor()
    await page.clock.fastForward(13000)
    await page.getByRole('dialog').waitFor()
    await page.screenshot({ path: join(artifacts, 'convite.png') })
    await page.getByText('Agora não', { exact: true }).click()
    assert.equal(started, false)
    await page.reload()
    await page.getByText('Conhecer o presente').waitFor()
    await page.clock.fastForward(13000)
    assert.equal(count, 1)
    assert.equal(await page.getByRole('dialog').count(), 0)
    await page.getByText('Conhecer o presente').click()
    await page.getByText('Ativar meus 7 dias').click()
    await page.getByRole('button', { name: 'Dia 1', exact: true }).waitFor()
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
    assert.equal(count, 1)
    started = false
    invite = true
    await page.goto(`${origin}/?variacao=primeira-vaga`)
    await page.getByText('Preparar minha família', { exact: true }).click()
    await page.getByText('Conhecer o presente').click()
    assert.equal(started, false)
    await page.getByText('Ativar meus 7 dias').click()
    const first = page.getByRole('dialog').getByRole('link', { name: 'Adicionar uma criança' })
    await first.waitFor()
    assert.equal(await first.getAttribute('href'), '/minha-familia/criancas/nova')
    assert.equal(started, true)
  },
)
