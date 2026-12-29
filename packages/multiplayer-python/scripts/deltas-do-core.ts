/**
 * MP-58: casos do delta do estado escritos pelo Core (`@sistemazero/core/multiplayer/snapshot-delta`)
 * para o pacote local conferir o `delta.py` (a mesma conta nos dois lados): cada caso tem a base, o
 * estado seguinte e o delta que o Core escreveu. O `testes/test_deltas.py` aplica o delta do Core
 * em Python e chega ao mesmo estado, e o delta que o Python escreve volta ao mesmo estado também.
 *
 * Os números saem como a física escreve: os de 32 bits (`Math.fround`), que vão em maiúscula, e os
 * de 64 bits (o giro do 2D, o que anda sem corpo), que vão inteiros. Só aritmética exata (nada de
 * seno, cosseno ou potência): o arquivo é conferido byte a byte nos três sistemas do CI.
 */
import type {
  ConfirmedSnapshot,
  EntityStateView,
  KernelEffect,
} from '@sistemazero/core/multiplayer'
import { encodeSnapshotDelta } from '@sistemazero/core/multiplayer/snapshot-delta'

/** Um gerador fixo: o arquivo sai igual em toda máquina. */
function sorteio(semente: number) {
  let estado = semente >>> 0
  return () => {
    estado = (Math.imul(estado, 1103515245) + 12345) >>> 0
    return estado / 2 ** 32
  }
}

function entidade(
  entityId: number,
  generation: number,
  numero: () => number,
  corpo: boolean,
): EntityStateView {
  const f32 = (valor: number) => Math.fround(valor)
  // O giro em 64 bits sem seno nem cosseno: o resultado delas muda no último algarismo entre
  // sistemas, e o arquivo tem de sair igual no Windows, no Linux e no macOS.
  const giro = numero() - 0.5
  return {
    entityId,
    generation,
    definitionId: entityId < 5 ? 'heroi' : entityId < 12 ? 'faisca' : 'moeda',
    ownerSlot: entityId < 5 ? (((entityId % 4) + 1) as 1 | 2 | 3 | 4) : null,
    position: corpo
      ? [f32(numero() * 200 - 100), f32(numero() * 0.01), 0]
      : [numero() * 50, (numero() - 0.5) / 30, 0],
    rotation: [0, 0, giro, 1 - giro / 3],
    fields: [
      { fieldId: 'pego', value: numero() > 0.5 },
      { fieldId: 'pontos', value: Math.round(numero() * 9) },
    ],
    playerBinding: entityId < 5,
    velocity: corpo ? [f32(numero() * 7 - 3.5), f32(-numero()), 0] : [0, 0, 0],
    angularVelocity: [0, 0, corpo ? f32(numero() - 0.5) : 0],
    transformEpoch: 1,
  }
}

function retrato(
  tick: number,
  entidades: EntityStateView[],
  efeitos: KernelEffect[],
): ConfirmedSnapshot {
  return {
    version: 1,
    simulationId: 'a0000000-0000-4000-8000-000000000058',
    processGeneration: 2,
    kernelHash: 'a'.repeat(64),
    rulesHash: 'b'.repeat(64),
    publicState: {
      version: 1,
      tick,
      revision: Math.floor(tick / 3),
      phaseId: 'jogo',
      mode: 'cooperative',
      currentPlayer: null,
      globals: [{ fieldId: 'placar', value: Math.floor(tick / 7) }],
      entities: entidades,
      players: [1, 2, 3, 4],
      teams: [{ teamId: 'turma', score: Math.floor(tick / 5), players: [1, 2, 3, 4] }],
      objectives: [],
      round: 1,
      finished: false,
      winner: null,
      publicRng: { key: [1, 2, 3, 4, 5, 6, 7, 8], position: [Math.floor(tick / 4), 0] },
      phaseStartedTick: 0,
      turnDeadlineTick: null,
      seatEpochs: [1, 2, 3, 4].map((slot) => ({ playerSlot: slot as 1, epoch: 1 })),
      admissionOpen: false,
      roundReady: true,
      hostSlot: 1,
      winnerSeatEpoch: null,
    },
    privateState: {
      version: 1,
      tick,
      revision: Math.floor(tick / 3),
      playerSlot: 1,
      entities: entidades.filter((item) => item.ownerSlot === 1),
      seatEpoch: 1,
      lastInputSeq: tick,
    },
    effects: efeitos,
    outcomes: [],
  }
}

export interface CasoDeDelta {
  base: ConfirmedSnapshot
  seguinte: ConfirmedSnapshot
  delta: unknown
}

/** Uma partida curta: entidades que se mexem, que param, que nascem, que somem e que renascem. */
export function casosDeDelta(): CasoDeDelta[] {
  const numero = sorteio(58)
  const casos: CasoDeDelta[] = []
  let geracoes = new Map<number, number>()
  let vivas = [1, 2, 3, 4, 5, 6, 12, 13, 14]
  let anterior = retrato(
    2,
    vivas.map((id) => entidade(id, 1, numero, id < 12)),
    [],
  )
  for (let tick = 4; tick <= 80; tick += 2) {
    // Algumas faíscas somem, nascem ou renascem (outra geração); as moedas quase nunca mudam.
    if (tick % 10 === 0) vivas = vivas.filter((id) => id !== 6)
    if (tick % 10 === 4 && !vivas.includes(6)) vivas = [...vivas, 6].sort((a, b) => a - b)
    if (tick % 14 === 0) geracoes = new Map(geracoes).set(5, (geracoes.get(5) ?? 1) + 1)
    const antes = new Map(anterior.publicState.entities.map((item) => [item.entityId, item]))
    const entidades = vivas.map((id) => {
      const velha = antes.get(id)
      const geracao = geracoes.get(id) ?? 1
      if (velha && velha.generation === geracao && (id >= 12 || numero() < 0.2)) return velha
      return entidade(id, geracao, numero, id < 12)
    })
    const efeitos: KernelEffect[] =
      tick % 12 === 0
        ? [
            {
              effectId: `e-${tick}`,
              tick,
              seatEpoch: null,
              recipient: null,
              kind: 'score',
              subjectId: 'turma',
              entityId: null,
            } as unknown as KernelEffect,
          ]
        : []
    const seguinte = retrato(tick, entidades, efeitos)
    const delta = encodeSnapshotDelta(anterior, seguinte)
    if (!delta) throw new Error(`O Core não escreveu o delta do tick ${tick}.`)
    casos.push({ base: anterior, seguinte, delta })
    anterior = seguinte
  }
  return casos
}
