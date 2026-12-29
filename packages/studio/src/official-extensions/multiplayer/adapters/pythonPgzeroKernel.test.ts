/**
 * MP-40 com o kernel qualificado: regras do Pygame Zero compiladas pelo compilador real (CPython
 * 3.14.2) e quatro telas com o renderizador Pygame Zero real, a ponte tipada e o adaptador fino,
 * numa sala local que entrega o pacote completo de cada tick por `subscribeConfirmations`. O jogo
 * da criança pinta na tela dele, no ritmo dele; a partida vem só do estado do kernel.
 */
import { afterAll, describe, expect, test } from 'bun:test'
import { canonicalRulesBytes, type PlayerSlot } from '@sistemazero/core/multiplayer'
import { authorizedView, encodeParticipantState } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { installPgzeroCanvas } from './__fixtures__/pgzero/canvas'
import { openPgzeroRoom, type PgzeroRoom, publicHash } from './__fixtures__/pgzero/room'
import {
  compilePgzeroRules,
  PGZERO_LAYOUT,
  type PgzeroRulesVariant,
} from './__fixtures__/pgzero/rules'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'

const canvasPort = installPgzeroCanvas()
afterAll(() => canvasPort.restore())

const SLOTS = [1, 2, 3, 4] as const
const SCALE = PYTHON_PGZERO_PRESENTATION.unitsPerKernelUnit

const compiled = new Map<
  PgzeroRulesVariant,
  Promise<Awaited<ReturnType<typeof compilePgzeroRules>>>
>()
async function setup(variant: PgzeroRulesVariant) {
  const kernel = await qualifiedKernel()
  if (!compiled.has(variant)) compiled.set(variant, compilePgzeroRules(variant, kernel.hash))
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

/** Kernel → tela do jogo: x igual, y invertido, 32 pixels por unidade, origem no centro. */
const toScreen = (position: readonly number[]) =>
  [position[0]! * SCALE + 0, -position[1]! * SCALE + 0] as const

const shipOf = (match: PgzeroRoom, slot: PlayerSlot, viewer: PlayerSlot = slot) =>
  match.entities(viewer, 'nave').find((ship) => ship.ownerSlot === slot)!

/** Segura uma tecla na tela, avança e solta. */
async function hold(match: PgzeroRoom, slot: PlayerSlot, key: string, ticks: number) {
  match.seat(slot).screen.press(key, true)
  await match.step(ticks)
  match.seat(slot).screen.press(key, false)
  await match.step(2)
}

/** Aponta o dedo para um ponto do campo até `done` (ou `ticks`), e solta. */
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

/** Os atores da camada de uma tela, por rótulo (as naves) e por id. */
function shown(match: PgzeroRoom, slot: PlayerSlot) {
  return match.seat(slot).screen.renderer.presentation!.inspect()
}

/** Confere a pose das naves dos OUTROS (a própria pode estar à frente pela previsão). */
function othersMatchKernel(match: PgzeroRoom, slot: PlayerSlot) {
  const actors = shown(match, slot).actors
  return match
    .entities(slot, 'nave')
    .filter((ship) => ship.ownerSlot !== slot)
    .every((ship) => {
      const actor = actors.find((item) => item.label === `Jogador ${ship.ownerSlot}`)
      const [x, y] = toScreen(ship.position)
      return !!actor && Math.abs(actor.x - x) < 1e-6 && Math.abs(actor.y - y) < 1e-6
    })
}

const hudOf = (match: PgzeroRoom, slot: PlayerSlot) => shown(match, slot).hud

describe('Pygame Zero · compilador real e kernel qualificado', () => {
  test('as quatro variantes compiladas do main.py dão exatamente as regras declaradas', async () => {
    for (const variant of ['cooperative', 'turn-based', 'competitive-action', 'hybrid'] as const) {
      const { rules, declared } = await setup(variant)
      expect(canonicalRulesBytes(rules)).toEqual(canonicalRulesBytes(declared))
    }
  }, 120_000)

  test('cooperação: a entrada de uma tela move só a própria nave, e as quatro telas mostram o kernel', async () => {
    const match = await open('cooperative')
    try {
      const start2 = shipOf(match, 2).position
      await hold(match, 1, 'ArrowRight', 12)
      await hold(match, 1, 'ArrowUp', 6)
      const me = shipOf(match, 1).position
      expect(me[0]).toBeGreaterThan(PGZERO_LAYOUT.ships[1][0] + 0.5)
      expect(me[1]).toBeGreaterThan(PGZERO_LAYOUT.ships[1][1] + 0.2)
      expect(shipOf(match, 2).position).toEqual(start2)
      await match.step(3)
      for (const slot of SLOTS) {
        expect(othersMatchKernel(match, slot)).toBe(true)
        // 4 naves, 3 estrelas e o perigo, uma vez cada.
        expect(shown(match, slot).actors).toHaveLength(8)
        expect(match.seat(slot).errors).toEqual([])
        expect(match.seat(slot).closed).toEqual([])
        expect(match.seat(slot).received.snapshots).toBeGreaterThan(20)
      }
      expect(await hashes(match)).toHaveProperty('size', 1)
      // A camada nunca pinta na tela do jogo da criança.
      for (const slot of SLOTS) {
        const child = canvasPort.calls(match.seat(slot).screen.canvas())
        expect(child.some((call) => call.name === 'fillText')).toBe(false)
        expect(child.some((call) => call.name === 'fillRect')).toBe(true)
        const layer = canvasPort.calls(match.seat(slot).screen.layer())
        expect(layer.some((call) => call.name === 'fillText' && call.args[0] === 'Jogador 1')).toBe(
          true,
        )
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('FPS diferentes nas telas (30, 60, 150 e parado) dão o mesmo estado do kernel', async () => {
    const run = async (childFrames: (slot: PlayerSlot) => number) => {
      const match = await open('cooperative', {
        simulationId: 'a0000000-0000-4000-8000-0000000040f1',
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

  test('imagem atrasada, ausente ou de outro tamanho: só aparência; collider e posição seguem o kernel', async () => {
    const decoder = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap')
    const bitmap = { width: 640, height: 480, close() {} }
    Object.defineProperty(globalThis, 'createImageBitmap', {
      configurable: true,
      value: async () => bitmap,
    })
    const match = await open('cooperative')
    try {
      const seat = match.seat(1)
      const size = {
        w: 2 * PGZERO_LAYOUT.shipHalf[0] * SCALE,
        h: 2 * PGZERO_LAYOUT.shipHalf[1] * SCALE,
      }
      const own = () => shown(match, 1).actors.find((actor) => actor.label === 'Jogador 1')!
      expect(own()).toMatchObject({ ...size, image: 'images/nave.png' })
      expect(canvasPort.calls(seat.screen.layer()).some((call) => call.name === 'drawImage')).toBe(
        false,
      )
      const before = await publicHash(match.state(1).publicState)
      // O jogo da criança carrega a imagem da nave (640 × 480) só agora.
      await seat.screen.child(120, [[7, '/home/pyodide/projeto/images/nave.png', 640, 480]])
      canvasPort.frames()
      expect(own()).toMatchObject(size)
      expect(canvasPort.calls(seat.screen.layer())).toContainEqual(
        expect.objectContaining({
          name: 'drawImage',
          args: [bitmap, -size.w / 2, -size.h / 2, size.w, size.h],
        }),
      )
      // As outras telas, sem a imagem, continuam com o formato do collider.
      expect(
        canvasPort.calls(match.seat(2).screen.layer()).some((call) => call.name === 'drawImage'),
      ).toBe(false)
      // A imagem não mexeu na partida: o kernel continua igual nas quatro vagas.
      expect(await publicHash(match.state(1).publicState)).toBe(before)
      await match.step(4)
      expect(shipOf(match, 1).position).toEqual([...PGZERO_LAYOUT.ships[1], 0])
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
      if (decoder) Object.defineProperty(globalThis, 'createImageBitmap', decoder)
      else Reflect.deleteProperty(globalThis, 'createImageBitmap')
    }
  }, 120_000)

  test('colisão declarada: a estrela dá ponto uma vez e reaparece; o perigo devolve a nave ao começo', async () => {
    const match = await open('cooperative')
    try {
      const star = PGZERO_LAYOUT.stars[0]!
      const scored = () => match.state(1).publicState.objectives[0]!.progress > 0
      await steer(match, 1, star.at, 60, scored)
      await match.step(3)
      expect(match.state(1).publicState.objectives[0]!.progress).toBe(1)
      const moved = match.entities(1, 'estrela').find((item) => item.entityId === star.id)!
      expect(moved.position).toEqual([-star.at[0], -star.at[1], 0])
      // Cada tela mostra o ponto da família uma vez, e a estrela no lugar novo.
      for (const slot of SLOTS) {
        expect(hudOf(match, slot)).toContain('Família: 1 · Objetivo: 1/6')
        const actor = shown(match, slot).actors.find(
          (item) => item.label === 'Estrela' && item.x === toScreen(moved.position)[0],
        )
        expect(actor).toBeDefined()
      }
      // Rumo ao perigo no centro: o kernel devolve a nave ao começo (respawn), e a tela pula.
      const respawned = () =>
        match.effects(1).some((effect) => effect.kind === 'teleport' && effect.entityId === 1)
      await steer(match, 1, PGZERO_LAYOUT.hazard.at, 80, respawned)
      expect(respawned()).toBe(true)
      const [x, y] = shipOf(match, 1).position
      expect(Math.hypot(x - PGZERO_LAYOUT.ships[1][0], y - PGZERO_LAYOUT.ships[1][1])).toBeLessThan(
        1,
      )
      await match.step(2)
      for (const slot of [2, 3, 4] as const) expect(othersMatchKernel(match, slot)).toBe(true)
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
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
        expect(hudOf(match, slot).filter((line) => line.startsWith('Sua ficha'))).toEqual([
          `Sua ficha: Ficha ${token!.id + 1}`,
        ])
        expect(
          match.state(slot).privateState.entities.every((entity) => entity.ownerSlot === slot),
        ).toBe(true)
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('foco: o teclado da janela move, e perder o foco solta as teclas de todas as telas', async () => {
    const match = await open('cooperative')
    try {
      // No Bun as quatro telas dividem a janela: a seta real chega às quatro.
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight' }))
      await match.step(8)
      const moving = SLOTS.map((slot) => shipOf(match, slot).position[0])
      for (const slot of SLOTS)
        expect(moving[slot - 1]).toBeGreaterThan(PGZERO_LAYOUT.ships[slot][0])
      window.dispatchEvent(new Event('blur'))
      await match.step(4)
      const stopped = SLOTS.map((slot) => shipOf(match, slot).position[0])
      await match.step(6)
      expect(SLOTS.map((slot) => shipOf(match, slot).position[0])).toEqual(stopped)
      // A soltura depois do foco perdido não reabre nada.
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight', key: 'ArrowRight' }))
      await match.step(3)
      expect(SLOTS.map((slot) => shipOf(match, slot).position[0])).toEqual(stopped)
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('pausa: a tecla apertada antes de pausar não move na volta', async () => {
    const match = await open('cooperative')
    try {
      const seat = match.seat(1)
      const start = shipOf(match, 1).position
      seat.screen.press('ArrowLeft', true)
      seat.bridge.stop()
      // Pausar cancela o que não saiu: no máximo a direção zerada.
      expect(
        seat.adapter
          .collectInput(match.room.stats().tick + 1)
          .every((input) => input.values.every((value) => value === 0)),
      ).toBe(true)
      seat.bridge.resume()
      await match.step(6)
      expect(shipOf(match, 1).position).toEqual(start)
      seat.screen.press('ArrowLeft', false)
      await hold(match, 1, 'ArrowLeft', 4)
      expect(shipOf(match, 1).position[0]).toBeLessThan(start[0])
    } finally {
      await match.close()
    }
  }, 120_000)

  test('execução antiga: a entrada e a assinatura da tela parada não chegam mais à partida', async () => {
    const match = await open('cooperative')
    try {
      const old = match.seat(2)
      const start = shipOf(match, 2).position
      const seat = await match.rerun(2)
      expect(seat).not.toBe(old)
      // O programa antigo foi parado: a tecla dele não move nada, e a ponte velha está fechada.
      old.screen.press('ArrowDown', true)
      await match.step(6)
      expect(shipOf(match, 2).position).toEqual(start)
      expect(() => old.bridge.createReplica({} as never)).toThrow(
        expect.objectContaining({ code: 'DETACHED' }),
      )
      expect(old.screen.canvas()).toBeNull()
      // A tela nova reconstrói a partida inteira, uma vez.
      expect(shown(match, 2).actors).toHaveLength(8)
      expect(othersMatchKernel(match, 2)).toBe(true)
      await hold(match, 2, 'ArrowDown', 5)
      expect(shipOf(match, 2).position[1]).toBeLessThan(start[1])
      expect(seat.errors).toEqual([])
    } finally {
      await match.close()
    }
  }, 120_000)

  test('efeito único: reaplicar o estado e sair e voltar não duplicam atores nem pontos', async () => {
    const match = await open('cooperative')
    try {
      await steer(
        match,
        1,
        PGZERO_LAYOUT.stars[0]!.at,
        60,
        () => match.state(1).publicState.objectives[0]!.progress > 0,
      )
      await match.step(2)
      const seat3 = match.seat(3)
      const before = shown(match, 3)
      const current = seat3.view.current()
      for (let index = 0; index < 3; index++)
        seat3.adapter.applyConfirmed(encodeParticipantState(current.confirmed!), current.effects)
      await seat3.bridge.flush()
      canvasPort.frames()
      expect(shown(match, 3)).toEqual(before)
      match.leaveScreen(3)
      await match.step(3)
      await match.rejoinScreen(3)
      await match.step(1)
      expect(shown(match, 3).actors).toHaveLength(8)
      expect(hudOf(match, 3).filter((line) => line.startsWith('Família'))).toHaveLength(1)
      expect(othersMatchKernel(match, 3)).toBe(true)
      expect(seat3.errors).toEqual([])
    } finally {
      await match.close()
    }
  }, 180_000)

  test('gerações e referências antigas: handles mortos falham com o código certo', async () => {
    const match = await open('cooperative')
    try {
      const seat = match.seat(1)
      const handle = seat.bridge.findBoundEntity(1)!
      const kernelView = authorizedView(
        match.entities(1, 'nave').find((ship) => ship.entityId === 1)!,
        match.state(1),
        new Map([
          ['nave', 0],
          ['estrela', 1],
          ['perigo', 2],
        ]),
      )
      expect(() => seat.bridge.createReplica(kernelView)).toThrow(
        expect.objectContaining({ code: 'ENTITY_ALREADY_BOUND' }),
      )
      seat.bridge.restart()
      expect(() => seat.bridge.applyReplica(handle, kernelView)).toThrow(
        expect.objectContaining({ code: 'STALE_HANDLE' }),
      )
      await match.step(2)
      expect(seat.bridge.findBoundEntity(1)).not.toBe(handle)
      // Uma ponte antiga que ainda manda lotes na tela é ignorada (camada menor).
      const contents = shown(match, 1)
      expect(
        seat.screen.target.apply({
          version: 1,
          layer: 1,
          operations: [{ op: 'notice', text: 'velha' }],
        }),
      ).toBe('stale')
      expect(shown(match, 1)).toEqual(contents)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('turnos: só quem tem a vez move, e passar troca a vez em todas as telas', async () => {
    const match = await open('turn-based')
    try {
      const current = match.state(1).publicState.currentPlayer!
      expect(current).not.toBeNull()
      const other = SLOTS.find((slot) => slot !== current && slot !== 2)!
      const otherStart = shipOf(match, other).position
      await hold(match, other, 'ArrowDown', 6)
      expect(shipOf(match, other).position).toEqual(otherStart)
      const currentStart = shipOf(match, current).position
      await hold(match, current, 'ArrowDown', 6)
      expect(shipOf(match, current).position[1]).toBeLessThan(currentStart[1])
      match.seat(current).screen.press('Enter', true)
      match.seat(current).screen.press('Enter', false)
      await match.step(6)
      expect(match.state(1).publicState.currentPlayer).toBe(2)
      expect(hudOf(match, 2)[0]).toBe('Sua vez')
      expect(hudOf(match, 3)[0]).toBe('Vez do Jogador 2')
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('competição: quem junta as estrelas primeiro vence, uma vez só, igual nas quatro telas', async () => {
    const match = await open('competitive-action')
    try {
      const stars = () =>
        shipOf(match, 1).fields.find((field) => field.fieldId === 'estrelas')?.value
      await steer(match, 1, PGZERO_LAYOUT.stars[0]!.at, 60, () => stars() === 1)
      await steer(match, 1, PGZERO_LAYOUT.stars[2]!.at, 60, () => stars() === 2)
      await match.step(3)
      const state = match.state(1).publicState
      expect(state.finished).toBe(true)
      expect(state.winner).toBe(1)
      for (const slot of SLOTS) {
        expect(hudOf(match, slot)[0]).toBe('Fim: o Jogador 1 venceu')
        expect(hudOf(match, slot)[1]).toBe(
          'Jogador 1: 2 · Jogador 2: 0 · Jogador 3: 0 · Jogador 4: 0 · Objetivo: 2/6',
        )
      }
      expect(await hashes(match)).toHaveProperty('size', 1)
      await match.step(20)
      expect(match.room.stats().failure).toBeNull()
      expect(match.state(1).publicState.winner).toBe(1)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('híbrido: cooperação, vez e ação competitiva em sequência, com as telas iguais ao kernel', async () => {
    const match = await open('hybrid')
    try {
      const phases = new Set<string>()
      for (let tick = 0; tick < 110; tick++) {
        await match.step()
        phases.add(match.state(1).publicState.phaseId)
        if (tick === 5) match.seat(1).screen.press('ArrowRight', true)
        if (tick === 15) match.seat(1).screen.press('ArrowRight', false)
      }
      expect([...phases]).toEqual(['coop', 'turns', 'action'])
      for (const slot of SLOTS) expect(othersMatchKernel(match, slot)).toBe(true)
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('reinício da sala e sala nova: começam do zero, sem placar nem atores herdados', async () => {
    const first = await open('cooperative', {
      simulationId: 'a0000000-0000-4000-8000-0000000040a1',
    })
    const initial = await publicHash(first.state(1).publicState)
    try {
      await steer(
        first,
        1,
        PGZERO_LAYOUT.stars[0]!.at,
        60,
        () => first.state(1).publicState.objectives[0]!.progress > 0,
      )
      await first.reset()
      await first.step(2)
      expect(first.state(1).publicState.objectives[0]!.progress).toBe(0)
      for (const slot of SLOTS) {
        // O placar volta ao começo (o estado da sala nova), sem o ponto da rodada anterior.
        expect(hudOf(first, slot)).toContain('Família: 0 · Objetivo: 0/6')
        expect(shown(first, slot).actors).toHaveLength(8)
      }
    } finally {
      await first.close()
    }
    const fresh = await open('cooperative', {
      simulationId: 'a0000000-0000-4000-8000-0000000040a1',
    })
    try {
      expect(await publicHash(fresh.state(1).publicState)).toBe(initial)
    } finally {
      await fresh.close()
    }
  }, 180_000)

  test('replay determinístico: as mesmas entradas dão o mesmo estado e a mesma tela', async () => {
    const run = async () => {
      const match = await open('cooperative', {
        simulationId: 'a0000000-0000-4000-8000-0000000040b1',
      })
      try {
        await hold(match, 1, 'ArrowRight', 6)
        match.seat(1).screen.press(' ', true)
        match.seat(1).screen.press(' ', false)
        await steer(match, 3, [-2, 0], 10)
        return {
          hash: await publicHash(match.state(1).publicState),
          shown: shown(match, 4).actors.map(({ x, y, label }) => ({ x, y, label })),
        }
      } finally {
        await match.close()
      }
    }
    const first = await run()
    const second = await run()
    expect(second).toEqual(first)
  }, 180_000)
})
