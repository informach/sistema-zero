import { beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { gameTwoDRuntime } from '../runtime'

async function runtimeWorkerCompletes(operation: string): Promise<boolean> {
  const source = `
    var gameTwoDRuntime = ${JSON.stringify(gameTwoDRuntime)};
    var noop = function () {};
    globalThis.document = {
      addEventListener: noop,
      hidden: false,
      querySelector: function () { return null; }
    };
    var win = {
      addEventListener: noop,
      SZGame2D: undefined,
      performance: { now: function () { return 0; } },
      devicePixelRatio: 1
    };
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, function () { return 0; });
    var api = win.SZGame2D;
    var gradient = { addColorStop: noop };
    var ctx = new Proxy({
      canvas: { width: 320, height: 240 },
      createLinearGradient: function () { return gradient; }
    }, {
      get: function (target, key) { return key in target ? target[key] : noop; }
    });
    ${operation}
    postMessage('completed');
  `
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  const worker = new Worker(url)

  return await new Promise<boolean>((resolve, reject) => {
    let settled = false
    const finish = (result: boolean, error?: Error) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      worker.terminate()
      URL.revokeObjectURL(url)
      if (error) reject(error)
      else resolve(result)
    }
    const timeout = setTimeout(() => finish(false), 1_000)
    worker.onmessage = () => finish(true)
    worker.onerror = (event) => finish(false, new Error(event.message))
  })
}

interface SZGame2DSurface {
  SZGame2D: {
    createSprite: (
      opts: Partial<{ x: number; y: number; w: number; h: number; color: string }>,
    ) => {
      x: number
      y: number
      w: number
      h: number
      color: string
      vx: number
      vy: number
      angle?: number
      opacity?: number
    }
    isColliding: (a: unknown, b: unknown) => boolean
    drawSprite: (ctx: unknown, sprite: unknown) => void
    keys: { left: boolean; right: boolean; up: boolean; down: boolean }
    randomBetween: (min: number, max: number) => number
  }
}

function loadRuntime(): SZGame2DSurface {
  type Listener = (ev: unknown) => void
  const listeners: Record<string, Listener[]> = {}
  const win = {
    addEventListener(name: string, fn: Listener) {
      listeners[name] ??= []
      listeners[name].push(fn)
    },
    SZGame2D: undefined,
  } as unknown as Record<string, unknown>
  const requestAnimationFrame = () => 0
  // Executa o runtime num escopo controlado, com `window` e
  // `requestAnimationFrame` como argumentos. O runtime define
  // `window.SZGame2D` que depois lemos.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, requestAnimationFrame)
  return win as unknown as SZGame2DSurface
}

describe('gameTwoDRuntime', () => {
  let api: SZGame2DSurface['SZGame2D']
  beforeEach(() => {
    api = loadRuntime().SZGame2D
  })

  it('createSprite preenche defaults', () => {
    const s = api.createSprite({ x: 5, y: 10 })
    expect(s.x).toBe(5)
    expect(s.y).toBe(10)
    expect(s.w).toBe(32)
    expect(s.color).toBe('#22d3ee')
    expect(s.vx).toBe(0)
  })

  it('fronteiras públicas não deixam NaN ou Infinity contaminar o mundo', () => {
    const sz = api as unknown as {
      setGravity: (value: number) => void
      applyVelocity: (sprite: { x: number; y: number; vx: number; vy: number }) => void
      applyGravity: (sprite: { x: number; y: number; vx: number; vy: number }) => void
      setCamera: (x: number, y: number) => void
      cameraX: () => number
      cameraY: () => number
      setSize: (sprite: { w: number; h: number }, w: number, h: number) => void
      setOpacity: (sprite: { opacity?: number }, percent: number) => void
      scaleSprite: (sprite: { x: number; y: number; w: number; h: number }, factor: number) => void
      arrowsX: (sprite: { x: number; vx: number }, speed: number) => void
      rotateSprite: (sprite: { angle?: number }, degrees: number) => void
      thrust: (sprite: { angle?: number; vx: number; vy: number }, force: number) => void
      createEnemyType: (options: Record<string, unknown>) => {
        config: { jumpRate: number }
      }
      setEnemyTypeParam: (
        type: { config: { jumpRate: number } },
        param: string,
        value: number,
      ) => void
    }
    const warning = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const sprite = api.createSprite({
        x: Number.POSITIVE_INFINITY,
        y: Number.NaN,
        w: Number.NaN,
        h: Number.POSITIVE_INFINITY,
      })
      expect(sprite).toMatchObject({ x: 0, y: 0, w: 32, h: 32 })

      // Gravidade infinita é recusada e o valor anterior fica. Quem soma a
      // gravidade agora é o applyGravity (o applyVelocity só move).
      sz.setGravity(0.25)
      sz.setGravity(Number.POSITIVE_INFINITY)
      sz.applyVelocity(sprite)
      expect(sprite.vy).toBe(0)
      sz.applyGravity(sprite)
      expect(sprite.vy).toBe(0.25)

      sz.setCamera(Number.NaN, Number.POSITIVE_INFINITY)
      expect(sz.cameraX()).toBe(0)
      expect(sz.cameraY()).toBe(0)

      sz.setSize(sprite, Number.NaN, Number.POSITIVE_INFINITY)
      expect(sprite.w).toBe(32)
      expect(sprite.h).toBe(32)
      sz.setSize(sprite, -20, -30)
      expect(sprite.w).toBe(32)
      expect(sprite.h).toBe(32)
      sz.setOpacity(sprite, Number.NaN)
      expect(sprite.opacity).toBe(1)
      sz.scaleSprite(sprite, Number.POSITIVE_INFINITY)
      expect(sprite.w).toBe(32)
      expect(sprite.h).toBe(32)

      api.keys.right = true
      sz.arrowsX(sprite, Number.POSITIVE_INFINITY)
      api.keys.right = false
      expect(Number.isFinite(sprite.x)).toBe(true)
      expect(Number.isFinite(sprite.vx)).toBe(true)

      sz.rotateSprite(sprite, Number.POSITIVE_INFINITY)
      sz.thrust(sprite, 1)
      expect(Number.isFinite(sprite.angle)).toBe(true)
      expect(Number.isFinite(sprite.vx)).toBe(true)
      expect(Number.isFinite(sprite.vy)).toBe(true)

      const enemyType = sz.createEnemyType({})
      sz.setEnemyTypeParam(enemyType, 'ritmo', Number.POSITIVE_INFINITY)
      expect(enemyType.config.jumpRate).toBe(90)
    } finally {
      warning.mockRestore()
    }
  })

  it('todas as famílias públicas normalizam números não finitos na entrada', () => {
    interface NumericSprite {
      x: number
      y: number
      w: number
      h: number
      vy: number
      anim: { from: number; to: number; fps: number } | null
      skin?: { fullH?: number }
    }
    interface NumericSheet {
      frameW: number
      frameH: number
    }
    interface NumericMap {
      draw: number
      ox: number
      oy: number
    }
    const sz = api as unknown as {
      loadSpriteSheet: (name: string, frameW: number, frameH: number) => NumericSheet
      setAnimation: (
        sprite: NumericSprite,
        sheet: NumericSheet,
        from: number,
        to: number,
        fps: number,
      ) => void
      createTileMap: (options: Record<string, unknown>) => NumericMap
      drawTileMap: (ctx: unknown, map: NumericMap) => void
      centerTileMap: (ctx: unknown, map: NumericMap, x: number, y: number, size: number) => void
      createDino: (options: Record<string, unknown>) => NumericSprite
      controlDino: (sprite: NumericSprite, ctx: unknown, jump: number) => void
      drawStarfield: (ctx: unknown, speed: number) => void
      emitParticles: (x: number, y: number, count: number, color: string) => void
      drawParticles: (ctx: unknown) => void
    }
    const numericCalls: number[][] = []
    const noop = () => undefined
    const ctx = new Proxy(
      {
        canvas: { width: 320, height: 240 },
        createLinearGradient: () => ({ addColorStop: noop }),
        arc: (...values: number[]) => numericCalls.push(values),
        fillRect: (...values: number[]) => numericCalls.push(values),
      },
      {
        get(target, key, receiver) {
          return Reflect.has(target, key) ? Reflect.get(target, key, receiver) : noop
        },
        set(target, key, value, receiver) {
          return Reflect.set(target, key, value, receiver)
        },
      },
    )
    const warning = spyOn(console, 'warn').mockImplementation(() => {})

    try {
      const sheet = sz.loadSpriteSheet('folha', Number.POSITIVE_INFINITY, Number.NaN)
      expect(sheet).toMatchObject({ frameW: 32, frameH: 32 })

      const animated = api.createSprite({}) as unknown as NumericSprite
      sz.setAnimation(
        animated,
        sheet,
        Number.POSITIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
        Number.NaN,
      )
      expect(animated.anim).toMatchObject({ from: 0, to: 0, fps: 8 })

      const map = sz.createTileMap({ grid: '1', tile: 32, solid: '1', image: '' })
      sz.centerTileMap(
        ctx,
        map,
        Number.POSITIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
        Number.POSITIVE_INFINITY,
      )
      sz.drawTileMap(ctx, map)
      expect([map.draw, map.ox, map.oy].every(Number.isFinite)).toBe(true)

      const dino = sz.createDino({ size: Number.POSITIVE_INFINITY })
      dino.y = 500
      api.keys.down = true
      sz.controlDino(dino, ctx, Number.POSITIVE_INFINITY)
      api.keys.down = false
      expect([dino.x, dino.y, dino.w, dino.h, dino.skin?.fullH].every(Number.isFinite)).toBe(true)

      sz.drawStarfield(ctx, Number.NEGATIVE_INFINITY)
      sz.drawStarfield(ctx, 1)
      sz.emitParticles(Number.POSITIVE_INFINITY, Number.NaN, 1, '#fff')
      sz.drawParticles(ctx)
      expect(numericCalls.flat().every(Number.isFinite)).toBe(true)
    } finally {
      api.keys.down = false
      warning.mockRestore()
    }
  })

  it('randomBetween sempre devolve um inteiro, inclusive com limites fracionários', () => {
    const random = spyOn(Math, 'random')
    try {
      for (const value of [0, 0.25, 0.5, 0.75, 0.999]) {
        random.mockReturnValue(value)
        expect(Number.isInteger(api.randomBetween(0.5, 3.8))).toBe(true)
      }
      random.mockReturnValue(0.5)
      expect(api.randomBetween(0.2, 0.8)).toBe(1)
    } finally {
      random.mockRestore()
    }
  })

  it('randomBetween continua finito e inteiro com os maiores limites numéricos', () => {
    const random = spyOn(Math, 'random').mockReturnValue(0.5)
    try {
      const value = api.randomBetween(-Number.MAX_VALUE, Number.MAX_VALUE)
      expect(Number.isFinite(value)).toBe(true)
      expect(Number.isSafeInteger(value)).toBe(true)
    } finally {
      random.mockRestore()
    }
  })

  it('velocidade: spriteVx/Vy/Speed + isMoving(H/V) leem a velocidade do sprite', () => {
    const sz = api as unknown as {
      spriteVx: (s: unknown) => number
      spriteVy: (s: unknown) => number
      spriteSpeed: (s: unknown) => number
      isMoving: (s: unknown) => boolean
      isMovingH: (s: unknown) => boolean
      isMovingV: (s: unknown) => boolean
    }
    const s = api.createSprite({ x: 0, y: 0 })

    s.vx = 3
    s.vy = -4
    expect(sz.spriteVx(s)).toBe(3)
    expect(sz.spriteVy(s)).toBe(-4)
    expect(sz.spriteSpeed(s)).toBe(5) // hypot(3, 4)
    expect(sz.isMoving(s)).toBe(true)
    expect(sz.isMovingH(s)).toBe(true)
    expect(sz.isMovingV(s)).toBe(true)

    // Só na horizontal.
    s.vx = 2
    s.vy = 0
    expect(sz.isMovingH(s)).toBe(true)
    expect(sz.isMovingV(s)).toBe(false)
    expect(sz.isMoving(s)).toBe(true)

    // Parado (resíduo sub-pixel abaixo do limiar não conta como movimento).
    s.vx = 0.001
    s.vy = 0
    expect(sz.isMoving(s)).toBe(false)
    expect(sz.spriteSpeed(s)).toBeCloseTo(0.001, 5)
  })

  it('movers 2D gravam vx/vy → os getters de velocidade refletem o movimento real', () => {
    const sz = api as unknown as {
      topDown: (s: unknown, speed?: number) => void
      arrowsX: (s: unknown, speed?: number) => void
      spriteVx: (s: unknown) => number
      spriteVy: (s: unknown) => number
      isMoving: (s: unknown) => boolean
    }
    const s = api.createSprite({ x: 0, y: 0 })

    // "Mover em 4 direções" p/ a direita → vx = velocidade, vy = 0, movendo.
    api.keys.right = true
    sz.topDown(s, 3)
    expect(sz.spriteVx(s)).toBe(3)
    expect(sz.spriteVy(s)).toBe(0)
    expect(sz.isMoving(s)).toBe(true)

    // Soltou a tecla → velocidade volta a 0 (parado).
    api.keys.right = false
    sz.topDown(s, 3)
    expect(sz.spriteVx(s)).toBe(0)
    expect(sz.isMoving(s)).toBe(false)

    // "Mover com as setas ← →" p/ a esquerda → vx negativo e preserva a queda/pulo.
    s.vy = 7
    api.keys.left = true
    sz.arrowsX(s, 5)
    expect(sz.spriteVx(s)).toBe(-5)
    expect(sz.spriteVy(s)).toBe(7)
    expect(sz.isMoving(s)).toBe(true)
    api.keys.left = false
  })

  it('moveToward para exatamente no alvo e registra o deslocamento real', () => {
    const sz = api as unknown as {
      moveToward: (
        sprite: { x: number; y: number; w: number; h: number; vx: number; vy: number },
        target: { x: number; y: number; w: number; h: number },
        speed: number,
      ) => void
    }
    const sprite = api.createSprite({ x: 0, y: 0, w: 10, h: 10 })
    const target = api.createSprite({ x: 3, y: 4, w: 10, h: 10 })

    sz.moveToward(sprite, target, 10)
    expect({ x: sprite.x, y: sprite.y, vx: sprite.vx, vy: sprite.vy }).toEqual({
      x: 3,
      y: 4,
      vx: 3,
      vy: 4,
    })

    sz.moveToward(sprite, target, 10)
    expect({ x: sprite.x, y: sprite.y, vx: sprite.vx, vy: sprite.vy }).toEqual({
      x: 3,
      y: 4,
      vx: 0,
      vy: 0,
    })
  })

  it('mapa de tiles ENCAIXA no canvas (tamanho na tela ≠ tamanho da arte)', () => {
    const sz = api as unknown as {
      createTileMap: (o: unknown) => {
        tile: number
        draw: number
        ox: number
        oy: number
      }
      drawTileMap: (ctx: unknown, map: unknown) => void
      centerTileMap: (ctx: unknown, map: unknown, x?: number, y?: number, size?: number) => void
      tileAt: (map: unknown, px: number, py: number) => number
    }
    // ctx permissivo: canvas 800×480; qualquer método é no-op (não rasteriza no teste).
    const canvas = { width: 800, height: 480 }
    const ctx = new Proxy({ canvas } as Record<string, unknown>, {
      get(t, p) {
        if (p in t) return t[p as string]
        return () => {}
      },
      set(t, p, v) {
        t[p as string] = v
        return true
      },
    })

    const map = sz.createTileMap({ image: 'tiles', tile: 16, grid: '0 0 0 0;0 0 0 0', solid: '1' })
    expect(map.tile).toBe(16) // tamanho na ARTE (fatiar o tileset)
    expect(map.draw).toBe(0) // ainda não desenhou

    sz.centerTileMap(ctx, map, 0, 0, 0)
    sz.drawTileMap(ctx, map)
    // 4 colunas × 2 linhas → cabe: min(800/4=200, 480/2=240) = 200 px por tile NA TELA.
    expect(map.draw).toBe(200)
    expect(map.ox).toBe(0) // centralizado: (800 − 4·200)/2 = 0
    expect(map.oy).toBe(40) // (480 − 2·200)/2 = 40

    // tileAt usa o tamanho NA TELA + offset: pixel (210,250) → col 1, linha 1.
    expect(sz.tileAt(map, 210, 250)).toBe(0)
    expect(sz.tileAt(map, -5, -5)).toBe(-1) // fora do mapa
  })

  it('tilemap grande desenha somente as células que cruzam a viewport', () => {
    const sz = api as unknown as {
      createTileMap: (o: unknown) => unknown
      drawTileMap: (ctx: unknown, map: unknown) => void
      centerTileMap: (ctx: unknown, map: unknown, x: number, y: number, size: number) => void
    }
    const grid = Array.from({ length: 128 }, () => Array(128).fill('0').join(' ')).join(';')
    const map = sz.createTileMap({ image: 'tiles', tile: 16, grid, solid: '' })
    const draws: Array<[number, number, number, number]> = []
    const canvas = { width: 320, height: 192 }
    const ctx = new Proxy({ canvas } as Record<string, unknown>, {
      get(target, property) {
        if (property === 'fillRect') {
          return (x: number, y: number, w: number, h: number) => draws.push([x, y, w, h])
        }
        if (property in target) return target[property as string]
        return () => {}
      },
      set(target, property, value) {
        target[property as string] = value
        return true
      },
    })

    sz.centerTileMap(ctx, map, 0, 0, 16)
    sz.drawTileMap(ctx, map)

    expect(draws).toHaveLength(20 * 12)
    expect(draws.every(([x, y, w, h]) => x < 320 && x + w > 0 && y < 192 && y + h > 0)).toBe(true)
  })

  it('isColliding detecta sobreposição AABB', () => {
    const a = api.createSprite({ x: 0, y: 0, w: 10, h: 10 })
    const b = api.createSprite({ x: 5, y: 5, w: 10, h: 10 })
    const c = api.createSprite({ x: 100, y: 100, w: 10, h: 10 })
    expect(api.isColliding(a, b)).toBe(true)
    expect(api.isColliding(a, c)).toBe(false)
  })

  it('setupStage cria a tela com id "tela", centraliza e aplica a cor de fundo', () => {
    document.body.innerHTML = ''
    ;(api as unknown as { setupStage: (w: number, h: number, bg: string) => void }).setupStage(
      800,
      480,
      '#123456',
    )
    const canvas = document.getElementById('tela') as HTMLCanvasElement | null
    expect(canvas).not.toBeNull()
    expect(canvas?.tagName.toLowerCase()).toBe('canvas')
    // Centralizado via flex no body (a sobra fica igual dos dois lados).
    expect(document.body.style.display).toBe('flex')
    expect(document.body.style.alignItems).toBe('center')
    expect(document.body.style.justifyContent).toBe('center')
    // Cor de fundo aplicada no body (a sobra) e no canvas.
    expect(document.body.style.background).toContain('#123456')
    expect(canvas?.style.background).toContain('#123456')
  })
})

describe('gameTwoDRuntime — Kit dino + pulo no chão (v0.9.0)', () => {
  interface DinoSprite {
    x: number
    y: number
    w: number
    h: number
    color: string
    vy: number
    skin: { kind: string; shape?: string; fullH?: number; onGround?: boolean }
  }
  interface DinoGroup {
    items: DinoSprite[]
  }
  interface DinoSZ {
    createDino(o: { x: number; y: number; size: number; color: string }): DinoSprite
    applyGravity(s: DinoSprite): void
    controlDino(s: DinoSprite, ctx: unknown, jump: number): void
    jumpOnGround(s: unknown, ctx: unknown, jump: number): void
    spawnObstacle(
      g: DinoGroup,
      ctx: unknown,
      o: { type: string; x: number; size: number; vx: number },
    ): DinoSprite
    spawnEgg(g: DinoGroup, o: { x: number; y: number; vx: number }): DinoSprite
    drawForest(ctx: unknown, speed: number): void
    drawSprite(ctx: unknown, s: unknown): void
    createGroup(): DinoGroup
    createSprite(o: Partial<DinoSprite>): DinoSprite
    setGravity(value: number): void
    keys: { up: boolean }
  }

  function dinoApi(): DinoSZ {
    return loadRuntime().SZGame2D as unknown as DinoSZ
  }

  // ctx falso "tudo no-op" (Proxy): cobre createLinearGradient/ellipse/roundRect…
  // sem mockar cada método. `canvas` devolve as dimensões lógicas do palco.
  function fakeDinoCtx(w = 480, h = 270): unknown {
    const noop = () => ({ addColorStop() {} })
    return new Proxy(
      {},
      {
        get(_t, prop) {
          if (prop === 'canvas') return { width: w, height: h }
          return noop
        },
        set() {
          return true
        },
      },
    )
  }

  it('expõe as funções do kit dino e do pulo genérico', () => {
    const sz = loadRuntime().SZGame2D as unknown as Record<string, unknown>
    for (const fn of [
      'jumpOnGround',
      'createDino',
      'controlDino',
      'spawnObstacle',
      'spawnEgg',
      'drawForest',
      'playFx',
      'playFx',
      'playFx',
    ]) {
      expect(typeof sz[fn]).toBe('function')
    }
  })

  it('createDino cria um sprite com skin de dino', () => {
    const d = dinoApi().createDino({ x: 10, y: 20, size: 64, color: '#5fb45f' })
    expect(d.skin.kind).toBe('dino')
    expect(d.skin.fullH).toBe(64)
    expect(d.h).toBe(64)
    expect(d.color).toBe('#5fb45f')
  })

  it('spawnObstacle põe o obstáculo no grupo; o pássaro nasce mais alto que o cacto', () => {
    const sz = dinoApi()
    const ctx = fakeDinoCtx()
    const g = sz.createGroup()
    const cacto = sz.spawnObstacle(g, ctx, { type: 'cactus', x: 500, size: 44, vx: -6 })
    const passaro = sz.spawnObstacle(g, ctx, { type: 'bird', x: 500, size: 44, vx: -6 })
    expect(g.items.length).toBe(2)
    expect(cacto.skin.kind).toBe('obstacle')
    expect(cacto.skin.shape).toBe('cactus')
    expect(passaro.skin.shape).toBe('bird')
    expect(passaro.y).toBeLessThan(cacto.y)
  })

  it('spawnEgg põe um ovo (bônus) no grupo', () => {
    const sz = dinoApi()
    const g = sz.createGroup()
    const ovo = sz.spawnEgg(g, { x: 500, y: 115, vx: -6 })
    expect(g.items.length).toBe(1)
    expect(ovo.skin.kind).toBe('egg')
  })

  it('drawSprite desenha dino/obstáculo/ovo e drawForest roda sem lançar', () => {
    const sz = dinoApi()
    const ctx = fakeDinoCtx()
    const g = sz.createGroup()
    const dino = sz.createDino({ x: 0, y: 0, size: 64, color: '#5fb45f' })
    const cacto = sz.spawnObstacle(g, ctx, { type: 'cactus', x: 10, size: 44, vx: -6 })
    const passaro = sz.spawnObstacle(g, ctx, { type: 'bird', x: 10, size: 44, vx: -6 })
    const ovo = sz.spawnEgg(g, { x: 10, y: 10, vx: -6 })
    expect(() => sz.drawSprite(ctx, dino)).not.toThrow()
    expect(() => sz.drawSprite(ctx, cacto)).not.toThrow()
    expect(() => sz.drawSprite(ctx, passaro)).not.toThrow()
    expect(() => sz.drawSprite(ctx, ovo)).not.toThrow()
    expect(() => sz.drawForest(ctx, 5)).not.toThrow()
  })

  it('drawForest termina mesmo quando a velocidade calculada não é finita', async () => {
    expect(await runtimeWorkerCompletes('api.drawForest(ctx, Infinity);')).toBe(true)
  })

  // ⚠️ Desde 08/2026 o kit NÃO inventa gravidade: quem puxa o dino é o bloco
  // "Aplicar a gravidade do mundo", encaixado logo acima no laço. É o que dá à
  // aula três passos com resultado na tela (boia → cai → ajusta o salto).
  it('controlDino pousa na linha do chão quando a gravidade é aplicada por fora', () => {
    const sz = dinoApi()
    const ctx = fakeDinoCtx(480, 270)
    const dino = sz.createDino({ x: 100, y: 0, size: 64, color: '#5fb45f' })
    for (let i = 0; i < 200; i++) {
      sz.applyGravity(dino)
      sz.controlDino(dino, ctx, 15)
    }
    // chão do dino = 270 - round(270*0.16) = 227; os pés (y+h) param em 227.
    expect(dino.y + dino.h).toBe(227)
    expect(dino.skin.onGround).toBe(true)
  })

  it('controlDino usa o teto como chão e pula para baixo com gravidade negativa', () => {
    const sz = dinoApi()
    const ctx = fakeDinoCtx(480, 270)
    const dino = sz.createDino({ x: 100, y: 30, size: 64, color: '#5fb45f' })
    sz.setGravity(-1)
    for (let i = 0; i < 20; i++) {
      sz.applyGravity(dino)
      sz.controlDino(dino, ctx, 15)
    }
    expect(dino.y).toBe(0)
    expect(dino.skin.onGround).toBe(true)

    sz.keys.up = true
    sz.applyGravity(dino)
    sz.controlDino(dino, ctx, 15)
    sz.keys.up = false
    expect(dino.vy).toBe(15)
    expect(dino.skin.onGround).toBe(false)
    sz.applyGravity(dino)
    sz.controlDino(dino, ctx, 15)
    expect(dino.y).toBeGreaterThan(0)
  })
})

describe('gameTwoDRuntime — palco implícito (ctx escondido)', () => {
  it('expõe SZGame2D.clear() e o global lazy "ctx" sem lançar', () => {
    const win = loadRuntime() as unknown as {
      SZGame2D: { clear: () => void }
      ctx: unknown
    }
    expect(typeof win.SZGame2D.clear).toBe('function')
    // ensureStage cria/acha o canvas e limpa; em happy-dom (sem contexto 2D real)
    // é defensivo e não lança.
    expect(() => win.SZGame2D.clear()).not.toThrow()
    expect(() => win.ctx).not.toThrow()
  })
})

describe('gameTwoDRuntime — imagens / spritesheet / animação', () => {
  interface FakeImg {
    onload: (() => void) | null
    onerror: (() => void) | null
    src: string
    naturalWidth: number
    width: number
    addEventListener: (type: string, fn: () => void) => void
    removeEventListener: (type: string, fn: () => void) => void
    /** Helper de teste: dispara o `load` (onload + listeners addEventListener). */
    fireLoad: () => void
    fireError: () => void
    listenerCount: (type: 'load' | 'error') => number
  }
  interface ImageApi {
    onStart: (fn: () => void, id?: string) => void
    restart: () => void
    createSprite: (o: Record<string, unknown>) => {
      image: { img: FakeImg; loaded: boolean } | null
      anim: unknown
    }
    loadImage: (
      name: string,
    ) => { img: FakeImg | null; loaded: boolean; failed: boolean; url: string } | null
    setImage: (s: unknown, name: string | null) => void
    setShape: (s: unknown, name: string) => void
    loadSpriteSheet: (
      name: string,
      fw: number,
      fh: number,
    ) => { image: { img: FakeImg; loaded: boolean }; frameW: number; frameH: number }
    setAnimation: (s: unknown, sheet: unknown, from: number, to: number, fps: number) => void
    createGroup: () => { items: unknown[] }
    bringToFront: (group: { items: unknown[] }, sprite: unknown) => void
    sendToBack: (group: { items: unknown[] }, sprite: unknown) => void
    clearGroup: (group: { items: unknown[] }) => void
    removeFromGroup: (group: { items: unknown[] }, sprite: unknown) => void
    destroySprite: (sprite: unknown) => void
    drawSprite: (ctx: unknown, s: unknown) => void
    drawFrame: (
      ctx: unknown,
      sheet: unknown,
      i: number,
      x: number,
      y: number,
      w: number,
      h: number,
    ) => void
    pauseGame: () => void
    resumeGame: () => void
    setCamera: (x: number, y: number) => void
  }

  // Loader que injeta __SZGAME_ASSETS, um Image controlável e um relógio (performance.now)
  // mutável — para testar o índice de animação de forma determinística.
  function loadImaging(assets: Record<string, string>) {
    const created: FakeImg[] = []
    const clock = 0
    const win = {
      addEventListener() {},
      SZGame2D: undefined,
      __SZGAME_ASSETS: assets,
      performance: { now: () => clock },
      Image: function (this: FakeImg) {
        this.onload = null
        this.onerror = null
        this.naturalWidth = 0
        this.width = 0
        const loadListeners: Array<() => void> = []
        const errorListeners: Array<() => void> = []
        this.addEventListener = (type, fn) => {
          if (type === 'load') loadListeners.push(fn)
          if (type === 'error') errorListeners.push(fn)
        }
        this.removeEventListener = (type, fn) => {
          const listeners = type === 'load' ? loadListeners : errorListeners
          const index = listeners.indexOf(fn)
          if (index !== -1) listeners.splice(index, 1)
        }
        this.fireLoad = () => {
          if (!this.naturalWidth) this.naturalWidth = 32
          this.onload?.()
          for (const fn of [...loadListeners]) fn()
        }
        this.fireError = () => {
          this.onerror?.()
          for (const fn of [...errorListeners]) fn()
        }
        this.listenerCount = (type) =>
          type === 'load' ? loadListeners.length : errorListeners.length
        Object.defineProperty(this, 'src', {
          set() {
            // Não dispara onload sozinho: o teste controla via fireLoad().
          },
          get() {
            return ''
          },
        })
        created.push(this)
      },
    } as unknown as Record<string, unknown>
    // O runtime usa `new Image()` (global), então expomos Image no escopo da Function.
    new Function('window', 'requestAnimationFrame', 'Image', gameTwoDRuntime)(
      win,
      () => 0,
      (win as { Image: unknown }).Image,
    )
    const api = (win as unknown as { SZGame2D: ImageApi }).SZGame2D
    return {
      api,
      created,
      setClock: (t: number) => ((win.performance as { now: () => number }).now = () => t),
    }
  }

  function fakeCtx() {
    const calls: Array<{ fn: string; args: unknown[] }> = []
    return {
      ctx: {
        canvas: { width: 320, height: 240 },
        fillStyle: '',
        globalAlpha: 1,
        save: () => calls.push({ fn: 'save', args: [] }),
        restore: () => calls.push({ fn: 'restore', args: [] }),
        translate: (...a: unknown[]) => calls.push({ fn: 'translate', args: a }),
        rotate: (...a: unknown[]) => calls.push({ fn: 'rotate', args: a }),
        scale: (...a: unknown[]) => calls.push({ fn: 'scale', args: a }),
        fillRect: (...a: unknown[]) => calls.push({ fn: 'fillRect', args: a }),
        drawImage: (...a: unknown[]) => calls.push({ fn: 'drawImage', args: a }),
        clearRect: (...a: unknown[]) => calls.push({ fn: 'clearRect', args: a }),
      },
      calls,
    }
  }

  it('createSprite com image anexa um handle de imagem e anim nulo', () => {
    const { api } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const s = api.createSprite({ x: 0, y: 0, w: 10, h: 10, image: 'heroi' })
    expect(s.image).not.toBeNull()
    expect(s.anim).toBeNull()
  })

  it('loadImage expõe o estado real do handle e devolve null para fonte vazia', () => {
    const { api } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    expect(api.loadImage('')).toBeNull()
    expect(api.loadImage('heroi')).toMatchObject({
      loaded: false,
      failed: false,
      url: 'data:image/png;base64,AAAA',
    })
  })

  it('mantém a identificação das carinhas quando duas folhas usam a mesma imagem', () => {
    const url = 'data:image/png;base64,AAAA'
    const { api } = loadImaging({ heroi: url, colega: url })
    const heroi = api.loadImage('heroi')
    expect(heroi).toMatchObject({ assetName: 'heroi', url })
    expect(api.loadImage('colega')).toMatchObject({ assetName: 'colega', url })
    expect(api.loadImage('heroi')).toBe(heroi)
  })

  it('drawSprite preserva o cenário enquanto a imagem ainda está carregando', () => {
    const { api } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const s = api.createSprite({ x: 1, y: 2, w: 10, h: 10, image: 'heroi', color: '#abc' })
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, s)
    expect(calls.map((c) => c.fn)).toEqual([])
  })

  it('um desenho ÚNICO redesenha a imagem quando ela termina de carregar (sem loop)', () => {
    // Regressão do "quadrado azul": createImageSprite + drawSprite UMA vez (sem
    // "a cada frame") mostrava só o placeholder, pois a imagem carrega depois do
    // único desenho. O hook de load redesenha o sprite quando a imagem chega.
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const s = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, s) // 1ª (e única) chamada: aguarda sem cobrir o cenário.
    expect(calls.map((c) => c.fn)).toEqual([])
    // A imagem termina de carregar → o hook desenha sem apagar o que estava atrás.
    created[0]?.fireLoad()
    expect(calls.map((c) => c.fn)).toContain('drawImage')
    expect(calls.map((c) => c.fn)).not.toContain('clearRect')
  })

  it('o reinício descarta o redraw de imagem pertencente à partida anterior', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const { ctx, calls } = fakeCtx()
    let starts = 0

    api.onStart(() => {
      starts += 1
      const sprite = api.createSprite({
        x: starts * 10,
        y: 0,
        w: 20,
        h: 20,
        image: 'heroi',
      })
      api.drawSprite(ctx, sprite)
    }, 'inicio')

    api.restart()
    created[0]?.fireLoad()

    const redrawXs = calls.filter((call) => call.fn === 'drawImage').map((call) => call.args[1])
    expect(starts).toBe(2)
    expect(redrawXs).toEqual([20])
  })

  it('falha de carga desenha o retângulo de fallback sem apagar o cenário', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const sprite = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, sprite)
    created[0]?.fireError()
    expect(calls.map((call) => call.fn)).toContain('fillRect')
    expect(calls.map((call) => call.fn)).not.toContain('clearRect')
  })

  it('ignora o load atrasado de uma imagem que já foi trocada no sprite', () => {
    const { api, created } = loadImaging({
      antiga: 'data:image/png;base64,AAAA',
      nova: 'data:image/png;base64,BBBB',
    })
    const sprite = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'antiga' })
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, sprite)
    api.setImage(sprite, 'nova')

    created[0]?.fireLoad()

    expect(calls.filter((call) => call.fn === 'drawImage')).toEqual([])
  })

  it('trocar a imagem por figura ou animação libera o redraw pendente imediatamente', () => {
    const shapeCase = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const shapeSprite = shapeCase.api.createSprite({
      x: 5,
      y: 6,
      w: 20,
      h: 20,
      image: 'heroi',
    })
    const shapeDraw = fakeCtx()
    shapeCase.api.drawSprite(shapeDraw.ctx, shapeSprite)
    expect(shapeCase.created[0]?.listenerCount('load')).toBe(1)

    shapeCase.api.setShape(shapeSprite, 'heroi-em-codigo')

    expect(shapeCase.created[0]?.listenerCount('load')).toBe(0)
    expect(shapeCase.created[0]?.listenerCount('error')).toBe(0)
    shapeCase.created[0]?.fireLoad()
    expect(shapeDraw.calls.filter((call) => call.fn === 'drawImage')).toEqual([])

    const animationCase = loadImaging({
      heroi: 'data:image/png;base64,BBBB',
      folha: 'data:image/png;base64,CCCC',
    })
    const animationSprite = animationCase.api.createSprite({
      x: 5,
      y: 6,
      w: 20,
      h: 20,
      image: 'heroi',
    })
    animationCase.api.drawSprite(fakeCtx().ctx, animationSprite)
    const sheet = animationCase.api.loadSpriteSheet('folha', 16, 16)

    animationCase.api.setAnimation(animationSprite, sheet, 0, 1, 8)

    expect(animationCase.created[0]?.listenerCount('load')).toBe(0)
    expect(animationCase.created[0]?.listenerCount('error')).toBe(0)
  })

  it('remover sprites do grupo cancela o redraw e impede desenho fantasma', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const first = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const second = api.createSprite({ x: 30, y: 6, w: 20, h: 20, image: 'heroi' })
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, first)
    api.drawSprite(ctx, second)
    const group = { items: [first, second] }
    expect(created[0]?.listenerCount('load')).toBe(2)

    api.removeFromGroup(group, first)
    api.clearGroup(group)

    expect(group.items).toEqual([])
    expect(created[0]?.listenerCount('load')).toBe(0)
    expect(created[0]?.listenerCount('error')).toBe(0)
    created[0]?.fireLoad()
    expect(calls.filter((call) => call.fn === 'drawImage')).toEqual([])
  })

  it('destruir libera o carregamento pendente e uma imagem tardia não reaparece', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const sprite = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, sprite)
    expect(created[0]?.listenerCount('load')).toBe(1)
    api.destroySprite(sprite)
    expect(created[0]?.listenerCount('load')).toBe(0)
    expect(created[0]?.listenerCount('error')).toBe(0)
    const before = calls.length
    created[0]?.fireLoad()
    api.drawSprite(ctx, sprite)
    expect(calls.length).toBe(before)
  })

  it('mutações públicas de group.items também cancelam redraws removidos', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const first = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const second = api.createSprite({ x: 30, y: 6, w: 20, h: 20, image: 'heroi' })
    const { ctx, calls } = fakeCtx()
    const group = api.createGroup()
    group.items.push(first, second)
    api.drawSprite(ctx, first)
    api.drawSprite(ctx, second)
    expect(created[0]?.listenerCount('load')).toBe(2)

    group.items.splice(0, 1)
    expect(created[0]?.listenerCount('load')).toBe(1)
    group.items = []
    expect(created[0]?.listenerCount('load')).toBe(0)
    expect(created[0]?.listenerCount('error')).toBe(0)

    created[0]?.fireLoad()
    expect(calls.filter((call) => call.fn === 'drawImage')).toEqual([])
  })

  it('remover de um grupo preserva o redraw enquanto outro grupo ainda possui o sprite', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const sprite = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const firstGroup = api.createGroup()
    const secondGroup = api.createGroup()
    firstGroup.items.push(sprite)
    secondGroup.items.push(sprite)
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, sprite)
    expect(created[0]?.listenerCount('load')).toBe(1)

    firstGroup.items.splice(0, 1)

    expect(firstGroup.items).toEqual([])
    expect(secondGroup.items).toEqual([sprite])
    expect(created[0]?.listenerCount('load')).toBe(1)
    created[0]?.fireLoad()
    expect(calls.filter((call) => call.fn === 'drawImage')).toHaveLength(1)
  })

  it('atribuição, length e delete descartam só quem deixou o grupo', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const first = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const second = api.createSprite({ x: 30, y: 6, w: 20, h: 20, image: 'heroi' })
    const third = api.createSprite({ x: 55, y: 6, w: 20, h: 20, image: 'heroi' })
    const draw = fakeCtx()
    const group = api.createGroup()
    group.items.push(first, second, third)
    api.drawSprite(draw.ctx, first)
    api.drawSprite(draw.ctx, second)
    api.drawSprite(draw.ctx, third)

    group.items[0] = second
    expect(created[0]?.listenerCount('load')).toBe(2)
    group.items.length = 1
    expect(created[0]?.listenerCount('load')).toBe(1)
    delete group.items[0]
    expect(created[0]?.listenerCount('load')).toBe(0)

    created[0]?.fireLoad()
    expect(draw.calls.filter((call) => call.fn === 'drawImage')).toEqual([])
  })

  it('reordenar o grupo preserva o redraw pendente dos sprites', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const first = api.createSprite({ x: 5, y: 6, w: 20, h: 20, image: 'heroi' })
    const second = api.createSprite({ x: 30, y: 6, w: 20, h: 20, image: 'heroi' })
    const draw = fakeCtx()
    const group = api.createGroup()
    group.items.push(first, second)
    api.drawSprite(draw.ctx, first)
    api.drawSprite(draw.ctx, second)

    api.bringToFront(group, first)
    api.sendToBack(group, first)
    expect(group.items).toEqual([first, second])
    expect(created[0]?.listenerCount('load')).toBe(2)

    created[0]?.fireLoad()
    expect(draw.calls.filter((call) => call.fn === 'drawImage')).toHaveLength(2)
  })

  it('redraw assíncrono da imagem atual passa pela câmera e transformação do sprite', () => {
    const { api, created } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const sprite = api.createSprite({ x: 50, y: 60, w: 20, h: 20, image: 'heroi' }) as Record<
      string,
      unknown
    >
    sprite.angle = 0.5
    sprite.opacity = 0.5
    api.setCamera(40, 30)
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, sprite)
    calls.splice(0)

    created[0]?.fireLoad()

    expect(calls.map((call) => call.fn)).toContain('translate')
    expect(calls.map((call) => call.fn)).toContain('rotate')
    expect(calls.map((call) => call.fn)).toContain('drawImage')
    expect(ctx.globalAlpha).toBe(1)
  })

  it('drawSprite usa drawImage quando a imagem está carregada', () => {
    const { api } = loadImaging({ heroi: 'data:image/png;base64,AAAA' })
    const s = api.createSprite({ x: 1, y: 2, w: 10, h: 10, image: 'heroi' })
    // Simula a imagem pronta.
    if (s.image) {
      s.image.loaded = true
      s.image.img.naturalWidth = 10
    }
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, s)
    expect(calls.map((c) => c.fn)).toEqual(['drawImage'])
  })

  it('animação avança o quadro pelo tempo (índice determinístico)', () => {
    const { api, setClock } = loadImaging({ folha: 'data:image/png;base64,AAAA' })
    const sheet = api.loadSpriteSheet('folha', 32, 32)
    sheet.image.loaded = true
    sheet.image.img.naturalWidth = 128 // 4 colunas de 32px
    const s = api.createSprite({ x: 0, y: 0, w: 32, h: 32 })
    setClock(1000)
    api.setAnimation(s, sheet, 0, 3, 8) // 8 fps, quadros 0..3
    const { ctx, calls } = fakeCtx()

    // t = 1000ms (elapsed 0) → quadro 0 → sx = 0.
    api.drawSprite(ctx, s)
    // t = 1125ms (elapsed 125ms → floor(0.125*8)=1) → quadro 1 → sx = 32.
    setClock(1125)
    api.drawSprite(ctx, s)

    const draws = calls.filter((c) => c.fn === 'drawImage')
    expect(draws).toHaveLength(2)
    // drawImage(img, sx, sy, fw, fh, dx, dy, dw, dh): sx é o 2º argumento.
    expect(draws[0]?.args[1]).toBe(0)
    expect(draws[1]?.args[1]).toBe(32)
  })

  it('animação não avança enquanto o jogo está pausado', () => {
    const { api, setClock } = loadImaging({ folha: 'data:image/png;base64,AAAA' })
    const sheet = api.loadSpriteSheet('folha', 32, 32)
    sheet.image.loaded = true
    sheet.image.img.naturalWidth = 128
    const sprite = api.createSprite({ x: 0, y: 0, w: 32, h: 32 })
    setClock(1000)
    api.setAnimation(sprite, sheet, 0, 3, 8)
    setClock(1125)
    const { ctx, calls } = fakeCtx()
    api.drawSprite(ctx, sprite)
    api.pauseGame()
    setClock(10_000)
    api.resumeGame()
    api.drawSprite(ctx, sprite)

    const draws = calls.filter((call) => call.fn === 'drawImage')
    expect(draws.map((call) => call.args[1])).toEqual([32, 32])
  })
})

describe('gameTwoDRuntime — movimento e efeitos (v0.4.0)', () => {
  interface Sprite {
    x: number
    y: number
    w: number
    h: number
    vy?: number
  }
  interface CanvasCtx {
    canvas: { width: number; height: number; style: { transform?: string } }
    save: () => void
    restore: () => void
    globalAlpha: number
    fillStyle: string
    fillRect: (x: number, y: number, w: number, h: number) => void
  }
  interface MoveApi {
    createSprite: (o: Partial<Sprite>) => Sprite
    applyGravity: (s: Sprite) => void
    platformer: (s: Sprite, ctx: CanvasCtx, speed: number, jump: number) => void
    topDown: (s: Sprite, speed: number) => void
    followPointer: (s: Sprite, speed: number) => void
    dragX: (s: Sprite) => void
    jumpOnGround: (s: Sprite, ctx: CanvasCtx, jump: number) => void
    clampToScreen: (s: Sprite, ctx: CanvasCtx) => void
    setCamera: (x: number, y: number) => void
    flash: (ctx: CanvasCtx, color: string) => void
    shake: (ctx: CanvasCtx, intensity: number) => void
    emitParticles: (x: number, y: number, count: number, color: string) => void
    drawParticles: (ctx: CanvasCtx) => void
    keys: { left: boolean; right: boolean; up: boolean; down: boolean }
    pointer: { x: number; y: number; down: boolean }
    pauseGame: () => void
    resumeGame: () => void
  }

  function load() {
    const rafs: Array<() => void> = []
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, (cb: () => void) => {
      rafs.push(cb)
      return rafs.length
    })
    return { api: (win as unknown as { SZGame2D: MoveApi }).SZGame2D, rafs }
  }

  function fakeCtx(w = 200, h = 200) {
    const fills: Array<[number, number, number, number]> = []
    const ctx: CanvasCtx = {
      canvas: { width: w, height: h, style: {} },
      save() {},
      restore() {},
      globalAlpha: 1,
      fillStyle: '',
      fillRect: (x, y, fw, fh) => fills.push([x, y, fw, fh]),
    }
    return { ctx, fills }
  }

  it('platformer: direita move e a gravidade explícita puxa pra baixo', () => {
    const { api } = load()
    const { ctx } = fakeCtx()
    const s = api.createSprite({ x: 50, y: 10, w: 20, h: 20 })
    api.keys.right = true
    api.applyGravity(s)
    api.platformer(s, ctx, 4, 11)
    expect(s.x).toBe(54)
    expect(s.vy ?? 0).toBeGreaterThan(0)
    expect(s.y).toBeGreaterThan(10)
    api.keys.right = false
  })

  it('platformer: pousa no chão e pula quando seta pra cima', () => {
    const { api } = load()
    const { ctx } = fakeCtx(200, 200)
    const s = api.createSprite({ x: 50, y: 500, w: 20, h: 20 })
    api.applyGravity(s)
    api.platformer(s, ctx, 4, 11) // cai e pousa no chão (200 - 20)
    expect(s.y).toBe(180)
    expect(s.vy).toBe(0)
    api.keys.up = true
    api.applyGravity(s)
    api.platformer(s, ctx, 4, 11) // no chão + seta pra cima → pula
    expect(s.vy ?? 0).toBeLessThan(0)
    api.keys.up = false
  })

  it('topDown: diagonal não fica mais rápida que andar reto', () => {
    const { api } = load()
    const s = api.createSprite({ x: 0, y: 0, w: 10, h: 10 })
    api.keys.right = true
    api.topDown(s, 10)
    expect(s.x).toBe(10)
    api.keys.down = true
    const before = s.x
    api.topDown(s, 10)
    expect(s.x - before).toBeCloseTo(7.071, 1)
    api.keys.right = false
    api.keys.down = false
  })

  it('followPointer: anda em direção ao ponteiro', () => {
    const { api } = load()
    const s = api.createSprite({ x: 0, y: 0, w: 10, h: 10 })
    api.pointer.x = 100
    api.pointer.y = 0
    api.followPointer(s, 5)
    expect(s.x).toBeGreaterThan(0)
  })

  it('clampToScreen: gruda nas bordas do canvas', () => {
    const { api } = load()
    const { ctx } = fakeCtx(100, 100)
    const s = api.createSprite({ x: -20, y: 200, w: 10, h: 10 })
    api.clampToScreen(s, ctx)
    expect(s.x).toBe(0)
    expect(s.y).toBe(90)
  })

  it('movimento, chão, ponteiro e limites acompanham o viewport da câmera', () => {
    const { api } = load()
    const { ctx } = fakeCtx(200, 100)
    api.setCamera(1000, 500)

    const platformHero = api.createSprite({ x: 1050, y: 900, w: 20, h: 20 })
    api.platformer(platformHero, ctx, 4, 11)
    expect(platformHero.y).toBe(580)

    const jumper = api.createSprite({ x: 1050, y: 900, w: 20, h: 20 })
    api.jumpOnGround(jumper, ctx, 14)
    expect(jumper.y).toBe(580)

    const clamped = api.createSprite({ x: 0, y: 900, w: 10, h: 10 })
    api.clampToScreen(clamped, ctx)
    expect([clamped.x, clamped.y]).toEqual([1000, 590])

    api.pointer.x = 100
    api.pointer.y = 50
    const follower = api.createSprite({ x: 1000, y: 500, w: 10, h: 10 })
    api.followPointer(follower, 5)
    expect(follower.x).toBeGreaterThan(1000)
    expect(follower.y).toBeGreaterThan(500)

    const dragged = api.createSprite({ x: 0, y: 0, w: 20, h: 20 })
    api.dragX(dragged)
    expect(dragged.x).toBe(1090)
  })

  it('flash: pinta a tela inteira', () => {
    const { api } = load()
    const { ctx, fills } = fakeCtx(80, 60)
    api.flash(ctx, '#ffffff')
    expect(fills).toEqual([[0, 0, 80, 60]])
  })

  it('emitParticles + drawParticles: cria e desenha cada partícula', () => {
    const { api } = load()
    const { ctx, fills } = fakeCtx()
    api.emitParticles(50, 50, 10, '#ffffff')
    api.drawParticles(ctx)
    expect(fills).toHaveLength(10)
  })

  it('shake: agenda um RAF e sacode o transform do canvas, parando sozinho', () => {
    const { api, rafs } = load()
    const { ctx } = fakeCtx()
    api.shake(ctx, 8)
    expect(rafs.length).toBe(1)
    rafs[0]?.() // roda um frame do tremor
    expect(ctx.canvas.style.transform ?? '').toContain('translate')
  })

  it('shake congela durante a pausa e continua ao retomar', () => {
    const { api, rafs } = load()
    const { ctx } = fakeCtx()
    api.shake(ctx, 8)
    const pending = rafs.shift()
    api.pauseGame()
    pending?.()
    expect(ctx.canvas.style.transform ?? '').toBe('')
    expect(rafs).toHaveLength(0)
    api.resumeGame()
    expect(rafs).toHaveLength(1)
  })
})

describe('gameTwoDRuntime — música e pausa', () => {
  function loadMusicRuntime() {
    type Listener = (event: { key: string; code: string; repeat: boolean }) => void
    let nextTimerId = 1
    const timers = new Map<number, () => void>()
    const listeners: Record<string, Listener[]> = {}
    const frequencies: number[] = []
    const frequencyRamps: number[] = []
    const sourceStops: number[][] = []
    let audioSuspendCalls = 0
    let audioResumeCalls = 0
    let audioContextState = 'not-created'
    let nextResumeFailure: 'async' | 'sync' | null = null
    let audioContext: FakeAudioContext | undefined
    const setTimeoutControlled = (callback: () => void) => {
      const id = nextTimerId
      nextTimerId += 1
      timers.set(id, callback)
      return id
    }
    const clearTimeoutControlled = (id: number) => timers.delete(id)

    class FakeAudioContext {
      state: string = 'suspended'
      currentTime = 0
      destination = {}

      constructor() {
        audioContext = this
        audioContextState = this.state
      }

      resume() {
        audioResumeCalls += 1
        const failure = nextResumeFailure
        nextResumeFailure = null
        if (failure) {
          const error = new Error('Failed to start audio device')
          error.name = 'InvalidStateError'
          if (failure === 'sync') throw error
          return Promise.reject(error)
        }
        this.state = 'running'
        audioContextState = this.state
      }

      suspend() {
        audioSuspendCalls += 1
        this.state = 'suspended'
        audioContextState = this.state
      }

      createOscillator() {
        const stops: number[] = []
        sourceStops.push(stops)
        return {
          type: 'square',
          frequency: {
            setValueAtTime(value: number) {
              frequencies.push(value)
            },
            exponentialRampToValueAtTime(value: number) {
              frequencyRamps.push(value)
            },
            linearRampToValueAtTime() {},
          },
          connect() {},
          start() {},
          stop(time = 0) {
            stops.push(time)
          },
        }
      }

      createGain() {
        return {
          gain: {
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
          },
          connect() {},
        }
      }

      createBuffer(_channels: number, length: number) {
        return { getChannelData: () => new Float32Array(length) }
      }

      createBufferSource() {
        return this.createOscillator()
      }

      createBiquadFilter() {
        return { type: 'lowpass', frequency: { value: 1200 }, connect() {} }
      }
    }

    const win = {
      addEventListener(name: string, listener: Listener) {
        listeners[name] ??= []
        listeners[name].push(listener)
      },
      AudioContext: FakeAudioContext,
      SZGame2D: undefined,
      performance: { now: () => 0 },
    } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', 'setTimeout', 'clearTimeout', gameTwoDRuntime)(
      win,
      () => 0,
      setTimeoutControlled,
      clearTimeoutControlled,
    )

    const api = (
      win as unknown as {
        SZGame2D: {
          playMusic: (name: string) => void
          playSound: (frequency: number, durationMs: number) => void
          playFx: (fx: string) => void
          pauseGame: () => void
          resumeGame: () => void
          restart: () => void
          onStart: (callback: () => void, id: string) => void
          stopTrack: (scope: 'synth' | 'all' | 'file') => void
        }
      }
    ).SZGame2D

    return {
      api,
      frequencies,
      frequencyRamps,
      sourceStops,
      timers,
      audioLifecycle() {
        return {
          resumeCalls: audioResumeCalls,
          state: audioContextState,
          suspendCalls: audioSuspendCalls,
        }
      },
      failNextResume(failure: 'async' | 'sync') {
        nextResumeFailure = failure
        if (audioContext) {
          audioContext.state = 'suspended'
          audioContextState = audioContext.state
        }
      },
      firePointerdown() {
        for (const listener of listeners.pointerdown ?? []) {
          listener({ key: '', code: '', repeat: false })
        }
      },
      fireKeydown() {
        for (const listener of listeners.keydown ?? []) {
          listener({ key: 'ArrowRight', code: 'ArrowRight', repeat: false })
        }
      },
      runNextTimer() {
        const next = timers.entries().next().value as [number, () => void] | undefined
        if (!next) return false
        timers.delete(next[0])
        next[1]()
        return true
      },
    }
  }

  it('uma recusa assíncrona no gesto sem som não vaza e o próximo gesto pode liberar o áudio', async () => {
    const { api, failNextResume, firePointerdown, audioLifecycle, sourceStops } = loadMusicRuntime()
    const unhandled: unknown[] = []
    const collectUnhandled = (reason: unknown) => unhandled.push(reason)
    process.on('unhandledRejection', collectUnhandled)
    try {
      failNextResume('async')
      firePointerdown()
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      expect(unhandled).toEqual([])
      expect(audioLifecycle()).toEqual({ resumeCalls: 1, state: 'suspended', suspendCalls: 0 })

      firePointerdown()
      api.playSound(440, 100)
      expect(audioLifecycle()).toEqual({ resumeCalls: 2, state: 'running', suspendCalls: 0 })
      expect(sourceStops).toEqual([[0.1]])
    } finally {
      process.off('unhandledRejection', collectUnhandled)
    }
  })

  it('bip, efeitos e sons dos kits tratam a recusa do dispositivo e continuam na tentativa seguinte', async () => {
    const { api, failNextResume, firePointerdown, audioLifecycle, sourceStops } = loadMusicRuntime()
    const unhandled: unknown[] = []
    const collectUnhandled = (reason: unknown) => unhandled.push(reason)
    process.on('unhandledRejection', collectUnhandled)
    try {
      firePointerdown()
      const sounds = [
        () => api.playSound(440, 100),
        ...['coin', 'powerup', 'jump', 'hurt', 'collect', 'shoot', 'explosion', 'whistle'].map(
          (name) => () => api.playFx(name),
        ),
      ]
      for (const sound of sounds) {
        failNextResume('async')
        sound()
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
        expect(unhandled).toEqual([])
        expect(audioLifecycle().state).toBe('suspended')
        const sourcesBeforeRetry = sourceStops.length
        sound()
        expect(audioLifecycle().state).toBe('running')
        expect(sourceStops.length).toBeGreaterThan(sourcesBeforeRetry)
      }
    } finally {
      process.off('unhandledRejection', collectUnhandled)
    }
  })

  it('uma recusa síncrona mantém a possibilidade de tentar o áudio em outro gesto', () => {
    const { api, failNextResume, firePointerdown, audioLifecycle, sourceStops } = loadMusicRuntime()
    failNextResume('sync')
    expect(firePointerdown).not.toThrow()
    expect(audioLifecycle()).toEqual({ resumeCalls: 1, state: 'suspended', suspendCalls: 0 })
    firePointerdown()
    expect(audioLifecycle()).toEqual({ resumeCalls: 2, state: 'running', suspendCalls: 0 })

    failNextResume('sync')
    api.playSound(440, 100)
    expect(sourceStops).toHaveLength(0)
    api.playSound(440, 100)
    expect(sourceStops).toEqual([[0.1]])
    expect(audioLifecycle()).toEqual({ resumeCalls: 4, state: 'running', suspendCalls: 0 })
  })

  it('não reinicia a mesma música quando o comando é repetido', () => {
    const { api, fireKeydown, timers } = loadMusicRuntime()

    api.playMusic('adventure')
    fireKeydown()
    const firstTimer = timers.keys().next().value
    api.playMusic('adventure')
    expect(timers.keys().next().value).toBe(firstTimer)

    api.playMusic('happy')
    expect(timers.keys().next().value).not.toBe(firstTimer)
    api.stopTrack('synth')
  })

  it('suspende o agendamento da música na pausa e continua ao retomar', () => {
    const { api, fireKeydown, runNextTimer, timers } = loadMusicRuntime()

    api.playMusic('adventure')
    fireKeydown()
    expect(timers.size).toBe(1)
    api.pauseGame()
    expect(timers.size).toBe(0)
    api.resumeGame()
    expect(timers.size).toBe(1)
    expect(runNextTimer()).toBe(true)
    expect(timers.size).toBe(1)
    api.stopTrack('synth')
    expect(timers.size).toBe(0)
  })

  it('começa pela primeira nota quando a música é declarada antes do primeiro gesto', () => {
    const { api, fireKeydown, frequencies, runNextTimer } = loadMusicRuntime()

    api.playMusic('adventure')
    expect(frequencies).toEqual([])

    // Reproduz a passagem do tempo antes da criança interagir com o jogo.
    expect(runNextTimer()).toBe(false)
    fireKeydown()

    expect(frequencies[0]).toBe(262)
    api.stopTrack('synth')
  })

  it('suspende o AudioContext inteiro na pausa e o retoma com a partida', () => {
    const { api, audioLifecycle, fireKeydown, sourceStops } = loadMusicRuntime()
    fireKeydown()
    api.playSound(440, 10_000)

    api.pauseGame()
    expect(audioLifecycle()).toEqual({ resumeCalls: 1, state: 'suspended', suspendCalls: 1 })
    expect(sourceStops).toEqual([[10]])

    api.resumeGame()
    expect(audioLifecycle()).toEqual({ resumeCalls: 2, state: 'running', suspendCalls: 1 })
  })

  it('mantém o AudioContext suspenso quando há gesto ou efeito durante a pausa', () => {
    const { api, audioLifecycle, fireKeydown, sourceStops } = loadMusicRuntime()
    fireKeydown()
    api.playSound(440, 10_000)
    api.pauseGame()

    fireKeydown()
    api.playFx('jump')
    api.playSound(660, 100)

    expect(audioLifecycle()).toEqual({ resumeCalls: 1, state: 'suspended', suspendCalls: 1 })
    expect(sourceStops).toEqual([[10]])

    api.resumeGame()
    expect(audioLifecycle()).toEqual({ resumeCalls: 2, state: 'running', suspendCalls: 1 })
  })

  it('interrompe fontes de áudio ainda ativas quando a partida reinicia', () => {
    const { api, fireKeydown, sourceStops } = loadMusicRuntime()
    fireKeydown()
    api.onStart(() => undefined, 'audio-reset')

    api.playSound(440, 10_000)
    expect(sourceStops).toEqual([[10]])
    api.restart()

    expect(sourceStops).toEqual([[10, 0]])
  })

  it('playJump executa o oscilador real após o gesto de áudio', () => {
    const { api, fireKeydown, frequencies, frequencyRamps, sourceStops } = loadMusicRuntime()
    fireKeydown()

    api.playFx('jump')

    expect(frequencies.at(-1)).toBe(330)
    expect(frequencyRamps.at(-1)).toBe(760)
    expect(sourceStops.at(-1)).toEqual([0.14])
  })

  it('trata nomes herdados do protótipo como músicas desconhecidas', () => {
    const { api, fireKeydown, frequencies } = loadMusicRuntime()
    const warning = spyOn(console, 'warn').mockImplementation(() => {})
    fireKeydown()

    try {
      for (const name of ['constructor', 'toString', '__proto__']) {
        const notesBefore = frequencies.length
        expect(() => api.playMusic(name)).not.toThrow()
        expect(frequencies[notesBefore]).toBe(262)
        api.stopTrack('synth')
      }
    } finally {
      warning.mockRestore()
    }
  })
})

describe('gameTwoDRuntime — tiles / tilemaps (v0.5.0)', () => {
  interface TileSprite {
    x: number
    y: number
    w: number
    h: number
    vx?: number
    vy?: number
  }
  interface TileApi {
    createTileMap: (o: {
      image?: string
      tile?: number
      solid?: string
      platform?: string
      grid?: string
    }) => {
      tile: number
      draw: number
      rows: number[][]
      solid: number[]
      platform: number[]
      ox: number
      oy: number
      _drawn?: boolean
    }
    drawTileMap: (ctx: unknown, map: unknown) => void
    centerTileMap: (ctx: unknown, map: unknown, x: number, y: number, size?: number) => void
    collideTileMap: (sprite: TileSprite, map: unknown) => void
    tileAt: (map: unknown, px: number, py: number) => number
    tileAtSprite: (map: unknown, s: { x: number; y: number; w: number; h: number }) => number
    setupStage: (width: number, height: number, background: string) => void
  }

  // Loader com um Image fake (nunca carrega) — os tiles caem no placeholder, que é
  // o que queremos contar; o desenho real do tileset se verifica em browser.
  function load(devicePixelRatio = 1): TileApi {
    const win = {
      addEventListener() {},
      SZGame2D: undefined,
      __SZGAME_ASSETS: {},
      Image: function (this: Record<string, unknown>) {
        this.onload = null
        this.onerror = null
        this.naturalWidth = 0
        this.width = 0
        this.addEventListener = () => {}
        Object.defineProperty(this, 'src', { set() {}, get: () => '' })
      },
      devicePixelRatio,
    } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', 'Image', gameTwoDRuntime)(
      win,
      () => 0,
      (win as { Image: unknown }).Image,
    )
    return (win as unknown as { SZGame2D: TileApi }).SZGame2D
  }

  function fakeCtx() {
    const calls: string[] = []
    return {
      ctx: {
        fillStyle: '',
        fillRect: () => calls.push('fillRect'),
        drawImage: () => calls.push('drawImage'),
        clearRect: () => calls.push('clearRect'),
      },
      calls,
    }
  }

  it('createTileMap lê a grade (linhas por ";", vazio = ".") e os índices sólidos', () => {
    const api = load()
    const map = api.createTileMap({ image: 'tileset', tile: 32, solid: '1', grid: '0 0 0;. 1 .' })
    expect(map.tile).toBe(32)
    expect(map.rows).toEqual([
      [0, 0, 0],
      [-1, 1, -1],
    ])
    expect(map.solid).toEqual([1])
    expect(Object.keys(map)).not.toContain('_solidIndex')
    expect(Object.keys(map)).not.toContain('_platformIndex')
  })

  it('createTileMap limita grades e listas manuais grandes com aviso único', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const api = load()
      const row = Array.from({ length: 600 }, () => '0').join(' ')
      const grid = Array.from({ length: 600 }, () => row).join(';')
      const solid = Array.from({ length: 700 }, (_, index) => String(index)).join(' ')

      const map = api.createTileMap({ image: 'tileset', tile: 32, solid, grid })

      expect(map.rows).toHaveLength(512)
      expect(map.rows.every((currentRow) => currentRow.length <= 512)).toBe(true)
      expect(
        map.rows.reduce((total, currentRow) => total + currentRow.length, 0),
      ).toBeLessThanOrEqual(512 * 512)
      expect(map.solid).toHaveLength(512)
      expect(
        warn.mock.calls.filter((call) => String(call[0]).includes('limite seguro do mapa')),
      ).toHaveLength(1)
    } finally {
      warn.mockRestore()
    }
  })

  it('tileAt devolve o índice do tile no pixel (e -1 fora/vazio)', () => {
    const api = load()
    const map = api.createTileMap({ image: 'tileset', tile: 32, solid: '1', grid: '0 1;2 .' })
    expect(api.tileAt(map, 5, 5)).toBe(0) // col 0, linha 0
    expect(api.tileAt(map, 40, 5)).toBe(1) // col 1, linha 0
    expect(api.tileAt(map, 40, 40)).toBe(-1) // col 1, linha 1 = vazio
    expect(api.tileAt(map, -5, 0)).toBe(-1) // fora do mapa
  })

  it('tileAtSprite devolve o índice do tile onde está o CENTRO do sprite', () => {
    const api = load()
    const map = api.createTileMap({ image: 'tileset', tile: 32, solid: '1', grid: '0 1;2 .' })
    // Sprite 16×16: o centro cai no meio da célula 32×32 escolhida (col×32+16).
    expect(api.tileAtSprite(map, { x: 8, y: 8, w: 16, h: 16 })).toBe(0) // centro (16,16): col 0, linha 0
    expect(api.tileAtSprite(map, { x: 40, y: 8, w: 16, h: 16 })).toBe(1) // centro (48,16): col 1, linha 0
    expect(api.tileAtSprite(map, { x: 40, y: 40, w: 16, h: 16 })).toBe(-1) // centro (48,48): célula vazia
  })

  it('drawTileMap desenha uma vez por célula NÃO vazia (placeholder até o tileset carregar)', () => {
    const api = load()
    const map = api.createTileMap({ image: 'tileset', tile: 32, solid: '1', grid: '. . 1;1 . 1' })
    const { ctx, calls } = fakeCtx()
    api.centerTileMap(ctx, map, 0, 0, 0)
    api.drawTileMap(ctx, map)
    // 3 células não vazias → 3 placeholders (fillRect), 0 drawImage (imagem não carregada).
    expect(calls.filter((c) => c === 'fillRect')).toHaveLength(3)
    expect(map.ox).toBe(0)
  })

  it('drawTileMap com tamanho manual usa o tamanho pedido; 0 volta ao encaixe automático', () => {
    const api = load()
    const map = api.createTileMap({ image: 'tileset', tile: 32, solid: '', grid: '0 0;0 0' })
    const noop = () => {}
    const ctx = {
      canvas: { width: 200, height: 100 },
      fillRect: noop,
      drawImage: noop,
      clearRect: noop,
    }
    // Encaixe automático: 2×2 num canvas 200×100 → célula 50, centrado (ox 50, oy 0).
    api.centerTileMap(ctx, map, 0, 0, 0)
    api.drawTileMap(ctx, map)
    expect(map.draw).toBe(50)
    expect(map.ox).toBe(50)
    expect(map.oy).toBe(0)
    // Tamanho manual: célula 20, mapa 40×40 centrado (ox 80, oy 30).
    api.centerTileMap(ctx, map, 0, 0, 20)
    api.drawTileMap(ctx, map)
    expect(map.draw).toBe(20)
    expect(map.ox).toBe(80)
    expect(map.oy).toBe(30)
    // 0 (a sombra padrão do bloco) mantém o encaixe automático de sempre.
    api.centerTileMap(ctx, map, 0, 0, 0)
    api.drawTileMap(ctx, map)
    expect(map.draw).toBe(50)
  })

  it('drawTileMap usa o palco lógico, não o backing store ampliado pelo DPR', () => {
    document.body.innerHTML = '<canvas id="tela"></canvas>'
    const canvas = document.querySelector('canvas')
    if (!canvas) throw new Error('canvas do teste não foi criado')
    canvas.getBoundingClientRect = () =>
      ({ width: 800, height: 480, x: 0, y: 0, top: 0, left: 0, right: 800, bottom: 480 }) as DOMRect
    const api = load(2)
    api.setupStage(800, 480, '#000000')
    expect(canvas.width).toBe(1600)
    expect(canvas.height).toBe(960)

    const map = api.createTileMap({ image: 'tileset', tile: 32, solid: '', grid: '0 0;0 0' })
    const ctx = { canvas, fillRect() {}, drawImage() {}, clearRect() {} }
    api.centerTileMap(ctx, map, 0, 0, 0)
    api.drawTileMap(ctx, map)
    expect(map.draw).toBe(240)
    expect(map.ox).toBe(160)
    expect(map.oy).toBe(0)
  })

  it('collideTileMap pousa o sprite sobre o chão sólido e zera a velocidade vertical', () => {
    const api = load()
    // 3 linhas; só a última (índice 1) é sólida → chão a partir de y = 64.
    const map = api.createTileMap({
      image: 'tileset',
      tile: 32,
      solid: '1',
      grid: '0 0 0;0 0 0;1 1 1',
    })
    const sprite: TileSprite = { x: 10, y: 50, w: 20, h: 20, vx: 0, vy: 5 }
    api.collideTileMap(sprite, map)
    // o fundo do sprite (y+h) encosta no topo do chão (64) → y = 44, vy = 0.
    expect(sprite.y).toBe(44)
    expect(sprite.vy).toBe(0)
  })

  it('collideTileMap não mexe no sprite quando não há tile sólido por perto', () => {
    const api = load()
    const map = api.createTileMap({
      image: 'tileset',
      tile: 32,
      solid: '1',
      grid: '0 0 0;0 0 0;0 0 0',
    })
    const sprite: TileSprite = { x: 10, y: 10, w: 20, h: 20, vx: 0, vy: 5 }
    api.collideTileMap(sprite, map)
    expect(sprite.x).toBe(10)
    expect(sprite.y).toBe(10)
    expect(sprite.vy).toBe(5)
  })

  it('collideTileMap consulta a lista de sólidos uma vez por varredura, não por célula', () => {
    const api = load()
    const size = 32
    const row = Array.from({ length: size }, () => String(size - 1)).join(' ')
    const grid = Array.from({ length: size }, () => row).join(';')
    const solid = Array.from({ length: size }, (_, index) => String(index)).join(' ')
    const map = api.createTileMap({ image: '', tile: 1, solid, grid })
    map._drawn = true
    let solidReads = 0

    map.solid = new Proxy(map.solid, {
      get(target, property, receiver) {
        if (typeof property === 'string' && /^\d+$/.test(property)) solidReads += 1
        return Reflect.get(target, property, receiver)
      },
    })

    api.collideTileMap({ x: 0, y: 0, w: size, h: size, vx: 0, vy: 0 }, map)

    expect(solidReads).toBeLessThanOrEqual(size * 2)
  })

  it('reindexa listas públicas alteradas no modo código', () => {
    const api = load()
    const map = api.createTileMap({ image: '', tile: 32, solid: '1', platform: '', grid: '.;1' })
    map._drawn = true

    const solidCollision: TileSprite = { x: 4, y: 20, w: 16, h: 20, vx: 0, vy: 8 }
    api.collideTileMap(solidCollision, map)
    expect(solidCollision.y).toBe(12)

    map.solid[0] = 2
    const freePassage: TileSprite = { x: 4, y: 20, w: 16, h: 20, vx: 0, vy: 8 }
    api.collideTileMap(freePassage, map)
    expect(freePassage.y).toBe(20)

    map.platform.push(1)
    const platformLanding: TileSprite = { x: 4, y: 20, w: 16, h: 20, vx: 0, vy: 8 }
    api.collideTileMap(platformLanding, map)
    expect(platformLanding.y).toBe(12)
  })

  it('collideTileMap termina com geometria não finita e limita a busca ao mapa real', async () => {
    expect(
      await runtimeWorkerCompletes(`
        api.collideTileMap(
          { x: 0, y: 0, w: Infinity, h: 16, vx: 0, vy: 0 },
          { rows: [[1]], solid: [1], platform: [], tile: 32, draw: 32, ox: 0, oy: 0, _drawn: true }
        );
        api.collideTileMap(
          { x: -1e12, y: -1e12, w: 2e12, h: 2e12, vx: 0, vy: 0 },
          { rows: [[1, 1], [1, 1]], solid: [1], platform: [], tile: 32, draw: 32, ox: 0, oy: 0, _drawn: true }
        );
      `),
    ).toBe(true)
  })

  it('createTileMap chamado 61+ vezes (sinal de laço no "a cada quadro") avisa uma única vez', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const api = load()
      for (let i = 0; i < 80; i += 1) {
        api.createTileMap({ image: 'tileset', tile: 32, solid: '', grid: '0' })
      }
      const calls = warn.mock.calls.filter((c) => String(c[0]).includes('Criar mapa'))
      expect(calls).toHaveLength(1)
    } finally {
      warn.mockRestore()
    }
  })
})

describe('gameTwoDRuntime.gameLoop', () => {
  // Loader com requestAnimationFrame controlável: cada frame agendado fica numa
  // fila e só roda quando chamamos flushFrame() manualmente.
  function loadWithFrameControl() {
    const frames: Array<() => void> = []
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    let nextId = 1
    const requestAnimationFrame = (cb: () => void) => {
      frames.push(cb)
      return nextId++
    }
    const canceledIds = new Set<number>()
    const cancelAnimationFrame = (id: number) => canceledIds.add(id)
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    new Function('window', 'requestAnimationFrame', 'cancelAnimationFrame', gameTwoDRuntime)(
      win,
      requestAnimationFrame,
      cancelAnimationFrame,
    )
    const api = (win as unknown as { SZGame2D: { gameLoop: (fn: () => void) => () => void } })
      .SZGame2D
    const flushFrame = () => {
      const cb = frames.shift()
      cb?.()
    }
    return { api, flushFrame }
  }

  it('devolve uma função que para o loop', () => {
    const { api, flushFrame } = loadWithFrameControl()
    let count = 0
    const stop = api.gameLoop(() => {
      count += 1
    })
    expect(typeof stop).toBe('function')

    flushFrame() // frame 1 → roda fn e reagenda
    flushFrame() // frame 2 → roda fn e reagenda
    expect(count).toBe(2)

    stop()
    flushFrame() // frame agendado pelo último tick não deve mais rodar fn
    expect(count).toBe(2)
  })

  it('isola erros e desativa somente o loop defeituoso', () => {
    const { api, flushFrame } = loadWithFrameControl()
    let count = 0
    api.gameLoop(() => {
      count += 1
      throw new Error('boom')
    })
    expect(() => {
      flushFrame()
      flushFrame()
    }).not.toThrow()
    expect(count).toBe(1)
  })

  it('compõe múltiplos loops num único scheduler', () => {
    // requestAnimationFrame com fila controlada que carrega o ID de cada frame,
    // para sabermos qual `tick` está agendado e respeitar cancelAnimationFrame.
    const frames: Array<{ id: number; cb: () => void }> = []
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    let nextId = 1
    const requestAnimationFrame = (cb: () => void) => {
      const id = nextId++
      frames.push({ id, cb })
      return id
    }
    const canceled = new Set<number>()
    const cancelAnimationFrame = (id: number) => canceled.add(id)
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    new Function('window', 'requestAnimationFrame', 'cancelAnimationFrame', gameTwoDRuntime)(
      win,
      requestAnimationFrame,
      cancelAnimationFrame,
    )
    const api = (win as unknown as { SZGame2D: { gameLoop: (fn: () => void) => () => void } })
      .SZGame2D

    // flushAll roda todos os frames pendentes (uma rodada), pulando os cancelados.
    const flushRound = () => {
      const round = frames.splice(0, frames.length)
      for (const f of round) {
        if (!canceled.has(f.id)) f.cb()
      }
    }

    let countA = 0
    let countB = 0
    api.gameLoop(() => {
      countA += 1
    })
    api.gameLoop(() => {
      countB += 1
    })

    flushRound()
    flushRound()
    expect(countA).toBe(2)
    expect(countB).toBe(2)
  })

  it('cancela o driver durante a pausa e agenda um novo frame ao continuar', () => {
    const pending = new Map<number, () => void>()
    let nextId = 1
    const requestAnimationFrame = (cb: () => void) => {
      const id = nextId++
      pending.set(id, cb)
      return id
    }
    const cancelAnimationFrame = (id: number) => pending.delete(id)
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', 'cancelAnimationFrame', gameTwoDRuntime)(
      win,
      requestAnimationFrame,
      cancelAnimationFrame,
    )
    const api = (
      win as unknown as {
        SZGame2D: {
          gameLoop: (fn: () => void) => () => void
          pauseGame: () => void
          resumeGame: () => void
        }
      }
    ).SZGame2D
    api.gameLoop(() => {})
    expect(pending.size).toBe(1)

    api.pauseGame()
    expect(pending.size).toBe(0)

    api.resumeGame()
    expect(pending.size).toBe(1)
  })
})

describe('gameTwoDRuntime.onPointer', () => {
  // Loader que captura os listeners registrados em window por nome de evento,
  // para podermos disparar um 'pointerdown' sintético e contar os handlers.
  function loadWithPointer(options: { existingCanvas?: boolean; setup?: boolean } = {}) {
    document.body.innerHTML = options.existingCanvas ? '<canvas id="tela"></canvas>' : ''
    type Listener = (ev: unknown) => void
    const listeners: Record<string, Listener[]> = {}
    const win = {
      addEventListener(name: string, fn: Listener) {
        listeners[name] ??= []
        listeners[name].push(fn)
      },
      SZGame2D: undefined,
    } as unknown as Record<string, unknown>
    const requestAnimationFrame = () => 0
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, requestAnimationFrame)
    const api = (
      win as unknown as {
        SZGame2D: {
          onPointer: (fn: (x: number, y: number) => void) => void
          onAnyInput: (fn: () => void) => void
          pointer: { x: number; y: number; down: boolean }
          setupStage: (width: number, height: number, background: string) => void
        }
      }
    ).SZGame2D
    if (options.setup !== false) api.setupStage(320, 200, '#000000')
    const stage = document.querySelector('canvas')
    const firePointerDown = (x: number, y: number, target: EventTarget | null = stage) => {
      for (const fn of listeners.pointerdown ?? []) fn({ clientX: x, clientY: y, target })
    }
    const firePointer = (name: string, event: Record<string, unknown>) => {
      for (const fn of listeners[name] ?? []) fn(event)
    }
    return { api, firePointer, firePointerDown, stage }
  }

  it('registrar a MESMA fn duas vezes mantém um único handler', () => {
    const { api, firePointerDown } = loadWithPointer()
    let calls = 0
    const handler = () => {
      calls += 1
    }
    api.onPointer(handler)
    api.onPointer(handler)
    firePointerDown(10, 20)
    // Apesar de duas chamadas a onPointer com a MESMA referência, um clique
    // dispara o handler uma única vez.
    expect(calls).toBe(1)
  })

  it('o ponteiro sintético conserva o foco do editor e os callbacks; o toque real foca o palco', () => {
    const { api, firePointer, stage } = loadWithPointer()
    const editor = document.createElement('input')
    document.body.append(editor)
    editor.focus()
    const clicks: number[][] = []
    api.onPointer((x, y) => clicks.push([x, y]))

    firePointer('pointerdown', {
      target: stage,
      clientX: 10,
      clientY: 20,
      pointerId: 1,
      isTrusted: false,
    })
    expect(document.activeElement).toBe(editor)
    expect(api.pointer.down).toBe(true)
    expect(clicks).toEqual([[10, 20]])
    firePointer('pointerup', { target: stage, pointerId: 1 })

    firePointer('pointerdown', {
      target: stage,
      clientX: 30,
      clientY: 40,
      pointerId: 2,
      isTrusted: true,
    })
    expect(document.activeElement).toBe(stage)
    expect(clicks).toEqual([
      [10, 20],
      [30, 40],
    ])
    firePointer('pointerup', { target: stage, pointerId: 2 })
    editor.remove()
  })

  it('funções DIFERENTES continuam acumulando (API compatível)', () => {
    const { api, firePointerDown } = loadWithPointer()
    let a = 0
    let b = 0
    api.onPointer(() => {
      a += 1
    })
    api.onPointer(() => {
      b += 1
    })
    firePointerDown(0, 0)
    expect(a).toBe(1)
    expect(b).toBe(1)
  })

  it('ignora clique em controles HTML e em outro canvas fora do palco', () => {
    const { api, firePointerDown, stage } = loadWithPointer()
    const button = document.createElement('button')
    const otherCanvas = document.createElement('canvas')
    let calls = 0
    api.onPointer(() => {
      calls += 1
    })

    firePointerDown(10, 20, button)
    firePointerDown(10, 20, otherCanvas)

    expect(calls).toBe(0)
    expect(api.pointer.down).toBe(false)
    firePointerDown(10, 20, stage)
    expect(calls).toBe(1)
    expect(api.pointer.down).toBe(true)
  })

  it('associa um canvas existente ao registrar o evento, sem exigir setupStage', () => {
    const { api, firePointerDown, stage } = loadWithPointer({ existingCanvas: true, setup: false })
    let calls = 0
    api.onPointer(() => {
      calls += 1
    })

    firePointerDown(12, 18, stage)

    expect(calls).toBe(1)
    expect(stage?.hasAttribute('data-sz-game-2d-stage')).toBe(true)
  })

  it('onAnyInput também prepara o palco para receber toque', () => {
    const { api, firePointerDown, stage } = loadWithPointer({ existingCanvas: true, setup: false })
    let calls = 0
    api.onAnyInput(() => {
      calls += 1
    })

    firePointerDown(4, 6, stage)

    expect(calls).toBe(1)
  })

  it('ignora hover estrangeiro e continua somente o pointerId iniciado no palco', () => {
    const { api, firePointer, stage } = loadWithPointer()
    const button = document.createElement('button')
    const otherCanvas = document.createElement('canvas')

    firePointer('pointermove', { clientX: 90, clientY: 80, pointerId: 1, target: button })
    expect(api.pointer).toEqual({ x: 0, y: 0, down: false })

    firePointer('pointerdown', { clientX: 10, clientY: 20, pointerId: 7, target: stage })
    firePointer('pointermove', { clientX: 30, clientY: 40, pointerId: 7, target: button })
    expect(api.pointer).toMatchObject({ x: 30, y: 40, down: true })

    firePointer('pointermove', {
      clientX: 100,
      clientY: 120,
      pointerId: 8,
      target: otherCanvas,
    })
    firePointer('pointerup', { pointerId: 8, target: otherCanvas })
    expect(api.pointer).toMatchObject({ x: 30, y: 40, down: true })

    firePointer('pointerup', { pointerId: 7, target: button })
    expect(api.pointer.down).toBe(false)
  })

  it('ignora o evento cujo alvo lança ao ser lido (Firefox: evento de uma extensão)', () => {
    const { api, firePointer, stage } = loadWithPointer()
    let calls = 0
    api.onPointer(() => {
      calls += 1
    })
    const strange = (extra: Record<string, unknown>) => ({
      clientX: 10,
      clientY: 20,
      pointerId: 3,
      ...extra,
      get target(): never {
        throw new Error('Permission denied to access property "target"')
      },
    })
    expect(() => firePointer('pointerdown', strange({}))).not.toThrow()
    expect(() => firePointer('pointermove', strange({}))).not.toThrow()
    expect(calls).toBe(0)
    expect(api.pointer.down).toBe(false)
    firePointer('pointerdown', { clientX: 10, clientY: 20, pointerId: 4, target: stage })
    expect(calls).toBe(1)
  })

  it('ignora valores que não são função', () => {
    const { api, firePointerDown } = loadWithPointer()
    expect(() => {
      ;(api.onPointer as unknown as (v: unknown) => void)(null)
      firePointerDown(0, 0)
    }).not.toThrow()
  })

  it('o id estável do bloco substitui arrows novos sem multiplicar o clique', () => {
    const { api, firePointerDown } = loadWithPointer()
    let totalCalls = 0
    for (let frame = 0; frame < 1000; frame++) {
      ;(api.onPointer as unknown as (fn: () => void, id: string) => void)(() => {
        totalCalls += 1
      }, 'bloco-clique')
    }
    firePointerDown(5, 5)
    expect(totalCalls).toBe(1)
  })

  it('não impõe teto artificial a eventos legítimos de blocos diferentes', () => {
    const { api, firePointerDown } = loadWithPointer()
    const original = console.warn
    let warnCount = 0
    let calls = 0
    console.warn = () => {
      warnCount += 1
    }
    try {
      for (let i = 0; i < 100; i++) {
        ;(api.onPointer as unknown as (fn: () => void, id: string) => void)(() => {
          calls += 1
        }, `bloco-${i}`)
      }
      firePointerDown(0, 0)
    } finally {
      console.warn = original
    }
    expect(warnCount).toBe(0)
    expect(calls).toBe(100)
  })

  it('poucos handlers distintos continuam todos disparando', () => {
    // O cap não pode quebrar o uso legítimo de alguns cliques registrados de
    // propósito: 4 handlers distintos abaixo do teto devem TODOS rodar.
    const { api, firePointerDown } = loadWithPointer()
    const counts = [0, 0, 0, 0]
    for (let i = 0; i < counts.length; i++) {
      const idx = i
      api.onPointer(() => {
        counts[idx] = (counts[idx] ?? 0) + 1
      })
    }
    firePointerDown(0, 0)
    expect(counts).toEqual([1, 1, 1, 1])
  })
})

describe('gameTwoDRuntime — grupos de sprites + temporizadores (v0.6.0)', () => {
  interface Sprite {
    x: number
    y: number
    w: number
    h: number
    vx: number
    vy: number
    _hitboxScale?: number
  }
  interface Group {
    items: Sprite[]
    _revision: number
  }
  interface GroupApi {
    createGroup: () => Group
    spawn: (g: Group, o: Partial<Sprite> & { color?: string; image?: string }) => Sprite | null
    updateGroup: (g: Group) => void
    drawGroup: (ctx: unknown, g: Group) => void
    forEachInGroup: (g: Group, fn: (s: Sprite, i: number) => void) => void
    countGroup: (g: Group) => number
    clearGroup: (g: Group) => void
    removeFromGroup: (g: Group, s: Sprite) => void
    pruneOffscreen: (
      ctx: { canvas: { width: number; height: number } },
      g: Group,
      margin: number,
      onLeave?: (s: Sprite) => void,
    ) => void
    overlapGroups: (a: Group, b: Group, fn: (a: Sprite, b: Sprite) => void) => void
    setHitboxScale: (sprite: Sprite, percent: number) => void
    everyFrames: (key: string, n: number) => boolean
    everySeconds: (key: string, secs: number) => boolean
    drawSprite: (ctx: unknown, s: unknown) => void
    setCamera: (x: number, y: number) => void
    pauseGame: () => void
    resumeGame: () => void
  }

  let clock = 0
  function load(): GroupApi {
    clock = 0
    const win = {
      addEventListener() {},
      SZGame2D: undefined,
      performance: { now: () => clock },
    } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, () => 0)
    return (win as unknown as { SZGame2D: GroupApi }).SZGame2D
  }

  it('createGroup começa vazio; spawn adiciona sprites e devolve cada um', () => {
    const api = load()
    const g = api.createGroup()
    expect(api.countGroup(g)).toBe(0)
    const s = api.spawn(g, { x: 10, y: 20, w: 8, h: 8, color: '#fff', vx: 0, vy: 3 })
    expect(api.countGroup(g)).toBe(1)
    expect(s?.x).toBe(10)
    expect(s?.vy).toBe(3)
  })

  it('cada mutação pública avança a revisão do grupo exatamente uma vez', () => {
    const api = load()
    const managed = api.createGroup()

    const first = api.spawn(managed, { x: 0, y: 0, color: '#fff' })
    expect(managed._revision).toBe(1)
    api.spawn(managed, { x: 10, y: 0, color: '#fff' })
    expect(managed._revision).toBe(2)
    if (first) api.removeFromGroup(managed, first)
    expect(managed._revision).toBe(3)
    api.clearGroup(managed)
    expect(managed._revision).toBe(4)

    const external = { items: [], _revision: 0 } satisfies Group
    api.spawn(external, { x: 0, y: 0, color: '#fff' })
    expect(external._revision).toBe(1)
  })

  it('updateGroup move cada sprite pela velocidade; clear/remove tiram do grupo', () => {
    const api = load()
    const g = api.createGroup()
    const s = api.spawn(g, { x: 0, y: 0, w: 4, h: 4, color: '#fff', vx: 2, vy: 5 })
    api.updateGroup(g)
    expect(s?.x).toBe(2)
    expect(s?.y).toBe(5)
    if (s) api.removeFromGroup(g, s)
    expect(api.countGroup(g)).toBe(0)
    api.spawn(g, { x: 0, y: 0, color: '#fff' })
    api.spawn(g, { x: 0, y: 0, color: '#fff' })
    api.clearGroup(g)
    expect(api.countGroup(g)).toBe(0)
  })

  it('forEachInGroup roda em ordem reversa e tolera remoção no corpo', () => {
    const api = load()
    const g = api.createGroup()
    for (let i = 0; i < 3; i++) api.spawn(g, { x: i, y: 0, color: '#fff' })
    // Remove TODOS de dentro do forEach — a iteração reversa não pula nenhum.
    api.forEachInGroup(g, (s) => api.removeFromGroup(g, s))
    expect(api.countGroup(g)).toBe(0)
  })

  it('forEachInGroup não repete o item atual quando o corpo remove outro sprite', () => {
    const api = load()
    const g = api.createGroup()
    for (let i = 0; i < 3; i++) api.spawn(g, { x: i, y: 0, color: '#fff' })
    const first = g.items[0]
    const visited: number[] = []

    api.forEachInGroup(g, (sprite) => {
      visited.push(sprite.x)
      if (sprite.x === 2 && first) api.removeFromGroup(g, first)
    })

    expect(visited).toEqual([2, 1])
  })

  it('forEachInGroup não visita item removido por mutação pública de group.items', () => {
    const api = load()
    const g = api.createGroup()
    for (let i = 0; i < 3; i++) api.spawn(g, { x: i, y: 0, color: '#fff' })
    const visited: number[] = []

    api.forEachInGroup(g, (sprite) => {
      visited.push(sprite.x)
      if (sprite.x === 2) g.items.splice(0, 1)
    })

    expect(visited).toEqual([2, 1])
  })

  it('forEachInGroup encerra com segurança quando o corpo esvazia o grupo', () => {
    const api = load()
    const g = api.createGroup()
    for (let i = 0; i < 3; i++) api.spawn(g, { x: i, y: 0, color: '#fff' })
    const visited: number[] = []

    api.forEachInGroup(g, (sprite) => {
      visited.push(sprite.x)
      api.clearGroup(g)
    })

    expect(visited).toEqual([2])
  })

  it('pruneOffscreen tira quem saiu da tela e chama onLeave para cada um', () => {
    const api = load()
    const g = api.createGroup()
    const ctx = { canvas: { width: 200, height: 200 } }
    api.spawn(g, { x: 50, y: 50, w: 10, h: 10, color: '#fff' }) // dentro
    api.spawn(g, { x: 0, y: 400, w: 10, h: 10, color: '#fff' }) // bem abaixo (fora)
    let escaped = 0
    api.pruneOffscreen(ctx, g, 40, () => {
      escaped += 1
    })
    expect(escaped).toBe(1)
    expect(api.countGroup(g)).toBe(1)
  })

  it('pruneOffscreen usa o viewport deslocado da câmera nos quatro lados', () => {
    const api = load()
    const g = api.createGroup()
    const ctx = { canvas: { width: 200, height: 100 } }
    api.setCamera(1000, 500)
    api.spawn(g, { x: 1050, y: 540, w: 10, h: 10, color: '#fff' })
    api.spawn(g, { x: 900, y: 540, w: 10, h: 10, color: '#fff' })
    api.spawn(g, { x: 1250, y: 540, w: 10, h: 10, color: '#fff' })
    api.spawn(g, { x: 1050, y: 400, w: 10, h: 10, color: '#fff' })
    api.spawn(g, { x: 1050, y: 650, w: 10, h: 10, color: '#fff' })
    api.pruneOffscreen(ctx, g, 0)
    expect(g.items.map((sprite) => [sprite.x, sprite.y])).toEqual([[1050, 540]])
  })

  it('pruneOffscreen NÃO tira o obstáculo que nasceu fora e ainda vem entrando', () => {
    const api = load()
    const g = api.createGroup()
    const ctx = { canvas: { width: 480, height: 270 } }
    // O caso real do Dino: o cacto nasce em x 560 — fora da direita (o limite com
    // margem 40 é 520) — andando para a ESQUERDA. Antes ele sumia antes de aparecer.
    api.spawn(g, { x: 560, y: 100, w: 20, h: 44, vx: -5, vy: 0, color: '#fff' })
    api.pruneOffscreen(ctx, g, 40)
    expect(api.countGroup(g)).toBe(1)
  })

  it('pruneOffscreen tira o MESMO sprite quando ele passa a se afastar, e avisa no ato', () => {
    const api = load()
    const g = api.createGroup()
    const ctx = { canvas: { width: 480, height: 270 } }
    const escaparam: number[] = []
    api.spawn(g, { x: 560, y: 100, w: 20, h: 44, vx: 5, vy: 0, color: '#fff' })
    api.pruneOffscreen(ctx, g, 40, (s) => escaparam.push(s.x))
    expect(api.countGroup(g)).toBe(0)
    // O onLeave dispara no MESMO quadro em que ele cruza a margem indo embora —
    // é o que mantém "asteroide escapou = perde vida" ligado à causa na tela.
    expect(escaparam).toEqual([560])
  })

  it('pruneOffscreen decide por LADO: vir entrando num eixo não salva quem cai pelo outro', () => {
    const api = load()
    const g = api.createGroup()
    const ctx = { canvas: { width: 480, height: 270 } }
    // Fora à direita vindo para dentro (vx < 0), mas já abaixo do rodapé caindo.
    api.spawn(g, { x: 560, y: 400, w: 20, h: 20, vx: -5, vy: 3, color: '#fff' })
    api.pruneOffscreen(ctx, g, 40)
    expect(api.countGroup(g)).toBe(0)
  })

  it('pruneOffscreen trata sprite PARADO fora da tela como saído (a câmera deixou p/ trás)', () => {
    const api = load()
    const g = api.createGroup()
    const ctx = { canvas: { width: 480, height: 270 } }
    api.spawn(g, { x: 560, y: 100, w: 20, h: 20, vx: 0, vy: 0, color: '#fff' })
    api.spawn(g, { x: -100, y: 100, w: 20, h: 20, vx: 0, vy: 0, color: '#fff' })
    api.pruneOffscreen(ctx, g, 40)
    expect(api.countGroup(g)).toBe(0)
  })

  it('overlapGroups chama fn para cada par que se encosta', () => {
    const api = load()
    const a = api.createGroup()
    const b = api.createGroup()
    api.spawn(a, { x: 0, y: 0, w: 10, h: 10, color: '#fff' })
    api.spawn(b, { x: 5, y: 5, w: 10, h: 10, color: '#fff' }) // encosta no de cima
    api.spawn(b, { x: 100, y: 100, w: 10, h: 10, color: '#fff' }) // longe
    let pares = 0
    api.overlapGroups(a, b, () => {
      pares += 1
    })
    expect(pares).toBe(1)
  })

  it('overlapGroups não faz buscas lineares de pertencimento dentro da varredura N×M', () => {
    const api = load()
    const a = api.createGroup()
    const b = api.createGroup()
    api.spawn(a, { x: 0, y: 0, w: 10, h: 10, color: '#fff' })
    api.spawn(b, { x: 100, y: 100, w: 10, h: 10, color: '#fff' })
    a.items.indexOf = () => {
      throw new Error('busca linear no grupo A')
    }
    b.items.indexOf = () => {
      throw new Error('busca linear no grupo B')
    }

    expect(() => api.overlapGroups(a, b, () => {})).not.toThrow()
  })

  it('overlapGroups usa fase ampla para grupos grandes e esparsos', () => {
    const api = load()
    const a = api.createGroup()
    const b = api.createGroup()
    let geometryReads = 0
    const sparseSprite = (x: number) => {
      const sprite = { y: 0, w: 8, h: 8, vx: 0, vy: 0 } as Sprite
      Object.defineProperty(sprite, 'x', {
        configurable: true,
        enumerable: true,
        get() {
          geometryReads += 1
          return x
        },
      })
      return sprite
    }
    for (let i = 0; i < 200; i++) {
      a.items.push(sparseSprite(i * 1_000))
      b.items.push(sparseSprite(i * 1_000 + 400))
    }

    api.overlapGroups(a, b, () => {})

    // A varredura cartesiana faria dezenas de milhares de leituras de x.
    expect(geometryReads).toBeLessThan(10_000)
  })

  it('a fase ampla usa a hitbox efetiva nos dois lados do limiar de 2.048 pares', () => {
    const api = load()
    const countExpandedContacts = (size: number) => {
      const a = api.createGroup()
      const b = api.createGroup()
      for (let index = 0; index < size; index += 1) {
        const first = api.spawn(a, {
          x: index === 0 ? 0 : 10_000 + index * 100,
          y: 0,
          w: 10,
          h: 10,
          color: '#fff',
        })
        const second = api.spawn(b, {
          x: index === 0 ? 20 : -10_000 - index * 100,
          y: 0,
          w: 10,
          h: 10,
          color: '#fff',
        })
        if (first) api.setHitboxScale(first, 300)
        if (second) api.setHitboxScale(second, 300)
      }
      let contacts = 0
      api.overlapGroups(a, b, () => {
        contacts += 1
      })
      return contacts
    }

    expect(countExpandedContacts(45)).toBe(1)
    expect(countExpandedContacts(46)).toBe(1)
  })

  it('a fase ampla preserva a semântica ao vivo quando o callback move sprites', () => {
    const countContacts = (secondGroupSize: number) => {
      const api = load()
      const first = api.createGroup()
      const second = api.createGroup()
      for (let index = 0; index < 8; index += 1) {
        api.spawn(first, { x: index * 100, y: 0, w: 10, h: 10, color: '#fff' })
      }
      for (let index = 0; index < secondGroupSize; index += 1) {
        api.spawn(second, {
          x: index === secondGroupSize - 1 ? 700 : 10_000 + index * 100,
          y: 0,
          w: 10,
          h: 10,
          color: '#fff',
        })
      }

      let contacts = 0
      api.overlapGroups(first, second, (_a, b) => {
        contacts += 1
        if (contacts === 1) b.x = 0
      })
      return contacts
    }

    expect(countContacts(255)).toBe(2)
    expect(countContacts(256)).toBe(2)
  })

  it('a fase ampla não cria contato quando a hitbox efetiva foi reduzida', () => {
    const api = load()
    const a = api.createGroup()
    const b = api.createGroup()
    for (let index = 0; index < 46; index += 1) {
      const first = api.spawn(a, {
        x: index === 0 ? 0 : 10_000 + index * 100,
        y: 0,
        w: 10,
        h: 10,
        color: '#fff',
      })
      const second = api.spawn(b, {
        x: index === 0 ? 6 : -10_000 - index * 100,
        y: 0,
        w: 10,
        h: 10,
        color: '#fff',
      })
      if (first) api.setHitboxScale(first, 50)
      if (second) api.setHitboxScale(second, 50)
    }
    let contacts = 0

    api.overlapGroups(a, b, () => {
      contacts += 1
    })

    expect(contacts).toBe(0)
  })

  it('a fase ampla preserva a ordem reversa e a remoção durante o callback', () => {
    const api = load()
    const a = api.createGroup()
    const b = api.createGroup()
    for (let i = 0; i < 50; i++) {
      const ax = i === 0 || i === 49 ? 0 : 10_000 + i * 100
      const bx = i === 0 || i === 49 ? 0 : -10_000 - i * 100
      const first = api.spawn(a, { x: ax, y: 0, w: 20, h: 20, color: '#fff' }) as Sprite & {
        tag: string
      }
      const second = api.spawn(b, { x: bx, y: 0, w: 20, h: 20, color: '#fff' }) as Sprite & {
        tag: string
      }
      first.tag = `a${i}`
      second.tag = `b${i}`
    }
    const pairs: string[] = []
    api.overlapGroups(a, b, (first, second) => {
      pairs.push(
        `${(first as Sprite & { tag: string }).tag}:${(second as Sprite & { tag: string }).tag}`,
      )
      if ((first as Sprite & { tag: string }).tag === 'a49') api.removeFromGroup(a, first)
    })

    expect(pairs).toEqual(['a49:b49', 'a0:b49', 'a0:b0'])
  })

  it('overlapGroups ignora item substituído diretamente no array durante o callback', () => {
    const api = load()
    const a = api.createGroup()
    const b = api.createGroup()
    api.spawn(a, { x: 0, y: 0, w: 20, h: 20, color: '#fff' })
    const first = api.spawn(b, { x: 0, y: 0, w: 20, h: 20, color: '#fff' }) as Sprite
    const second = api.spawn(b, { x: 0, y: 0, w: 20, h: 20, color: '#fff' }) as Sprite
    const replacement: Sprite = { x: 100, y: 100, w: 20, h: 20, vx: 0, vy: 0 }
    const visited: Sprite[] = []

    api.overlapGroups(a, b, (_sprite, item) => {
      visited.push(item)
      if (item === second) b.items[0] = replacement
    })

    expect(visited).toEqual([second])
    expect(b.items).toEqual([replacement, second])
    expect(first).toBeTruthy()
  })

  it('overlapGroups no mesmo grupo ignora o próprio sprite e visita cada par uma vez', () => {
    const api = load()
    const group = api.createGroup()
    api.spawn(group, { x: 0, y: 0, w: 20, h: 20, color: '#fff' })
    expect(() => api.overlapGroups(group, group, () => {})).not.toThrow()
    let oneSpritePairs = 0
    api.overlapGroups(group, group, () => {
      oneSpritePairs += 1
    })
    expect(oneSpritePairs).toBe(0)

    api.spawn(group, { x: 0, y: 0, w: 20, h: 20, color: '#fff' })
    api.spawn(group, { x: 0, y: 0, w: 20, h: 20, color: '#fff' })
    const pairs = new Set<string>()
    api.overlapGroups(group, group, (a, b) => {
      pairs.add([a.x, group.items.indexOf(a), group.items.indexOf(b)].join(':'))
    })
    expect(pairs.size).toBe(3)
  })

  it('overlapGroups: se o corpo REMOVE o tiro, ele não perfura os inimigos encostados (R1/A3)', () => {
    const api = load()
    const tiros = api.createGroup()
    const inimigos = api.createGroup()
    const tiro = api.spawn(tiros, { x: 10, y: 10, w: 8, h: 8, color: '#fff' })
    // Dois inimigos EMPILHADOS no mesmo lugar, ambos sob o tiro.
    api.spawn(inimigos, { x: 10, y: 10, w: 20, h: 20, color: '#f00' })
    api.spawn(inimigos, { x: 10, y: 10, w: 20, h: 20, color: '#f00' })
    let mortos = 0
    api.overlapGroups(tiros, inimigos, (t, e) => {
      api.removeFromGroup(tiros, t) // "remova o tiro"
      api.removeFromGroup(inimigos, e) // "remova o inimigo"
      mortos += 1
    })
    // O tiro sumiu no 1º acerto → só UM inimigo cai (antes derrubava os dois).
    expect(mortos).toBe(1)
    expect(api.countGroup(inimigos)).toBe(1)
    expect(api.countGroup(tiros)).toBe(0)
    expect(tiro).toBeTruthy()
  })

  it('overlapGroups: se o corpo NÃO remove o sprite, ele PERFURA de propósito (R1/A3)', () => {
    const api = load()
    const raio = api.createGroup()
    const inimigos = api.createGroup()
    api.spawn(raio, { x: 10, y: 10, w: 8, h: 8, color: '#fff' })
    api.spawn(inimigos, { x: 10, y: 10, w: 20, h: 20, color: '#f00' })
    api.spawn(inimigos, { x: 10, y: 10, w: 20, h: 20, color: '#f00' })
    let acertos = 0
    api.overlapGroups(raio, inimigos, (_r, e) => {
      api.removeFromGroup(inimigos, e) // remove só o inimigo; o raio continua
      acertos += 1
    })
    // O raio segue vivo → acerta os dois no mesmo quadro (perfura).
    expect(acertos).toBe(2)
    expect(api.countGroup(inimigos)).toBe(0)
  })

  it('everyFrames dispara a cada N quadros (por chave)', () => {
    const api = load()
    const hits: number[] = []
    for (let frame = 1; frame <= 6; frame++) {
      if (api.everyFrames('k', 3)) hits.push(frame)
    }
    // dispara no 3º e no 6º quadro.
    expect(hits).toEqual([3, 6])
  })

  it('everyFrames normaliza intervalos fracionários e não finitos para ao menos um quadro', () => {
    const api = load()
    expect(api.everyFrames('fracionario', 0.5)).toBe(true)
    expect(api.everyFrames('nan', Number.NaN)).toBe(true)
    expect(api.everyFrames('infinito', Number.POSITIVE_INFINITY)).toBe(true)
  })

  it('everySeconds respeita o relógio (1ª chamada arma; dispara após o período)', () => {
    const api = load()
    clock = 1000
    expect(api.everySeconds('k', 2)).toBe(false) // arma em t=1000
    clock = 2000
    expect(api.everySeconds('k', 2)).toBe(false) // só 1s passou
    clock = 3000
    expect(api.everySeconds('k', 2)).toBe(true) // 2s passaram → dispara
  })

  it('everySeconds conta pelo período e não escorrega um quadro a cada disparo', () => {
    const api = load()
    clock = 0
    api.everySeconds('ritmo', 1.5)
    const disparos: number[] = []
    // quadros de 16,7 ms: o disparo cai sempre no primeiro quadro depois de cada 1,5 s
    for (let quadro = 1; quadro <= 600; quadro++) {
      clock = quadro * (1000 / 60)
      if (api.everySeconds('ritmo', 1.5)) disparos.push(clock)
    }
    expect(disparos.length).toBe(6)
    for (const [i, t] of disparos.entries())
      expect(t - (i + 1) * 1500).toBeLessThan(1000 / 60 + 1e-6)
  })

  it('everySeconds recomeça do agora depois de um travamento longo (sem rajada)', () => {
    const api = load()
    clock = 0
    api.everySeconds('trava', 1)
    clock = 5000
    expect(api.everySeconds('trava', 1)).toBe(true)
    clock = 5016
    expect(api.everySeconds('trava', 1)).toBe(false)
    clock = 6000
    expect(api.everySeconds('trava', 1)).toBe(true)
  })

  it('everySeconds desconta todo o tempo em que o jogo ficou pausado', () => {
    const api = load()
    clock = 1000
    expect(api.everySeconds('pausa', 2)).toBe(false)
    clock = 1500
    api.pauseGame()
    clock = 10_000
    api.resumeGame()
    expect(api.everySeconds('pausa', 2)).toBe(false)
    clock = 11_500
    expect(api.everySeconds('pausa', 2)).toBe(true)
  })
})

describe('gameTwoDRuntime — HUD no canvas + estado/cenas (v0.6.0)', () => {
  interface HudApi {
    drawScore: (
      ctx: unknown,
      label: string,
      value: unknown,
      x: number,
      y: number,
      color: string,
      size: number,
    ) => void
    drawLabel: (
      ctx: unknown,
      text: string,
      x: number,
      y: number,
      color: string,
      size: number,
      align: string,
    ) => void
    drawHearts: (
      ctx: unknown,
      count: number,
      x: number,
      y: number,
      size: number,
      color: string,
    ) => void
    drawBar: (
      ctx: unknown,
      value: number,
      max: number,
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
    ) => void
    setScene: (name: string) => void
    sceneIs: (name: string) => boolean
    getScene: () => string
    showScreen: (ctx: unknown, t: string, s: string, h: string, bg: string) => void
  }

  function load(): HudApi {
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, () => 0)
    return (win as unknown as { SZGame2D: HudApi }).SZGame2D
  }

  function fakeCtx(w = 320, h = 200) {
    const texts: string[] = []
    const fills: Array<[number, number, number, number]> = []
    let fillShapes = 0
    const ctx = {
      canvas: { width: w, height: h },
      save() {},
      restore() {},
      fillStyle: '',
      font: '',
      textAlign: '',
      fillText: (t: string) => texts.push(t),
      fillRect: (x: number, y: number, fw: number, fh: number) => fills.push([x, y, fw, fh]),
      beginPath() {},
      moveTo() {},
      bezierCurveTo() {},
      closePath() {},
      fill() {
        fillShapes += 1
      },
    }
    return { ctx, texts, fills, getShapes: () => fillShapes }
  }

  it('drawScore escreve "rótulo valor" na tela', () => {
    const api = load()
    const { ctx, texts } = fakeCtx()
    api.drawScore(ctx, 'Pontos:', 5, 10, 30, '#fff', 24)
    expect(texts).toEqual(['Pontos: 5'])
  })

  it('drawHearts desenha um coração por vida (cap 20)', () => {
    const api = load()
    const { ctx, getShapes } = fakeCtx()
    api.drawHearts(ctx, 3, 10, 10, 20, '#f00')
    expect(getShapes()).toBe(3)
    // acima do teto não estoura.
    const c2 = fakeCtx()
    api.drawHearts(c2.ctx, 999, 0, 0, 10, '#f00')
    expect(c2.getShapes()).toBe(20)
  })

  it('drawBar desenha fundo + preenchimento proporcional (value/max)', () => {
    const api = load()
    const { ctx, fills } = fakeCtx()
    api.drawBar(ctx, 50, 100, 10, 10, 200, 12, '#0f0')
    // 2 retângulos: fundo (largura cheia) e preenchimento (metade).
    expect(fills).toHaveLength(2)
    expect(fills[0]?.[2]).toBe(200)
    expect(fills[1]?.[2]).toBe(100)
  })

  it('setScene / sceneIs controlam a cena atual', () => {
    const api = load()
    expect(api.sceneIs('inicio')).toBe(true) // cena inicial
    api.setScene('jogando')
    expect(api.sceneIs('jogando')).toBe(true)
    expect(api.sceneIs('inicio')).toBe(false)
    expect(api.getScene()).toBe('jogando')
  })

  it('showScreen cobre a tela e escreve o título (sem lançar)', () => {
    const api = load()
    const { ctx, texts, fills } = fakeCtx(300, 150)
    expect(() => api.showScreen(ctx, 'Fim', 'Tente de novo', 'Enter', '#000')).not.toThrow()
    expect(fills[0]).toEqual([0, 0, 300, 150]) // overlay de tela cheia
    expect(texts).toContain('Fim')
  })
})

describe('gameTwoDRuntime — Kit espaço (v0.7.0): nave, asteroide, explosão, colisão sprite×grupo', () => {
  interface KitApi {
    createShip: (o: Record<string, unknown>) => {
      skin: { kind: string; body: string; wings: string }
    }
    createGroup: () => { items: unknown[] }
    spawnAsteroid: (
      g: { items: unknown[] },
      o: Record<string, unknown>,
    ) => { skin: { kind: string; sides: number } }
    drawSprite: (ctx: unknown, s: unknown) => void
    drawGroup: (ctx: unknown, g: unknown) => void
    explodeSprite: (s: unknown, color: string) => void
    drawParticles: (ctx: unknown) => void
    overlapSpriteGroup: (
      get: () => unknown,
      g: { items: unknown[] },
      fn: (it: unknown) => void,
    ) => void
    removeFromGroup: (g: { items: unknown[] }, sprite: unknown) => void
  }

  function load(): KitApi {
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, () => 0)
    return (win as unknown as { SZGame2D: KitApi }).SZGame2D
  }

  // ctx que registra as chamadas de desenho (sem renderizar de verdade).
  function fakeCtx(w = 320, h = 240) {
    const calls: string[] = []
    const ctx = {
      canvas: { width: w, height: h },
      save() {},
      restore() {},
      translate() {},
      scale() {},
      rotate() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() {},
      bezierCurveTo() {},
      arc() {},
      ellipse() {},
      closePath() {},
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      fill() {
        calls.push('fill')
      },
      stroke() {
        calls.push('stroke')
      },
      fillRect() {
        calls.push('fillRect')
      },
    }
    return { ctx, calls }
  }

  it('createShip cria um sprite com skin de nave (cores guardadas)', () => {
    const api = load()
    const nave = api.createShip({ x: 10, y: 20, w: 54, h: 62, body: '#0ff', wings: '#00f' })
    expect(nave.skin.kind).toBe('ship')
    expect(nave.skin.body).toBe('#0ff')
    expect(nave.skin.wings).toBe('#00f')
    // drawSprite desenha a nave (preenche várias formas) sem lançar.
    const { ctx, calls } = fakeCtx()
    expect(() => api.drawSprite(ctx, nave)).not.toThrow()
    expect(calls.filter((c) => c === 'fill').length).toBeGreaterThan(3)
  })

  it('spawnAsteroid coloca um asteroide no grupo e drawGroup o desenha (polígono + crateras)', () => {
    const api = load()
    const g = api.createGroup()
    const a = api.spawnAsteroid(g, { x: 0, y: 0, size: 40, color: '#999', vx: 0, vy: 3 })
    expect(a.skin.kind).toBe('asteroid')
    expect(a.skin.sides).toBeGreaterThanOrEqual(7)
    expect(g.items).toHaveLength(1)
    const { ctx, calls } = fakeCtx()
    expect(() => api.drawGroup(ctx, g)).not.toThrow()
    // polígono preenchido + contornado.
    expect(calls).toContain('fill')
    expect(calls).toContain('stroke')
  })

  it('explodeSprite solta partículas no centro do sprite', () => {
    const api = load()
    const { ctx, calls } = fakeCtx()
    api.explodeSprite({ x: 50, y: 50, w: 20, h: 20 }, '#ffb13b')
    api.drawParticles(ctx)
    // 18 + 10 partículas emitidas → desenha vários fillRect.
    expect(calls.filter((c) => c === 'fillRect').length).toBeGreaterThan(10)
  })

  it('overlapSpriteGroup chama fn para cada sprite do grupo que encosta na nave', () => {
    const api = load()
    const nave = api.createShip({ x: 0, y: 0, w: 40, h: 40, body: '#0ff', wings: '#00f' })
    const g = api.createGroup()
    api.spawnAsteroid(g, { x: 10, y: 10, size: 20, color: '#999', vx: 0, vy: 0 }) // encosta
    api.spawnAsteroid(g, { x: 200, y: 200, size: 20, color: '#999', vx: 0, vy: 0 }) // longe
    let hits = 0
    api.overlapSpriteGroup(
      () => nave,
      g,
      () => {
        hits += 1
      },
    )
    expect(hits).toBe(1)
  })

  it('overlapSpriteGroup não repete uma colisão quando o corpo remove outro sprite', () => {
    const api = load()
    const nave = api.createShip({ x: 0, y: 0, w: 40, h: 40, body: '#0ff', wings: '#00f' })
    const g = api.createGroup()
    const first = api.spawnAsteroid(g, {
      x: 1,
      y: 1,
      size: 20,
      color: '#999',
      vx: 0,
      vy: 0,
    })
    const second = api.spawnAsteroid(g, {
      x: 2,
      y: 2,
      size: 20,
      color: '#999',
      vx: 0,
      vy: 0,
    })
    const third = api.spawnAsteroid(g, {
      x: 3,
      y: 3,
      size: 20,
      color: '#999',
      vx: 0,
      vy: 0,
    })
    const visited: unknown[] = []

    api.overlapSpriteGroup(
      () => nave,
      g,
      (sprite) => {
        visited.push(sprite)
        if (sprite === third) api.removeFromGroup(g, first)
      },
    )

    expect(visited).toEqual([third, second])
  })

  it('overlapSpriteGroup ignora item removido diretamente do array durante o callback', () => {
    const api = load()
    const nave = api.createShip({ x: 0, y: 0, w: 40, h: 40, body: '#0ff', wings: '#00f' })
    const g = api.createGroup()
    const first = api.spawnAsteroid(g, {
      x: 1,
      y: 1,
      size: 20,
      color: '#999',
      vx: 0,
      vy: 0,
    })
    const second = api.spawnAsteroid(g, {
      x: 2,
      y: 2,
      size: 20,
      color: '#999',
      vx: 0,
      vy: 0,
    })
    const visited: unknown[] = []

    api.overlapSpriteGroup(
      () => nave,
      g,
      (sprite) => {
        visited.push(sprite)
        if (sprite === second) g.items.splice(0, 1)
      },
    )

    expect(visited).toEqual([second])
    expect(first).toBeTruthy()
  })
})

describe('gameTwoDRuntime — nave clássica: girar + impulsionar (v0.10.0)', () => {
  interface ShipSprite {
    x: number
    y: number
    w: number
    h: number
    vx: number
    vy: number
    angle?: number
  }
  interface NaveApi {
    createSprite: (o: Partial<ShipSprite> & { color?: string }) => ShipSprite
    createGroup: () => { items: ShipSprite[] }
    rotateSprite: (s: ShipSprite, deg: number) => void
    pointSprite: (s: ShipSprite, deg: number) => void
    thrust: (s: ShipSprite, force: number) => void
    applyFriction: (s: ShipSprite, factor: number) => void
    steerThrust: (s: ShipSprite, speed: number, turnDeg: number) => void
    spriteAngleDeg: (s: ShipSprite) => number
    shootFrom: (
      s: ShipSprite,
      g: { items: ShipSprite[] },
      o: { speed?: number; color?: string },
    ) => ShipSprite | null
    spawnAsteroidFromEdge: (
      g: { items: ShipSprite[] },
      o: { size?: number; color?: string; speed?: number },
    ) => ShipSprite | null
    setCamera: (x: number, y: number) => void
    keys: { left: boolean; right: boolean; up: boolean; down: boolean }
  }

  function load(): NaveApi {
    const win = { addEventListener() {}, SZGame2D: undefined } as unknown as Record<string, unknown>
    new Function('window', 'requestAnimationFrame', gameTwoDRuntime)(win, () => 0)
    return (win as unknown as { SZGame2D: NaveApi }).SZGame2D
  }

  const RAD = Math.PI / 180

  it('rotateSprite acumula em graus (horário) e pointSprite fixa o ângulo', () => {
    const api = load()
    const s = api.createSprite({ x: 0, y: 0 })
    api.rotateSprite(s, 90)
    expect(s.angle).toBeCloseTo(90 * RAD, 6)
    api.rotateSprite(s, 90)
    expect(s.angle).toBeCloseTo(180 * RAD, 6)
    api.pointSprite(s, 45)
    expect(s.angle).toBeCloseTo(45 * RAD, 6)
    expect(api.spriteAngleDeg(s)).toBeCloseTo(45, 6)
  })

  it('thrust acelera na direção apontada (0=cima, 90=direita)', () => {
    const api = load()
    const s = api.createSprite({ x: 0, y: 0 })
    api.pointSprite(s, 0) // pra cima → frente (0, -1)
    api.thrust(s, 2)
    expect(s.vx).toBeCloseTo(0, 6)
    expect(s.vy).toBeCloseTo(-2, 6)
    const s2 = api.createSprite({ x: 0, y: 0 })
    api.pointSprite(s2, 90) // pra direita → frente (1, 0)
    api.thrust(s2, 2)
    expect(s2.vx).toBeCloseTo(2, 6)
    expect(s2.vy).toBeCloseTo(0, 6)
  })

  it('applyFriction multiplica a velocidade pelo fator e limita o atrito a 0..1', () => {
    const api = load()
    const s = api.createSprite({ x: 0, y: 0 })
    s.vx = 10
    s.vy = -4
    api.applyFriction(s, 0.5)
    expect(s.vx).toBeCloseTo(5, 6)
    expect(s.vy).toBeCloseTo(-2, 6)

    s.vx = 10
    s.vy = -4
    api.applyFriction(s, -1)
    expect(s.vx).toBe(0)
    expect(s.vy).toBe(0)

    s.vx = 10
    s.vy = -4
    api.applyFriction(s, 2)
    expect(s.vx).toBe(10)
    expect(s.vy).toBe(-4)
  })

  it('steerThrust: ↑ acelera na frente e integra a posição; ← → giram', () => {
    const api = load()
    const s = api.createSprite({ x: 100, y: 100 })
    api.pointSprite(s, 0) // pra cima
    api.keys.up = true
    api.steerThrust(s, 3, 4)
    // velocidade = frente*speed = (0, -3); posição move junto
    expect(s.vy).toBeCloseTo(-3, 6)
    expect(s.y).toBeCloseTo(97, 6)
    api.keys.up = false
    api.keys.right = true
    const before = s.angle ?? 0
    api.steerThrust(s, 3, 4)
    expect((s.angle ?? 0) - before).toBeCloseTo(4 * RAD, 6) // virou à direita
  })

  it('shootFrom cria o tiro na frente do sprite, com velocidade pra frente', () => {
    const api = load()
    const nave = api.createSprite({ x: 100, y: 100, w: 40, h: 40 })
    api.pointSprite(nave, 90) // pra direita → frente (1, 0)
    const g = api.createGroup()
    const tiro = api.shootFrom(nave, g, { speed: 5, color: '#9cff57' })
    expect(g.items.length).toBe(1)
    // velocidade do tiro aponta pra direita (vx>0, vy≈0)
    expect(tiro?.vx ?? 0).toBeGreaterThan(0)
    expect(Math.abs(tiro?.vy ?? 0)).toBeLessThan(0.001)
  })

  it('spawnAsteroidFromEdge nasce numa borda e vai rumo ao centro', () => {
    const random = spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.25)
    for (const canvas of Array.from(document.querySelectorAll('canvas'))) canvas.remove()
    const stage = document.createElement('canvas')
    stage.width = 360
    stage.height = 360
    document.body.appendChild(stage)
    try {
      const api = load()
      const g = api.createGroup()
      const a = api.spawnAsteroidFromEdge(g, { size: 30, color: '#8d8f9b', speed: 2 })
      expect(g.items.length).toBe(1)
      if (!a) throw new Error('asteroide não foi criado')
      const centerX = a.x + a.w / 2
      const centerY = a.y + a.h / 2
      const targetX = 360 / 2
      const targetY = 360 / 2
      const crossProduct = (targetX - centerX) * a.vy - (targetY - centerY) * a.vx
      expect(Math.hypot(a.vx, a.vy)).toBeCloseTo(2, 6)
      expect(crossProduct).toBeCloseTo(0, 6)
      expect((targetX - centerX) * a.vx + (targetY - centerY) * a.vy).toBeGreaterThan(0)
    } finally {
      random.mockRestore()
      stage.remove()
    }
  })

  it('spawnAsteroidFromEdge usa as bordas e o centro visíveis quando há câmera', () => {
    const random = spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.25)
    try {
      const api = load()
      api.setCamera(1000, 500)
      const g = api.createGroup()
      const asteroid = api.spawnAsteroidFromEdge(g, { size: 30, speed: 2 })
      if (!asteroid) throw new Error('asteroide não foi criado')
      expect(asteroid.x).toBeLessThan(1000)
      expect(asteroid.x + asteroid.w).toBeGreaterThanOrEqual(1000 - asteroid.w)
      expect(asteroid.y).toBeGreaterThanOrEqual(500)
      expect(asteroid.vx).toBeGreaterThan(0)
    } finally {
      random.mockRestore()
    }
  })
})

describe('gameTwoDRuntime — Kit gorilas (v0.11.0)', () => {
  interface City {
    buildings: { x: number; w: number; h: number; color: string }[]
    holes: { x: number; y: number; r: number }[]
    wind: number
    W: number
    H: number
  }
  interface Gorilla {
    x: number
    y: number
    w: number
    h: number
    skin: { kind: string; color: string; side: string }
  }
  interface GorillaSZ {
    createCity(): City
    placeThrower(city: City, o: { side: string; color: string }): Gorilla
    newWind(city: City): void
    throwBanana(thrower: Gorilla, city: City): void
    updateBanana(city: City): void
    bananaHitCity(city: City): boolean
    bananaHitThrower(city: City, thrower: Gorilla): boolean
    computerTurn(thrower: Gorilla, city: City, enemy: Gorilla): void
  }

  function gz(): GorillaSZ {
    return loadRuntime().SZGame2D as unknown as GorillaSZ
  }

  it('expõe as funções do kit gorilas', () => {
    const sz = loadRuntime().SZGame2D as unknown as Record<string, unknown>
    for (const fn of [
      'createCity',
      'drawCity',
      'placeThrower',
      'newWind',
      'drawWind',
      'aimDrag',
      'aimReleased',
      'throwBanana',
      'updateBanana',
      'drawBanana',
      'bananaHitThrower',
      'bananaHitCity',
      'playFx',
      'computerTurn',
      'drawAimReadout',
    ]) {
      expect(typeof sz[fn]).toBe('function')
    }
  })

  it('o robô (computerTurn) mira e joga sozinho — a banana resolve', () => {
    const sz = gz()
    const city = sz.createCity()
    const robot = sz.placeThrower(city, { side: 'right', color: '#6b4a2b' })
    const enemy = sz.placeThrower(city, { side: 'left', color: '#6b4a2b' })
    // Roda a vez do robô a cada quadro: ele pensa ~48 quadros e joga; a banana
    // voa e em algum momento bate num prédio ou no inimigo (one of the checks).
    let resolved = false
    for (let i = 0; i < 900 && !resolved; i++) {
      sz.computerTurn(robot, city, enemy)
      sz.updateBanana(city)
      if (sz.bananaHitThrower(city, enemy) || sz.bananaHitCity(city)) resolved = true
    }
    expect(resolved).toBe(true)
  })

  it('createCity gera uma fileira de prédios (com largura/altura)', () => {
    const city = gz().createCity()
    expect(Array.isArray(city.buildings)).toBe(true)
    expect(city.buildings.length).toBeGreaterThan(0)
    expect(Array.isArray(city.holes)).toBe(true)
    expect(city.holes.length).toBe(0)
    expect(city.W).toBeGreaterThan(0)
    expect(city.H).toBeGreaterThan(0)
  })

  it('newWind sorteia um vento dentro do limite', () => {
    const sz = gz()
    const city = sz.createCity()
    sz.newWind(city)
    expect(typeof city.wind).toBe('number')
    expect(Math.abs(city.wind)).toBeLessThanOrEqual(0.06 + 1e-9)
  })

  it('placeThrower devolve um gorila no lado pedido', () => {
    const sz = gz()
    const city = sz.createCity()
    const g = sz.placeThrower(city, { side: 'right', color: '#6b4a2b' })
    expect(g.skin.kind).toBe('gorilla')
    expect(g.skin.side).toBe('right')
  })

  it('bananaHitCity abre uma cratera quando a banana cai no prédio', () => {
    const sz = gz()
    const city = sz.createCity()
    const g = sz.placeThrower(city, { side: 'left', color: '#6b4a2b' })
    // sem mira, a banana sai parada da mão e a gravidade a derruba no prédio.
    sz.throwBanana(g, city)
    let hit = false
    for (let i = 0; i < 400 && !hit; i++) {
      sz.updateBanana(city)
      hit = sz.bananaHitCity(city)
    }
    expect(hit).toBe(true)
    expect(city.holes.length).toBeGreaterThan(0)
  })

  it('bananaHitThrower acerta o gorila e some com a banana (uma vez)', () => {
    const sz = gz()
    const city = sz.createCity()
    const g = sz.placeThrower(city, { side: 'left', color: '#6b4a2b' })
    // a banana nasce na mão do gorila → encosta nele.
    sz.throwBanana(g, city)
    expect(sz.bananaHitThrower(city, g)).toBe(true)
    // já zerou: não acerta de novo.
    expect(sz.bananaHitThrower(city, g)).toBe(false)
  })
})

// ---- Nitidez de pixel art (imageSmoothingEnabled heurístico) ----
// Pixel art AMPLIADA desenha com nearest (smoothing OFF durante o drawImage) e
// imagem REDUZIDA continua suave; o smoothing é sempre RESTAURADO depois (o
// ajuste é por desenho — setupStage/_resizeBacking resetam o estado do ctx).
interface CrispApi {
  createSprite: (opts: Record<string, unknown>) => Record<string, unknown>
  drawSprite: (ctx: unknown, sprite: unknown) => void
  drawFrame: (
    ctx: unknown,
    sheet: unknown,
    index: number,
    x: number,
    y: number,
    w?: number,
    h?: number,
  ) => void
}

function makeRecordingCtx(initialSmoothing = true) {
  let smoothing = initialSmoothing
  const calls: Array<{ smoothing: boolean }> = []
  const ctx = {
    get imageSmoothingEnabled() {
      return smoothing
    },
    set imageSmoothingEnabled(v: boolean) {
      smoothing = v
    },
    drawImage() {
      calls.push({ smoothing })
    },
    fillRect() {},
    clearRect() {},
    fillStyle: '',
    globalAlpha: 1,
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
  }
  return { ctx, calls, current: () => smoothing }
}

describe('gameTwoDRuntime — nitidez de pixel art', () => {
  let api: CrispApi
  beforeEach(() => {
    api = loadRuntime().SZGame2D as unknown as CrispApi
  })

  it('imagem fixa AMPLIADA desenha com smoothing OFF e restaura depois', () => {
    const { ctx, calls, current } = makeRecordingCtx()
    const sprite = api.createSprite({ x: 0, y: 0, w: 64, h: 64 })
    sprite.image = { loaded: true, img: { naturalWidth: 16 } }
    api.drawSprite(ctx, sprite)
    expect(calls.length).toBe(1)
    expect(calls[0]?.smoothing).toBe(false)
    expect(current()).toBe(true)
  })

  it('SVG ampliado continua suave e restaura o estado anterior', () => {
    const { ctx, calls, current } = makeRecordingCtx(false)
    const sprite = api.createSprite({ x: 0, y: 0, w: 256, h: 256 })
    sprite.image = {
      loaded: true,
      url: 'data:image/svg+xml;base64,PHN2Zy8+',
      img: { naturalWidth: 64 },
    }
    api.drawSprite(ctx, sprite)
    expect(calls).toEqual([{ smoothing: true }])
    expect(current()).toBe(false)
  })

  it('imagem grande REDUZIDA continua suave (vetor/foto não serrilham)', () => {
    const { ctx, calls, current } = makeRecordingCtx()
    const sprite = api.createSprite({ x: 0, y: 0, w: 40, h: 40 })
    sprite.image = { loaded: true, img: { naturalWidth: 128 } }
    api.drawSprite(ctx, sprite)
    expect(calls.length).toBe(1)
    expect(calls[0]?.smoothing).toBe(true)
    expect(current()).toBe(true)
  })

  it('drawFrame amplia quadro de spritesheet com smoothing OFF', () => {
    const { ctx, calls, current } = makeRecordingCtx()
    const sheet = {
      image: { loaded: true, img: { naturalWidth: 32 } },
      frameW: 16,
      frameH: 16,
    }
    api.drawFrame(ctx, sheet, 0, 0, 0, 64, 64)
    expect(calls.length).toBe(1)
    expect(calls[0]?.smoothing).toBe(false)
    expect(current()).toBe(true)
  })

  it('drawFrame de spritesheet SVG ampliada continua suave', () => {
    const { ctx, calls } = makeRecordingCtx()
    const sheet = {
      image: {
        loaded: true,
        url: 'data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E',
        img: { naturalWidth: 64 },
      },
      frameW: 64,
      frameH: 64,
    }
    api.drawFrame(ctx, sheet, 0, 0, 0, 256, 256)
    expect(calls).toEqual([{ smoothing: true }])
  })

  it('drawFrame que REDUZ o quadro segue suave', () => {
    const { ctx, calls } = makeRecordingCtx()
    const sheet = {
      image: { loaded: true, img: { naturalWidth: 32 } },
      frameW: 16,
      frameH: 16,
    }
    api.drawFrame(ctx, sheet, 0, 0, 0, 8, 8)
    expect(calls.length).toBe(1)
    expect(calls[0]?.smoothing).toBe(true)
  })

  it('restaura smoothing OFF que o chamador já tinha escolhido', () => {
    const { ctx, calls, current } = makeRecordingCtx(false)
    const sheet = {
      image: { loaded: true, img: { naturalWidth: 32 } },
      frameW: 16,
      frameH: 16,
    }
    api.drawFrame(ctx, sheet, 0, 0, 0, 8, 8)

    expect(calls[0]?.smoothing).toBe(true)
    expect(current()).toBe(false)
  })

  it('drawImage que LANÇA cai no placeholder (retângulo da cor)', () => {
    let filled = 0
    let smoothing = true
    const ctx = {
      get imageSmoothingEnabled() {
        return smoothing
      },
      set imageSmoothingEnabled(v: boolean) {
        smoothing = v
      },
      drawImage() {
        throw new Error('broken image')
      },
      fillRect() {
        filled++
      },
      clearRect() {},
      fillStyle: '',
      globalAlpha: 1,
    }
    const sprite = api.createSprite({ x: 0, y: 0, w: 64, h: 64 })
    sprite.image = { loaded: true, img: { naturalWidth: 16 } }
    api.drawSprite(ctx, sprite)
    expect(filled).toBe(1)
    expect(smoothing).toBe(true)
  })
})
