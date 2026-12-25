/**
 * MP-41 com o kernel qualificado: as regras da partida de naves compiladas pelo compilador real
 * (CPython 3.14.2) com o descritor `python-pygame` e quatro telas com o renderizador real (o mesmo
 * do Pygame Zero e do pygame-ce), a ponte de canvas comum com o motor `python-pygame` e o adaptador
 * fino, numa sala local que entrega o pacote completo de cada tick.
 * O jogo da criança pinta na tela dele, no ritmo dele; a partida vem só do estado do kernel.
 */
import { afterAll, describe, expect, test } from 'bun:test'
import { canonicalRulesBytes, type PlayerSlot } from '@sistemazero/core/multiplayer'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { installPgzeroCanvas } from './__fixtures__/pgzero/canvas'
import { openPgzeroRoom, type PgzeroRoom, publicHash } from './__fixtures__/pgzero/room'
import { PGZERO_LAYOUT, type PgzeroRulesVariant } from './__fixtures__/pgzero/rules'
import { compilePygameRules } from './__fixtures__/pygame/rules'
import { PYTHON_PYGAME_PRESENTATION } from './pythonPygamePresentation'

const canvasPort = installPgzeroCanvas()
afterAll(() => canvasPort.restore())

const SLOTS = [1, 2, 3, 4] as const
const SCALE = PYTHON_PYGAME_PRESENTATION.unitsPerKernelUnit

const compiled = new Map<
  PgzeroRulesVariant,
  Promise<Awaited<ReturnType<typeof compilePygameRules>>>
>()
async function setup(variant: PgzeroRulesVariant) {
  const kernel = await qualifiedKernel()
  if (!compiled.has(variant)) compiled.set(variant, compilePygameRules(variant, kernel.hash))
  return { kernel, ...(await compiled.get(variant)!) }
}

async function open(
  variant: PgzeroRulesVariant,
  options: { simulationId?: string; childFrames?: (slot: PlayerSlot) => number } = {},
): Promise<PgzeroRoom> {
  const { kernel, rules } = await setup(variant)
  const match = await openPgzeroRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    engine: 'python-pygame',
    ...options,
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
const shipOf = (match: PgzeroRoom, slot: PlayerSlot, viewer: PlayerSlot = slot) =>
  match.entities(viewer, 'nave').find((ship) => ship.ownerSlot === slot)!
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

describe('pygame-ce · compilador real e kernel qualificado', () => {
  test('as quatro variantes compiladas do main.py do pygame-ce dão exatamente as regras declaradas', async () => {
    for (const variant of ['cooperative', 'turn-based', 'competitive-action', 'hybrid'] as const) {
      const { rules, declared } = await setup(variant)
      expect(canonicalRulesBytes(rules)).toEqual(canonicalRulesBytes(declared))
    }
  }, 120_000)

  test('cooperação: a entrada de uma tela move só a própria nave, sem imagem na camada, igual nas quatro telas', async () => {
    const match = await open('cooperative')
    try {
      const start2 = shipOf(match, 2).position
      await hold(match, 1, 'ArrowRight', 12)
      const me = shipOf(match, 1).position
      expect(me[0]).toBeGreaterThan(PGZERO_LAYOUT.ships[1][0] + 0.5)
      expect(shipOf(match, 2).position).toEqual(start2)
      await match.step(3)
      for (const slot of SLOTS) {
        const actors = shown(match, slot).actors
        expect(actors).toHaveLength(8)
        // No pygame-ce a camada nunca recebe imagens: cada nave é o formato do collider.
        expect(actors.every((actor) => actor.image === null)).toBe(true)
        expect(match.seat(slot).errors).toEqual([])
        expect(match.seat(slot).closed).toEqual([])
      }
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  // MP-41: o `clock.tick` de cada criança só limita o desenho dela; o tempo da partida é do kernel.
  test('o FPS do tick de cada tela (30, 60, 150 e parado) dá o mesmo estado do kernel', async () => {
    const run = async (childFrames: (slot: PlayerSlot) => number) => {
      const match = await open('cooperative', {
        simulationId: 'a0000000-0000-4000-8000-0000000041f1',
        childFrames,
      })
      try {
        await hold(match, 1, 'ArrowRight', 9)
        await hold(match, 3, 'ArrowUp', 7)
        await steer(match, 2, [0, 6], 12)
        const painted = SLOTS.map((slot) => match.seat(slot).screen.renderer.paintedFrames())
        return { hash: await publicHash(match.state(1).publicState), painted }
      } finally {
        await match.close()
      }
    }
    const even = await run(() => 2)
    const mixed = await run((slot) => [1, 2, 5, 0][slot - 1]!)
    expect(mixed.hash).toBe(even.hash)
    // O jogo de cada criança pintou no próprio ritmo (a tela 4 só o quadro de abertura).
    expect(mixed.painted[2]!).toBeGreaterThan(mixed.painted[1]!)
    expect(mixed.painted[1]!).toBeGreaterThan(mixed.painted[0]!)
    expect(mixed.painted[3]!).toBe(1)
  }, 180_000)

  test('privado: a ficha de cada um aparece só na própria tela', async () => {
    const match = await open('cooperative')
    try {
      await match.step(32)
      for (const slot of SLOTS) {
        const own = match
          .state(slot)
          .privateState.entities.find((entity) => entity.ownerSlot === slot)
        const token = own?.fields.find((field) => field.fieldId === 'ficha')?.value as
          | { kind: 'choice'; id: number }
          | undefined
        expect(token?.kind).toBe('choice')
        expect(shown(match, slot).hud.filter((line) => line.startsWith('Sua ficha'))).toEqual([
          `Sua ficha: Ficha ${token!.id + 1}`,
        ])
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('competição: quem junta as estrelas primeiro vence, uma vez só, e a sala segue viva', async () => {
    const match = await open('competitive-action')
    try {
      const stars = () =>
        shipOf(match, 1).fields.find((field) => field.fieldId === 'estrelas')?.value
      await steer(match, 1, PGZERO_LAYOUT.stars[0]!.at, 60, () => stars() === 1)
      await steer(match, 1, PGZERO_LAYOUT.stars[2]!.at, 60, () => stars() === 2)
      await match.step(3)
      expect(match.state(1).publicState.winner).toBe(1)
      expect(await hashes(match)).toHaveProperty('size', 1)
      await match.step(20)
      expect(match.room.stats().failure).toBeNull()
    } finally {
      await match.close()
    }
  }, 180_000)

  test('a regra original da estrela: as naves 1 e 2 juntas na estrela do centro dão um ponto só e a sala segue viva', async () => {
    const match = await open('cooperative')
    try {
      const progress = () => match.state(1).publicState.objectives[0]!.progress
      const star = PGZERO_LAYOUT.stars[2]!
      // As naves 1 e 2 sobem pelas bordas e vão juntas, espelhadas, à estrela do centro.
      async function both(left: readonly [number, number], ticks: number, done = () => false) {
        const [lx, ly] = toScreen(left)
        const [rx, ry] = toScreen([-left[0], left[1]])
        match.seat(1).screen.pointer(lx, ly, true)
        match.seat(2).screen.pointer(rx, ry, true)
        for (let tick = 0; tick < ticks && !done(); tick++) await match.step()
        match.seat(1).screen.pointer(lx, ly, false)
        match.seat(2).screen.pointer(rx, ry, false)
        await match.step(2)
      }
      await both([-6, 6], 60, () => shipOf(match, 1).position[1] >= 5.8)
      expect(progress()).toBe(0)
      await both([-0.01, star.at[1]], 90, () => progress() > 0)
      expect(progress()).toBe(1)
      await match.step(20)
      expect(match.room.stats().failure).toBeNull()
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 180_000)
})
