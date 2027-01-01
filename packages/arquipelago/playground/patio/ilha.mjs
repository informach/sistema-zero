import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { resolve } from 'node:path'

export async function servidorPatio(page) {
  const fonte = execFileSync('bun', [
    'build',
    '../arquipelago-contracts/src/patio/registro.ts',
    '--target=node',
    '--format=esm',
  ])
  const { aplicar, primeiro } = await import(
    'data:text/javascript;base64,' + fonte.toString('base64')
  )
  const registros = new Map()
  await page.exposeFunction('servicoPatio', (perfil, pedido) => {
    if (registros.get(perfil) === null) return { status: 200, corpo: null }
    const registro = registros.get(perfil) ?? primeiro()
    const novo = pedido ? aplicar(registro, pedido) : registro
    if (novo) registros.set(perfil, novo)
    else console.error('Rejeitado', pedido)
    return { status: novo ? 200 : 409, corpo: novo ?? registro }
  })
  return registros
}
export async function verificarPatio(p, seq, f, registros, shot) {
  const pasta = resolve(process.env.EVIDENCIAS || '.cache/ilha')
  fs.mkdirSync(pasta, { recursive: true })
  const planta = JSON.parse(fs.readFileSync('../arquipelago-contracts/src/patio/planta-v4.json'))
  await p.locator('#patio').waitFor({ state: 'attached', timeout: 6000 })
  await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
  if (process.env.ROTA === 'patio-mapa') {
    const alvo = p.locator('.places [data-id="place:16"]')
    const entrada = p.locator('#patio strong')
    if (process.env.VIS)
      await p.locator('.mundo pre').evaluate((el) => {
        el.parentElement.style.display = 'none'
      })
    await seq('map place:7')
    await shot('pomar')
    await seq('map mapTab:1')
    assert.equal(await alvo.count(), 0)
    await seq('mapTab:0')
    assert.equal(await p.locator('.places button').count(), 18)
    assert.match(await alvo.innerText(), /Pátio do Sol/)
    assert.equal(registros.get(f).progresso.descoberto, false)
    await shot('mapa')
    await alvo.click()
    await entrada.waitFor({ timeout: 30000 })
    assert.equal(await entrada.innerText(), 'Pátio do Sol')
    assert.match(await p.locator('#patio p').innerText(), /0 de 9/)
    await shot('entrada', 1500)
    assert.equal(registros.get(f).progresso.descoberto, true)
    await seq('map')
    assert.match(await alvo.getAttribute('class'), /selected/)
    await seq('place:7 map')
    const mapa = p.locator('#atlas canvas')
    const { width, height } = await mapa.boundingBox()
    const [x, z] = planta.origemGlobalXZMetros
    const [a, b] = planta.entrada
    const pos = (base, n) => (255 + (base + n * planta.unidadeMetros) * 0.82) / 510
    await mapa.click({ position: { x: width * pos(x, a), y: height * pos(z, b) } })
    await entrada.waitFor({ timeout: 30000 })
    assert.equal(await entrada.innerText(), 'Pátio do Sol')
    assert.equal(registros.get(f).progresso.concluidos, 0)
    if (process.env.VIS) {
      await p.waitForFunction(() => !!dados())
      await p.evaluate((f) => {
        dados().pos = [-84, -125, 0]
        return start(f)
      }, f)
      await p.locator('#dial button').first().waitFor({ timeout: 180000 })
      await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
      await p.locator('.mundo pre').evaluate((el) => {
        el.parentElement.style.display = 'none'
      })
      await shot('trilha', 1500)
    }
    console.log('OK mapa do Pátio • lista, marcador, descoberta e retorno', f)
    return
  }
  await seq('map place:7')
  const mirante = process.env.ROTA === 'patio-mirante'
  if (mirante) {
    await p.waitForFunction(() => !!dados())
    const salvo = registros.get(f)
    salvo.progresso.descoberto = true
    salvo.progresso.concluidos = 9
    await p.evaluate((f) => {
      dados().pos = [-76.55, -171.95, 0]
      return start(f)
    }, f)
    await p.locator('#dial button').first().waitFor({ timeout: 180000 })
    await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
    if (process.env.VIS) {
      await seq('book patio-premio')
      await p.locator('#patio strong').waitFor({ timeout: 30000 })
      await p.locator('.mundo pre').evaluate((el) => {
        el.parentElement.style.display = 'none'
      })
      await shot('mirante')
      return
    }
  }
  if (process.env.FOTO_PATIO) {
    const n = Number(process.env.FOTO_PATIO)
    const s = planta.salas[n - 1]
    const [x, z] = planta.origemGlobalXZMetros
    const pos = [
      x + (s.p[0] + s.start[0] + 0.5) * planta.unidadeMetros,
      z + (s.p[1] + s.start[1] + 0.5) * planta.unidadeMetros,
      0,
    ]
    await p.waitForFunction(() => !!dados())
    const salvo = registros.get(f)
    salvo.progresso.descoberto = true
    salvo.progresso.concluidos = n - 1
    await p.evaluate(
      ([f, pos]) => {
        dados().pos = pos
        return start(f)
      },
      [f, pos],
    )
    await p.locator('#patio strong').waitFor({ timeout: 90000 })
    await p.locator('.mundo pre').evaluate((el) => {
      el.parentElement.style.display = 'none'
    })
    await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
    assert.match(await p.locator('#patio strong').innerText(), new RegExp('^' + n + '/9'))
    await shot('retomada-' + n)
    await seq('patio-dica')
    await shot('dica-' + n)
    return
  }
  await p.getByText('Pausar', { exact: true }).evaluate((b) => b.click())
  await p.evaluate(() => {
    const r = [...document.querySelectorAll('#game *')].find((el) =>
      el.shadowRoot?.querySelector('#dial'),
    ).shadowRoot
    const passo = [...r.querySelectorAll('button')].find((el) => el.textContent === '+1 passo')
    const pre = r.querySelector('pre')
    const pad = { axes: [0, 0, 0, 0], buttons: [{ pressed: false }, { pressed: false }] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
    const pose = () => JSON.parse(pre.dataset.pose)
    async function avancar(n = 1) {
      for (let i = 0; i < n; i++) {
        passo.click()
        await new Promise((ok) => requestAnimationFrame(ok))
      }
    }
    window.andar = async (x, z, empurrar = false) => {
      const inicial = pose()
      for (let i = 0; i < 550; i++) {
        const [a, , b, yaw] = pose()
        const dx = x - a,
          dz = z - b,
          dist = Math.hypot(dx, dz)
        if (
          empurrar
            ? r.querySelector('#patio:not([hidden]) [data-id=patio-empurrar]:enabled')
            : dist < 0.084
        ) {
          pad.axes = [0, 0, 0, 0]
          await avancar(6)
          return pose()
        }
        if (i === 549)
          throw Error(
            JSON.stringify({
              inicial,
              x,
              z,
              empurrar,
              pose: pose(),
              painel: r.querySelector('#patio').innerText,
            }),
          )
        const escala = (0.16 + 0.84 * Math.min(1, dist * 1.55)) / dist
        pad.axes = [
          (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * escala,
          (dz * Math.cos(yaw) + dx * Math.sin(yaw)) * escala,
          0,
          0,
        ]
        await avancar()
      }
    }
    window.avancar = avancar
    window.lerPose = pose
    return avancar(5)
  })
  const ir = (...a) => p.evaluate((args) => andar(...args), a)
  const avancar = (n) => p.evaluate((n) => avancar(n), n)
  if (mirante) {
    console.log('pé', await p.evaluate(() => lerPose()))
    const alto = await ir(-76.55, -180.8)
    console.log('topo', alto)
    assert.ok(Math.abs(alto[1] - 12.25) < 0.1)
    await seq('patio-depois')
    await avancar(3)
    assert.equal(registros.get(f).progresso.insigniaRecolhida, false)
    const baixo = await ir(-76.55, -172)
    console.log('pé', baixo)
    assert.ok(Math.abs(baixo[1] - 9.25) < 0.1)
    await ir(-72, -172)
    const voltar = async () => {
      await seq('book patio-premio')
      await avancar(18)
      assert.ok(
        (await p.locator('[data-id=patio-resgatar]').isVisible()) ||
          registros.get(f).progresso.insigniaRecolhida,
      )
    }
    const deslizar = async () => {
      await ir(-74, -180.8)
      await ir(-74, -182.5)
      const topo = await p.evaluate(() => lerPose())
      console.log('antes', topo)
      await avancar(30)
      const parado = await p.evaluate(() => lerPose())
      assert.ok(Math.hypot(...topo.slice(0, 3).map((v, i) => v - parado[i])) < 0.04)
      assert.equal(topo[3], parado[3])
      const curta = await p.locator('[data-id=patio-descer]').getAttribute('aria-label')
      await seq('patio-descer')
      await avancar(52)
      const meio = await p.evaluate(() => lerPose())
      console.log('meio', meio)
      if (curta.includes('trilha')) assert.ok(Math.abs(meio[0] + 63.35) < 0.1)
      else assert.ok(meio[0] > -73 && meio[0] < -64)
      await avancar(120)
      const fim = await p.evaluate(() => lerPose())
      console.log('fim', fim)
      assert.ok(Math.abs(fim[0] + 63.35) < 0.1 && Math.abs(fim[1] - 9.25) < 0.1)
    }
    await voltar()
    await deslizar()
    assert.equal(registros.get(f).progresso.insigniaRecolhida, false)
    await voltar()
    await seq('patio-resgatar')
    await avancar(4)
    await seq('patio-usar')
    await avancar(4)
    assert.ok(registros.get(f).progresso.usarNaCapa)
    await seq('help reduce close')
    const rev = registros.get(f).revisao
    await deslizar()
    await voltar()
    assert.equal(registros.get(f).revisao, rev)
    assert.equal(await p.locator('[data-id=patio-resgatar]').isVisible(), false)
    const premio = registros.get(f)
    registros.set(f, null)
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await avancar(12)
    const apos = await p.evaluate(() => lerPose())
    assert.ok(Math.hypot(apos[0] + 87.05, apos[2] + 136.3) < 0.2)
    await ir(-86, -136.3)
    assert.equal(await p.locator('#patio').isVisible(), false)
    registros.set(f, premio)
    await p.evaluate((f) => start(f), f)
    await p.locator('#patio').waitFor({ state: 'attached', timeout: 90000 })
    await p.locator('.mundo #load').waitFor({ state: 'detached', timeout: 90000 })
    await seq('book patio-premio')
    assert.equal(registros.get(f).revisao, rev)
    assert.ok(registros.get(f).progresso.usarNaCapa)
    console.log(
      'OK mirante, saída lateral, descida antes e depois do resgate, diário, desativação e retomada',
    )
    return
  }
  console.log('Pomar', await p.evaluate(() => lerPose()))
  for (const [x, z] of [
    [-92, -101],
    [-84, -120],
    [-87.05, -136.3],
  ])
    console.log('trilha', await ir(x, z))
  assert.ok(registros.get(f).progresso.descoberto)
  const baixar = p.waitForEvent('download')
  await p.getByText('Exportar', { exact: true }).evaluate((b) => b.click())
  const fonte = JSON.parse(fs.readFileSync(await (await baixar).path()))
  fs.writeFileSync(resolve(pasta, f + '-cena.json'), JSON.stringify(fonte))
  assert.ok(!fonte.registros.some((r) => r.salto))
  const pomar = fonte.referencia.itens.filter(
    ([id, , , x, , z]) =>
      id.startsWith('orchard:') && x >= -113000 && x <= -89000 && z >= -97000 && z <= -76000,
  )
  assert.equal(pomar.length, 20, 'O Pomar precisa manter as cinco fileiras de quatro árvores')
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++)
      assert.ok(pomar.some((v) => v[3] === -113000 + 6000 * i && v[5] === -76000 - 7000 * j))

  await shot('arco')
  const rotas = []
  let qtd = 0
  for (const [i, s] of planta.salas.entries()) {
    const [x, z] = s.p
    const [a, b] = planta.origemGlobalXZMetros
    let [j, k] = s.start
    const andarCasa = (empurrar = false) =>
      ir(
        a + (x + j + 0.5) * planta.unidadeMetros,
        b + (z + k + 0.5) * planta.unidadeMetros,
        empurrar,
      )
    const entrada = await andarCasa()
    console.log('Sala', i + 1, entrada)
    if (i === 0) {
      const medidas = await p.locator('#patio').evaluate((painel) => {
        const faixa = painel.dataset.band
        const dados = []
        for (const nome of [
          'faisca',
          'explorador',
          'construtor',
          'inventor',
          'arquiteto',
          'visionario',
          'realizador',
        ]) {
          painel.dataset.band = nome
          for (const grande of ['false', 'true']) {
            painel.dataset.szLargeControls = grande
            const a = painel.querySelector('[data-id=patio-dica]'),
              b = painel.querySelector('[data-id=patio-empurrar]')
            dados.push([nome, grande, a.offsetHeight, b.offsetHeight])
          }
        }
        painel.dataset.band = faixa
        painel.dataset.szLargeControls = 'false'
        return dados
      })
      const alturas = [68, 58, 52, 50, 44, 44, 44]
      const principais = [84, 70, 62, 58, 52, 52, 52]
      for (const [j, [, , a, b]] of medidas.entries()) {
        assert.ok(a >= alturas[Math.floor(j / 2)] && b >= principais[Math.floor(j / 2)])
        if (j % 2) assert.ok(a >= medidas[j - 1][2] && b >= medidas[j - 1][3])
      }
      console.log('Régua Kids', JSON.stringify(medidas))
    }
    await seq('patio-dica')
    await p.evaluate(() => avancar(2))
    await shot('sala-' + (i + 1))
    const caminhar = async (path, push) => {
      for (const [m, d] of [...path].entries()) {
        const [dx, dz] = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[d]
        j += dx
        k += dz
        if (push && m === path.length - 1) {
          await andarCasa(true)
          if (qtd % 2 === 0) await p.keyboard.press('e')
          else await seq('patio-empurrar')
          await p.evaluate(() => avancar(93))
          qtd++
          assert.equal(registros.get(f).revisao, qtd + 1)
        }
        await andarCasa()
      }
    }
    for (const step of s.steps) await caminhar(step[3], true)
    assert.equal(registros.get(f).progresso.concluidos, i + 1)
    if (i === 0) {
      await seq('patio-repetir')
      await p.evaluate(() => avancar(7))
      ;[j, k] = s.start
      k--
      await andarCasa(true)
      await seq('patio-empurrar')
      await p.evaluate(() => avancar(93))
      assert.equal(registros.get(f).revisao, 2)
      await andarCasa()
    }
    await caminhar(s.walkOut, false)
    const saida = await p.evaluate(() => lerPose())
    rotas.push({ nivel: i + 1, entrada, saida, qtd })
    fs.writeFileSync(resolve(pasta, f + '-salas.json'), JSON.stringify(rotas))
  }
  assert.equal(qtd, 53)
  await ir(-76.55, -171.95)
  assert.ok((await ir(-76.55, -180.8))[1] > 12.2)
  await seq('patio-resgatar')
  await p.evaluate(() => avancar(3))
  assert.ok(registros.get(f).progresso.insigniaRecolhida)
  await seq('book patio-capa')
  await p.evaluate(() => avancar(3))
  assert.ok(registros.get(f).progresso.usarNaCapa)
  await seq('book patio-voltar')
  await p.evaluate(() => avancar(3))
  const [x, , z] = await p.evaluate(() => lerPose())
  assert.ok(Math.hypot(x + 87.05, z + 136.3) < 0.2)
  console.log('OK Pátio', f, qtd, 'empurrões, 9 salas, prêmio, capa e retorno')
}
