import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import type {
  GameTwoDNativePresentation,
  GameTwoDRuntimeApi,
} from '../src/official-extensions/game-2d/runtimeContract'

// Real engine and native Canvas in each browser. This is the engine capability gate,
// not a claim about the editor, SDK, kernel or a network room.
const studio = fileURLToPath(new URL('../', import.meta.url))
let engine: string
test.beforeAll(() => {
  engine = execFileSync(
    'bun',
    [
      '--no-env-file',
      '-e',
      "import { gameTwoDMultiplayerRuntime } from './src/official-extensions/game-2d/multiplayerRuntime';process.stdout.write(gameTwoDMultiplayerRuntime)",
    ],
    { cwd: studio, encoding: 'utf8', windowsHide: true },
  )
})

test('native pose is painted, local physics cannot move it, release restores local movement', async ({
  page,
}) => {
  await page.setContent('<canvas width="320" height="240" aria-label="Jogo de teste"></canvas>')
  const result = await page.evaluate((source) => {
    const target = window as unknown as {
      SZGame2D: GameTwoDRuntimeApi
      __SZ_MULTIPLAYER_ENGINE_BOOTSTRAP?: {
        registerGame2d(port: GameTwoDNativePresentation): void
      }
    }
    let captured: GameTwoDNativePresentation | undefined
    Object.defineProperty(target, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      configurable: true,
      value: Object.freeze({
        registerGame2d: (port: GameTwoDNativePresentation) => (captured = port),
      }),
    })
    // Only this trusted test callback holds the port. Author code runs after deletion.
    const script = document.createElement('script')
    script.textContent = source
    document.head.append(script)
    script.remove()
    delete target.__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP
    if (!captured) throw new Error('Native presentation was not registered')
    const api = target.SZGame2D
    const canvas = document.querySelector('canvas')
    const context = canvas?.getContext('2d')
    if (!context) throw new Error('Native canvas is missing')
    const sprite = api.createSprite({ x: 0, y: 0, w: 20, h: 20, color: '#ff0000' })
    const binding = captured.bind(sprite)
    binding.apply({ x: 40, y: 60, w: 20, h: 20, angle: 0 })
    sprite.x = 200
    sprite.vx = 10
    api.applyVelocity(sprite)
    api.drawSprite(context, sprite)
    const inside = [...context.getImageData(50, 70, 1, 1).data]
    const outside = [...context.getImageData(210, 10, 1, 1).data]
    const confirmed = [sprite.x, sprite.y, sprite.vx]
    binding.release()
    sprite.vx = 3
    api.applyVelocity(sprite)
    captured.dispose()
    return {
      inside,
      outside,
      confirmed,
      resumed: sprite.x,
      hidden: !('__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP' in target),
    }
  }, engine)
  expect(result).toEqual({
    inside: [255, 0, 0, 255],
    outside: [0, 0, 0, 0],
    confirmed: [40, 60, 0],
    resumed: 43,
    hidden: true,
  })
})

test('one hundred native restarts revoke old references and keep the renderer usable', async ({
  page,
}) => {
  await page.setContent('<canvas width="320" height="240" aria-label="Jogo de teste"></canvas>')
  const result = await page.evaluate((source) => {
    const target = window as unknown as {
      SZGame2D: GameTwoDRuntimeApi
      __SZ_MULTIPLAYER_ENGINE_BOOTSTRAP?: {
        registerGame2d(port: GameTwoDNativePresentation): void
      }
    }
    let port: GameTwoDNativePresentation | undefined
    Object.defineProperty(target, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      configurable: true,
      value: { registerGame2d: (value: GameTwoDNativePresentation) => (port = value) },
    })
    const script = document.createElement('script')
    script.textContent = source
    document.head.append(script)
    script.remove()
    delete target.__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP
    if (!port) throw new Error('Native presentation was not registered')
    const api = target.SZGame2D
    let sprite = api.createSprite({ color: '#00ff00' })
    api.onStart(() => {
      sprite = api.createSprite({ color: '#00ff00' })
    })
    const context = document.querySelector('canvas')?.getContext('2d')
    if (!context) throw new Error('Native canvas is missing')
    let revoked = 0
    for (let index = 0; index < 100; index++) {
      const old = sprite
      const binding = port.bind(old)
      binding.apply({ x: 10, y: 20, w: 20, h: 20, angle: 0 })
      const stopFollowing = port.follow(binding)
      api.restart()
      stopFollowing()
      context.clearRect(0, 0, 320, 240)
      api.drawSprite(context, old)
      if (context.getImageData(20, 30, 1, 1).data[3] !== 0)
        throw new Error('Restart painted an old shared sprite')
      if (api.cameraX() !== 0 || api.cameraY() !== 0)
        throw new Error('Restart retained the old camera')
      try {
        binding.apply({ x: 30, y: 40, w: 20, h: 20, angle: 0 })
      } catch {
        revoked++
      }
      try {
        port.bind(old)
      } catch {
        revoked++
      }
      binding.release()
    }
    const final = port.bind(sprite)
    final.apply({ x: 30, y: 40, w: 20, h: 20, angle: 0 })
    api.drawSprite(context, sprite)
    const pixel = [...context.getImageData(40, 50, 1, 1).data]
    port.dispose()
    return { revoked, pixel, canvases: document.querySelectorAll('canvas').length }
  }, engine)
  expect(result).toEqual({ revoked: 200, pixel: [0, 255, 0, 255], canvases: 1 })
})

test('native camera preserves local intent and a retired sprite stops painting immediately', async ({
  page,
}) => {
  await page.setContent('<canvas width="320" height="240" aria-label="Jogo de teste"></canvas>')
  const result = await page.evaluate((source) => {
    const target = window as unknown as {
      SZGame2D: GameTwoDRuntimeApi
      __SZ_MULTIPLAYER_ENGINE_BOOTSTRAP?: { registerGame2d(port: GameTwoDNativePresentation): void }
    }
    let port: GameTwoDNativePresentation | undefined
    Object.defineProperty(target, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      configurable: true,
      value: {
        registerGame2d(value: GameTwoDNativePresentation) {
          port = value
        },
      },
    })
    const script = document.createElement('script')
    script.textContent = source
    document.head.append(script)
    script.remove()
    delete target.__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP
    if (!port) throw new Error('Native presentation was not registered')
    const api = target.SZGame2D
    const canvas = document.querySelector('canvas')
    const context = canvas?.getContext('2d')
    if (!canvas || !context) throw new Error('Native canvas is missing')
    const sprite = api.createSprite({ color: '#ff0000' })
    const binding = port.bind(sprite)
    binding.apply({ x: 200, y: 100, w: 20, h: 20, angle: 0 })
    api.setCamera(2, 3)
    const stop = port.follow(binding)
    api.setCamera(7, 8)
    api.drawSprite(context, sprite)
    const center = [...context.getImageData(160, 120, 1, 1).data]
    const oldPosition = [...context.getImageData(210, 110, 1, 1).data]
    const following = [api.cameraX(), api.cameraY()]
    stop()
    const restored = [api.cameraX(), api.cameraY()]
    port.follow(binding)
    binding.retire()
    sprite.opacity = 1
    context.clearRect(0, 0, canvas.width, canvas.height)
    api.drawSprite(context, sprite)
    const afterRetirement = [...context.getImageData(203, 102, 1, 1).data]
    const replacement = port.bind(sprite)
    replacement.apply({ x: 220, y: 130, w: 20, h: 20, angle: 0 })
    binding.retire()
    api.drawSprite(context, sprite)
    const rebound = [...context.getImageData(223, 132, 1, 1).data]
    port.dispose()
    return {
      center,
      oldPosition,
      following,
      restored,
      afterRetirement,
      rebound,
      canvases: document.querySelectorAll('canvas').length,
    }
  }, engine)
  expect(result).toEqual({
    center: [255, 0, 0, 255],
    oldPosition: [0, 0, 0, 0],
    following: [50, -10],
    restored: [7, 8],
    afterRetirement: [0, 0, 0, 0],
    rebound: [255, 0, 0, 255],
    canvases: 1,
  })
})

test('private presentation paints after authored clear and keeps rendering during the child pause', async ({
  page,
}) => {
  await page.setContent('<canvas width="320" height="240" aria-label="Palco do jogo"></canvas>')
  const result = await page.evaluate(async (source) => {
    const target = window as unknown as {
      SZGame2D: GameTwoDRuntimeApi
      __SZ_MULTIPLAYER_ENGINE_BOOTSTRAP?: { registerGame2d(port: GameTwoDNativePresentation): void }
    }
    let port: GameTwoDNativePresentation | undefined
    Object.defineProperty(target, '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP', {
      configurable: true,
      value: {
        registerGame2d(value: GameTwoDNativePresentation) {
          port = value
        },
      },
    })
    const script = document.createElement('script')
    script.textContent = source
    document.head.append(script)
    script.remove()
    delete target.__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP
    if (!port || typeof port.present !== 'function')
      throw new Error('The native presentation phase is missing')
    const before = port.stageSize()
    const api = target.SZGame2D
    api.setupStage(320, 240, '#11172a')
    const context = document.querySelector('canvas')?.getContext('2d')
    if (!context) throw new Error('The stage is missing')
    const sprite = api.createSprite({ w: 20, h: 20, color: '#0000ff' })
    const binding = port.bind(sprite)
    let childFrames = 0,
      painted = 0,
      errors = 0
    const stop = port.present(
      () => binding.apply({ x: 40, y: 60, w: 20, h: 20, angle: 0 }),
      () => {
        painted++
        api.drawSprite(context, sprite)
      },
      () => {
        errors++
      },
    )
    api.gameLoop(() => {
      childFrames++
      context.fillStyle = '#ff0000'
      context.fillRect(0, 0, 320, 240)
    }, 'authored-clear')
    const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    await frame()
    await frame()
    await frame()
    const sample = () => [
      ...context.getImageData(
        Math.floor((50 * context.canvas.width) / 320),
        Math.floor((70 * context.canvas.height) / 240),
        1,
        1,
      ).data,
    ]
    const blue = sample()
    api.pauseGame()
    const childAtPause = childFrames,
      paintedAtPause = painted
    await frame()
    await frame()
    const paused = {
      childUnchanged: childFrames === childAtPause,
      presentationContinued: painted > paintedAtPause,
    }
    stop()
    api.resumeGame()
    await frame()
    await frame()
    const red = sample()
    port.dispose()
    return {
      before,
      blue,
      red,
      paused,
      errors,
      canvases: document.querySelectorAll('canvas').length,
    }
  }, engine)
  expect(result).toEqual({
    before: { width: 320, height: 240 },
    blue: [0, 0, 255, 255],
    red: [255, 0, 0, 255],
    paused: { childUnchanged: true, presentationContinued: true },
    errors: 0,
    canvases: 1,
  })
})
