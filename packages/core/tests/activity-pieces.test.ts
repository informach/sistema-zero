import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  ActivityInteractionDefinitionSchema,
  toLearnerActivityInteraction,
} from '../src/activity-interactions'
import {
  evaluateActivityInteraction,
  isActivityInteractionAnswered,
} from '../src/activity-interactions/evaluate'
import { materializeActivityManifestContent } from '../src/activity-manifests/conversion'
import { ActivityManifestSchema } from '../src/activity-manifests/schemas'
import {
  ActivityPieceChallengeSchema,
  createActivityPiecesState,
  isActivityPiecesAnswered,
  parseActivityPiecesState,
} from '../src/activity-pieces'
import {
  ACTIVITY_PIECES_CATALOG,
  createActivityPiecesInteraction,
} from '../src/activity-pieces/editorial'
import { evaluateActivityPieces } from '../src/activity-pieces/evaluate'
import { createActivityPiecesManifestFiles } from '../src/activity-pieces/manifests'
import { mesa } from '../src/activity-pieces/mesa-estado'
import type { Montagem } from '../src/activity-pieces/tipos'

const expected = [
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
  'tangram',
  'piramide-de-duas',
  't-de-quatro',
  'cruz-grega',
  'quatro-ts-na-caixa',
]

describe('desafios de peças do Missão Saber', () => {
  test('preserva os 15 desafios, as quatro geometrias e todas as montagens de referência', () => {
    expect(ACTIVITY_PIECES_CATALOG.map((item) => item.id)).toEqual(expected)
    expect(new Set(ACTIVITY_PIECES_CATALOG.map((item) => item.tipo)).size).toBe(4)
    for (const id of expected) {
      const definition = ActivityInteractionDefinitionSchema.parse(
        createActivityPiecesInteraction(id),
      )
      if (definition.kind !== 'pieces') throw new Error('Tipo incorreto')
      const answer = {
        kind: 'pieces',
        arrangement: definition.solution.referenceArrangement,
      } as const
      expect(evaluateActivityInteraction(definition, answer).result, id).toBe('passed')
      expect(
        evaluateActivityPieces(
          definition.config,
          definition.solution,
          createActivityPiecesState(definition.config),
        ).result,
        id,
      ).toBe('not_yet')
      const wrong = structuredClone(answer)
      const pieceId = definition.config.challenge.pecas[0]?.id
      if (!pieceId || !wrong.arrangement.poses[pieceId]) throw new Error('Peça ausente')
      wrong.arrangement.poses[pieceId].x += 100
      expect(evaluateActivityInteraction(definition, wrong).result, id).toBe('not_yet')
    }
  })

  test('projeção pública e bundle de manipulação não carregam catálogo ou referência privada', async () => {
    for (const id of expected) {
      const definition = ActivityInteractionDefinitionSchema.parse(
        createActivityPiecesInteraction(id),
      )
      const learner = toLearnerActivityInteraction(definition)
      const json = JSON.stringify(learner)
      expect(json.includes('referenceArrangement')).toBe(false)
      expect(json.includes('explanation')).toBe(false)
      expect(json.includes('estrategia')).toBe(false)
      expect(json.includes('solucao')).toBe(false)
      expect(json.includes('provenance')).toBe(false)
    }
    const built = await Bun.build({
      entrypoints: [resolve(import.meta.dirname, '../src/activity-pieces/index.ts')],
      target: 'browser',
      minify: true,
    })
    expect(built.success).toBe(true)
    const source = await built.outputs[0]?.text()
    expect(source?.includes('Katamino')).toBe(false)
    expect(source?.includes('solucoesMalha')).toBe(false)
    expect(source?.includes('function verificar(')).toBe(false)
  })

  test('o schema de leitura mantém montagens iniciais completas, inclusive revisões antigas', () => {
    for (const id of expected) {
      const definition = createActivityPiecesInteraction(id)
      const solved = structuredClone(definition.solution.referenceArrangement)
      const existing = {
        ...definition,
        config: { ...definition.config, initialArrangement: solved },
      }
      expect(ActivityInteractionDefinitionSchema.safeParse(existing).success, id).toBe(true)
      expect(ActivityInteractionDefinitionSchema.safeParse(definition).success, id).toBe(true)
    }
  })

  test('salvar e retomar preserva coordenadas, giros, espelhamento e estado incompleto', () => {
    for (const id of expected) {
      const definition = createActivityPiecesInteraction(id)
      const state = createActivityPiecesState(definition.config)
      const selected = definition.config.challenge.pecas[0]?.id
      if (!selected) throw new Error('Peça ausente')
      const moved = mesa(
        definition.config.challenge,
        { montagem: state.arrangement, selecionada: selected, movimentos: 0 },
        { tipo: 'mover', dx: 1, dy: 0 },
      )
      const saved = { kind: 'pieces', arrangement: moved.montagem } as const
      const resumed = parseActivityPiecesState(definition.config, JSON.parse(JSON.stringify(saved)))
      expect(resumed).toEqual(saved)
      expect(isActivityPiecesAnswered(definition.config, resumed)).toBe(true)
      expect(
        isActivityInteractionAnswered(
          ActivityInteractionDefinitionSchema.parse(definition),
          resumed,
        ),
      ).toBe(true)
      const partial = structuredClone(resumed)
      delete partial.arrangement.poses[selected]
      expect(parseActivityPiecesState(definition.config, partial)).toEqual(partial)
      expect(isActivityPiecesAnswered(definition.config, partial)).toBe(false)
      expect(evaluateActivityPieces(definition.config, definition.solution, partial).result).toBe(
        'not_yet',
      )
    }
  })

  test('recusa resultado declarado, peça estrangeira, dados privados, coordenadas e giros inválidos', () => {
    const definition = createActivityPiecesInteraction('katamino-5x3')
    const state = createActivityPiecesState(definition.config)
    const pieceId = definition.config.challenge.pecas[0]?.id
    if (!pieceId) throw new Error('Peça ausente')
    expect(() =>
      parseActivityPiecesState(definition.config, { ...state, result: 'passed' }),
    ).toThrow()
    expect(() =>
      parseActivityPiecesState(definition.config, {
        ...state,
        arrangement: {
          ...state.arrangement,
          poses: { ...state.arrangement.poses, intrusa: { x: 0, y: 0, z: 0, o: 0 } },
        },
      }),
    ).toThrow()
    for (const pose of [
      { x: NaN, y: 0, z: 0, o: 0 },
      { x: 1e9, y: 0, z: 0, o: 0 },
      { x: 0, y: 0, z: 1, o: 0 },
      { x: 0, y: 0, z: 0, o: 8 },
      { x: 0, y: 0, z: 0, o: 0, answer: true },
    ]) {
      expect(() =>
        parseActivityPiecesState(definition.config, {
          ...state,
          arrangement: {
            ...state.arrangement,
            poses: { ...state.arrangement.poses, [pieceId]: pose },
          },
        }),
      ).toThrow()
    }
    const polluted = JSON.parse(
      '{"kind":"pieces","arrangement":{"tipo":"malha","poses":{"__proto__":{"x":0,"y":0,"z":0,"o":0}}}}',
    )
    expect(() => parseActivityPiecesState(definition.config, polluted)).toThrow()
    expect(() =>
      ActivityPieceChallengeSchema.parse({
        ...definition.config.challenge,
        solucao: definition.solution.referenceArrangement,
      }),
    ).toThrow()
  })

  test('recusa geometrias degeneradas e estados de outra modalidade', () => {
    const plane = createActivityPiecesInteraction('tangram')
    if (plane.config.challenge.tipo !== 'livre-plano') throw new Error('Geometria incorreta')
    const first = plane.config.challenge.pecas[0]
    if (!first) throw new Error('Peça ausente')
    for (const polygon of [
      [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      [
        [0, 0],
        [1, 1],
        [0, 1],
        [1, 0],
      ],
      [
        [0, 0],
        [0, 1],
        [1, 0],
      ],
    ]) {
      expect(
        ActivityPieceChallengeSchema.safeParse({
          ...plane.config.challenge,
          pecas: [{ ...first, partes: [polygon] }, ...plane.config.challenge.pecas.slice(1)],
        }).success,
      ).toBe(false)
    }
    const solid = createActivityPiecesInteraction('piramide-de-duas')
    expect(
      ActivityPieceChallengeSchema.safeParse({
        ...solid.config.challenge,
        alvo: [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
          [1, 1, 0],
        ],
      }).success,
    ).toBe(false)
    expect(() =>
      parseActivityPiecesState(plane.config, {
        kind: 'pieces',
        arrangement: { tipo: 'malha', poses: {} },
      }),
    ).toThrow()
    const state = createActivityPiecesState(plane.config)
    const pieceId = first.id
    if (state.arrangement.tipo !== 'livre-plano') throw new Error('Montagem incorreta')
    const pose = state.arrangement.poses[pieceId]
    expect(() =>
      parseActivityPiecesState(plane.config, {
        ...state,
        arrangement: {
          ...state.arrangement,
          poses: { ...state.arrangement.poses, [pieceId]: { ...pose, angulo: 13 } },
        },
      }),
    ).toThrow()
  })

  test('uma solução diferente da referência também é aceita pela geometria', () => {
    const definition = createActivityPiecesInteraction('quatro-ts-quadrado')
    const arrangement: Montagem = structuredClone(definition.solution.referenceArrangement)
    if (arrangement.tipo !== 'malha') throw new Error('Montagem incorreta')
    const [first, second] = definition.config.challenge.pecas
    if (!first || !second) throw new Error('Peças ausentes')
    const a = arrangement.poses[first.id]
    const b = arrangement.poses[second.id]
    if (!a || !b) throw new Error('Posições ausentes')
    arrangement.poses[first.id] = b
    arrangement.poses[second.id] = a
    expect(arrangement).not.toEqual(definition.solution.referenceArrangement)
    expect(
      evaluateActivityPieces(definition.config, definition.solution, {
        kind: 'pieces',
        arrangement,
      }).result,
    ).toBe('passed')
  })

  test('a biblioteca inteira e cada atividade são importáveis e materializam ids distintos', async () => {
    const files = createActivityPiecesManifestFiles()
    expect(files.length).toBe(16)
    for (const file of files) {
      const saved = JSON.parse(
        await readFile(
          resolve(
            import.meta.dirname,
            '../../../docs/aulas-interativas/manifestos-bibliotecas/expansao-missao-saber/pecas',
            file.path,
          ),
          'utf8',
        ),
      )
      expect(ActivityManifestSchema.parse(saved)).toEqual(file.manifest)
      const entries = file.manifest.kind === 'library' ? file.manifest.activities : [file.manifest]
      for (const entry of entries) {
        let sequence = 0
        const identities = new Map<string, string>()
        const content = materializeActivityManifestContent(entry.content, (node) => {
          const key = JSON.stringify(node)
          let value = identities.get(key)
          if (!value) {
            value = `00000000-0000-4000-8000-${(++sequence).toString(16).padStart(12, '0')}`
            identities.set(key, value)
          }
          return value
        })
        expect(content.variants.length).toBe(2)
        expect(content.learning?.sourceKind).toBe('pieces')
        expect(content.homeGuidance?.length).toBeGreaterThan(0)
        expect(content.professionalGuidance?.length).toBeGreaterThan(0)
      }
    }
  })
})
