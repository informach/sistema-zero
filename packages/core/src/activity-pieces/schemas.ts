import { z } from 'zod'
import { isValidPiecePolygon, isValidPieceSolid } from './geometry-validation'
import { piecePolygonPartsAreDisjoint } from './polygon-geometry'
import type { Desafio, Montagem } from './tipos'

export const ACTIVITY_PIECES_ENGINE_VERSION = 'pieces-v1'
export const ACTIVITY_PIECES_SOURCE_COMMIT = 'e26917c48774e10cd3587b060056de831790f597'

const key = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/)
  .refine((value) => !['__proto__', 'constructor', 'prototype'].includes(value))
const coordinate = z.number().finite().min(-200).max(200)
const integer = z.number().int().min(-200).max(200)
const point = z.tuple([coordinate, coordinate]).readonly()
const vertex = z.tuple([coordinate, coordinate, coordinate]).readonly()
const cell = z.tuple([integer, integer, integer]).readonly()
const polygon = z
  .array(point)
  .min(3)
  .max(24)
  .readonly()
  .refine(
    isValidPiecePolygon,
    'Cada parte precisa ser um polígono convexo, anti-horário e com área positiva.',
  )
const solid = z
  .array(vertex)
  .min(4)
  .max(24)
  .readonly()
  .refine(isValidPieceSolid, 'Os vértices precisam formar um sólido com volume positivo.')
const piece = {
  id: key,
  nome: z.string().trim().min(1).max(160),
  cor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
}
const common = {
  id: key,
  nome: z.string().trim().min(1).max(240),
  conhecidoComo: z.string().trim().min(1).max(240),
  faixa: z.enum(['a', 'b', 'c', 'd']),
  objetivo: z.string().trim().min(1).max(1_600),
}

/** Geometria pública limitada; não aceita a estratégia nem a montagem de referência. */
export const ActivityPieceChallengeSchema: z.ZodType<Desafio> = z
  .discriminatedUnion('tipo', [
    z.strictObject({
      ...common,
      tipo: z.enum(['malha-plano', 'malha-espaco']),
      pecas: z
        .array(z.strictObject({ ...piece, celulas: z.array(cell).min(1).max(64).readonly() }))
        .min(1)
        .max(16)
        .readonly(),
      alvo: z.array(cell).min(1).max(200).readonly(),
    }),
    z.strictObject({
      ...common,
      tipo: z.literal('livre-plano'),
      pecas: z
        .array(z.strictObject({ ...piece, partes: z.array(polygon).min(1).max(8).readonly() }))
        .min(1)
        .max(16)
        .readonly(),
      alvo: z.array(polygon).min(1).max(16).readonly(),
      modo: z.enum(['cobrir', 'caber']),
      giro: z
        .number()
        .int()
        .min(1)
        .max(180)
        .refine((value) => 360 % value === 0),
      espelho: z.boolean(),
    }),
    z.strictObject({
      ...common,
      tipo: z.literal('livre-espaco'),
      pecas: z
        .array(z.strictObject({ ...piece, vertices: solid }))
        .min(1)
        .max(8)
        .readonly(),
      alvo: solid,
    }),
  ])
  .superRefine((challenge, ctx) => {
    if (new Set(challenge.pecas.map((entry) => entry.id)).size !== challenge.pecas.length)
      ctx.addIssue({
        code: 'custom',
        path: ['pecas'],
        message: 'As peças precisam de identificadores diferentes.',
      })
    if (challenge.tipo === 'malha-plano' || challenge.tipo === 'malha-espaco') {
      for (const [cells, path] of [
        [challenge.alvo, ['alvo']],
        ...challenge.pecas.map((entry, i) => [entry.celulas, ['pecas', i, 'celulas']] as const),
      ] as const) {
        if (new Set(cells.map((entry) => entry.join(','))).size !== cells.length)
          ctx.addIssue({ code: 'custom', path: [...path], message: 'Não repita a mesma célula.' })
        if (challenge.tipo === 'malha-plano' && cells.some((entry) => entry[2] !== 0))
          ctx.addIssue({
            code: 'custom',
            path: [...path],
            message: 'As peças e o alvo planos ficam na altura zero.',
          })
      }
      if (
        challenge.pecas.reduce((total, entry) => total + entry.celulas.length, 0) !==
        challenge.alvo.length
      )
        ctx.addIssue({
          code: 'custom',
          message: 'A quantidade de células das peças precisa preencher o alvo.',
        })
    }
    if (
      challenge.tipo === 'livre-plano' &&
      challenge.pecas.reduce(
        (total, entry) => total + entry.partes.reduce((sum, part) => sum + part.length, 0),
        0,
      ) > 256
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A geometria ultrapassa o limite de vértices da mesa.',
      })
    if (challenge.tipo === 'livre-plano') {
      for (const [parts, path] of [
        [challenge.alvo, ['alvo']],
        ...challenge.pecas.map((entry, i) => [entry.partes, ['pecas', i, 'partes']] as const),
      ] as const) {
        if (!piecePolygonPartsAreDisjoint(parts))
          ctx.addIssue({
            code: 'custom',
            path: [...path],
            message: 'As partes de uma peça ou do alvo não podem se sobrepor.',
          })
      }
    }
  })

const gridPose = z.strictObject({
  x: integer,
  y: integer,
  z: integer,
  o: z.number().int().min(0).max(23),
})
const planePose = z.strictObject({
  x: coordinate,
  y: coordinate,
  angulo: z.number().finite().min(-720).max(720),
  espelho: z.boolean(),
})
const solidPose = z.strictObject({
  x: coordinate,
  y: coordinate,
  z: coordinate,
  o: z.number().int().min(0).max(23),
})
const poses = <S extends z.ZodType>(schema: S) =>
  z
    .unknown()
    .superRefine((value, ctx) => {
      if (
        value &&
        typeof value === 'object' &&
        Object.keys(value).some((id) => ['__proto__', 'constructor', 'prototype'].includes(id))
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'A montagem contém um identificador de peça reservado.',
        })
      }
    })
    .pipe(z.record(key, schema))
    .refine((value) => Object.keys(value).length <= 16, 'A montagem tem peças demais.')
export const montagemSchema: z.ZodType<Montagem> = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('malha'), poses: poses(gridPose) }),
  z.strictObject({ tipo: z.literal('livre-plano'), poses: poses(planePose) }),
  z.strictObject({ tipo: z.literal('livre-espaco'), poses: poses(solidPose) }),
])

export function parseActivityPiecesArrangement(challenge: Desafio, raw: unknown): Montagem {
  const arrangement = montagemSchema.parse(raw)
  const kind =
    challenge.tipo === 'malha-plano' || challenge.tipo === 'malha-espaco' ? 'malha' : challenge.tipo
  if (arrangement.tipo !== kind) throw new Error('A montagem pertence a outro tipo de mesa.')
  const ids = new Set(challenge.pecas.map((entry) => entry.id))
  if (Object.keys(arrangement.poses).some((id) => !ids.has(id)))
    throw new Error('A montagem contém uma peça que não pertence a este desafio.')
  if (
    challenge.tipo === 'malha-plano' &&
    arrangement.tipo === 'malha' &&
    Object.values(arrangement.poses).some((pose) => pose.z !== 0 || pose.o > 7)
  )
    throw new Error(
      'Uma peça plana precisa permanecer no plano e usar um dos oito giros permitidos.',
    )
  if (
    challenge.tipo === 'livre-plano' &&
    arrangement.tipo === 'livre-plano' &&
    Object.values(arrangement.poses).some(
      (pose) =>
        Math.abs(pose.angulo % challenge.giro) > 1e-6 || (pose.espelho && !challenge.espelho),
    )
  )
    throw new Error('A posição usa um giro ou espelhamento que esta peça não permite.')
  if (
    challenge.tipo === 'livre-espaco' &&
    arrangement.tipo === 'livre-espaco' &&
    Object.values(arrangement.poses).some((pose) =>
      [pose.x, pose.y, pose.z].some((value) => !Number.isInteger(value * 2)),
    )
  )
    throw new Error('Os sólidos se movem em passos de meia unidade.')
  return arrangement
}

export const ActivityPiecesConfigSchema = z
  .strictObject({ challenge: ActivityPieceChallengeSchema, initialArrangement: montagemSchema })
  .superRefine((config, ctx) => {
    try {
      const arrangement = parseActivityPiecesArrangement(
        config.challenge,
        config.initialArrangement,
      )
      if (config.challenge.pecas.some((piece) => !Object.hasOwn(arrangement.poses, piece.id)))
        throw new Error('A montagem inicial precisa conter todas as peças.')
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        path: ['initialArrangement'],
        message: error instanceof Error ? error.message : 'Montagem inicial inválida.',
      })
    }
  })
  .readonly()
export const ActivityPiecesSolutionSchema = z
  .strictObject({
    engineVersion: z.literal(ACTIVITY_PIECES_ENGINE_VERSION),
    explanation: z.string().trim().min(1).max(4_000),
    referenceArrangement: montagemSchema,
  })
  .readonly()
export const ActivityPiecesStateSchema = z
  .strictObject({ kind: z.literal('pieces'), arrangement: montagemSchema })
  .readonly()
export type ActivityPiecesConfig = z.infer<typeof ActivityPiecesConfigSchema>
export type ActivityPiecesSolution = z.infer<typeof ActivityPiecesSolutionSchema>
export type ActivityPiecesState = z.infer<typeof ActivityPiecesStateSchema>

export function createActivityPiecesState(config: ActivityPiecesConfig): ActivityPiecesState {
  return { kind: 'pieces', arrangement: structuredClone(config.initialArrangement) }
}
export function parseActivityPiecesState(
  config: ActivityPiecesConfig,
  raw: unknown,
): ActivityPiecesState {
  const state = ActivityPiecesStateSchema.parse(raw)
  return {
    ...state,
    arrangement: parseActivityPiecesArrangement(config.challenge, state.arrangement),
  }
}
export function isActivityPiecesAnswered(config: ActivityPiecesConfig, raw: unknown): boolean {
  try {
    const state = parseActivityPiecesState(config, raw)
    return (
      config.challenge.pecas.every((piece) => Object.hasOwn(state.arrangement.poses, piece.id)) &&
      config.challenge.pecas.some(
        (piece) =>
          JSON.stringify(state.arrangement.poses[piece.id]) !==
          JSON.stringify(config.initialArrangement.poses[piece.id]),
      )
    )
  } catch {
    return false
  }
}
