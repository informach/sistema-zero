import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import {
  GAME_KIT_MULTIPLAYER_HOOKS,
  gameKitMultiplayerRuntime,
  gameKitMultiplayerRuntimeSource,
} from '../multiplayerRuntime'
import { composeGameKitEngineSource, gameKitRuntime, gameKitRuntimeSource } from '../runtime'
import { gameKitMultiplayerHostRuntime } from '../runtime/multiplayerHost'
import type { GameKitEntity, GameKitNativePresentation } from '../runtimeContract'
import { type CanvasSpy, installCanvasSpy, loadRuntime, startPlaying } from './kitHarness'

/** O motor real, nas duas variantes. Nenhum motor simulado. */
let spy: CanvasSpy & { restore: () => void }
beforeAll(() => {
  spy = installCanvasSpy()
})
afterAll(() => spy.restore())

function multiplayer() {
  let native: GameKitNativePresentation | null = null
  let registrations = 0
  const h = loadRuntime(
    {
      __SZ_MULTIPLAYER_ENGINE_BOOTSTRAP: Object.freeze({
        registerGameKit(value: GameKitNativePresentation) {
          native = value
          registrations++
        },
      }),
    },
    gameKitMultiplayerRuntime,
  )
  // Os casos negativos falham se a porta não existir, em vez de contar a ausência como recusa.
  if (!native) throw new Error('a variante Multiplayer não entregou a porta nativa')
  return { h, native: native as GameKitNativePresentation, registrations: () => registrations }
}

const pose = { x: 40, y: 60, w: 24, h: 30, angle: 15 }

describe('motor individual do Jogo 2D Avançado', () => {
  test('conserva os mesmos bytes: todo gancho some sem a porta', () => {
    expect(composeGameKitEngineSource('')).toBe(gameKitRuntimeSource)
    for (const marker of ['registerGameKit', '_multiplayer', '__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP'])
      expect(gameKitRuntimeSource.includes(marker)).toBe(false)
    // A variante é exatamente o individual mais os ganchos e a porta, cada um uma vez.
    let reduced = gameKitMultiplayerRuntimeSource
    for (const fragment of [
      ...Object.values(GAME_KIT_MULTIPLAYER_HOOKS),
      gameKitMultiplayerHostRuntime,
    ]) {
      expect(reduced.split(fragment).length - 1).toBe(1)
      reduced = reduced.replace(fragment, '')
    }
    expect(reduced).toBe(gameKitRuntimeSource)
  })

  test('a porta exige os seus ganchos', () => {
    expect(() => composeGameKitEngineSource(gameKitMultiplayerHostRuntime)).toThrow()
  })

  test('com o registrador presente, o motor individual não entrega nada', () => {
    let calls = 0
    loadRuntime({
      __SZ_MULTIPLAYER_ENGINE_BOOTSTRAP: Object.freeze({
        registerGameKit() {
          calls++
        },
      }),
    })
    expect(calls).toBe(0)
  })
})

describe('porta nativa privada do Jogo 2D Avançado', () => {
  test('sem o registrador oficial, a variante não expõe nada', () => {
    const h = loadRuntime({}, gameKitMultiplayerRuntime)
    expect(typeof h.window.SZGameKit).toBe('object')
    expect(Object.keys(h.window).includes('mp')).toBe(false)
  })

  test('registra uma vez e não acrescenta métodos ao SZGameKit', () => {
    const { h, registrations, native } = multiplayer()
    expect(registrations()).toBe(1)
    expect(Object.isFrozen(native)).toBe(true)
    const individual = loadRuntime().api
    expect(Object.keys(h.api).sort()).toEqual(Object.keys(individual).sort())
  })

  test('recusa objeto parecido e personagem congelado; o recomeço sem fábrica não perde o personagem', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h)
    const lookalike = { x: 1, y: 1, w: 10, h: 10, vx: 0, vy: 0, _angle: 0 }
    expect(() => native.bind(lookalike as GameKitEntity)).toThrow(/criado pelo motor/)
    const frozen = Object.freeze(h.api.createCharacter({ w: 10, h: 10 }))
    expect(() => native.bind(frozen)).toThrow(/permitir a ligação/)
    // Criado antes do runProject e mantido pelo recomeço sem fábrica: continua religável.
    const early = h.api.createCharacter({ w: 10, h: 10 })
    h.api.runProject(() => {})
    const kept = native.bind(early)
    h.api.restartGame()
    expect(() => kept.apply(pose)).toThrow()
    native.bind(early).release()
    const fresh = h.api.createCharacter({ w: 10, h: 10 })
    const binding = native.bind(fresh)
    expect(() => native.bind(fresh)).toThrow(/já está ligado/)
    binding.release()
  })

  test('a pose confirmada vence a física e as escritas locais, com um aviso só', async () => {
    const warnings: unknown[] = []
    const originalWarn = console.warn
    // A porta captura o console ao ser instalada, antes do código da criança.
    console.warn = (message: unknown) => {
      warnings.push(message)
    }
    try {
      const { h, native } = multiplayer()
      await startPlaying(h)
      const hero = h.api.createCharacter({ w: 16, h: 16 })
      const binding = native.bind(hero)
      binding.apply(pose)
      expect([hero.x, hero.y, hero.w, hero.h, hero._angle]).toEqual([40, 60, 24, 30, 15])
      h.api.placeCharacter(hero, 300, 300)
      hero.x = 999
      hero.vx = 50
      expect([hero.x, hero.y, hero.vx]).toEqual([40, 60, 0])
      expect(
        warnings.filter((w) => String(w).includes('Este personagem é compartilhado')).length,
      ).toBe(1)
      binding.release()
      hero.x = 7
      expect(hero.x).toBe(7)
      expect(() => binding.apply(pose)).toThrow()
    } finally {
      console.warn = originalWarn
    }
  })

  test('a pose inválida é recusada sem mexer no personagem', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h)
    const hero = h.api.createCharacter({ w: 16, h: 16 })
    const binding = native.bind(hero)
    binding.apply(pose)
    expect(() => binding.apply({ ...pose, w: 0 })).toThrow()
    expect(() => binding.apply({ ...pose, x: Number.NaN })).toThrow()
    expect(hero.w).toBe(24)
  })

  test('a câmera da participação acompanha o vínculo e devolve a intenção do projeto', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h, 400, 300)
    const hero = h.api.createCharacter({ w: 20, h: 20 })
    const binding = native.bind(hero)
    binding.apply({ x: 500, y: 400, w: 20, h: 20, angle: 0 })
    const api = h.api as unknown as { cameraX(): number; cameraY(): number }
    const stop = native.follow(binding)
    // O centro do herói menos meia tela, mesmo com a câmera do projeto desligada.
    expect([api.cameraX(), api.cameraY()]).toEqual([310, 260])
    h.nextFrame(16)
    expect([api.cameraX(), api.cameraY()]).toEqual([310, 260])
    stop()
    expect([api.cameraX(), api.cameraY()]).toEqual([0, 0])
    expect(() => native.follow({ apply() {}, release() {}, retire() {} })).toThrow()
  })

  test('acompanhar sem mundo definido mantém as bordas no palco; com mundo, respeita os limites', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h, 400, 300)
    const api = h.api as unknown as {
      cameraX(): number
      cameraFollow(target: GameKitEntity, worldW: number, worldH: number): void
      keepOnScreen(target: GameKitEntity): void
    }
    const hero = h.api.createCharacter({ w: 20, h: 20 })
    const binding = native.bind(hero)
    binding.apply({ x: 500, y: 400, w: 20, h: 20, angle: 0 })
    native.follow(binding)
    // Um inimigo comum continua preso ao palco, nunca a um mundo de tamanho zero.
    const enemy = h.api.createCharacter({ w: 30, h: 30 })
    h.api.placeCharacter(enemy, 120, 90)
    api.keepOnScreen(enemy)
    expect([enemy.x, enemy.y]).toEqual([120, 90])
    // Com o mundo do projeto (2000 × 600), a câmera não mostra o vazio fora dele.
    api.cameraFollow(enemy, 2000, 600)
    binding.apply({ x: 10, y: 10, w: 20, h: 20, angle: 0 })
    expect(api.cameraX()).toBe(0)
    binding.apply({ x: 1990, y: 10, w: 20, h: 20, angle: 0 })
    expect(api.cameraX()).toBe(1600)
  })

  test('as fases do quadro rodam na ordem e um erro encerra só a apresentação', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h)
    const order: string[] = []
    h.api.onDraw(() => order.push('mundo-da-crianca'))
    const stop = native.present(
      () => order.push('prepare'),
      () => order.push('paint'),
      () => order.push('hud'),
      () => order.push('erro'),
    )
    h.nextFrame(16)
    expect(order).toEqual(['prepare', 'mundo-da-crianca', 'paint', 'hud'])
    stop()
    order.length = 0
    h.nextFrame(32)
    expect(order).toEqual(['mundo-da-crianca'])
    native.present(
      () => {
        throw new Error('quebrou')
      },
      () => order.push('paint'),
      () => order.push('hud'),
      (error) => order.push(`erro:${(error as Error).message}`),
    )
    order.length = 0
    h.nextFrame(48)
    h.nextFrame(64)
    expect(order).toEqual(['erro:quebrou', 'mundo-da-crianca', 'mundo-da-crianca'])
  })

  test('retirar esconde o personagem; recomeçar encerra os vínculos da execução', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h)
    const hero = h.api.createCharacter({ w: 16, h: 16, color: '#123456' })
    h.api.onDraw(() => h.api.drawCharacter(hero))
    const binding = native.bind(hero)
    binding.apply({ ...pose, angle: 0 })
    spy.clear()
    h.nextFrame(16)
    const drawnBefore = spy.rects.length
    binding.retire()
    spy.clear()
    h.nextFrame(32)
    expect(spy.rects.length).toBeLessThan(drawnBefore)

    let closed = 0
    const next = h.api.createCharacter({ w: 16, h: 16 })
    h.api.onDraw(() => h.api.drawCharacter(next))
    const second = native.bind(next, () => closed++)
    h.api.restartGame()
    expect(closed).toBe(1)
    expect(() => second.apply(pose)).toThrow()
    // Recomeçar solta (não retira): o personagem volta a ser local, visível e religável.
    next.x = 11
    expect(next.x).toBe(11)
    native.bind(next).release()
  })

  test('descartar libera todos os vínculos e recusa novos', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h)
    const hero = h.api.createCharacter({ w: 16, h: 16 })
    let closed = 0
    native.bind(hero, () => closed++)
    native.dispose()
    expect(closed).toBe(1)
    hero.x = 3
    expect(hero.x).toBe(3)
    expect(() => native.bind(h.api.createCharacter({ w: 16, h: 16 }))).toThrow()
    expect(native.stageSize()).toBeNull()
  })

  test('o palco lógico vem da configuração do projeto', async () => {
    const { h, native } = multiplayer()
    await startPlaying(h, 480, 270)
    expect(native.stageSize()).toEqual({ width: 480, height: 270 })
  })
})

test('a variante Multiplayer não entra no motor que o jogo individual carrega', () => {
  expect(gameKitRuntime.includes('registerGameKit')).toBe(false)
  expect(gameKitMultiplayerRuntime.includes('registerGameKit')).toBe(true)
})

describe('a aventura na partida (MP-35, lote C)', () => {
  const tiles = (block: number) => [
    '................',
    '................',
    '................',
    `${'.'.repeat(block)}#${'.'.repeat(15 - block)}`,
    '................',
    '################',
  ]
  const stage = (id: string, block: number, nextStage = '') => ({
    schemaVersion: 1 as const,
    id,
    world: 1,
    order: 1,
    theme: 'campo',
    width: 16,
    height: 6,
    tiles: tiles(block),
    entities: [{ kind: 'hero' as const, id: 'inicio', x: 2, y: 4 }],
    triggers: [],
    timeLimit: 0,
    ...(nextStage ? { nextStage } : {}),
  })
  async function adventure() {
    const run = multiplayer()
    await startPlaying(run.h, 256, 96)
    run.h.api.defineCampaign({
      id: 'festa',
      version: 1,
      firstStage: 'campo-1',
      players: 1,
      seed: 1,
      requiredGems: 0,
    })
    run.h.api.defineCampaignStage(stage('campo-1', 3, 'campo-2'))
    run.h.api.defineCampaignStage(stage('campo-2', 11))
    run.h.api.startCampaign('campo-1')
    run.h.api.setState('jogando')
    return run
  }
  let clock = 0
  const frames = (h: ReturnType<typeof multiplayer>['h'], count: number) => {
    for (let index = 0; index < count; index++) {
      clock += 1000 / 60
      h.nextFrame(clock)
    }
  }
  const drewTileAt = (x: number, y: number) =>
    spy.rects.some((rect) => rect[0] === x && rect[1] === y && rect[2] === 16 && rect[3] === 16)

  test('as fases na ordem do projeto; mostrar a fase da partida para a aventura local', async () => {
    const { h, native } = await adventure()
    expect(native.campaign.stages()).toEqual([
      { id: 'campo-1', width: 16, height: 6, tiles: tiles(3) },
      { id: 'campo-2', width: 16, height: 6, tiles: tiles(11) },
    ])
    // Antes da partida mostrar uma fase, a aventura individual anda como sempre.
    const before = h.api.campaignHero()!.x
    h.fire('keydown', { key: 'ArrowRight', repeat: false, preventDefault() {} })
    frames(h, 10)
    expect(h.api.campaignHero()!.x).toBeGreaterThan(before)
    // A partida mostra a fase 2: o herói local para, o cenário é o da fase 2 (o bloco solto na
    // coluna 11) e não o da fase 1 (coluna 3).
    expect(native.campaign.show(1)).toBe(true)
    const frozen = h.api.campaignHero()!.x
    spy.clear()
    frames(h, 10)
    expect(h.api.campaignHero()!.x).toBe(frozen)
    expect(drewTileAt(11 * 16, 3 * 16)).toBe(true)
    expect(drewTileAt(3 * 16, 3 * 16)).toBe(false)
    // "Jogar de novo" do projeto carrega a fase local outra vez; a partida continua mandando.
    h.api.restartGame()
    h.api.setState('jogando')
    spy.clear()
    frames(h, 10)
    expect(drewTileAt(11 * 16, 3 * 16)).toBe(true)
    expect(drewTileAt(3 * 16, 3 * 16)).toBe(false)
    expect(native.campaign.show(7)).toBe(false)
    expect(native.campaign.show(-1)).toBe(false)
    // Sem a fase da partida, o cenário dela some (a aventura local não volta sozinha).
    native.campaign.hide()
    spy.clear()
    frames(h, 2)
    expect(drewTileAt(11 * 16, 3 * 16)).toBe(false)
    native.dispose()
    expect(native.campaign.stages()).toEqual([])
    expect(native.campaign.show(0)).toBe(false)
  })

  test('o bloco que a partida tirou some do cenário da fase mostrada (MP-35, peças)', async () => {
    const { h, native } = await adventure()
    // Um bloco de prêmio na coluna 5, linha 2 da fase 1 (a cópia da tela, não a fase do projeto).
    h.api.defineCampaignStage({
      ...stage('campo-1', 3, 'campo-2'),
      tiles: [
        '................',
        '................',
        '.....?..........',
        `...#............`,
        '................',
        '################',
      ],
    })
    expect(native.campaign.setTile(5, 2, '.')).toBe(false) // nenhuma fase mostrada
    expect(native.campaign.show(0)).toBe(true)
    const drewPrize = () => {
      spy.clear()
      frames(h, 2)
      return drewTileAt(5 * 16, 2 * 16)
    }
    expect(drewPrize()).toBe(true)
    expect(native.campaign.setTile(5, 2, '.')).toBe(true)
    expect(drewPrize()).toBe(false)
    expect(native.campaign.setTile(5, 2, '?')).toBe(true)
    expect(drewPrize()).toBe(true)
    // Só vazio, prêmio e tijolo, e só sobre essas peças, dentro da fase.
    expect(native.campaign.setTile(3, 3, '.')).toBe(false)
    expect(native.campaign.setTile(5, 2, '#')).toBe(false)
    expect(native.campaign.setTile(16, 2, '.')).toBe(false)
    expect(native.campaign.setTile(5.5, 2, '.')).toBe(false)
    // A fase do projeto não muda: mostrar de novo volta com o bloco.
    expect(native.campaign.setTile(5, 2, '.')).toBe(true)
    expect(native.campaign.show(0)).toBe(true)
    expect(drewPrize()).toBe(true)
    native.dispose()
  })

  test('o gatilho que a partida disparou avisa o projeto como a campanha (MP-35, peças)', async () => {
    const { h, native } = await adventure()
    h.api.defineCampaignStage({
      ...stage('campo-1', 3, 'campo-2'),
      triggers: [{ kind: 'porta', x: 1, y: 1, w: 1, h: 1 }],
    })
    h.api.defineCampaignStage({
      ...stage('campo-2', 11),
      triggers: [
        { kind: 'aviso', x: 2, y: 2, w: 2, h: 1, value: 7 },
        { kind: 'fim', x: 3, y: 3, w: 1, h: 1, target: 'campo-1' },
      ],
    })
    const heard: unknown[] = []
    h.api.onCampaignEvent('aviso', (payload: unknown) => heard.push(['aviso', payload]))
    h.api.onCampaignEvent('fim', (payload: unknown) => heard.push(['fim', payload]))
    // Os números contam todos os gatilhos das fases, na ordem do projeto: o 2 é o "aviso".
    expect(native.campaign.emit(2)).toBe(true)
    expect(native.campaign.emit(3)).toBe(true)
    expect(native.campaign.emit(4)).toBe(false)
    expect(native.campaign.emit(0)).toBe(false)
    expect(native.campaign.emit(1.5)).toBe(false)
    expect(heard).toEqual([
      ['aviso', { kind: 'aviso', x: 2, y: 2, w: 2, h: 1, target: '', value: 7 }],
      ['fim', { kind: 'fim', x: 3, y: 3, w: 1, h: 1, target: 'campo-1', value: undefined }],
    ])
    native.dispose()
    expect(native.campaign.emit(2)).toBe(false)
  })

  test('os outros avisos que a partida decidiu avisam o projeto como a campanha (MP-35)', async () => {
    const { h, native } = await adventure()
    // A fase 1 com coleta, ponto de retorno e guardião; o bloco de prêmio e o tijolo (com poder
    // na aventura, o tijolo também conta) na fase 2.
    h.api.defineCampaignStage({
      ...stage('campo-1', 3, 'campo-2'),
      entities: [
        { kind: 'hero', id: 'inicio', x: 2, y: 4 },
        { kind: 'coin', id: 'moeda-1', x: 5, y: 4 },
        { kind: 'checkpoint', id: 'bandeira', x: 8, y: 4 },
        { kind: 'boss', id: 'chefe', x: 12, y: 2 },
      ],
    })
    h.api.defineCampaignStage({
      ...stage('campo-2', 11),
      tiles: [
        '................',
        '..?.....B.......',
        '................',
        '...........#....',
        '.....?..........',
        '################',
      ],
      entities: [
        { kind: 'hero', id: 'inicio', x: 2, y: 4 },
        { kind: 'powerup', id: 'estrela', x: 4, y: 4, variant: 'invencivel' },
        { kind: 'gem', id: 'gema', x: 6, y: 4 },
      ],
    })
    const heard: unknown[] = []
    for (const name of [
      'coleta',
      'bloco',
      'checkpoint',
      'fase',
      'fim',
      'guardiao',
      'saida-bloqueada',
    ])
      h.api.onCampaignEvent(name, (payload: unknown) =>
        heard.push([h.api.campaignEventValue('event'), payload]),
      )
    heard.length = 0
    // `tipo + 8 × detalhe`; o detalhe de um personagem é `fase × 128 + posição na fase`.
    const notice = (kind: number, detail: number) => kind + 8 * detail
    expect(native.campaign.notify(notice(1, 1))).toBe(true) // a moeda da fase 1
    expect(native.campaign.notify(notice(1, 128 + 1))).toBe(true) // a estrela da fase 2
    expect(native.campaign.notify(notice(1, 128 + 2))).toBe(true) // a gema da fase 2
    expect(native.campaign.notify(notice(3, 2))).toBe(true) // o ponto de retorno
    expect(native.campaign.notify(notice(6, 3))).toBe(true) // o guardião
    // Os blocos, fase a fase, linha a linha: (2, 1), o tijolo (8, 1) e (5, 4), todos na fase 2.
    expect(native.campaign.notify(notice(2, 0))).toBe(true)
    expect(native.campaign.notify(notice(2, 1))).toBe(true)
    expect(native.campaign.notify(notice(2, 2))).toBe(true)
    expect(native.campaign.notify(notice(2, 3))).toBe(false)
    // A fase: `fase × 4 + motivo` (start, next, go, warp).
    expect(native.campaign.notify(notice(4, 1 * 4 + 1))).toBe(true)
    expect(native.campaign.notify(notice(4, 0 * 4 + 3))).toBe(true)
    expect(native.campaign.notify(notice(5, 1))).toBe(true)
    expect(native.campaign.notify(notice(5, 0))).toBe(true)
    expect(native.campaign.notify(notice(7, 0))).toBe(true)
    // O que a aventura não conhece.
    for (const number of [
      0,
      notice(1, 9),
      notice(1, 2 * 128),
      notice(4, 2 * 4),
      notice(5, 2),
      -8,
      1.5,
    ])
      expect(native.campaign.notify(number)).toBe(false)
    expect(heard).toEqual([
      ['coleta', { kind: 'coin', id: 'moeda-1' }],
      ['coleta', { kind: 'powerup', id: 'estrela' }],
      ['coleta', { kind: 'gem', id: 'gema' }],
      ['checkpoint', { id: 'bandeira' }],
      ['guardiao', { id: 'chefe' }],
      ['bloco', { kind: 'surpresa', column: 2, row: 1 }],
      ['bloco', { kind: 'quebrado', column: 8, row: 1 }],
      ['bloco', { kind: 'surpresa', column: 5, row: 4 }],
      ['fase', { stageId: 'campo-2', reason: 'next' }],
      ['fase', { stageId: 'campo-1', reason: 'warp' }],
      ['fim', { complete: true, journey: 2 }],
      ['fim', { complete: false, journey: 1 }],
      ['saida-bloqueada', { boss: true }],
    ])
    native.dispose()
    expect(native.campaign.notify(notice(7, 0))).toBe(false)
  })
})
