import { describe, expect, test } from 'bun:test'
import { type KernelEffect, type PlayerInput, validateRules } from '@sistemazero/core/multiplayer'
import {
  type PgzeroPresentationBatch,
  type PgzeroPresentationInput,
  readPgzeroPresentationBatch,
} from '../../../runtime/python/pgzero/presentationProtocol'
import type {
  AuthorizedEntityView,
  ParticipantState,
  RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import {
  PGZERO_APPEARANCE,
  PGZERO_DEFINITIONS,
  PGZERO_PRIVATE_FIELD,
  PGZERO_TEAMS,
} from './__fixtures__/pgzero/appearance'
import { PGZERO_LAYOUT, PGZERO_PALETTE, pgzeroRules } from './__fixtures__/pgzero/rules'
import { PYTHON_PGZERO_PRESENTATION } from './pythonPgzeroPresentation'
import {
  createPythonPgzeroRuntimeBridge,
  PGZERO_INTENT_INTERVAL_MS,
  type PythonPgzeroBridgeOptions,
  pythonPgzeroShapes,
} from './pythonPgzeroRuntimeBridge'

const checked = validateRules(pgzeroRules('cooperative'))
if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
const rules = checked.value
const controls = simulatorControls(rules)
const shapes = pythonPgzeroShapes(rules)
const SCALE = PYTHON_PGZERO_PRESENTATION.unitsPerKernelUnit

function clock() {
  let time = 10_000
  const timers = new Map<number, { at: number; run(): void }>()
  let next = 1
  return {
    now: () => time,
    setTimer(run: () => void, ms: number) {
      const id = next++
      timers.set(id, { at: time + ms, run })
      return id
    },
    clearTimer(id: unknown) {
      timers.delete(id as number)
    },
    advance(ms: number) {
      const end = time + ms
      for (;;) {
        const due = [...timers]
          .filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        timers.delete(due[0])
        time = Math.max(time, due[1].at)
        due[1].run()
      }
      time = end
    },
    pending: () => timers.size,
  }
}

function fakeTarget(options: { fail?: boolean; slow?: boolean } = {}) {
  const batches: PgzeroPresentationBatch[] = []
  const inputListeners = new Set<(input: PgzeroPresentationInput) => void>()
  const waiting: (() => void)[] = []
  return {
    batches,
    send(input: PgzeroPresentationInput) {
      for (const listener of inputListeners) listener(input)
    },
    key(key: string, down = true) {
      for (const listener of inputListeners) listener({ kind: 'key', key, down })
    },
    release() {
      for (const done of waiting.splice(0)) done()
    },
    listeners: () => inputListeners.size,
    target: {
      apply(batch: PgzeroPresentationBatch) {
        // O mesmo caminho do quadro: o lote atravessa como dado e é validado de novo.
        batches.push(readPgzeroPresentationBatch(JSON.parse(JSON.stringify(batch))))
        if (options.fail) throw new Error('quadro fechado')
        if (options.slow) return new Promise<void>((done) => waiting.push(done))
      },
      subscribeInput(listener: (input: PgzeroPresentationInput) => void) {
        inputListeners.add(listener)
        return () => inputListeners.delete(listener)
      },
    },
  }
}

function bridgeOn(
  port: ReturnType<typeof fakeTarget>,
  change: Partial<PythonPgzeroBridgeOptions> = {},
  errors: unknown[] = [],
) {
  return createPythonPgzeroRuntimeBridge({
    target: port.target,
    definitions: PGZERO_DEFINITIONS,
    appearance: PGZERO_APPEARANCE,
    shapes,
    palette: PGZERO_PALETTE,
    descriptor: PYTHON_PGZERO_PRESENTATION,
    controls,
    teams: PGZERO_TEAMS,
    privateField: PGZERO_PRIVATE_FIELD,
    onError: (error) => errors.push(error),
    ...change,
  })
}

const shipView = (
  entityId: number,
  owner: number,
  position: [number, number],
  owned = false,
  extra: Record<string, number | boolean> = {},
): AuthorizedEntityView => ({
  entityId,
  ownerSlot: owner,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  presentation: {
    kind: 0,
    owned,
    'field.estrelas': 0,
    'field.turbo': false,
    ...(owned ? { 'private.ficha': 2 } : {}),
    ...extra,
  },
})
const starView = (entityId: number, position: [number, number]): AuthorizedEntityView => ({
  entityId,
  ownerSlot: null,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  presentation: { kind: 1, owned: false },
})

/** O estado final de cada ator nos lotes (por id). */
function actors(batches: readonly PgzeroPresentationBatch[]) {
  const shown = new Map<
    number,
    Extract<PgzeroPresentationBatch['operations'][number], { op: 'actor' }>
  >()
  let layer = 0
  for (const batch of batches) {
    if (batch.layer > layer) {
      shown.clear()
      layer = batch.layer
    }
    for (const operation of batch.operations) {
      if (operation.op === 'actor') shown.set(operation.id, operation)
      if (operation.op === 'actor-remove') shown.delete(operation.id)
    }
  }
  return [...shown.values()]
}
const hudOf = (batches: readonly PgzeroPresentationBatch[]) =>
  batches
    .flatMap((batch) => batch.operations)
    .filter((operation) => operation.op === 'hud')
    .at(-1)

/** Um estado confirmado mínimo para a ponte (só o que ela lê). */
function participant(
  change: {
    slot?: number
    owners?: (number | null)[]
    teams?: [string, number][]
    progress?: number
    mode?: string
    currentPlayer?: number | null
    finished?: boolean
    winner?: number | null
  } = {},
) {
  return {
    publicState: {
      mode: change.mode ?? 'cooperative',
      currentPlayer: change.currentPlayer ?? null,
      finished: change.finished ?? false,
      winner: change.winner ?? null,
      teams: (change.teams ?? []).map(([teamId, score]) => ({ teamId, score, players: [] })),
      objectives:
        change.progress === undefined
          ? []
          : [{ objectiveId: 'estrelas', progress: change.progress, target: 6, completed: false }],
      entities: (change.owners ?? [1, 2]).map((ownerSlot, index) => ({
        entityId: index + 1,
        definitionId: 'nave',
        ownerSlot,
      })),
    },
    privateState: { playerSlot: change.slot ?? 1, entities: [] },
  } as unknown as ParticipantState
}

const effect = (
  effectId: string,
  kind: KernelEffect['kind'],
  value: KernelEffect['value'],
  change: Partial<KernelEffect> = {},
): KernelEffect =>
  ({
    effectId,
    tick: 1,
    seatEpoch: null,
    recipient: null,
    kind,
    subjectId: null,
    entityId: null,
    value,
    ...change,
  }) as KernelEffect

describe('ponte do Pygame Zero', () => {
  test('revisão: o placar de um pacote recusado pelo adaptador não aparece', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      const ship = bridge.createReplica(shipView(1, 1, [0, 0], true))
      await bridge.flush()
      // O estado passou na conferência da ponte, mas o adaptador o recusou depois (efeitos ou
      // réplicas inválidos): nenhuma réplica foi aplicada com ele.
      bridge.validateState(participant({ teams: [['familia', 5]], finished: true, winner: 3 }))
      await bridge.flush()
      expect(JSON.stringify(port.batches)).not.toContain('Fim: o Jogador 3 venceu')
      expect(JSON.stringify(port.batches)).not.toContain('Família: 5')
      // O pacote seguinte é aplicado de verdade: o placar dele aparece.
      bridge.validateState(participant({ teams: [['familia', 6]] }))
      bridge.applyReplica(ship, shipView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(JSON.stringify(hudOf(port.batches))).toContain('Família: 6')
    } finally {
      bridge.dispose()
    }
  })

  test('revisão: uma aparência fora do protocolo é recusada já na criação da ponte', () => {
    const port = fakeTarget()
    const invalid = (change: Partial<PythonPgzeroBridgeOptions>) =>
      expect(() => bridgeOn(port, change)).toThrow(
        expect.objectContaining({ code: 'PRESENTATION_INVALID' }),
      )
    invalid({
      appearance: [{ role: 'item', color: '#facc15', label: 'Estrela dourada do castelo' }],
    })
    invalid({ appearance: [{ role: 'item', color: '#facc15', image: '../segredo.png' }] })
    invalid({ appearance: [{ role: 'player', image: 'images/nave.exe' }] })
    invalid({ teams: { familia: 'x'.repeat(70) } })
    invalid({ privateField: { id: 'ficha', label: 'linha\nquebrada' } })
  })

  test('revisão: botões e câmera também pela interface da tela (sem teclado)', () => {
    const time = clock()
    const port = fakeTarget()
    const bridge = bridgeOn(port, { clock: time })
    const inputs: PlayerInput[] = []
    try {
      bridge.subscribeInput((input) => inputs.push(input))
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      expect(bridge.press('turbo')).toBe(true)
      // Só as ações sem argumentos que as regras têm.
      expect(bridge.press('passar')).toBe(false)
      expect(bridge.press('move')).toBe(false)
      expect(inputs.map((input) => input.action)).toEqual(['turbo'])
      bridge.toggleCamera()
      expect(bridge.personal()).toEqual({ camera: 'seguir' })
      expect(inputs).toHaveLength(1)
    } finally {
      bridge.dispose()
    }
  })

  test('revisão: descartar a ponte tira a partida da tela (camada nova e vazia)', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    bridge.createReplica(shipView(1, 1, [0, 0], true))
    await bridge.flush()
    const layer = port.batches.at(-1)!.layer
    bridge.dispose()
    await new Promise((done) => setTimeout(done, 0))
    const last = port.batches.at(-1)!
    expect(last.layer).toBeGreaterThan(layer)
    expect(last.operations).toEqual([])
  })

  test('revisão: o ângulo vai de −180 a 180 graus', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      // Um quaternion de 350° (o mesmo giro de −10°).
      const half = (350 * Math.PI) / 360
      bridge.createReplica({
        ...shipView(1, 1, [0, 0], true),
        rotation: [0, 0, Math.sin(half), Math.cos(half)],
      })
      await bridge.flush()
      expect(actors(port.batches)[0]!.angle).toBeCloseTo(-10, 5)
    } finally {
      bridge.dispose()
    }
  })

  test('revisão: com vez, placar, objetivo e ficha, a câmera continua no placar', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      bridge.validateState(
        participant({
          mode: 'turn-based',
          currentPlayer: 1,
          teams: [['familia', 2]],
          progress: 2,
        }),
      )
      bridge.applyReplica(bridge.findBoundEntity(1)!, shipView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(hudOf(port.batches)).toEqual({
        op: 'hud',
        lines: ['Sua vez', 'Família: 2 · Objetivo: 2/6', 'Sua ficha: Ficha 3', 'Câmera: quadro'],
      })
    } finally {
      bridge.dispose()
    }
  })

  test('revisão: depois de parar, a próxima intenção também espera o intervalo', () => {
    const time = clock()
    const port = fakeTarget()
    const bridge = bridgeOn(port, { clock: time })
    const inputs: PlayerInput[] = []
    try {
      bridge.subscribeInput((input) => inputs.push(input))
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      time.advance(100)
      port.key('ArrowUp')
      time.advance(100)
      bridge.stop()
      bridge.resume()
      const count = inputs.length
      port.key('ArrowDown')
      expect(inputs).toHaveLength(count)
      time.advance(PGZERO_INTENT_INTERVAL_MS)
      expect(inputs).toHaveLength(count + 1)
    } finally {
      bridge.dispose()
    }
  })

  test('só apresenta regras 2D do Pygame Zero, com paleta e cores válidas', () => {
    const port = fakeTarget()
    expect(() =>
      bridgeOn(port, { descriptor: { ...PYTHON_PGZERO_PRESENTATION, engineId: 'python-turtle' } }),
    ).toThrow(expect.objectContaining({ code: 'ENGINE_MISMATCH' }))
    expect(() => bridgeOn(port, { palette: ['red'] })).toThrow(
      expect.objectContaining({ code: 'PRESENTATION_INVALID' }),
    )
    expect(() => bridgeOn(port, { appearance: [{ role: 'item', color: 'amarelo' }] })).toThrow(
      expect.objectContaining({ code: 'PRESENTATION_INVALID' }),
    )
  })

  test('o tamanho vem do collider das regras, não da imagem', async () => {
    expect(shapes).toEqual([
      { shape: 'box', halfWidth: PGZERO_LAYOUT.shipHalf[0], halfHeight: PGZERO_LAYOUT.shipHalf[1] },
      {
        shape: 'circle',
        halfWidth: PGZERO_LAYOUT.starRadius,
        halfHeight: PGZERO_LAYOUT.starRadius,
      },
      {
        shape: 'box',
        halfWidth: PGZERO_LAYOUT.hazardHalf[0],
        halfHeight: PGZERO_LAYOUT.hazardHalf[1],
      },
    ])
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      bridge.createReplica(shipView(1, 1, [2, 1], true))
      bridge.createReplica(starView(20, [-3, 5]))
      await bridge.flush()
      const [ship, star] = actors(port.batches)
      // Kernel → tela: x igual, y invertido; 32 pixels por unidade.
      expect(ship).toMatchObject({
        x: 2 * SCALE,
        y: -1 * SCALE,
        w: 2 * PGZERO_LAYOUT.shipHalf[0] * SCALE,
        h: 2 * PGZERO_LAYOUT.shipHalf[1] * SCALE,
        image: 'images/nave.png',
        label: 'Jogador 1',
        ring: '#facc15',
        color: PGZERO_PALETTE[0],
        pattern: 'solid',
        move: 'snap',
      })
      expect(star).toMatchObject({ shape: 'circle', w: 0.8 * SCALE, h: 0.8 * SCALE, image: null })
      // Sem collider declarado, a ponte recusa (o tamanho não pode sair da imagem).
      const noCollider = bridgeOn(fakeTarget(), { shapes: [null, null, null] })
      expect(() => noCollider.createReplica(shipView(1, 1, [0, 0]))).toThrow(
        expect.objectContaining({ code: 'PRESENTATION_INVALID' }),
      )
      noCollider.dispose()
    } finally {
      bridge.dispose()
    }
  })

  test('cada vaga tem cor, padrão e nome próprios: a cor nunca é o único sinal', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      for (const slot of [1, 2, 3, 4]) bridge.createReplica(shipView(slot, slot, [slot, 0]))
      await bridge.flush()
      const shown = actors(port.batches)
      expect(new Set(shown.map((actor) => actor.pattern)).size).toBe(4)
      expect(shown.map((actor) => actor.label)).toEqual([
        'Jogador 1',
        'Jogador 2',
        'Jogador 3',
        'Jogador 4',
      ])
    } finally {
      bridge.dispose()
    }
  })

  test('só sai o que mudou; a pose desliza, e o teleporte ou o respawn pulam', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      const ship = bridge.createReplica(shipView(1, 1, [0, 0], true))
      await bridge.flush()
      const sent = port.batches.length
      // O mesmo estado de novo: nada sai.
      bridge.applyReplica(ship, shipView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(port.batches).toHaveLength(sent)
      bridge.applyReplica(ship, shipView(1, 1, [0.25, 0], true))
      await bridge.flush()
      expect(actors(port.batches)[0]).toMatchObject({ x: 8, move: 'glide' })
      // Um salto grande numa atualização (respawn) pula, sem deslizar pelo caminho.
      bridge.applyReplica(ship, shipView(1, 1, [-6, 3], true))
      await bridge.flush()
      expect(actors(port.batches)[0]).toMatchObject({ x: -6 * SCALE, move: 'snap' })
      // O efeito de teleporte também força o pulo, mesmo num passo curto.
      bridge.applyReplica(ship, shipView(1, 1, [-5.5, 3], true))
      bridge.presentEffect(effect('t1', 'teleport', null, { entityId: 1 }))
      await bridge.flush()
      expect(actors(port.batches)[0]).toMatchObject({ x: -5.5 * SCALE, move: 'snap' })
    } finally {
      bridge.dispose()
    }
  })

  test('teclado e toque saem como intenção, no máximo 30 por segundo', () => {
    const time = clock()
    const port = fakeTarget()
    const bridge = bridgeOn(port, { clock: time })
    const inputs: PlayerInput[] = []
    try {
      bridge.subscribeInput((input) => inputs.push(input))
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      // Teclas trocando a cada milissegundo por um segundo inteiro (um jogo a 1000 quadros).
      const keys = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']
      for (let ms = 0; ms < 1000; ms++) {
        port.key(keys[ms % 4]!, true)
        port.key(keys[(ms + 3) % 4]!, false)
        time.advance(1)
      }
      expect(inputs.length).toBeGreaterThan(5)
      expect(inputs.length).toBeLessThanOrEqual(31)
      for (const [index, input] of inputs.entries())
        if (index > 0) expect(input.seq).toBeGreaterThan(inputs[index - 1]!.seq)
      // A última direção vence: depois de soltar tudo, a última intenção é parar.
      for (const key of keys) port.key(key, false)
      time.advance(PGZERO_INTENT_INTERVAL_MS * 2)
      expect(inputs.at(-1)).toMatchObject({ action: 'move', values: [0, 0] })
      // O toque: a direção normalizada do próprio ator até o dedo (y da tela desce, o do kernel sobe).
      inputs.length = 0
      time.advance(100)
      port.send({ kind: 'pointer', x: 100, y: -100, down: true })
      expect(inputs.at(-1)).toMatchObject({ action: 'move', values: [0.71, 0.71] })
      // Perto demais do próprio ator não move.
      time.advance(100)
      port.send({ kind: 'pointer', x: 3, y: 2, down: true })
      expect(inputs.at(-1)).toMatchObject({ values: [0, 0] })
      port.send({ kind: 'pointer', x: 3, y: 2, down: false })
      expect(bridge.counts().intents).toBeGreaterThan(inputs.length)
    } finally {
      bridge.dispose()
    }
  })

  test('botões esperam a vez, sem repetir o que já espera; só os que as regras têm', () => {
    const time = clock()
    const port = fakeTarget()
    const bridge = bridgeOn(port, { clock: time })
    const inputs: PlayerInput[] = []
    try {
      bridge.subscribeInput((input) => inputs.push(input))
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      port.key(' ')
      // Duas pressões enquanto a primeira acabou de sair: uma espera, a outra é a mesma.
      for (const _ of [1, 2]) {
        port.key(' ', false)
        port.key(' ')
      }
      // `Enter` = `passar`: o modo cooperativo não tem essa ação.
      port.key('Enter')
      port.key('ArrowLeft')
      expect(inputs.map((input) => input.action)).toEqual(['turbo'])
      time.advance(PGZERO_INTENT_INTERVAL_MS)
      expect(inputs.map((input) => input.action)).toEqual(['turbo', 'turbo'])
      time.advance(PGZERO_INTENT_INTERVAL_MS)
      expect(inputs.map((input) => input.action)).toEqual(['turbo', 'turbo', 'move'])
      time.advance(PGZERO_INTENT_INTERVAL_MS * 4)
      expect(inputs).toHaveLength(3)
    } finally {
      bridge.dispose()
    }
  })

  test('soltar com modificador, perder o foco, parar, reiniciar e descartar não deixam tecla presa', () => {
    const time = clock()
    const port = fakeTarget()
    const bridge = bridgeOn(port, { clock: time })
    const inputs: PlayerInput[] = []
    const lifecycle: RuntimeLifecycleEvent[] = []
    try {
      bridge.subscribeInput((input) => inputs.push(input))
      bridge.subscribeLifecycle((event) => lifecycle.push(event))
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      // A soltura com Shift chega com o nome em maiúscula: a ponte compara sem caixa.
      port.key('d')
      port.key('D', false)
      time.advance(PGZERO_INTENT_INTERVAL_MS)
      expect(inputs.at(-1)).toMatchObject({ values: [0, 0] })
      // Parar zera na hora, antes do aviso.
      time.advance(100)
      port.key('ArrowUp')
      expect(inputs.at(-1)).toMatchObject({ values: [0, 1] })
      bridge.stop()
      expect(inputs.at(-1)).toMatchObject({ values: [0, 0] })
      expect(lifecycle).toEqual(['stop'])
      // Parado, nada novo sai.
      const count = inputs.length
      port.key('ArrowLeft')
      time.advance(100)
      expect(inputs).toHaveLength(count)
      bridge.resume()
      time.advance(100)
      port.send({ kind: 'pointer', x: -100, y: 0, down: true })
      expect(inputs.at(-1)).toMatchObject({ values: [-1, 0] })
      bridge.restart()
      expect(inputs.at(-1)).toMatchObject({ values: [0, 0] })
      expect(lifecycle).toEqual(['stop', 'restart'])
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      time.advance(100)
      port.key('ArrowRight')
      expect(inputs.at(-1)).toMatchObject({ values: [1, 0] })
      bridge.dispose()
      expect(inputs.at(-1)).toMatchObject({ values: [0, 0] })
      expect(lifecycle.at(-1)).toBe('dispose')
      expect(port.listeners()).toBe(0)
      expect(time.pending()).toBe(0)
    } finally {
      bridge.dispose()
    }
  })

  test('placar pelo estado confirmado: o mesmo estado de novo não soma; o privado só no do dono', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      const own = bridge.createReplica(shipView(1, 1, [0, 0], true))
      bridge.createReplica(shipView(2, 2, [1, 0], false))
      /** Como o adaptador faz: confere o estado e aplica as réplicas dele. */
      const apply = (state: ParticipantState) => {
        bridge.validateState(state)
        bridge.applyReplica(own, shipView(1, 1, [0, 0], true))
      }
      // O mesmo estado e o mesmo efeito três vezes (reconexão, pacote repetido): uma vez só.
      for (let index = 0; index < 3; index++) {
        bridge.validateState(participant({ teams: [['familia', 1]], progress: 1 }))
        bridge.presentEffect(effect('s1', 'score', 1, { subjectId: 'familia' }))
      }
      await bridge.flush()
      expect(hudOf(port.batches)).toEqual({
        op: 'hud',
        lines: ['Família: 1 · Objetivo: 1/6', 'Sua ficha: Ficha 3', 'Câmera: quadro'],
      })
      apply(participant({ teams: [['familia', 1]], progress: 1, finished: true, winner: 2 }))
      await bridge.flush()
      expect(hudOf(port.batches)?.op === 'hud' && hudOf(port.batches)?.lines[0]).toBe(
        'Fim: o Jogador 2 venceu',
      )
      const notices = port.batches
        .flatMap((batch) => batch.operations)
        .filter((op) => op.op === 'notice')
      expect(notices.at(-1)).toEqual({ op: 'notice', text: 'Fim: o Jogador 2 venceu' })
      // A vez: a própria tela diz "Sua vez"; as outras, de quem é.
      apply(participant({ mode: 'turn-based', currentPlayer: 1 }))
      await bridge.flush()
      expect(hudOf(port.batches)?.op === 'hud' && hudOf(port.batches)?.lines[0]).toBe('Sua vez')
      apply(participant({ mode: 'turn-based', currentPlayer: 2 }))
      await bridge.flush()
      expect(hudOf(port.batches)?.op === 'hud' && hudOf(port.batches)?.lines[0]).toBe(
        'Vez do Jogador 2',
      )
      // A tela de outra pessoa nunca recebe a ficha de ninguém.
      const other = fakeTarget()
      const theirs = bridgeOn(other)
      theirs.createReplica(shipView(1, 1, [0, 0], false))
      theirs.createReplica(shipView(2, 2, [1, 0], true, { 'private.ficha': 0 }))
      await theirs.flush()
      expect(JSON.stringify(other.batches)).toContain('Sua ficha: Ficha 1')
      expect(JSON.stringify(other.batches)).not.toContain('Sua ficha: Ficha 3')
      theirs.dispose()
    } finally {
      bridge.dispose()
    }
  })

  test('privado mostra o valor confirmado e o rótulo declarado, sem presumir ids sequenciais', async () => {
    // As escolhas vêm das mesmas regras validadas que alimentam a partida.
    // Números e booleanos são valores, não índices de uma lista.
    for (const entry of [
      { id: 'saldo', label: 'Saldo', value: 9, expected: 'Saldo: 9' },
      { id: 'pronto', label: 'Pronto', value: true, expected: 'Pronto: sim' },
      { id: 'pronto', label: 'Pronto', value: false, expected: 'Pronto: não' },
      { id: 'ficha', label: 'Sua ficha', value: 2, expected: 'Sua ficha: Ficha 3' },
    ]) {
      const port = fakeTarget()
      const bridge = bridgeOn(port, { privateField: { id: entry.id, label: entry.label } })
      try {
        bridge.createReplica(shipView(1, 1, [0, 0], true, { [`private.${entry.id}`]: entry.value }))
        await bridge.flush()
        expect(hudOf(port.batches)?.lines).toContain(entry.expected)
      } finally {
        bridge.dispose()
      }
    }
  })

  test('a câmera é desta tela e nunca vira comando', async () => {
    const time = clock()
    const port = fakeTarget()
    const bridge = bridgeOn(port, { clock: time })
    const inputs: PlayerInput[] = []
    try {
      bridge.subscribeInput((input) => inputs.push(input))
      bridge.createReplica(shipView(1, 1, [2, 1], true))
      port.key('c')
      await bridge.flush()
      expect(bridge.personal()).toEqual({ camera: 'seguir' })
      const view = port.batches
        .flatMap((batch) => batch.operations)
        .filter((op) => op.op === 'view')
      expect(view.at(-1)).toEqual({ op: 'view', zoom: 2, x: 2 * SCALE, y: -1 * SCALE })
      expect(inputs).toEqual([])
    } finally {
      bridge.dispose()
    }
  })

  test('handles têm motor e geração; nada depois do descarte', () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    const handle = bridge.createReplica(shipView(1, 1, [0, 0], true))
    expect(() => bridge.createReplica(shipView(1, 1, [0, 0]))).toThrow(
      expect.objectContaining({ code: 'ENTITY_ALREADY_BOUND' }),
    )
    expect(() =>
      bridge.applyReplica({ ...handle, engineId: 'python-turtle' }, shipView(1, 1, [0, 0])),
    ).toThrow(expect.objectContaining({ code: 'ENGINE_MISMATCH' }))
    expect(() => bridge.applyReplica({ ...handle }, shipView(1, 1, [0, 0]))).toThrow(
      expect.objectContaining({ code: 'UNKNOWN_HANDLE' }),
    )
    bridge.restart()
    expect(() => bridge.applyReplica(handle, shipView(1, 1, [0, 0]))).toThrow(
      expect.objectContaining({ code: 'STALE_HANDLE' }),
    )
    let reentered = 0
    bridge.subscribeLifecycle((event) => {
      if (event === 'dispose') {
        reentered++
        bridge.dispose()
      }
    })
    bridge.dispose()
    expect(reentered).toBe(1)
    expect(() => bridge.createReplica(shipView(2, 2, [0, 0]))).toThrow(
      expect.objectContaining({ code: 'DETACHED' }),
    )
    expect(() => bridge.presentEffect(effect('x', 'score', 1))).toThrow(
      expect.objectContaining({ code: 'DETACHED' }),
    )
  })

  test('um lote por vez com alvo lento; um lote recusado recomeça a camada com tudo', async () => {
    const slow = fakeTarget({ slow: true })
    const bridge = bridgeOn(slow)
    try {
      const ship = bridge.createReplica(shipView(1, 1, [0, 0], true))
      await new Promise((done) => setTimeout(done, 0))
      expect(slow.batches).toHaveLength(1)
      for (let i = 1; i <= 20; i++) bridge.applyReplica(ship, shipView(1, 1, [i * 0.1, 0], true))
      await new Promise((done) => setTimeout(done, 0))
      expect(slow.batches).toHaveLength(1)
      slow.release()
      await new Promise((done) => setTimeout(done, 0))
      // As 20 mudanças viraram um lote, com a pose mais nova.
      expect(slow.batches).toHaveLength(2)
      expect(actors(slow.batches)[0]).toMatchObject({ x: 2 * SCALE })
      slow.release()
    } finally {
      bridge.dispose()
    }
    const errors: unknown[] = []
    const failing = fakeTarget({ fail: true })
    const broken = bridgeOn(failing, {}, errors)
    try {
      const ship = broken.createReplica(shipView(1, 1, [0, 0], true))
      broken.createReplica(starView(20, [1, 1]))
      await broken.flush()
      expect(errors).toHaveLength(1)
      const firstLayer = failing.batches[0]!.layer
      broken.validateState(participant({ teams: [['familia', 1]] }))
      broken.applyReplica(ship, shipView(1, 1, [0, 0], true))
      await broken.flush()
      const resent = failing.batches.at(-1)!
      expect(resent.layer).toBeGreaterThan(firstLayer)
      expect(resent.operations.filter((operation) => operation.op === 'actor')).toHaveLength(2)
    } finally {
      broken.dispose()
    }
  })

  test('valida o estado: uma nave por dono, com dono', () => {
    const bridge = bridgeOn(fakeTarget())
    const state = (owners: (number | null)[]) => participant({ owners })
    expect(() => bridge.validateState(state([1, 2]))).not.toThrow()
    expect(() => bridge.validateState(state([1, 1]))).toThrow(
      expect.objectContaining({ code: 'STATE_INVALID' }),
    )
    expect(() => bridge.validateState(state([null]))).toThrow(
      expect.objectContaining({ code: 'STATE_INVALID' }),
    )
    bridge.dispose()
  })

  test('sala nova zera o placar; nova execução o mantém', async () => {
    const port = fakeTarget()
    const bridge = bridgeOn(port)
    try {
      const ship = bridge.createReplica(shipView(1, 1, [0, 0], true))
      bridge.validateState(participant({ teams: [['familia', 2]] }))
      bridge.applyReplica(ship, shipView(1, 1, [0, 0], true))
      // Nova execução: o adaptador recria as réplicas; o placar continua.
      bridge.restart()
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(JSON.stringify(hudOf(port.batches))).toContain('Família: 2')
      bridge.clear()
      await bridge.flush()
      expect(JSON.stringify(hudOf(port.batches))).not.toContain('Família')
      bridge.validateState(participant({ teams: [['familia', 0]] }))
      bridge.createReplica(shipView(1, 1, [0, 0], true))
      await bridge.flush()
      expect(JSON.stringify(hudOf(port.batches))).toContain('Família: 0')
    } finally {
      bridge.dispose()
    }
  })
})
