import { z } from 'zod'
import type { JSStatement } from '../../ir/schema'
import {
  cenaArgsFit,
  cenaCommand,
  cenaFieldParts,
  cenaHat,
  cenaHatArgParts,
  isCenaName,
} from './catalog'
import { CENA_COLUMNS, CENA_MAX_CAST, CENA_ROWS, type CenaStage } from './stage'

/**
 * IR da Cena Viva em DOIS nós (a união `JSStatement` está perto do limite estrutural do
 * TypeScript, TS2590): a cena inteira (`cv:scene`, o palco e os programas de cada chapéu) e um
 * comando (`cv:command`, com o corpo só no Repetir). O catálogo diz o que é válido. Interfaces,
 * não interseções, pelo mesmo motivo.
 */
interface Common {
  __id?: string
}

/** Um programa: o chapéu "Quando…", quem faz, os outros campos do chapéu e os comandos. */
export interface CenaScript {
  __id?: string
  /** O evento do chapéu (`comecar`, `tocar`, `encostar`, `juntar`, `acender`, `cena`). */
  quando: string
  quem: string
  /** Os outros campos do chapéu, na ordem do bloco (com quem encosta, quantas estrelas, a cena). */
  com: string[]
  body: JSStatement[]
}

export interface CenaScene extends Common {
  type: 'cv:scene'
  stage: CenaStage
  scripts: CenaScript[]
}

export interface CenaCommand extends Common {
  type: 'cv:command'
  method: string
  args: string[]
  /** Só o Repetir: os comandos de dentro. */
  body?: JSStatement[]
}

export type CenaStatement = CenaScene | CenaCommand

export const isCenaStatement = (node: JSStatement): node is CenaStatement =>
  node.type === 'cv:scene' || node.type === 'cv:command'

export function validCenaScript(script: {
  quando: string
  quem: string
  com: readonly string[]
}): boolean {
  const hat = cenaHat(script.quando)
  return (
    hat !== undefined && isCenaName(script.quem) && cenaArgsFit(cenaHatArgParts(hat), script.com)
  )
}

export function validCenaCommand(node: {
  method: string
  args: readonly string[]
  body?: readonly unknown[]
}): boolean {
  const entry = cenaCommand(node.method)
  if (!entry) return false
  return (
    cenaArgsFit(cenaFieldParts(entry), node.args) &&
    (node.body !== undefined) === Boolean(entry.body)
  )
}

const idField = { __id: z.string().optional() }
const name = z.string().refine(isCenaName)

export function cenaStatementSchemas(statement: z.ZodType<JSStatement>) {
  const member = z.object({
    quem: name,
    coluna: z
      .number()
      .int()
      .min(0)
      .max(CENA_COLUMNS - 1),
    linha: z
      .number()
      .int()
      .min(0)
      .max(CENA_ROWS - 1),
  })
  const stage = z.object({
    palco: z.enum(['2d', '3d']),
    inicio: name,
    elenco: z.array(member).max(CENA_MAX_CAST),
  })
  const script = z
    .object({
      quando: z.string(),
      quem: z.string(),
      com: z.array(z.string()).max(2),
      body: z.array(statement),
      ...idField,
    })
    .refine(validCenaScript, 'Chapéu da Cena Viva inválido')
  return [
    z.object({
      type: z.literal('cv:scene'),
      stage,
      scripts: z.array(script).max(200),
      ...idField,
    }),
    z
      .object({
        type: z.literal('cv:command'),
        method: z.string(),
        args: z.array(z.string()).max(2),
        body: z.array(statement).optional(),
        ...idField,
      })
      .refine(validCenaCommand, 'Bloco da Cena Viva inválido'),
  ] as const
}
