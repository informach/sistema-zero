import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Componentes, fontes, Dialog e transporte reais. Nenhum pedido chega ao Auth ou apaga dados.
const profileId = '44444444-aaaa-4444-8444-444444444444',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  path = `/api/familia/children/${profileId}/exclusao`,
  commands = []
let failRead = true,
  loseReply = true,
  foreignCancel = true,
  current = null,
  releaseRead = null,
  holdRead = false,
  queueUnavailable = false

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/learner-removal-browser.tsx',
    artifacts: 'exclusao-perfil-f27',
    sessionId,
    async api(request, url, send) {
      assert.equal(request.headers['x-sz-session'], sessionId)
      if (request.method === 'GET') {
        if (url.pathname === '/api/familia/exclusoes')
          return queueUnavailable
            ? send({ error: { code: 'UNAVAILABLE' } }, 503)
            : send({ removals: current ? [{ removal: current, name: 'Lua' }] : [] })
        assert.equal(url.pathname, path)
        if (holdRead)
          return await new Promise((done) => {
            releaseRead = () => {
              send({ removal: current })
              done()
            }
          })
        return failRead ? send({ error: { code: 'UNAVAILABLE' } }, 503) : send({ removal: current })
      }
      assert.equal(request.method, 'POST')
      let raw = ''
      for await (const chunk of request) raw += chunk
      const command = raw ? JSON.parse(raw) : null
      if (url.pathname === path) {
        assert.deepEqual(Object.keys(command).sort(), ['acknowledged', 'operationId'])
        assert.equal(command.acknowledged, true)
        commands.push(command)
        const now = Date.now()
        if (current?.state === 'awaiting_consents') {
          assert.equal(command.operationId, current.operationId)
          current = null
        }
        current ??= {
          operationId: command.operationId,
          target: { kind: 'learner_profile', profileId },
          state: 'scheduled',
          requestedAt: new Date(now).toISOString(),
          eraseAfter: new Date(now + 7 * 86_400_000).toISOString(),
          cancelledAt: null,
          finalizedAt: null,
        }
        assert.equal(command.operationId, current.operationId)
        if (loseReply) {
          loseReply = false
          return send({ error: { code: 'UNAVAILABLE' } }, 503)
        }
        return send({ removal: current })
      }
      assert.equal(url.pathname, `${path}/${current.operationId}/cancelar`)
      assert.equal(command, null)
      const cancelled = { ...current, state: 'cancelled', cancelledAt: new Date().toISOString() }
      if (foreignCancel) {
        foreignCancel = false
        return send({
          removal: {
            ...cancelled,
            target: { kind: 'learner_profile', profileId: '77777777-aaaa-4777-8777-777777777777' },
          },
        })
      }
      current = cancelled
      return send({ removal: current })
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const capture = async (name) => {
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({ path: join(artifacts, name), fullPage: true, animations: 'disabled' })
    }
    await page.goto(origin)
    await page.getByRole('alert').waitFor()
    const open = page.getByRole('button', { name: 'Excluir o perfil', exact: true })
    assert.equal(await open.isDisabled(), true)
    assert.equal(commands.length, 0)
    failRead = false
    await page.getByRole('button', { name: 'Conferir estado da exclusão' }).click()
    await open.click()
    const dialog = page.getByRole('dialog', { name: 'Excluir o perfil de Lua' }),
      confirm = dialog.getByRole('button', { name: 'Pedir a exclusão' })
    await dialog.waitFor()
    assert.equal(await confirm.isDisabled(), true)
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await assertFonts()
      const bounds = await dialog.boundingBox()
      assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
      await capture(`confirmacao-${width}.png`)
    }
    await dialog.getByRole('checkbox').check()
    await confirm.click()
    await dialog.getByRole('alert').waitFor()
    assert.equal(commands.length, 1)
    assert.equal(await page.getByText('Exclusão cancelada.', { exact: true }).count(), 0)
    await capture('resposta-perdida-320.png')
    await confirm.click()
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(commands.length, 2)
    assert.deepEqual(commands[1], commands[0])
    const cancel = page.getByRole('button', { name: 'Desistir da exclusão' })
    await cancel.click()
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByText(/O histórico do perfil foi preservado/).count(), 0)
    await cancel.click()
    await page.getByText('Exclusão cancelada. O histórico do perfil foi preservado.').waitFor()
    await capture('cancelamento-confirmado-320.png')

    // A atualização indisponível conserva o item e mostra erro, em vez de ocultar a fila.
    current = { ...current, state: 'scheduled', cancelledAt: null }
    await page.goto(`${origin}/?queue`)
    await page.getByText(/Lua: apagamento a partir de/).waitFor()
    queueUnavailable = true
    await page.getByRole('button', { name: /Conferir exclusões/ }).click()
    await page.getByRole('alert').waitFor()
    assert.equal(await page.getByText(/Lua: apagamento a partir de/).count(), 1)
    await capture('fila-indisponivel-320.png')

    // A concordância do outro responsável usa o pedido existente, após conferir as consequências.
    queueUnavailable = false
    const pendingId = '99999999-aaaa-4999-8999-999999999999'
    current = {
      operationId: pendingId,
      target: { kind: 'learner_profile', profileId },
      state: 'awaiting_consents',
      requestedAt: new Date().toISOString(),
      eraseAfter: null,
      cancelledAt: null,
      finalizedAt: null,
      consent: { required: 2, confirmed: 1, canConfirm: true },
    }
    await page.goto(origin)
    await page.getByText(/Os sete dias começam após a última confirmação/).waitFor()
    assert.equal(await page.getByText(/Exclusão marcada para/).count(), 0)
    await page.getByRole('button', { name: 'Conferir e confirmar a exclusão' }).click()
    const agree = dialog.getByRole('button', { name: 'Confirmar minha concordância' })
    assert.equal(await agree.isDisabled(), true)
    await dialog.getByRole('checkbox').check()
    await capture('concordancia-outro-responsavel-320.png')
    await agree.click()
    await dialog.waitFor({ state: 'hidden' })
    await page.getByText(/Exclusão marcada para/).waitFor()
    assert.equal(commands.at(-1).operationId, pendingId)

    // O leitor atrasado não volta a mostrar o pedido depois de trocar a sessão.
    holdRead = true
    await page.goto(origin)
    await page.waitForFunction(() => document.querySelector('[aria-busy="true"]'))
    assert.ok(releaseRead)
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    releaseRead()
    await page.getByRole('alert').filter({ hasText: 'A sessão mudou.' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Desistir da exclusão' }).count(), 0)
    assert.equal(
      await page.getByRole('button', { name: 'Excluir o perfil', exact: true }).count(),
      0,
    )
    await capture('sessao-encerrada-320.png')
    console.log(
      'Exclusão: consulta indisponível, mesmo pedido repetido, recibo correlacionado, fila e troca de sessão; quatro larguras aprovadas.',
    )
  },
)
