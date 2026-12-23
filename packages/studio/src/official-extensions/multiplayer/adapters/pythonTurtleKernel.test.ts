/**
 * MP-39 com o kernel qualificado: regras do Turtle compiladas pelo compilador real (CPython 3.14.2)
 * e quatro telas com o renderizador Turtle real, a ponte tipada e o adaptador fino. O desenho da
 * criança fica em cada tela; a partida compartilhada vem só do estado confirmado.
 */
import { afterAll, describe, expect, test } from 'bun:test'
import { canonicalRulesBytes, type PlayerSlot } from '@sistemazero/core/multiplayer'
import {
  installRecordingCanvas,
  sharedMarks,
} from '../../../runtime/python/turtle/__fixtures__/recordingCanvas'
import { authorizedView, encodeParticipantState } from '../adapter-runtime-contract'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createLocalRoom } from '../simulator/controller'
import { NETWORK_PRESETS } from '../simulator/types'
import {
  drawingMatches,
  kernelDrawing,
  othersMatchKernel,
  toCanvas,
} from './__fixtures__/turtle/expect'
import { openTurtleRoom, publicHash, type TurtleRoom } from './__fixtures__/turtle/room'
import {
  compileTurtleRules,
  TURTLE_DRAWING_BUDGET,
  TURTLE_LAYOUT,
  TURTLE_PALETTE,
  type TurtleRulesVariant,
} from './__fixtures__/turtle/rules'
import { CHILD_COLOR } from './__fixtures__/turtle/screen'

const canvasPort = installRecordingCanvas()
afterAll(() => canvasPort.restore())

const compiled = new Map<
  TurtleRulesVariant,
  Promise<Awaited<ReturnType<typeof compileTurtleRules>>>
>()
async function setup(variant: TurtleRulesVariant) {
  const kernel = await qualifiedKernel()
  if (!compiled.has(variant)) compiled.set(variant, compileTurtleRules(variant, kernel.hash))
  return { kernel, ...(await compiled.get(variant)!) }
}

async function open(variant: TurtleRulesVariant, simulationId?: string): Promise<TurtleRoom> {
  const { kernel, rules } = await setup(variant)
  const match = await openTurtleRoom({
    rules,
    kernel,
    frames: () => canvasPort.frames(),
    ...(simulationId ? { simulationId } : {}),
  })
  await match.step(2)
  return match
}

async function hashes(match: TurtleRoom) {
  const values = new Set<string>()
  for (const slot of [1, 2, 3, 4] as const)
    values.add(await publicHash(match.state(slot).publicState))
  return values
}

/** Segura uma tecla na tela, avança e solta. */
async function hold(match: TurtleRoom, slot: PlayerSlot, key: string, ticks: number) {
  match.seat(slot).screen.key(key, 'keydown')
  await match.step(ticks)
  match.seat(slot).screen.key(key, 'keyup')
  await match.step(1)
}

/** Aperta e solta uma tecla de ação, e espera a sala confirmar. */
async function press(match: TurtleRoom, slot: PlayerSlot, key: string, ticks = 4) {
  match.seat(slot).screen.key(key, 'keydown')
  match.seat(slot).screen.key(key, 'keyup')
  await match.step(ticks)
}

const turtleOf = (match: TurtleRoom, slot: PlayerSlot) =>
  match.entities(slot, 'tartaruga').find((turtle) => turtle.ownerSlot === slot)!

describe('Turtle · compilador real e kernel qualificado', () => {
  test('as quatro variantes compiladas do main.py dão exatamente as regras declaradas', async () => {
    for (const variant of ['cooperative', 'turn-based', 'competitive-action', 'hybrid'] as const) {
      const { rules, declared } = await setup(variant)
      expect(canonicalRulesBytes(rules)).toEqual(canonicalRulesBytes(declared))
    }
  }, 120_000)

  test('cooperação: o teclado de uma tela move só a própria tartaruga e o desenho é o mesmo nas quatro', async () => {
    const match = await open('cooperative')
    try {
      const start2 = turtleOf(match, 2).position
      await hold(match, 1, 'ArrowRight', 10)
      await press(match, 1, ' ')
      await hold(match, 1, 'ArrowUp', 10)
      await press(match, 1, ' ')
      await hold(match, 1, 'ArrowRight', 10)
      await press(match, 1, ' ')
      const me = turtleOf(match, 1).position
      expect(me[0]).toBeGreaterThan(TURTLE_LAYOUT.turtles[1][0] + 1)
      expect(me[1]).toBeGreaterThan(TURTLE_LAYOUT.turtles[1][1] + 0.5)
      // A tartaruga 2 não se mexeu.
      expect(turtleOf(match, 2).position).toEqual(start2)
      // Três pontos do jogador 1, numa linha só, na cor dele.
      const drawing = kernelDrawing(match.entities(1, 'ponto'))
      expect(drawing).toHaveLength(1)
      expect(drawing[0]!.points).toHaveLength(3)
      expect(drawing[0]!.color).toBe(TURTLE_PALETTE[0])
      expect(drawingMatches(match)).toBe(true)
      for (const slot of [1, 2, 3, 4] as const) expect(othersMatchKernel(match, slot)).toBe(true)
      expect(await hashes(match)).toHaveProperty('size', 1)
      // O desenho da criança continua em cada tela, debaixo da partida.
      for (const slot of [1, 2, 3, 4] as const) {
        const paint = canvasPort.lastPaint(match.seat(slot).screen.canvas())
        expect(sharedMarks(paint, CHILD_COLOR).lines + childStrokes(paint)).toBeGreaterThan(0)
        expect(sharedMarks(paint, TURTLE_PALETTE[0]!).lines).toBe(1)
      }
      for (const slot of [1, 2, 3, 4] as const) expect(match.seat(slot).errors).toEqual([])
    } finally {
      await match.close()
    }
  }, 120_000)

  test('reaplicar o estado, sair e voltar e rodar o programa de novo não desenham segmento duas vezes', async () => {
    const match = await open('cooperative')
    try {
      await press(match, 1, ' ')
      await hold(match, 1, 'ArrowRight', 8)
      await press(match, 1, ' ')
      // Reaplica o mesmo estado confirmado três vezes na tela 3.
      const seat3 = match.seat(3)
      const before = seat3.screen.renderer.presentation.inspect()
      expect(before.strokes).toHaveLength(1)
      const current = seat3.view.current()
      for (let index = 0; index < 3; index++)
        seat3.adapter.applyConfirmed(encodeParticipantState(current.confirmed!), current.effects)
      await seat3.bridge.flush()
      canvasPort.frames()
      expect(seat3.screen.renderer.presentation.inspect().strokes).toEqual(before.strokes)
      // A tela 4 sai; enquanto está fora, o 1 limpa o quadro, o 2 desenha e o 1 desenha de novo.
      match.leaveScreen(4)
      await press(match, 1, 'l')
      await press(match, 2, ' ')
      await hold(match, 2, 'ArrowUp', 6)
      await press(match, 2, ' ')
      await press(match, 1, ' ')
      await match.rejoinScreen(4)
      expect(drawingMatches(match)).toBe(true)
      const points = match.entities(1, 'ponto').length
      expect(points).toBe(3)
      for (const slot of [1, 2, 3, 4] as const) {
        const counts = match.seat(slot).screen.renderer.presentation.counts()
        expect(counts.points).toBe(points)
      }
      // Parar e rodar o programa de novo na tela 2: renderizador novo, a partida volta igual.
      const oldLayer = match.seat(2).screen.renderer.presentation.counts().layer
      const rerun = await match.rerun(2)
      expect(rerun.screen.renderer.presentation.counts().layer).toBeGreaterThan(oldLayer)
      expect(drawingMatches(match)).toBe(true)
      await match.step(3)
      expect(drawingMatches(match)).toBe(true)
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('orçamento do desenho: o ponto seguinte é recusado, a tela avisa e limpar libera', async () => {
    const match = await open('cooperative')
    try {
      let refused: string | null = null
      for (let index = 0; index <= TURTLE_DRAWING_BUDGET; index++) {
        const operation = match.action(1, 'marcar')
        await match.step(7)
        const state = match.actionState(1, operation)
        if (index < TURTLE_DRAWING_BUDGET) expect(state).toBe('accepted')
        else refused = state
        if (index % 6 === 5) await hold(match, 1, 'ArrowRight', 2)
      }
      expect(refused).toBe('refused')
      expect(match.entities(1, 'ponto')).toHaveLength(TURTLE_DRAWING_BUDGET)
      expect(drawingMatches(match)).toBe(true)
      for (const slot of [1, 2, 3, 4] as const)
        expect(match.seat(slot).screen.renderer.presentation.inspect().notice).toContain(
          'chegou ao limite',
        )
      await press(match, 3, 'l', 7)
      expect(match.entities(1, 'ponto')).toHaveLength(0)
      for (const slot of [1, 2, 3, 4] as const) {
        const contents = match.seat(slot).screen.renderer.presentation.inspect()
        expect(contents.notice).toBeNull()
        expect(contents.strokes).toEqual([])
      }
      // Liberou: o próximo ponto volta a valer.
      const operation = match.action(1, 'marcar')
      await match.step(7)
      expect(match.actionState(1, operation)).toBe('accepted')
      expect(drawingMatches(match)).toBe(true)
    } finally {
      await match.close()
    }
  }, 180_000)

  test('privacidade: a pista de cada um aparece só na própria tela', async () => {
    const match = await open('cooperative')
    try {
      await match.step(32)
      for (const slot of [1, 2, 3, 4] as const) {
        const own = match
          .state(slot)
          .privateState.entities.find((entity) => entity.ownerSlot === slot)
        const clue = own?.fields.find((field) => field.fieldId === 'segredo')?.value as
          | { kind: 'choice'; id: number }
          | undefined
        expect(clue?.kind).toBe('choice')
        const hud = match.seat(slot).screen.renderer.presentation.inspect().hud
        expect(hud.filter((line) => line.startsWith('Sua pista'))).toEqual([
          `Sua pista: ${clue!.id + 1}`,
        ])
        // O estado privado de uma vaga só tem as entidades dela.
        expect(
          match.state(slot).privateState.entities.every((entity) => entity.ownerSlot === slot),
        ).toBe(true)
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('estado pessoal: câmera e escolha mudam só esta tela e não viram comando', async () => {
    const match = await open('cooperative')
    try {
      const seat = match.seat(1)
      const sent = () => seat.view.current().actions.length
      const before = sent()
      seat.screen.key('c', 'keydown')
      seat.screen.key('c', 'keyup')
      seat.screen.key('x', 'keydown')
      seat.screen.key('x', 'keyup')
      expect(seat.adapter.collectInput(match.room.stats().tick + 1)).toEqual([])
      await match.step(2)
      expect(sent()).toBe(before)
      expect(seat.bridge.personal()).toMatchObject({ camera: 'seguir' })
      expect(seat.bridge.personal().selected).not.toBeNull()
      const view = seat.screen.renderer.presentation.inspect().view
      const [x, y] = toCanvas(turtleOf(match, 1).position)
      expect(view).toEqual({ zoom: 2, x, y })
      // As outras telas continuam no quadro inteiro.
      expect(match.seat(2).screen.renderer.presentation.inspect().view).toEqual({
        zoom: 1,
        x: 0,
        y: 0,
      })
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('gerações e referências antigas: handles mortos falham com o código certo', async () => {
    const match = await open('cooperative')
    try {
      const seat = match.seat(1)
      const handle = seat.bridge.findBoundEntity(1)!
      const kernelView = authorizedView(
        match.entities(1, 'tartaruga').find((turtle) => turtle.entityId === 1)!,
        match.state(1),
        new Map([
          ['tartaruga', 0],
          ['ponto', 1],
          ['alvo', 2],
          ['chegada', 3],
        ]),
      )
      expect(() => seat.bridge.createReplica(kernelView)).toThrow(
        expect.objectContaining({ code: 'ENTITY_ALREADY_BOUND' }),
      )
      expect(() => seat.bridge.applyReplica({ ...handle, localId: 999_999 }, kernelView)).toThrow(
        expect.objectContaining({ code: 'UNKNOWN_HANDLE' }),
      )
      // Nova camada na mesma tela: o handle de antes é de uma geração morta.
      seat.bridge.restart()
      expect(() => seat.bridge.applyReplica(handle, kernelView)).toThrow(
        expect.objectContaining({ code: 'STALE_HANDLE' }),
      )
      await match.step(2)
      expect(seat.bridge.findBoundEntity(1)).not.toBe(handle)
      expect(drawingMatches(match)).toBe(true)
      // Uma ponte antiga que ainda manda lotes na tela é ignorada (camada menor).
      const contents = seat.screen.renderer.presentation.inspect()
      expect(
        seat.screen.target.apply({
          version: 1,
          layer: 1,
          operations: [{ op: 'notice', text: 'velha' }],
        }),
      ).toBe('stale')
      expect(seat.screen.renderer.presentation.inspect()).toEqual(contents)
      // Pontos: limpar e marcar de novo trocam a geração das entidades sem sobrar réplica.
      await press(match, 1, ' ')
      await press(match, 1, 'l', 7)
      await press(match, 1, ' ')
      expect(drawingMatches(match)).toBe(true)
      expect(seat.bridge.counts().points).toBe(1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('pausa: a tecla apertada antes de pausar não vira ponto na volta', async () => {
    const match = await open('cooperative')
    try {
      const seat = match.seat(1)
      seat.screen.key(' ', 'keydown')
      seat.bridge.stop()
      expect(seat.adapter.collectInput(match.room.stats().tick + 1)).toEqual([])
      seat.screen.key(' ', 'keyup')
      seat.bridge.resume()
      await match.step(5)
      expect(match.entities(1, 'ponto')).toHaveLength(0)
      await press(match, 1, ' ')
      expect(match.entities(1, 'ponto')).toHaveLength(1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('cooperação: passar pelos alvos completa o objetivo da família', async () => {
    const match = await open('cooperative')
    try {
      // A tartaruga 1 sobe da sua posição até o alvo 20, logo acima.
      await hold(match, 1, 'ArrowUp', 70)
      const state = match.state(1).publicState
      expect(
        state.objectives.find((objective) => objective.objectiveId === 'alvos')?.progress,
      ).toBe(1)
      for (const slot of [1, 2, 3, 4] as const) {
        const contents = match.seat(slot).screen.renderer.presentation.inspect()
        expect(contents.hud.some((line) => line.includes('Alvos: 1'))).toBe(true)
        const target = contents.sprites.find(
          (sprite) =>
            sprite.label === 'Alvo' &&
            sprite.x === toCanvas([...TURTLE_LAYOUT.targets[0]!.at, 0])[0] &&
            sprite.y === toCanvas([...TURTLE_LAYOUT.targets[0]!.at, 0])[1],
        )
        expect(target?.color).toBe('#16a34a')
      }
    } finally {
      await match.close()
    }
  }, 120_000)

  test('turnos: só quem tem a vez marca, e passar troca a vez em todas as telas', async () => {
    const match = await open('turn-based')
    try {
      const current = match.state(1).publicState.currentPlayer
      expect(current).not.toBeNull()
      const other = ([1, 2, 3, 4] as const).find((slot) => slot !== current)!
      // Em ticks diferentes: duas criações no mesmo tick disputam a geração (achado registrado).
      const refused = match.action(other, 'marcar')
      await match.step(7)
      const accepted = match.action(current!, 'marcar')
      await match.step(7)
      expect(match.actionState(other, refused)).toBe('refused')
      expect(match.actionState(current!, accepted)).toBe('accepted')
      expect(match.entities(1, 'ponto')).toHaveLength(1)
      expect(drawingMatches(match)).toBe(true)
      await press(match, current!, 'Enter', 6)
      expect(match.state(1).publicState.currentPlayer).toBe(2)
      expect(match.seat(2).screen.renderer.presentation.inspect().hud[0]).toBe(
        'Sua vez de desenhar',
      )
      expect(match.seat(3).screen.renderer.presentation.inspect().hud[0]).toBe('Vez do Jogador 2')
    } finally {
      await match.close()
    }
  }, 120_000)

  test('competição: quem chega primeiro dá o resultado, igual nas quatro telas', async () => {
    const match = await open('competitive-action')
    try {
      // A tartaruga 2 sai de (-2, -4): vai para a direita e sobe até a chegada (0, 9).
      await hold(match, 2, 'ArrowRight', 15)
      await hold(match, 2, 'ArrowUp', 110)
      const state = match.state(1).publicState
      expect(state.finished).toBe(true)
      expect(state.winner).toBe(2)
      for (const slot of [1, 2, 3, 4] as const)
        expect(match.seat(slot).screen.renderer.presentation.inspect().hud[0]).toBe(
          'Fim: o Jogador 2 chegou primeiro',
        )
      expect(await hashes(match)).toHaveProperty('size', 1)
      // A sala segue viva depois do fim (o resultado sai uma vez só).
      await match.step(30)
      expect(match.room.stats().failure).toBeNull()
      expect(match.state(1).publicState.winner).toBe(2)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('a regra de tick que declara o resultado de novo é recusada naquele tick e a sala segue viva', async () => {
    const kernel = await qualifiedKernel()
    const lit = (value: unknown) => ({ kind: 'literal', value })
    const { declared } = await setup('competitive-action')
    // A mesma partida, com uma regra de tick que declara o resultado a cada tick depois do 5.
    const rules = {
      ...declared,
      actions: [
        ...declared.actions.filter((action) => action.id !== 'chegada'),
        {
          id: 'vencer',
          trigger: 'tick',
          allowedRoles: [],
          phaseIds: [],
          arguments: [],
          condition: { kind: 'binary', op: 'lte', left: lit(5), right: { kind: 'elapsed-ticks' } },
          effects: [{ kind: 'result', winner: lit({ kind: 'player-ref', slot: 3 }) }],
        },
      ],
    }
    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [1, 2, 3, 4], private: [1, 2, 3, 4, 5, 6, 7, 8] },
      simulationId: 'a0000000-0000-4000-8000-0000000039c1',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 1,
    })
    try {
      for (const slot of [1, 2, 3, 4]) await room.join(slot)
      await room.start()
      // Antes, o segundo resultado (partida já terminada) derrubava a sala inteira com
      // RUNTIME_BUDGET_EXCEEDED. Agora a regra automática que não pode valer é recusada naquele
      // tick, com os efeitos descartados, e informada uma vez ao operador; o resultado fica.
      for (let tick = 0; tick < 20; tick++) await room.step()
      expect(room.stats().failure).toBeNull()
      expect(room.view(1).current().confirmed?.publicState.winner).toBe(3)
    } finally {
      await room.dispose().catch(() => {})
    }
  }, 60_000)

  test('híbrido: cooperação, vez e ação competitiva em sequência, com as telas iguais ao kernel', async () => {
    const match = await open('hybrid')
    try {
      const phases = new Set<string>()
      for (let tick = 0; tick < 110; tick++) {
        await match.step()
        phases.add(match.state(1).publicState.phaseId)
        if (tick === 5) await press(match, 1, ' ', 1)
      }
      expect([...phases]).toEqual(['coop', 'turns', 'action'])
      expect(drawingMatches(match)).toBe(true)
      for (const slot of [1, 2, 3, 4] as const) expect(othersMatchKernel(match, slot)).toBe(true)
      expect(await hashes(match)).toHaveProperty('size', 1)
    } finally {
      await match.close()
    }
  }, 120_000)

  test('reinício da sala e sala nova: começam do quadro vazio, sem traços herdados', async () => {
    const first = await open('cooperative', 'a0000000-0000-4000-8000-0000000039a1')
    const initial = await publicHash(first.state(1).publicState)
    try {
      await press(first, 1, ' ')
      await press(first, 2, ' ')
      expect(first.entities(1, 'ponto')).toHaveLength(2)
      await first.reset()
      await first.step(2)
      expect(first.entities(1, 'ponto')).toHaveLength(0)
      for (const slot of [1, 2, 3, 4] as const)
        expect(first.seat(slot).screen.renderer.presentation.inspect().strokes).toEqual([])
    } finally {
      await first.close()
    }
    const fresh = await open('cooperative', 'a0000000-0000-4000-8000-0000000039a1')
    try {
      expect(await publicHash(fresh.state(1).publicState)).toBe(initial)
      expect(fresh.entities(1, 'ponto')).toHaveLength(0)
    } finally {
      await fresh.close()
    }
  }, 120_000)

  test('replay determinístico: as mesmas entradas dão o mesmo estado e o mesmo desenho', async () => {
    const run = async () => {
      const match = await open('cooperative', 'a0000000-0000-4000-8000-0000000039b1')
      try {
        await press(match, 1, ' ')
        await hold(match, 1, 'ArrowRight', 6)
        await press(match, 1, 'k')
        await press(match, 1, ' ')
        await hold(match, 3, 'ArrowUp', 4)
        await press(match, 3, ' ')
        return {
          hash: await publicHash(match.state(1).publicState),
          drawing: kernelDrawing(match.entities(1, 'ponto')),
          shown: match.seat(4).screen.renderer.presentation.inspect().strokes,
        }
      } finally {
        await match.close()
      }
    }
    const first = await run()
    const second = await run()
    expect(second.hash).toBe(first.hash)
    expect(second.drawing).toEqual(first.drawing)
    expect(second.shown.map((stroke) => stroke.points)).toEqual(
      first.shown.map((stroke) => stroke.points),
    )
    expect(first.drawing).toHaveLength(3)
  }, 180_000)
})

/** Linhas da criança (o renderizador pinta a cena dela com `stroke(path)`). */
function childStrokes(paint: ReturnType<typeof canvasPort.lastPaint>) {
  return paint.filter(
    (call) => call.name === 'stroke' && call.args.length === 1 && call.strokeStyle === CHILD_COLOR,
  ).length
}
