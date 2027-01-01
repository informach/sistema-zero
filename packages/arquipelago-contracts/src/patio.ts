// Persistência separada do documento V22 para que clientes antigos continuem compatíveis.
import { z } from 'zod'

export const pecas = ['s', 'a', 'b'] as const
export type Peca = (typeof pecas)[number]
const peca = z.enum(pecas)
const inteiro = z.int().nonnegative()
const par = z.tuple([inteiro, inteiro])
const giro = z.union([z.literal(0), z.literal(1)])
const vao = z.tuple([z.number(), z.number(), giro])
const medidas = z.tuple([z.number(), z.number()])
const sala = z.strictObject({
  n: z.string().min(1),
  desc: z.string().min(1),
  p: z.tuple([inteiro, inteiro, inteiro.min(3).max(7), inteiro.min(3).max(7)]),
  start: par,
  exit: par,
  out: vao,
  s: par,
  a: par.optional(),
  b: par.optional(),
  f: par,
  pads: z.array(z.tuple([inteiro, inteiro, peca])).max(2),
  gates: z.array(z.tuple([inteiro, inteiro, giro])).max(2),
  walls: z.array(par).max(49),
  steps: z.array(z.tuple([peca, inteiro, inteiro, z.string().regex(/^[URDL]+$/), inteiro])).max(64),
  walkOut: z.string().regex(/^[URDL]*$/),
  minPush: inteiro,
  minMovesAtMinPush: inteiro,
  states: inteiro,
  viable: inteiro,
})
export const PlantaPatioSchema = z.strictObject({
  titulo: z.string(),
  versaoEstudo: z.literal(4),
  unidadeMetros: z.literal(2.1),
  origemGlobalXZMetros: medidas,
  convencao: z.string(),
  entrada: vao,
  legenda: z.record(z.string(), z.string()),
  salas: z.array(sala).length(9),
  mirante: z.strictObject({
    centroXZ: medidas,
    alturaRelativaMetros: z.number(),
    raios: z.literal(9),
    premio: z.string(),
    uso: z.string(),
    saidas: z.array(z.string()),
    fimEscorregadorXZ: medidas,
  }),
  regra: z.string(),
  locomocao: z.string(),
  alturaUtilMinimaMurosM: z.literal(2.4),
  alturaAlvoVaoAbertoM: z.literal(2.7),
})
export type Vao = z.infer<typeof vao>
export type Retangulo = z.infer<typeof sala>['p']
export const EstadoPatioSchema = z.strictObject({
  p: z.int(),
  s: z.int(),
  a: z.int(),
  b: z.int(),
  memoria: z.boolean(),
})
const tentativa = z.strictObject({
  nivel: z.int().min(1).max(9),
  planta: z.literal(4),
  ancora: z.int().nonnegative(),
  estado: EstadoPatioSchema,
})
export const ProgressoPatioSchema = z.strictObject({
  versao: z.literal(1),
  descoberto: z.boolean(),
  concluidos: z.int().min(0).max(9),
  tentativa: tentativa.optional(),
  insigniaRecolhida: z.boolean(),
  usarNaCapa: z.boolean(),
})
export type Progresso = z.infer<typeof ProgressoPatioSchema>
