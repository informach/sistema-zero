import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { orderView, payer, quoteView, viewerId } from './fixtures/family-subscribe.ts'

// Componentes, CSS e fontes reais; API controlada. Não chama Auth, Payments ou Efí.
const posts = []
const familyPreparations = []
let responseLost = true
let currentQuote = quoteView()
let currentOrder = orderView()
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/subscribe-browser.tsx',
    artifacts: 'assinatura-conta',
    sessionId: randomUUID(),
    async api(request, url, send) {
      if (url.pathname === '/api/payments/my/card-config')
        return send({ available: false, accountIdentifier: null, environment: 'sandbox' })
      if (!url.pathname.startsWith('/api/familia/conta/assinatura/'))
        return send({ error: { code: 'NOT_FOUND' } }, 404)
      assert.equal(request.headers['x-sz-viewer'], viewerId)
      if (url.pathname.endsWith('/familia') && request.method === 'GET')
        return send({ state: 'absent' })
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = JSON.parse(raw)
      if (url.pathname.endsWith('/familia') && request.method === 'POST') {
        assert.deepEqual(Object.keys(body), ['requestId'])
        familyPreparations.push(body.requestId)
        return send({ state: 'present', requestId: body.requestId })
      }
      if (url.pathname.endsWith('/cotacao')) {
        const base = quoteView().components[0]
        const extras = Array.from({ length: body.extras }, () => ({
          ...base,
          componentId: randomUUID(),
          kind: 'extra',
          description: 'Criança extra por 12 meses',
          grossCents: 53900,
          netCents: 53900,
        }))
        currentQuote = quoteView({
          quoteId: randomUUID(),
          components: [base, ...extras],
          totalCents: 319000 + 53900 * body.extras,
        })
        return send(currentQuote)
      }
      if (url.pathname.endsWith('/pedido')) {
        posts.push(body)
        assert.equal(body.quoteId, currentQuote.quoteId)
        currentOrder = orderView({
          saleTotalCents: currentQuote.totalCents,
          appliedCreditCents: 0,
          newMoneyCents: currentQuote.totalCents,
          components: currentQuote.components.map((item) => ({
            componentId: item.componentId,
            description: item.description,
            recurring: false,
            paid: false,
            delivered: false,
            inReview: false,
            period: null,
          })),
          charges: [{ ...orderView().charges[0], amountCents: currentQuote.totalCents }],
        })
        if (responseLost) {
          responseLost = false
          return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        }
        return send(currentOrder)
      }
      if (url.pathname.endsWith('/estado')) return send(currentOrder)
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/conta/assinar`)
    await page.getByRole('button', { name: 'Preparar minha família', exact: true }).waitFor()
    assert.equal(familyPreparations.length, 0, 'nenhuma criação em GET ou montagem')
    assert.equal(posts.length, 0)
    await page.setViewportSize({ width: 768, height: 1000 })
    await page.screenshot({ path: join(artifacts, 'preparacao-768.png'), fullPage: true })
    await page.getByRole('button', { name: 'Preparar minha família', exact: true }).click()
    await page.getByText('Pacote da família por 12 meses', { exact: true }).waitFor()
    await assertFonts()
    assert.equal(familyPreparations.length, 1)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `assinatura sem rolagem horizontal em ${width}`,
      )
      await page.screenshot({ path: join(artifacts, `cotacao-${width}.png`), fullPage: true })
    }
    await page.getByRole('radio', { name: 'Pix', exact: true }).click()
    assert.equal(
      await page.getByRole('radio', { name: 'Pix', exact: true }).getAttribute('aria-checked'),
      'true',
    )
    const fill = async (label, value) => page.getByLabel(label, { exact: true }).fill(value)
    await fill('Nome completo', payer.name)
    await fill('CPF', '52998224725')
    await fill('Data de nascimento', payer.birth)
    await fill('Telefone com DDD', payer.phone)
    await fill('CEP', payer.address.zipcode)
    for (const [label, value] of [
      ['Rua', payer.address.street],
      ['Número', payer.address.number],
      ['Bairro', payer.address.neighborhood],
      ['Cidade', payer.address.city],
    ])
      await fill(label, value)
    await page.getByLabel('Estado', { exact: true }).selectOption(payer.address.state)
    const aceite = page.getByRole('checkbox', { name: /Li e aceito/ })
    await aceite.check()
    // Uma cotação nova exige confirmação nova, inclusive no navegador real.
    for (let n = 1; n <= 3; n++) {
      await page.getByRole('button', { name: 'Mais uma' }).click()
      await page.getByLabel(`${n} ${n === 1 ? 'criança extra' : 'crianças extras'}`).waitFor()
    }
    await aceite.waitFor()
    await page.waitForFunction(() =>
      [...document.querySelectorAll('input[type=checkbox]')].some(
        (el) => el.closest('label')?.textContent?.includes('Li e aceito') && !el.checked,
      ),
    )
    assert.equal(await aceite.isChecked(), false)
    await aceite.check()
    await page.getByRole('button', { name: /Assinar e pagar/ }).click()
    await page.getByRole('button', { name: 'Conferir o pedido', exact: true }).waitFor()
    assert.equal(posts.length, 1)
    assert.equal(posts[0].acceptances.length, 4)
    await page.screenshot({ path: join(artifacts, 'resposta-incerta-1440.png'), fullPage: true })
    await page.getByRole('button', { name: 'Conferir o pedido', exact: true }).click()
    await page.getByRole('heading', { name: 'Falta pagar o Pix' }).waitFor()
    assert.equal(posts.length, 2)
    assert.deepEqual(posts[1], posts[0], 'sem resposta repete corpo e chave originais')
    await page.setViewportSize({ width: 768, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, 'pix-768.png'), fullPage: true })
  },
)
console.log('Assinatura: cinco larguras, aceite por cotação e recuperação sem outro pedido.')
