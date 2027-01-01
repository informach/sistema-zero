import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const { salas } = JSON.parse(
  await readFile(
    new URL('../../../arquipelago-contracts/src/patio/planta-v4.json', import.meta.url),
  ),
)
const raiz = process.env.EVIDENCIAS ?? '.cache/patio'
await mkdir(raiz, { recursive: true })
const base = `http://127.0.0.1:${process.env.PORTA ?? 4520}/patio-do-sol?ensaio&sala=`
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
const sentidos = { U: [0, -1, 'w'], D: [0, 1, 's'], L: [-1, 0, 'a'], R: [1, 0, 'd'] }
async function prova(nivel, modo) {
  const toque = modo === 'toque',
    controle = modo === 'controle'
  const page = await browser.newPage({
    hasTouch: toque,
    viewport: toque ? { width: 390, height: 844 } : { width: 1280, height: 800 },
  })
  const cdp = await page.context().newCDPSession(page)
  const erros = []
  page.on('pageerror', (e) => erros.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text())
  })
  if (controle)
    await page.addInitScript(() => {
      window.pad = {
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 4 }, () => ({ pressed: false })),
      }
      navigator.getGamepads = () => [window.pad]
    })
  const nome = `${nivel}-${modo}`
  const passo = async (n, render = false) => {
    const u = await page.evaluate(([n, render]) => window.ensaio(n, render), [n, render])
    if (render) {
      const delta = u.azimute - u.yaw
      assert(
        Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 1e-5,
        `${nome} • câmera desviou ${delta} rad`,
      )
    }
    return u
  }
  const foto = async (sufixo) => {
    await passo(0, true)
    await page.screenshot({ path: `${raiz}/${nome}-${sufixo}.png` })
  }
  const abrir = async () => {
    await page.waitForFunction(() => window.ensaio !== undefined)
    await page.evaluate(() => document.fonts.ready)
    return passo(2, true)
  }
  const sala = salas[nivel - 1]
  const w = sala.p[2]
  let [x, z] = sala.start
  async function direcao(dx, dz, k, ativa) {
    if (controle)
      return page.evaluate(
        ([x, z]) => {
          window.pad.axes = [x, z, 0, 0]
        },
        ativa ? [dx, dz] : [0, 0],
      )
    if (!toque) return ativa ? page.keyboard.down(k) : page.keyboard.up(k)
    const box = await page.locator(`#${k}`).boundingBox()
    assert(box)
    await cdp.send('Input.dispatchTouchEvent', {
      type: ativa ? 'touchStart' : 'touchEnd',
      touchPoints: ativa ? [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] : [],
    })
  }
  async function acao(k, id, i) {
    if (controle) {
      await page.evaluate((i) => {
        window.pad.buttons[i].pressed = true
      }, i)
      await passo(4)
      await page.evaluate((i) => {
        window.pad.buttons[i].pressed = false
      }, i)
    } else if (toque) await page.locator(`#${id}`).tap({ timeout: 2500 })
    else await page.keyboard.press(k)
    return passo(1)
  }
  async function andar(d, empurrar) {
    const [dx, dz, k] = sentidos[d]
    x += dx
    z += dz
    const falta = (u) => (x * 2.1 - u.x) * dx + (z * 2.1 - u.z) * dz
    await direcao(dx, dz, k, true)
    let u = await passo(20)
    for (let i = 0; i < 36 && (empurrar ? u.face !== d : falta(u) > 0.065); i++) u = await passo(3)
    if (empurrar) {
      assert.equal(u.face, d, `${nome} face ${JSON.stringify({ x, z, u, d })}`)
      await passo(0, true)
      await direcao(dx, dz, k, false)
      const antes = await acao('e', 'empurrar', 1)
      assert(antes.ocupado)
      assert.deepEqual(antes.estado, u.estado)
      assert(!(await passo(90)).ocupado)
      await direcao(dx, dz, k, true)
      u = await passo(20)
      for (let i = 0; i < 25 && falta(u) > 0.065; i++) u = await passo(3)
    }
    await direcao(dx, dz, k, false)
    u = await passo(10)
    assert(
      Math.hypot(u.x - x * 2.1, u.z - z * 2.1) < 0.38,
      `${nome} apoio ${JSON.stringify({ x, z, u })}`,
    )
    return u
  }
  try {
    await page.goto(base + nivel + (controle ? '&noite&paleta=teal' : ''))
    const primeiro = await abrir()
    if (nivel === 8 && modo === 'teclado') {
      await page.keyboard.down('w')
      await passo(26, true)
      await page.keyboard.up('w')
      await passo(18, true)
      await page.reload()
      await abrir()
    }
    await foto('entrada')
    const pulo = await acao('Space', 'pular', 0)
    assert(pulo.y > primeiro.y)
    await passo(65)
    if (controle) {
      await page.evaluate(() => {
        window.pad.axes[2] = 0.85
      })
      assert(Math.abs((await passo(12, true)).yaw) > 0.1)
      await page.evaluate(() => {
        window.pad.axes[2] = -0.85
      })
      await passo(12)
      await page.evaluate(() => {
        window.pad.axes[2] = 0
      })
    } else if (toque) {
      const giro = async (delta) => {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: 180, y: 240 }],
        })
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: 180 + delta, y: 240 }],
        })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      await giro(75)
      assert(Math.abs((await passo(1, true)).yaw) > 0.1)
      await giro(-75)
    } else {
      await page.keyboard.down('q')
      assert(Math.abs((await passo(15, true)).yaw) > 0.1)
      await page.keyboard.up('q')
      await page.keyboard.down('r')
      await passo(15)
      await page.keyboard.up('r')
    }
    const repouso = await passo(1)
    assert(Math.abs(repouso.yaw) < 0.01)
    assert.equal((await passo(3600, true)).yaw, repouso.yaw)
    await page.locator('#dica').click()
    await foto('dica')
    for (const [j, [id, a, b, path]] of sala.steps.entries()) {
      let u
      for (const [i, d] of [...path].entries()) u = await andar(d, i === path.length - 1)
      assert.equal(u.estado[id], a + b * w)
      if (j === 0) {
        await foto('primeiro')
        await acao('z', 'desfazer', 2)
        assert.equal((await passo(1)).estado[id], primeiro.estado[id])
        await page.locator('#reset').click()
        await page.waitForLoadState()
        await abrir()
        ;[x, z] = sala.start
        for (const [i, d] of [...path].entries()) u = await andar(d, i === path.length - 1)
        await page.reload()
        assert.deepEqual((await abrir()).estado, u.estado)
      }
    }
    await foto('concluida')
    for (const d of sala.walkOut) await andar(d, false)
    assert.deepEqual([x, z], sala.exit)
    const d = sala.out[2] ? (x === 0 ? 'L' : 'R') : z === 0 ? 'U' : 'D'
    await andar(d, false)
    await andar({ U: 'D', D: 'U', L: 'R', R: 'L' }[d], false)
    assert.deepEqual(erros, [])
    console.log(
      nome,
      'OK',
      sala.steps.length,
      'empurrões, saída e retorno',
      primeiro.chamadas,
      'chamadas',
      primeiro.triangulos,
      'triângulos',
    )
  } catch (e) {
    await page.screenshot({ path: `${raiz}/${nome}-erro.png` })
    throw e
  } finally {
    await page.close()
  }
}
try {
  for (const modo of ['teclado', 'toque', 'controle'])
    for (const nivel of [4, 8]) await prova(nivel, modo)
} finally {
  await browser.close()
}
