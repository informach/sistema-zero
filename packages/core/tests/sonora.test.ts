import { expect, test } from 'bun:test'
import { createFaiscaGameState, parseFaiscaGameState } from '../src/activity-games'
import { arranjoSchema, cabeNaFaixa, novoArranjo, SONORA } from '../src/activity-games/sonora'
import {
  atividadeSonora,
  blocoSonora,
  type PedidoSonora,
} from '../src/activity-games/sonora-blocos'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import { AGE_BANDS } from '../src/age-bands/vocabulary'
import { isInteractiveBlock, publicInteractiveBlock } from '../src/learning'
import {
  evaluateLearningNoServidor,
  isFaiscaGameActivityCompleta,
} from '../src/learning/faisca-game-server'

for (const band of AGE_BANDS)
  test(`Sonora · aula e biblioteca · ${band}`, () => {
    const pedido: PedidoSonora = {
      id: 'batida',
      band,
      titulo: 'Crie uma batida',
      objetivo: 'ritmo',
      minimo: 2,
      pedido: 'Crie uma batida com dois passos.',
      dica: 'Use o bumbo duas vezes.',
      retorno: 'Você criou uma batida!',
    }
    const bloco = blocoSonora(pedido)
    expect(isInteractiveBlock(bloco)).toBe(true)
    expect(isFaiscaGameActivityCompleta(bloco.activity)).toBe(true)
    expect(JSON.stringify(publicInteractiveBlock(bloco))).not.toContain(pedido.retorno)
    const atividade = atividadeSonora(pedido)
    const estado = createFaiscaGameState(atividade.config)
    const play = estado.play
    if (play.mechanic !== 'sonora') throw Error('Mecânica incorreta')
    const a = play.arranjo
    if (SONORA[band].sequencia) a.seq.push([0, 1], [1, 0])
    else a.partes[0]?.bat.push(0, 1)
    expect(evaluateActivityInteraction(atividade, estado).result).toBe('not_yet')
    if (SONORA[band].sequencia) a.seq.push([1, 0])
    else a.partes[0]?.bat.push(8)
    expect(evaluateActivityInteraction(atividade, estado).result).toBe('passed')
    expect(
      evaluateLearningNoServidor(bloco, { momento: 0, estado0: JSON.stringify(estado) }).passed,
    ).toBe(true)
    expect(() =>
      parseFaiscaGameState(atividade.config, { ...estado, play: { ...play, id: 'outro' } }),
    ).toThrow()
    if (SONORA[band].sequencia) {
      const camadas = structuredClone(estado)
      if (camadas.play.mechanic !== 'sonora') throw Error('Mecânica incorreta')
      const nova = camadas.play.arranjo
      nova.seq = []
      nova.partes = [
        { camadas: true, mel: [0], bat: [1], fx: [0], bass: [], duracoes: [[0, 0, 3]] },
      ]
      const avaliar = () =>
        evaluateLearningNoServidor(bloco, { momento: 0, estado0: JSON.stringify(camadas) }).passed
      expect(avaliar()).toBe(false)
      nova.partes[0]?.bat.push(8)
      expect(avaliar()).toBe(true)
    }
    const extra = structuredClone(a)
    if (SONORA[band].sequencia) extra.partes[0]?.mel.push(3)
    else extra.seq.push([1, 0])
    expect(() =>
      parseFaiscaGameState(atividade.config, { ...estado, play: { ...play, arranjo: extra } }),
    ).toThrow()
  })

test('O servidor avalia o piano por ataques audíveis, inclusive na segunda parte', () => {
  const pedido: PedidoSonora = {
    id: 'dueto',
    band: 'inventor',
    titulo: 'Combine batidas',
    objetivo: 'ritmo',
    minimo: 2,
    pedido: 'Use dois passos.',
    dica: 'Toque o bumbo.',
    retorno: 'Muito bem!',
  }
  const atividade = atividadeSonora(pedido)
  const estado = createFaiscaGameState(atividade.config)
  if (estado.play.mechanic !== 'sonora') throw Error()
  const a = estado.play.arranjo
  const nota = { id: 'a', track: 1, pitch: 0, start: 120, duration: 240, velocity: 96 }
  const b = {
    mel: [],
    bat: [],
    fx: [],
    bass: [],
    piano: { bars: 1, notes: [nota, { ...nota, id: 'b', pitch: 1 }] },
  }
  a.partes = [b]
  const passou = () =>
    evaluateLearningNoServidor(blocoSonora(pedido), { momento: 0, estado0: JSON.stringify(estado) })
      .passed
  expect(passou()).toBe(false)
  a.partes.push({ ...b, piano: { bars: 1, notes: [{ ...nota, id: 'c' }] } })
  expect(passou()).toBe(true)
  for (const invalida of [
    { duration: 3840 },
    { id: 'c' },
    { track: 3, pitch: 36 },
    { track: 2, pitch: 7 },
    { velocity: 0 },
  ]) {
    b.piano.notes[0] = { ...nota, ...invalida }
    expect(() => parseFaiscaGameState(atividade.config, estado)).toThrow()
  }
})

test('Somente uma cópia de um dos seis efeitos antigos pode conservar o motor original', () => {
  const base = novoArranjo('inventor')
  const camada = {
    onda: 'Seno',
    modo: 'Linear',
    forma: 'Linear',
    frequencia: [
      [0, 440],
      [1, 220],
    ],
    amplitude: [
      [0, 100],
      [1, 0],
    ],
    volume: 80,
    muda: false,
    duracao: 410,
    filtro: 85,
    eco: 0,
    distorcao: 0,
  }
  const copia = { nome: 'Laser 1', uid: 'copia', origem: 2, legado: base.fx[2], camadas: [camada] }
  function aceita(indice: number, som: typeof copia) {
    const laboratorio = [...Array(7).fill(null)]
    laboratorio[indice] = som
    const arranjo = arranjoSchema.parse({
      ...base,
      partes: [{ ...base.partes[0], piano: { bars: 1, notes: [] } }],
      laboratorio,
    })
    return cabeNaFaixa('realizador', arranjo)
  }
  expect(aceita(7, copia)).toBe(true)
  expect(aceita(2, copia)).toBe(false)
  expect(aceita(7, { ...copia, origem: 6 })).toBe(false)
  expect(aceita(7, { ...copia, origem: -1 })).toBe(false)
  expect(aceita(7, { ...copia, camadas: [camada, camada] })).toBe(false)
})
