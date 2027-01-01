import assert from 'node:assert/strict'

export async function verificarHud(p, seq, shot, faixa, vis) {
  const clicar = async (id) =>
    p
      .locator('[data-id="' + id + '"]:visible')
      .first()
      .click({ timeout: 10000 })
  const foto = (nome) => shot(faixa + '-' + nome)
  const avatar = p.locator('#perfil button[data-id=perfil]')
  const medidores = p.locator('#medidores button')
  const toque = () => p.locator('#joystick').isVisible()
  await p.locator('#load').waitFor({ state: 'detached' })
  await foto('chegada')
  assert.equal(await toque(), !!process.env.MOBILE)
  assert.equal(await medidores.count(), 3)
  if (vis)
    assert.ok(
      await p
        .locator('#retrato')
        .evaluate((el) => el.getContext('2d').getImageData(96, 96, 1, 1).data[3] > 0),
    )
  await avatar.focus()
  await p.keyboard.press('Enter')
  await p.locator('dialog[open]').waitFor({ timeout: 5000 })
  await p.keyboard.press('Escape')
  await p.locator('dialog[open]').waitFor({ state: 'detached', timeout: 5000 })
  assert.ok(await avatar.evaluate((a) => a.getRootNode().activeElement === a))
  if (await p.evaluate(() => document.fullscreenEnabled)) {
    await avatar.click()
    await clicar('full')
    await p.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 6000 })
    await avatar.click()
    await clicar('full')
    await p.waitForFunction(() => !document.fullscreenElement, null, { timeout: 6000 })
  }
  await avatar.click()
  await foto('menu')
  assert.equal(await p.locator('.grade .atalho').count(), 6)
  await clicar('missoes')
  assert.equal(await p.locator('dialog').getAttribute('aria-label'), 'Missões')
  await clicar('close')
  await clicar('map')
  await clicar('place:7')
  await foto('pomar')
  await p.waitForTimeout(1600)
  for (const [k, acao] of [
    ['fome', 'lanche'],
    ['energia', 'descansoLivre'],
    ['diversao', 'dancaLivre'],
  ]) {
    await clicar('cuidados:' + k)
    assert.equal(
      await p.locator('dialog').evaluate((d) => d.getRootNode().activeElement?.dataset.id),
      acao,
    )
    if (k === 'fome') await foto('cuidar')
    await clicar(acao)
    if (acao !== 'lanche') await clicar('levantar')
  }
  await avatar.click()
  await clicar('help')
  await clicar('controles:toque')
  await clicar('ritmoLivre')
  await foto('apoios')
  await clicar('close')
  assert.ok(await toque())
  for (const [width, height, grande = false] of [
    [390, 844],
    [844, 390],
    [320, 720],
    [1024, 768],
    [320, 720, true],
    [390, 844, true],
  ]) {
    await p.evaluate((g) => {
      document.documentElement.dataset.szLargeControls = String(g)
    }, grande)
    await p.setViewportSize({ width, height })
    await foto('toque-' + width + (grande ? '-grande' : ''))
    const problemas = await p.locator('.mundo').evaluate((m) => {
      const caixas = [
        ...m.querySelectorAll(
          '#perfil button,#local button,#joystick,#motion button,#dial,#pistaIris button,#cartaoGuia button',
        ),
      ].filter((e) => e.offsetWidth)
      const falhas = []
      for (const [i, el] of caixas.entries()) {
        const r = el.getBoundingClientRect(),
          nome = el.dataset.id || el.id
        if (
          r.width < 43.99 ||
          r.height < 43.99 ||
          r.left < 0 ||
          r.top < 0 ||
          r.bottom > innerHeight + 1 ||
          r.right > innerWidth + 1
        )
          falhas.push([nome, JSON.stringify(r)])
        for (const outro of caixas.slice(i + 1)) {
          const t = outro.getBoundingClientRect()
          if (
            Math.min(r.right, t.right) - Math.max(r.left, t.left) > 1 &&
            Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 1
          )
            falhas.push([nome, outro.dataset.id || outro.id])
        }
      }
      return falhas
    })
    assert.deepEqual(problemas, [], faixa + ' ' + width + ' ' + JSON.stringify(problemas))
  }
  await p.evaluate(() => {
    delete document.documentElement.dataset.szLargeControls
  })
  await seq('help controles:pc close')
  await p.setViewportSize({ width: 390, height: 844 })
  assert.equal(await toque(), false)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.waitForFunction(() => !!dados(), null, { timeout: 60000 })
  const fase = await p.evaluate((f) => {
    const etapa = dados().phase
    Object.assign(saves[f].salvamento.necessidades, { fome: 18, energia: 19, diversao: 92 })
    // Esta cópia tem outros valores. Usar outro perfil sintético para
    // não disputar com um rascunho ainda pendente do primeiro perfil.
    return start(f, undefined, 'qa-cuidados-' + f).then(() => etapa)
  }, faixa)
  await p.locator('#dial button').first().waitFor({ timeout: 90000 })
  await p.locator('#load').waitFor({ state: 'detached' })
  assert.equal(await toque(), false)
  assert.equal(await p.locator('#medidores .baixo').count(), 2)
  await foto('atencao')
  await clicar('cuidados:fome')
  await clicar('lanche')
  assert.equal(await p.locator('#medidores .baixo').count(), 0)
  assert.deepEqual(
    await p.locator('#medidores progress').evaluateAll((b) => b.map((e) => e.value)),
    [44, 23, 93],
  )
  await p.waitForFunction((f) => saves[f].salvamento.necessidades.fome > 40, faixa, {
    timeout: 60000,
  })
  assert.equal(await p.evaluate(() => dados().phase), fase)
  await seq('help controles:auto close')
  assert.equal(await toque(), !!process.env.MOBILE)
  await p.setViewportSize({ width: 1120, height: 790 })
  await seq('map place:0 build')
  assert.ok(await p.locator('#hud').isHidden())
  await seq('cancel pause close')
  console.log('OK HUD', faixa)
}

// Mesmos pontos de passagem para confrontar dois pacotes do cliente.
// A praça é vista do ponto inicial da Morada.
export async function cenasHud(p, seq, shot, faixa) {
  assert.equal(faixa, 'faisca')
  const pronto = async () => {
    await p.locator('#dial button').first().waitFor({ timeout: 90000 })
    await p.locator('#load').waitFor({ state: 'detached' })
  }
  await pronto()
  await shot('praca')
  await seq('map place:7')
  await shot('pomar')
  await seq('map place:16')
  await shot('patio')
  await seq('map place:5 nadar')
  await p.locator('[data-id=margem]').waitFor({ timeout: 60000 })
  await shot('agua')
  await seq('margem')
  await p.locator('[data-id=margem]').waitFor({ state: 'detached' })
  await seq('map place:0 build')
  await shot('editor')
  await seq('cancel pause')
  await shot('pausa')
  await seq('close quest quest quest go:l')
  await p.waitForFunction(() => dados()?.phase === 4, null, { timeout: 125000 })
  await seq('quest quest exitride')
  await p.waitForFunction(() => dados()?.phase === 6, null, { timeout: 60000 })
  await shot('bosque')
  const posicao = await p.evaluate(() => dados().pos)
  await p.evaluate((f) => start(f), faixa)
  await pronto()
  assert.deepEqual(await p.evaluate(() => dados().pos), posicao)
  await shot('retomada')
  console.log('OK cenas do HUD e retomada no Bosque')
}
