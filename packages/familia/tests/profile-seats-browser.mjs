import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Real interface, controlled transport. Auth and SQL are qualified separately.
const profileId = '44444444-aaaa-4444-8444-444444444444',
  familyId = randomUUID(),
  sessionId = randomUUID(),
  source = { kind: 'manual', id: randomUUID(), version: 1 },
  commands = [],
  receipts = new Map()
let allocation = null,
  loseReply = true,
  unavailable = false
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/profile-seats-browser.tsx',
    artifacts: 'vagas-por-perfil',
    sessionId,
    api: async (request, url, send) => {
      assert.equal(request.headers['x-sz-session'], sessionId)
      if (url.pathname === '/api/familia/experimentar') {
        assert.equal(request.method, 'GET')
        assert.equal(url.searchParams.get('status'), '1')
        return send({ state: 'hidden' })
      }
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      if (url.pathname === '/api/familia/learners') return send({ profiles: [], nextCursor: null })
      if (url.pathname === '/api/familia/avatares') return send({ avatars: {} })
      if (url.pathname === '/api/familia/familias/criacao')
        return send({
          families: [
            { familyId, version: 1, label: 'Família de Ana', createdAt: '2026-12-05T12:00:00Z' },
          ],
          page: { limit: 20, nextCursor: null },
        })
      if (unavailable && request.method === 'GET')
        return send({ error: { code: 'UNAVAILABLE' } }, 503)
      if (url.pathname.endsWith('/fontes'))
        return send({
          familyId,
          sources: [
            {
              source,
              profileCapacity: 1,
              allocated: allocation ? 1 : 0,
              endsAt: null,
              resources: [{ kind: 'free_tool', tool: 'studio' }],
            },
          ],
          page: { limit: 50, nextCursor: null },
        })
      if (request.method === 'GET' && url.pathname.endsWith('/vagas'))
        return send({
          familyId,
          profileId,
          allocations: allocation ? [allocation] : [],
          page: { limit: 20, nextCursor: null },
        })
      if (request.method === 'POST') {
        commands.push(body)
        if (receipts.has(body.operationId)) return send(receipts.get(body.operationId))
        let receipt
        if (url.pathname.endsWith('/liberar')) {
          assert.equal(body.allocationId, allocation.id)
          receipt = {
            operationId: body.operationId,
            allocationId: allocation.id,
            version: 2,
            state: 'ended',
          }
          allocation = null
        } else {
          assert.equal(body.profileId, profileId)
          assert.deepEqual(body.source, source)
          assert.equal(allocation, null)
          allocation = { id: body.operationId, version: 1, source }
          receipt = {
            operationId: body.operationId,
            allocationId: body.operationId,
            version: 1,
            state: 'active',
          }
        }
        receipts.set(body.operationId, receipt)
        if (loseReply) {
          loseReply = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send(receipt)
      }
      throw new Error(`Rota não prevista: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/minha-familia/crianca/${profileId}/acessos`)
    const radio = page.getByRole('radio')
    await radio.waitFor()
    await assertFonts()
    const assign = page.getByRole('button', { name: 'Confirmar acesso de Lia', exact: true })
    assert.equal(await assign.isDisabled(), true)
    await radio.check()
    await assign.click()
    const retry = page.getByRole('button', { name: 'Conferir o mesmo pedido', exact: true })
    await retry.waitFor()
    assert.equal(await radio.isDisabled(), true)
    assert.equal(await assign.isDisabled(), true)
    await retry.click()
    await page.getByRole('button', { name: 'Retirar este acesso', exact: true }).waitFor()
    assert.deepEqual(commands[0], commands[1])
    assert.equal(await radio.isDisabled(), true)
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({ path: join(artifacts, `vagas-${width}.png`), fullPage: true })
    }
    await page.getByRole('button', { name: 'Retirar este acesso', exact: true }).click()
    await page.getByRole('button', { name: 'Cancelar', exact: true }).click()
    assert.equal(commands.length, 2)
    await page.getByRole('button', { name: 'Retirar este acesso', exact: true }).click()
    await page.getByRole('button', { name: 'Confirmar retirada', exact: true }).click()
    await page
      .getByText('Este perfil ainda não usa nenhum acesso desta família.', { exact: true })
      .waitFor()
    assert.equal(await radio.isEnabled(), true)
    unavailable = true
    await page.reload()
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByRole('radio').count(), 0)
    assert.equal(commands.length, 3)
    console.log(
      'OK: desktop e celular; atribuição explícita, resposta perdida repetível, confirmação de liberação e nenhuma alteração com inventário indisponível. Transporte controlado.',
    )
  },
)
