import assert from 'node:assert/strict'

// Entrada real do cliente compilado, com a simulação em passo manual.
export async function cameraNoCastelo(p, seq, coletar) {
  await p.setViewportSize({ width: 1060, height: 694 })
  await p.getByText('Pausar', { exact: true }).evaluate((b) => b.click())
  await seq('map mapTab:0 place:9')
  const avancar = async (n) => {
    await p.getByText('+1 passo', { exact: true }).evaluate(async (b, n) => {
      for (let i = 0; i < n; i++) {
        b.click()
        await new Promise((ok) => requestAnimationFrame(ok))
      }
    }, n)
    return (await coletar()).registros.slice(-n)
  }
  const arco = (r) => r.at(-1).yaw - r[0].yaw
  const parada = await avancar(8)
  assert.ok(Math.abs(parada[0].p[0] - 112) < 0.5 && Math.abs(parada[0].p[2] + 81) < 0.5)
  const tela = p.locator('#view')
  await p.keyboard.down('q')
  await avancar(5)
  await tela.evaluate((el) => {
    el.addEventListener('keyup', (e) => e.stopPropagation(), { once: true })
    el.dispatchEvent(
      new KeyboardEvent('keyup', { key: 'q', code: 'KeyQ', bubbles: true, composed: true }),
    )
  })
  const solta = await avancar(16)
  await p.keyboard.up('q')
  await avancar(2)
  await p.keyboard.down('r')
  const perdida = await avancar(200)
  await p.keyboard.up('r')
  await avancar(2)
  await p.keyboard.down('q')
  const mantida = []
  for (let j = 0; j < 4; j++) {
    await p.keyboard.down('q')
    mantida.push(...(await avancar(36)))
  }
  await p.keyboard.up('q')
  const fim = await avancar(8)
  // Perder a captura com o botão ainda pressionado deve terminar o arrasto.
  const area = await tela.boundingBox()
  const x = area.x + area.width / 2,
    y = area.y + area.height / 2
  await p.mouse.move(x, y)
  await tela.evaluate((el) =>
    el.addEventListener('gotpointercapture', (e) => el.releasePointerCapture(e.pointerId), {
      once: true,
    }),
  )
  await p.mouse.down()
  await p.mouse.move(x - 30, y)
  const antes = await avancar(2)
  await p.mouse.move(x + 80, y)
  await p.mouse.up()
  await p.mouse.move(x - 60, y)
  const depois = await avancar(2)
  assert.equal(antes.at(-1).yaw, depois.at(-1).yaw)
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 64, y)
  await p.mouse.up()
  const arrasto = await avancar(4)
  assert.ok(Math.abs(arrasto[0].yaw - depois[0].yaw) > 0.4)
  assert.equal(arco(arrasto), 0)
  console.log(
    'castelo',
    JSON.stringify({
      parada: arco(parada),
      solta: arco(solta),
      perdida: arco(perdida),
      finalPerdida: arco(perdida.slice(-90)),
      mantida: arco(mantida),
      fim: arco(fim),
    }),
  )
  assert.equal(arco(parada), 0)
  assert.equal(arco(solta), 0)
  assert.equal(arco(perdida.slice(-90)), 0)
  assert.ok(arco(mantida) > 4.6)
  assert.equal(arco(fim), 0)

  const distancia = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2])
  await seq('map mapTab:0 place:9')
  const origem = (await avancar(3)).at(-1)
  const alvoX = x - 140
  const alvoY = y + 115
  await p.mouse.click(alvoX, alvoY, { button: 'right' })
  assert.ok(distancia(origem, (await avancar(30)).at(-1)) < 0.005)
  await p.mouse.click(alvoX, alvoY)
  assert.ok(distancia(origem, (await avancar(30)).at(-1)) > 0.1)

  await seq('map mapTab:0 place:9')
  await p.keyboard.down('w')
  const passos = await avancar(10)
  assert.ok(distancia(passos[0], passos.at(-1)) > 0.1)
  // Uma mudança de layout pode alterar o caractere, mas não a tecla física.
  await tela.evaluate((el) =>
    el.dispatchEvent(
      new KeyboardEvent('keyup', { key: 'z', code: 'KeyW', bubbles: true, composed: true }),
    ),
  )
  const descanso = await avancar(40)
  assert.ok(distancia(descanso.at(-8), descanso.at(-1)) < 0.005)
  await p.keyboard.up('w')
  console.log('OK clique intencional e soltura do movimento no castelo')
}
