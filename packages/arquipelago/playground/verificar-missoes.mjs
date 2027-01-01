import assert from 'node:assert/strict'
export async function verificarMissoes(p, seq, shot, f) {
  const foto = (nome) => shot(f + '-' + nome)
  const cartao = p.locator('#cartaoGuia')
  const etapa = async (texto) => {
    await cartao.getByText(texto, { exact: true }).first().waitFor({ timeout: 35000 })
  }
  const clicar = async (id) =>
    p
      .locator('dialog[open] [data-id="' + id + '"]')
      .first()
      .click({ timeout: 12000 })
  const acao = async (id) =>
    p
      .locator('#dial [data-id="' + id + '"]')
      .first()
      .click({ timeout: 12000 })
  const abrir = () => cartao.locator('.cabecalhoGuia').click()
  const seta = p.locator('#setaGuia')
  const modo = async (grande) =>
    p.evaluate((v) => {
      document.documentElement.dataset.szLargeControls = String(v)
    }, grande)
  await p.locator('#load').waitFor({ state: 'detached' })
  await etapa('Encontre a Capi')
  await foto('chegada')
  await modo(true)
  await abrir()
  await foto('pedido')
  const capi = p.getByRole('slider', { name: 'Girar a Capi' })
  await capi.press('ArrowRight')
  assert.equal(await capi.getAttribute('aria-valuenow'), '1')
  await capi.press('Home')
  const caixa = await capi.boundingBox()
  const x = caixa.x + 18,
    y = caixa.y + 18
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 42, y)
  await p.mouse.up()
  assert.equal(await capi.getAttribute('aria-valuenow'), '3')
  await p.mouse.move(x + 82, y)
  assert.equal(await capi.getAttribute('aria-valuenow'), '3')
  const ouvir = p.locator('dialog [data-id=ouvirObjetivo]')
  if (await ouvir.count()) {
    await p.evaluate(() => {
      window.lidas = []
      window.speechSynthesis.speak = (fala) => {
        lidas.push([fala.lang, fala.text])
        fala.onend?.()
      }
    })
    await clicar('ouvirObjetivo')
  }
  await clicar('pistaObjetivo')
  await clicar('pistaObjetivo')
  if (await ouvir.count()) {
    await clicar('ouvirObjetivo')
    const lidas = await p.evaluate(() => lidas)
    assert.equal(lidas[0][0], 'pt-BR')
    assert.equal(lidas[1][1], await p.locator('dialog .legendaGuia').textContent())
    assert.notEqual(lidas[0][1], lidas[1][1])
  }
  await clicar('acompanhar:capi')
  await seta.waitFor({ timeout: 9000 })
  await foto('caminho')
  await seq('book hunt')
  assert.ok(await seta.isHidden())
  await cartao.locator('[data-id=voltarGuia]').click()
  await seta.waitFor({ timeout: 9000 })
  await seq('map')
  assert.equal(await p.locator('#atlas .seguido').getAttribute('data-id'), 'place:1')
  await foto('mapa')
  await clicar('filtrar:3')
  assert.equal(await p.locator('.places button').count(), 0)
  await clicar('filtrar:0')
  assert.equal(await p.locator('.places button').count(), 18)
  await p
    .locator('.places [data-id="place:17"]')
    .getByText(/Recanto do Mirante/)
    .waitFor()
  await p
    .locator('.places [data-id="place:16"]')
    .getByText(/Pátio do Sol/)
    .waitFor()
  await seq('mapTab:1')
  assert.equal(await p.locator('.places button:enabled').count(), 0)
  await seq('mapTab:0 place:7')
  await acao('collect')
  await etapa('Encontre a Capi')
  await seq('missoes')
  await foto('missoes')
  await clicar('explorarMissoes')
  await foto('explorar')
  await clicar('objetivo:patio')
  await clicar('acompanhar:patio')
  await etapa('Sala 1 de 9')
  await seq('missoes objetivo:capi viajarObjetivo:capi')
  await etapa('Encontre a Capi')
  await modo(false)
  await acao('quest')
  await etapa('Um filhote perdido')
  await acao('quest')
  await etapa('Abra o Livro Dourado')
  await acao('quest')
  assert.ok(await cartao.isHidden())
  await seq('missoes objetivo:capi')
  assert.equal(await p.locator('dialog [data-id="viajarObjetivo:capi"]').count(), 0)
  for (let i = 0; i < 3; i++) await clicar('pistaObjetivo')
  const pista = await p.locator('dialog .legendaGuia').textContent()
  const esperada = {
    faisca: 'esquerda',
    explorador: 'esquerda',
    construtor: 'símbolo',
    inventor: 'segunda',
    arquiteto: 'símbolo',
    visionario: 'Sem cor',
    realizador: 'Sem cor',
  }
  assert.ok(pista.includes(esperada[f]), pista)
  await clicar('close')
  async function resgatar() {
    if (f === 'faisca') await seq('go:l')
    else if (f === 'explorador') await seq('go:l go:r')
    else {
      const avancado = ['visionario', 'realizador'].includes(f)
      if (avancado) await seq('mode:gray')
      else if (f !== 'inventor') await seq('symbol:1')
      await seq('turn:0l turn:1r test')
      if (avancado || f === 'arquiteto') {
        if (avancado) {
          await p.locator('[data-id=signal]').waitFor({ timeout: 20000 })
          await seq('signal')
        } else await p.getByText('Planeje o desvio').waitFor({ timeout: 20000 })
        await seq('turn:0r turn:1l test')
        if (f === 'realizador') {
          await p.locator('[data-id=validar]').waitFor({ timeout: 20000 })
          await seq('validar')
        }
      }
    }
  }
  await resgatar()
  await etapa('Acenda o Farol')
  await p.waitForFunction(() => dados()?.phase === 4)
  assert.equal(await p.evaluate(() => dados().found.length), 1)
  await abrir()
  await clicar('viajarObjetivo:capi')
  await etapa('Acenda o Farol')
  assert.equal(await p.locator('#dial [data-id=quest]').textContent(), 'Acender')
  await foto('farol')
  await acao('quest')
  await acao('exitride')
  await etapa('Encha a cesta')
  await foto('bosque')
  await p.waitForFunction(() => dados()?.phase === 6, null, { timeout: 60000 })
  await seq('missoes')
  assert.equal(await p.locator('dialog [data-id=irFoto]').count(), 1)
  await seq('close pause reset again')
  await cartao.locator('[aria-label*="Repetição"]').waitFor()
  await seq('map mapTab:1')
  assert.equal(await p.locator('.places button:enabled').count(), 15)
  await seq('close quest quest quest')
  await resgatar()
  await etapa('Encha a cesta')
  console.log('OK missões', f)
}
