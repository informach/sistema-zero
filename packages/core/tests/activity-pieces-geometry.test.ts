import { describe, expect, test } from 'bun:test'
import { createActivityPiecesInteraction } from '../src/activity-pieces/editorial'
import { giros3 } from '../src/activity-pieces/geometria'
import { type Acao, estadoInicial, mesa } from '../src/activity-pieces/mesa-estado'
import {
  ActivityPieceChallengeSchema,
  ActivityPiecesConfigSchema,
} from '../src/activity-pieces/schemas'
import { pieceConvexSolid, pieceSolidsOverlap } from '../src/activity-pieces/solid-geometry'
import type { Desafio, Montagem, Ponto, Vetor3 } from '../src/activity-pieces/tipos'
import { verificar } from '../src/activity-pieces/verificar'

const common = {
  id: 'geometria',
  nome: 'Geometria',
  conhecidoComo: 'Geometria',
  faixa: 'a',
  objetivo: 'Preencha o alvo.',
} as const
const piece = { id: 'a', nome: 'Peça A', cor: '#1B5CF3' }
const planePose = { x: 0, y: 0, angulo: 0, espelho: false }
const square = (x: number, size = 1): Ponto[] => [
  [x, 0],
  [x + size, 0],
  [x + size, size],
  [x, size],
]

describe('conferência geométrica sem amostragem', () => {
  test('uma figura pequena fora do alvo não desaparece na tolerância', () => {
    const triangle: Ponto[] = [
      [0, 0],
      [0.001, 0],
      [0, 0.001],
    ]
    const config = ActivityPiecesConfigSchema.parse({
      challenge: {
        ...common,
        tipo: 'livre-plano',
        pecas: [{ ...piece, partes: [triangle] }],
        alvo: [triangle],
        modo: 'cobrir',
        giro: 90,
        espelho: false,
      },
      initialArrangement: { tipo: 'livre-plano', poses: { a: { ...planePose, x: 2, y: 2 } } },
    })
    expect(
      verificar(config.challenge, { tipo: 'livre-plano', poses: { a: planePose } }).montado,
    ).toBe(true)
    expect(
      verificar(config.challenge, {
        tipo: 'livre-plano',
        poses: { a: { ...planePose, x: 0.005, y: 0.005 } },
      }).montado,
    ).toBe(false)
  })

  test('não aceita sobreposição nem um buraco quando todos os vértices parecem caber', () => {
    const challenge = ActivityPieceChallengeSchema.parse({
      ...common,
      tipo: 'livre-plano',
      pecas: [
        { ...piece, partes: [square(0)] },
        { ...piece, id: 'b', partes: [square(0)] },
      ],
      alvo: [square(0), square(2)],
      modo: 'cobrir',
      giro: 90,
      espelho: false,
    })
    expect(
      verificar(challenge, {
        tipo: 'livre-plano',
        poses: { a: planePose, b: { ...planePose, x: 2 } },
      }).montado,
    ).toBe(true)
    expect(
      verificar(challenge, { tipo: 'livre-plano', poses: { a: planePose, b: planePose } }).montado,
    ).toBe(false)
    const bridge = ActivityPieceChallengeSchema.parse({
      ...challenge,
      modo: 'caber',
      pecas: [
        {
          ...piece,
          partes: [
            [
              [0, 0],
              [3, 0],
              [3, 1],
              [0, 1],
            ],
          ],
        },
      ],
    })
    expect(verificar(bridge, { tipo: 'livre-plano', poses: { a: planePose } }).montado).toBe(false)
  })

  test('as partes de uma peça ou do alvo não podem inflar a área por sobreposição', () => {
    const base = {
      ...common,
      tipo: 'livre-plano',
      pecas: [{ ...piece, partes: [square(0)] }],
      alvo: [square(0)],
      modo: 'cobrir',
      giro: 90,
      espelho: false,
    }
    expect(
      ActivityPieceChallengeSchema.safeParse({ ...base, alvo: [square(0), square(0)] }).success,
    ).toBe(false)
    expect(
      ActivityPieceChallengeSchema.safeParse({
        ...base,
        pecas: [{ ...piece, partes: [square(0), square(0.5)] }],
      }).success,
    ).toBe(false)
    expect(
      ActivityPieceChallengeSchema.safeParse({ ...base, alvo: [square(0), square(1)] }).success,
    ).toBe(true)
  })

  test('sólidos pequenos coincidentes não são confundidos com contato entre faces', () => {
    const vertices: Vetor3[] = [
      [0, 0, 0],
      [0.01, 0, 0],
      [0, 0.01, 0],
      [0, 0, 0.01],
    ]
    const challenge = ActivityPieceChallengeSchema.parse({
      ...common,
      tipo: 'livre-espaco',
      pecas: [
        { ...piece, vertices },
        { ...piece, id: 'b', vertices },
      ],
      alvo: vertices,
    })
    const pose = { x: 0, y: 0, z: 0, o: 0 }
    expect(
      verificar(challenge, { tipo: 'livre-espaco', poses: { a: pose, b: pose } }).montado,
    ).toBe(false)
    expect(
      verificar({ ...challenge, pecas: challenge.pecas.slice(0, 1) } as Desafio, {
        tipo: 'livre-espaco',
        poses: { a: pose },
      }).montado,
    ).toBe(true)
  })

  test('volume e interseção respeitam faces, arestas e pontos redundantes', () => {
    const cube: Vetor3[] = [0, 1].flatMap((x) =>
      [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z] as const)),
    )
    const base = pieceConvexSolid(cube)
    const redundant = pieceConvexSolid([[0.5, 0.5, 0], [0.5, 0.5, 0.5], ...cube])
    expect(base.volume).toBeCloseTo(1, 8)
    expect(redundant.volume).toBeCloseTo(1, 8)
    const shifted = (x: number) => pieceConvexSolid(cube.map(([a, b, c]) => [a + x, b, c]))
    expect(pieceSolidsOverlap(base, shifted(1))).toBe(false)
    expect(pieceSolidsOverlap(base, shifted(0.5))).toBe(true)
    expect(pieceSolidsOverlap(base, shifted(2))).toBe(false)
  })
})

test('as orientações persistidas continuam sendo os mesmos 24 giros próprios', () => {
  expect(giros3.length).toBe(24)
  expect(new Set(giros3.map((matrix) => JSON.stringify(matrix))).size).toBe(24)
  for (const [a, b, c] of giros3) {
    const determinant =
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0])
    expect(determinant).toBe(1)
  }
})

test('os controles da mesa alcançam cada montagem de malha usando giros e movimentos permitidos', () => {
  const ids = [
    'katamino-5x3',
    'cubo-2',
    'katamino-5x4',
    'quatro-ts-quadrado',
    'soma',
    'katamino-5x6',
    'cruz-de-pentominos',
    'pentominos-8x8',
    'slothouber',
    'pentominos-6x10',
  ]
  for (const id of ids) {
    const definition = createActivityPiecesInteraction(id)
    const challenge = definition.config.challenge
    const target: Montagem = definition.solution.referenceArrangement
    if (target.tipo !== 'malha') throw new Error('Montagem inválida')
    let state = estadoInicial(definition.config.initialArrangement)
    const actions: Acao[] =
      challenge.tipo === 'malha-plano'
        ? [{ tipo: 'girar', sentido: 1 }, { tipo: 'virar' }]
        : [
            { tipo: 'girar', sentido: 1 },
            { tipo: 'girarEixo', eixo: 'x' },
            { tipo: 'girarEixo', eixo: 'y' },
          ]
    for (const piece of challenge.pecas) {
      const desired = target.poses[piece.id]
      if (!desired) throw new Error('Referência sem peça')
      state = mesa(challenge, state, { tipo: 'selecionar', id: piece.id })
      const pending = [state]
      const seen = new Set<number>()
      while (pending.length) {
        const next = pending.shift()
        const pose = next?.montagem.tipo === 'malha' ? next.montagem.poses[piece.id] : undefined
        if (!next || !pose || seen.has(pose.o)) continue
        seen.add(pose.o)
        if (pose.o === desired.o) {
          state = next
          break
        }
        for (const action of actions) pending.push(mesa(challenge, next, action))
      }
      const pose = state.montagem.tipo === 'malha' ? state.montagem.poses[piece.id] : undefined
      if (!pose) throw new Error('Estado sem peça')
      expect(pose.o).toBe(desired.o)
      state = mesa(challenge, state, {
        tipo: 'mover',
        dx: desired.x - pose.x,
        dy: desired.y - pose.y,
        dz: desired.z - pose.z,
      })
    }
    expect(verificar(challenge, state.montagem).montado, id).toBe(true)
  }
})
