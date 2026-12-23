/**
 * MP-42 e MP-43 com o kernel qualificado: as regras compiladas pelo compilador real (CPython
 * 3.14.2) com os descritores `python-raylib-2d` e `python-raylib-3d`, e quatro telas com a camada
 * da partida real (a mesma que fica por cima do WebGL do Raylib; no Bun ela é hospedada pelo
 * renderizador do Pygame Zero, sem WebGL), a ponte de canvas comum e os adaptadores finos, numa
 * sala local que entrega o pacote completo de cada tick. A partida vem só do estado do kernel.
 */
import { afterAll, describe, expect, test } from 'bun:test'
import { canonicalRulesBytes, type PlayerSlot } from '@sistemazero/core/multiplayer'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { GAME_3D_LAYOUT, type Game3dRulesVariant } from './__fixtures__/game3d/rules'
import { installPgzeroCanvas } from './__fixtures__/pgzero/canvas'
import { openPgzeroRoom, type PgzeroRoom, publicHash } from './__fixtures__/pgzero/room'
import { PGZERO_LAYOUT, type PgzeroRulesVariant } from './__fixtures__/pgzero/rules'
import { RAYLIB3D_APPEARANCE, RAYLIB3D_DEFINITIONS } from './__fixtures__/raylib/appearance'
import { compileRaylib2dRules, compileRaylib3dRules } from './__fixtures__/raylib/rules'
import { PYTHON_RAYLIB2D_PRESENTATION } from './pythonRaylibPresentation'

const canvasPort = installPgzeroCanvas()
afterAll(() => canvasPort.restore())

const SLOTS = [1, 2, 3, 4] as const
const SCALE = PYTHON_RAYLIB2D_PRESENTATION.unitsPerKernelUnit

const compiled2d = new Map<
  PgzeroRulesVariant,
  Promise<Awaited<ReturnType<typeof compileRaylib2dRules>>>
>()
const compiled3d = new Map<
  Game3dRulesVariant,
  Promise<Awaited<ReturnType<typeof compileRaylib3dRules>>>
>()
async function setup2d(variant: PgzeroRulesVariant) {
  const kernel = await qualifiedKernel()
  if (!compiled2d.has(variant)) compiled2d.set(variant, compileRaylib2dRules(variant, kernel.hash))
  return { kernel, ...(await compiled2d.get(variant)!) }
}
async function setup3d(variant: Game3dRulesVariant) {
  const kernel = await qualifiedKernel()
  if (!compiled3d.has(variant)) compiled3d.set(variant, compileRaylib3dRules(variant, kernel.hash))
  return { kernel, ...(await compiled3d.get(variant)!) }
}

async function open2d(variant: PgzeroRulesVariant): Promise<PgzeroRoom> {
  const { kernel, rules } = await setup2d(variant)
  const match = await openPgzeroRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    engine: 'python-raylib-2d',
  })
  await match.step(2)
  return match
}
async function open3d(variant: Game3dRulesVariant): Promise<PgzeroRoom> {
  const { kernel, rules } = await setup3d(variant)
  const match = await openPgzeroRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    engine: 'python-raylib-3d',
    definitions: RAYLIB3D_DEFINITIONS,
    appearance: RAYLIB3D_APPEARANCE,
    teams: { family: 'Família' },
    privateField: { id: 'token', label: 'Sua ficha' },
    simulationId: 'a0000000-0000-4000-8000-000000000043',
  })
  await match.step(2)
  return match
}

async function hashes(match: PgzeroRoom) {
  const values = new Set<string>()
  for (const slot of SLOTS) values.add(await publicHash(match.state(slot).publicState))
  return values
}

const toScreen = (position: readonly number[]) =>
  [position[0]! * SCALE + 0, -position[1]! * SCALE + 0] as const
const entityOf = (match: PgzeroRoom, definition: string, slot: PlayerSlot) =>
  match.entities(slot, definition).find((entity) => entity.ownerSlot === slot)!
const shown = (match: PgzeroRoom, slot: PlayerSlot) =>
  match.seat(slot).screen.renderer.presentation!.inspect()

async function hold(match: PgzeroRoom, slot: PlayerSlot, key: string, ticks: number) {
  match.seat(slot).screen.press(key, true)
  await match.step(ticks)
  match.seat(slot).screen.press(key, false)
  await match.step(2)
}

async function steer(
  match: PgzeroRoom,
  slot: PlayerSlot,
  target: readonly [number, number],
  ticks: number,
  done: () => boolean = () => false,
) {
  const [x, y] = toScreen(target)
  match.seat(slot).screen.pointer(x, y, true)
  for (let tick = 0; tick < ticks && !done(); tick++) await match.step()
  match.seat(slot).screen.pointer(x, y, false)
  await match.step(2)
}

/** Cada tela igual ao kernel: a camada com um ator por entidade, sem erro, o mesmo estado. */
async function sameEverywhere(match: PgzeroRoom) {
  for (const slot of SLOTS) {
    expect(shown(match, slot).actors).toHaveLength(match.entities(slot).length)
    expect(match.seat(slot).errors).toEqual([])
    expect(match.seat(slot).closed).toEqual([])
  }
  expect(await hashes(match)).toHaveProperty('size', 1)
  expect(match.room.stats().failure).toBeNull()
}

describe('Raylib 2D · compilador real e kernel qualificado', () => {
  test('as quatro variantes compiladas do main.py com o pyray dão exatamente as regras declaradas', async () => {
    for (const variant of ['cooperative', 'turn-based', 'competitive-action', 'hybrid'] as const) {
      const { rules, declared } = await setup2d(variant)
      expect(canonicalRulesBytes(rules)).toEqual(canonicalRulesBytes(declared))
    }
  }, 120_000)

  test('a entrada de uma tela move só a própria nave, na camada em pixels da janela, igual nas quatro telas', async () => {
    const match = await open2d('cooperative')
    try {
      const start2 = entityOf(match, 'nave', 2).position
      await hold(match, 1, 'ArrowRight', 12)
      const me = entityOf(match, 'nave', 1).position
      expect(me[0]).toBeGreaterThan(PGZERO_LAYOUT.ships[1][0] + 0.5)
      expect(entityOf(match, 'nave', 2).position).toEqual(start2)
      await match.step(3)
      const [x, y] = toScreen(entityOf(match, 'nave', 1).position)
      for (const slot of SLOTS) {
        const actors = shown(match, slot).actors
        expect(actors).toHaveLength(8)
        // A camada do Raylib nunca recebe as texturas do jogo, nem coordenadas do mundo 3D.
        expect(actors.every((actor) => actor.image === null && actor.z === undefined)).toBe(true)
        expect(actors.find((actor) => actor.label === 'Jogador 1')).toMatchObject({ x, y })
        expect(match.seat(slot).errors).toEqual([])
        expect(match.seat(slot).closed).toEqual([])
      }
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('privado: a ficha de cada um aparece só na própria tela', async () => {
    const match = await open2d('cooperative')
    try {
      await match.step(32)
      for (const slot of SLOTS) {
        const own = match
          .state(slot)
          .privateState.entities.find((entity) => entity.ownerSlot === slot)
        const token = own?.fields.find((field) => field.fieldId === 'ficha')?.value as
          | { kind: 'choice'; id: number }
          | undefined
        expect(shown(match, slot).hud.filter((line) => line.startsWith('Sua ficha'))).toEqual([
          `Sua ficha: Ficha ${token!.id + 1}`,
        ])
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('competição: quem junta as estrelas primeiro vence, uma vez só, e a sala segue viva', async () => {
    const match = await open2d('competitive-action')
    try {
      const stars = () =>
        entityOf(match, 'nave', 1).fields.find((field) => field.fieldId === 'estrelas')?.value
      await steer(match, 1, PGZERO_LAYOUT.stars[0]!.at, 60, () => stars() === 1)
      await steer(match, 1, PGZERO_LAYOUT.stars[2]!.at, 60, () => stars() === 2)
      await match.step(3)
      expect(match.state(1).publicState.winner).toBe(1)
      for (const slot of SLOTS) expect(shown(match, slot).hud[0]).toBe('Fim: o Jogador 1 venceu')
      await match.step(20)
      await sameEverywhere(match)
    } finally {
      await match.close()
    }
  }, 180_000)

  for (const variant of ['turn-based', 'hybrid'] as const)
    test(`modo ${variant}: telas iguais ao kernel`, async () => {
      const match = await open2d(variant)
      try {
        await hold(match, 1, 'ArrowRight', 6)
        await match.step(10)
        await sameEverywhere(match)
        if (variant === 'turn-based')
          for (const slot of SLOTS) {
            const current = match.state(slot).publicState.currentPlayer
            expect(shown(match, slot).hud[0]).toBe(
              current === slot ? 'Sua vez' : `Vez do Jogador ${current}`,
            )
          }
      } finally {
        await match.close()
      }
    }, 120_000)

  test('resolução e câmera locais não mudam a colisão: o FPS do jogo de cada tela não muda a partida', async () => {
    const { kernel, rules } = await setup2d('cooperative')
    const run = async (frames: (slot: PlayerSlot) => number) => {
      const match = await openPgzeroRoom({
        rules,
        kernel,
        frames: () => canvasPort.frames(),
        engine: 'python-raylib-2d',
        childFrames: frames,
      })
      try {
        await match.step(2)
        await hold(match, 1, 'ArrowRight', 10)
        // A câmera pessoal (C) de cada tela é só desta tela.
        match.seat(2).screen.press('c', true)
        match.seat(2).screen.press('c', false)
        await match.step(4)
        return publicHash(match.state(1).publicState)
      } finally {
        await match.close()
      }
    }
    expect(await run(() => 2)).toBe(await run((slot) => (slot === 1 ? 5 : 1)))
  }, 180_000)
})

describe('Raylib 3D · compilador real e kernel qualificado', () => {
  test('as três variantes compiladas do main.py com o pyray 3D dão exatamente as regras declaradas', async () => {
    for (const variant of ['cooperative', 'turn-based', 'competitive-action'] as const) {
      const { rules, declared } = await setup3d(variant)
      expect(canonicalRulesBytes(rules)).toEqual(canonicalRulesBytes(declared))
    }
  }, 120_000)

  test('a camada recebe o ponto do mundo do kernel, sem o cenário sólido, igual nas quatro telas', async () => {
    const match = await open3d('cooperative')
    try {
      // O herói 1 anda para longe do 2 (no 3D os corpos se empurram pela física do kernel).
      const start2 = entityOf(match, 'hero', 2).position
      await hold(match, 1, 'ArrowLeft', 12)
      const me = entityOf(match, 'hero', 1).position
      expect(me[0]).toBeLessThan(GAME_3D_LAYOUT.heroes[1][0] - 0.3)
      expect(entityOf(match, 'hero', 2).position[0]).toBeCloseTo(start2[0], 3)
      expect(entityOf(match, 'hero', 2).position[2]).toBeCloseTo(start2[2], 3)
      await match.step(3)
      const hero = entityOf(match, 'hero', 1)
      for (const slot of SLOTS) {
        const actors = shown(match, slot).actors
        expect(actors).toHaveLength(match.entities(slot).length)
        const own = actors.find((actor) => actor.label === 'Jogador 1')
        expect(own).toMatchObject({
          x: hero.position[0],
          y: hero.position[1],
          z: hero.position[2],
          // A cápsula do herói, em unidades do mundo.
          w: 0.7,
          h: 1.5,
        })
        // O chão, as paredes e a rampa ficam com o jogo; os heróis, a moeda e a bola, na camada.
        const visible = actors.filter((actor) => actor.visible).length
        const scenery = match
          .entities(slot)
          .filter((entity) => ['ground', 'wall', 'ramp'].includes(entity.definitionId)).length
        expect(visible).toBe(actors.length - scenery)
        expect(match.seat(slot).errors).toEqual([])
        expect(match.seat(slot).closed).toEqual([])
      }
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('privado e vez: a ficha só na própria tela, e a vez de quem joga', async () => {
    const match = await open3d('turn-based')
    try {
      await match.step(32)
      for (const slot of SLOTS) {
        const own = match
          .state(slot)
          .privateState.entities.find((entity) => entity.ownerSlot === slot)
        const token = own?.fields.find((field) => field.fieldId === 'token')?.value as
          | { kind: 'choice'; id: number }
          | undefined
        const hud = shown(match, slot).hud
        expect(hud.filter((line) => line.startsWith('Sua ficha'))).toEqual([
          `Sua ficha: Ficha ${token!.id + 1}`,
        ])
        const current = match.state(slot).publicState.currentPlayer
        expect(hud[0]).toBe(current === slot ? 'Sua vez' : `Vez do Jogador ${current}`)
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('competição: telas iguais ao kernel com a entrada de duas telas', async () => {
    const match = await open3d('competitive-action')
    try {
      match.seat(2).screen.press('ArrowUp', true)
      await hold(match, 1, 'ArrowLeft', 8)
      match.seat(2).screen.press('ArrowUp', false)
      await match.step(4)
      await sameEverywhere(match)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('respawn: os espinhos devolvem o herói 3 e cada camada pula para a pose nova', async () => {
    const match = await open3d('cooperative')
    try {
      const screen = match.seat(3).screen
      screen.press('ArrowRight', true)
      screen.press('ArrowUp', true)
      let teleported = false
      for (let index = 0; index < 90 && !teleported; index++) {
        await match.step()
        teleported = match
          .effects(3)
          .some((effect) => effect.kind === 'teleport' && effect.entityId === 3)
      }
      screen.press('ArrowRight', false)
      screen.press('ArrowUp', false)
      await match.step(3)
      expect(teleported).toBe(true)
      const hero = match.entities(3, 'hero').find((entity) => entity.entityId === 3)!
      expect(hero.position[0]).toBeCloseTo(GAME_3D_LAYOUT.respawn[0], 0)
      for (const slot of SLOTS) {
        const actor = shown(match, slot).actors.find((item) => item.label === 'Jogador 3')!
        expect(actor.x).toBeCloseTo(hero.position[0], 3)
        expect(actor.z).toBeCloseTo(hero.position[2], 3)
      }
      await sameEverywhere(match)
    } finally {
      await match.close()
    }
  }, 180_000)
})
