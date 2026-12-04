/**
 * MP-40 com o interpretador REAL: o jogo Pygame Zero da criança roda em CPython 3.14.2 (a versão do
 * Pyodide) com o `pgzero` do navegador (`py/pgzero`, `_sz.py`), falando com o renderizador real;
 * a partida vem do kernel qualificado pela ponte e pelo adaptador fino. O Pyodide no quadro isolado
 * é provado no navegador (e2e-runtime/python-pgzero-multiplayer.spec.ts).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { installPgzeroCanvas } from './__fixtures__/pgzero/canvas'
import { runPgzeroChild } from './__fixtures__/pgzero/child'
import { openPgzeroRoom, type PgzeroRoom, publicHash } from './__fixtures__/pgzero/room'
import { compilePgzeroRules, PGZERO_LAYOUT } from './__fixtures__/pgzero/rules'
import { createPgzeroScreen, type PgzeroScreen } from './__fixtures__/pgzero/screen'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'

const canvasPort = installPgzeroCanvas()
const SCALE = PYTHON_PGZERO_PRESENTATION.unitsPerKernelUnit
/** Uma imagem de 1 × 1 pixel: a nave da criança, de um tamanho que nada tem a ver com o collider. */
const NAVE_PNG = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/1sAAAAASUVORK5CYII=',
    'base64',
  ),
)
const decoder = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
const bitmaps: { width: number; height: number }[] = []
beforeAll(() => {
  // O happy-dom não decodifica imagens: o tamanho sai do cabeçalho do PNG, como no navegador.
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    value: async (blob: Blob) => {
      const bytes = new DataView(await blob.arrayBuffer())
      const bitmap = { width: bytes.getUint32(16), height: bytes.getUint32(20), close() {} }
      bitmaps.push(bitmap)
      return bitmap
    },
  })
})
afterAll(() => {
  if (decoder) Object.defineProperty(globalThis, 'createImageBitmap', decoder)
  else Reflect.deleteProperty(globalThis, 'createImageBitmap')
  canvasPort.restore()
})

/**
 * O jogo individual da criança: a nave dela (Actor com imagem), o `update`/`draw` e os hooks de
 * teclado dela. `J` anda com a nave local; `K` quebra o jogo (erro do interpretador).
 */
const PROGRAM = `import pgzrun

WIDTH = 640
HEIGHT = 480
TITLE = "Minha nave"

nave = Actor("nave", (100, 400))
apertos = 0


def update(dt):
    if keyboard.j:
        nave.x += 5


def draw():
    screen.clear()
    screen.fill((20, 24, 60))
    nave.draw()
    screen.draw.filled_rect(Rect((nave.x, 300), (20, 20)), (15, 118, 110))


def on_key_down(key):
    global apertos
    if key == keys.J:
        apertos += 1
        print("apertou", apertos)
    if key == keys.K:
        1 / 0


def on_key_up(key):
    if key == keys.J:
        print("nave em", int(nave.x))


pgzrun.go()
`

let pump: ReturnType<typeof setInterval> | undefined
async function open(): Promise<{ match: PgzeroRoom; screen: PgzeroScreen }> {
  const kernel = await qualifiedKernel()
  const { rules } = await compilePgzeroRules('cooperative', kernel.hash)
  let real: PgzeroScreen | undefined
  const match = await openPgzeroRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    screens: (slot) => {
      if (slot !== 1) return null
      real = createPgzeroScreen(() => canvasPort.frames(), { scripted: false })
      return real
    },
  })
  // O jogo Python precisa dos quadros de animação para seguir (um por quadro do jogo).
  pump = setInterval(() => canvasPort.frames(), 4)
  await match.step(2)
  return { match, screen: real! }
}
async function close(match: PgzeroRoom) {
  if (pump) clearInterval(pump)
  pump = undefined
  await match.close()
}

const window1 = () => globalThis.window
function key(code: string, value: string, type: 'keydown' | 'keyup') {
  window1().dispatchEvent(new KeyboardEvent(type, { code, key: value, bubbles: true }))
}

const shipOf = (match: PgzeroRoom, slot: 1 | 2 | 3 | 4) =>
  match.entities(slot, 'nave').find((ship) => ship.ownerSlot === slot)!

describe('Pygame Zero · interpretador real (CPython) com a partida', () => {
  test('o jogo da criança roda com os hooks dele; o Actor e o FPS locais não mudam a partida', async () => {
    const { match, screen } = await open()
    const child = runPgzeroChild(PROGRAM, screen.renderer, { 'nave.png': NAVE_PNG })
    try {
      await child.until(5)
      const ships = ([1, 2, 3, 4] as const).map((slot) => shipOf(match, slot).position)
      // J: só o jogo local da criança usa (a partida não tem essa tecla).
      key('KeyJ', 'j', 'keydown')
      const pressed = child.requests()
      await child.until(pressed + 20)
      key('KeyJ', 'j', 'keyup')
      await child.until(child.requests() + 5)
      await match.step(6)
      // As naves da partida ficaram onde o kernel as deixou.
      expect(([1, 2, 3, 4] as const).map((slot) => shipOf(match, slot).position)).toEqual(ships)
      // A camada da partida continua inteira, mesmo com o screen.clear() da criança a cada quadro.
      const layer = screen.renderer.presentation!.inspect()
      expect(layer.actors).toHaveLength(8)
      const own = layer.actors.find((actor) => actor.label === 'Jogador 1')!
      // A imagem da criança (1 × 1) chegou: a nave da partida a usa no tamanho do collider.
      expect(bitmaps.some((bitmap) => bitmap.width === 1 && bitmap.height === 1)).toBe(true)
      expect(own).toMatchObject({
        image: 'images/nave.png',
        w: 2 * PGZERO_LAYOUT.shipHalf[0] * SCALE,
        h: 2 * PGZERO_LAYOUT.shipHalf[1] * SCALE,
      })
      canvasPort.frames()
      expect(canvasPort.calls(screen.layer())).toContainEqual(
        expect.objectContaining({
          name: 'drawImage',
          args: [expect.anything(), -own.w / 2, -own.h / 2, own.w, own.h],
        }),
      )
      // A tela do jogo nunca recebeu o desenho da partida.
      expect(canvasPort.calls(screen.canvas()).some((call) => call.name === 'fillText')).toBe(false)
      // A partida segue pela entrada da partida (o toque), com o jogo Python rodando por baixo.
      const before = shipOf(match, 1).position
      screen.pointer(300, 0, true)
      await match.step(10)
      screen.pointer(300, 0, false)
      await match.step(3)
      expect(shipOf(match, 1).position[0]).toBeGreaterThan(before[0])
      const values = new Set<string>()
      for (const slot of [1, 2, 3, 4] as const)
        values.add(await publicHash(match.state(slot).publicState))
      expect(values.size).toBe(1)
      expect(match.seat(1).errors).toEqual([])
    } finally {
      child.stop()
      const { stderr } = await child.exited
      await close(match)
      // Os hooks da criança rodaram de verdade, no Python: a nave local andou.
      expect(stderr).toContain('apertou 1')
      const moved = /nave em (\d+)/.exec(stderr)
      expect(Number(moved?.[1])).toBeGreaterThan(100)
    }
  }, 120_000)

  test('um erro do Python solta só aquela tela; as outras seguem com o kernel', async () => {
    const { match, screen } = await open()
    const child = runPgzeroChild(PROGRAM, screen.renderer, { 'nave.png': NAVE_PNG })
    try {
      await child.until(5)
      key('KeyK', 'k', 'keydown')
      key('KeyK', 'k', 'keyup')
      const { code, stderr } = await child.exited
      expect(code).not.toBe(0)
      expect(stderr).toContain('ZeroDivisionError')
      // A prévia encerra a execução que falhou: a tela 1 sai da partida, sem callback depois.
      const old = match.seat(1)
      match.leaveScreen(1)
      old.screen.dispose()
      await match.step(8)
      expect(old.screen.canvas()).toBeNull()
      expect(old.bridge.counts().replicas).toBe(0)
      // As outras três telas seguem iguais ao kernel, e a nave 1 continua na sala.
      const values = new Set<string>()
      for (const slot of [2, 3, 4] as const) {
        values.add(await publicHash(match.state(slot).publicState))
        expect(match.seat(slot).screen.renderer.presentation!.inspect().actors).toHaveLength(8)
        expect(match.seat(slot).errors).toEqual([])
      }
      expect(values.size).toBe(1)
      expect(match.entities(2, 'nave')).toHaveLength(4)
    } finally {
      child.stop()
      await child.exited
      await close(match)
    }
  }, 120_000)
})
