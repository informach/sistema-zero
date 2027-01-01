import { z } from 'zod'
import type { JSExpr, JSStatement } from '../../ir/schema'
import { type TrainingMethod, trainingMethod } from './catalog'

/**
 * IR do Jogo de Treino. São poucos nós genéricos (o molde do `scene-2d`): cada um guarda o
 * método do catálogo e os argumentos, e o catálogo diz o que é válido.
 *
 * ⚠️ A união `JSStatement` está NO limite estrutural do TypeScript (TS2590): cada membro novo
 * custa em todas as expressões que espalham a união. O comando e o "Quando…" são UM membro só
 * (`TrainingCall`, com o corpo só no "Quando…"), como o `SceneStatement` do `scene-2d`; foi o que
 * abriu o lugar da Cena Viva sem estourar o teto (07/12/2026). Interfaces, não interseções.
 */
interface Common {
  __id?: string
}
/** Um comando (`jt:command`) ou um "Quando…" (`jt:event`, com `body`): um membro da união. */
export interface TrainingCall extends Common {
  type: 'jt:command' | 'jt:event'
  method: string
  args: JSExpr[]
  /** Só no "Quando…" (`jt:event`). */
  body?: JSStatement[]
}
/** Visões estreitas do `TrainingCall` (não são membros próprios da união). */
export type TrainingCommand = TrainingCall & { type: 'jt:command'; body?: undefined }
export type TrainingEvent = TrainingCall & { type: 'jt:event'; body: JSStatement[] }
/**
 * O jogo inteiro: as três áreas da extensão. Vive na seção "start" da IR (roda uma vez ao abrir),
 * e é o motor quem chama a regra a cada rodada.
 */
export interface TrainingGame extends Common {
  type: 'jt:game'
  /** 🎨 Aparência do jogo. */
  jtLook: JSStatement[]
  /** 🧩 A regra do desafio (o motor chama a cada rodada). */
  jtRule: JSStatement[]
  /** 🏁 Rodadas. */
  jtRounds: JSStatement[]
}
export interface TrainingValue extends Common {
  type: 'jt:value'
  method: string
  args: JSExpr[]
}

export type TrainingStatement = TrainingCall | TrainingGame
export type TrainingExpression = TrainingValue

export const TRAINING_STATEMENT_TYPES = ['jt:command', 'jt:event', 'jt:game'] as const

export const isTrainingStatement = (node: JSStatement): node is TrainingStatement =>
  node.type === 'jt:command' || node.type === 'jt:event' || node.type === 'jt:game'
export const isTrainingExpression = (node: JSExpr): node is TrainingExpression =>
  node.type === 'jt:value'

/** Um argumento de campo (texto, número, lista, arte, nome) é sempre literal. */
function literalFits(entry: TrainingMethod, index: number, expr: JSExpr): boolean {
  const arg = entry.args[index]
  if (!arg) return false
  switch (arg.kind) {
    case 'value':
      return true
    case 'number':
      return expr.type === 'num'
    case 'select':
      return expr.type === 'str' && !!arg.options?.some(([, value]) => value === String(expr.value))
    default:
      return expr.type === 'str'
  }
}

export function validTrainingArgs(
  method: string,
  args: readonly JSExpr[],
  shape: 'command' | 'event' | 'value',
): boolean {
  const entry = trainingMethod(method)
  if (!entry) return false
  const kindFits =
    shape === 'value'
      ? !!entry.value
      : shape === 'event'
        ? !!entry.event
        : !entry.value && !entry.event
  return (
    kindFits &&
    (args.length === entry.args.length || (method === 'cena' && args.length === 2)) &&
    args.every((expr, index) => literalFits(entry, index, expr))
  )
}

const idField = { __id: z.string().optional() }
const callShape = (expr: z.ZodType<JSExpr>) => ({
  method: z.string().min(1),
  args: z.array(expr).max(8),
  ...idField,
})

export function trainingExpressionSchemas(expr: z.ZodType<JSExpr>) {
  return [
    z
      .object({ type: z.literal('jt:value'), ...callShape(expr) })
      .refine(
        (node) => validTrainingArgs(node.method, node.args, 'value'),
        'Bloco do Jogo de Treino inválido',
      ),
  ] as const
}

export function trainingStatementSchemas(
  expr: z.ZodType<JSExpr>,
  statement: z.ZodType<JSStatement>,
) {
  return [
    z
      .object({ type: z.literal('jt:command'), ...callShape(expr) })
      .refine(
        (node) => validTrainingArgs(node.method, node.args, 'command'),
        'Bloco do Jogo de Treino inválido',
      ),
    z
      .object({ type: z.literal('jt:event'), ...callShape(expr), body: z.array(statement) })
      .refine(
        (node) => validTrainingArgs(node.method, node.args, 'event'),
        'Bloco do Jogo de Treino inválido',
      ),
    z.object({
      type: z.literal('jt:game'),
      jtLook: z.array(statement),
      jtRule: z.array(statement),
      jtRounds: z.array(statement),
      ...idField,
    }),
  ] as const
}
