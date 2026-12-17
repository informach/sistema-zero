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
import {
  CENA_COLUMNS,
  CENA_MAX_CAST,
  CENA_MAX_HIDDEN_SCENES,
  CENA_ROWS,
  type CenaStage,
} from './stage'

/**
 * IR da Cena Viva em UM membro da união `JSStatement` (`CenaStatement`, dois tipos): a cena
 * inteira (`cv:scene`, o palco e os programas de cada chapéu) e um comando (`cv:command`, com o
 * corpo nos comandos de controle). ⚠️ A união está NO limite estrutural do TypeScript (TS2590):
 * um membro a mais em qualquer lugar reprova o typecheck. As visões estreitas (`CenaScene`,
 * `CenaCommand`) não são membros; o catálogo diz o que é válido.
 */

/** Um programa: o chapéu "Quando…", quem faz, os outros campos do chapéu e os comandos. */
export interface CenaScript {
  __id?: string
  /** O evento do chapéu (`comecar`, `tocar`, `encostar`, `juntar`, `acender`, `cena`, `sinal`). */
  quando: string
  quem: string
  /** Os outros campos do chapéu, na ordem do bloco (outro ator, estrelas, cena ou sinal). */
  com: string[]
  body: JSStatement[]
}

export interface CenaStatement {
  __id?: string
  type: 'cv:scene' | 'cv:command'
  /** Só na cena: o palco. */
  stage?: CenaStage
  /** Só na cena: os programas, na ordem do canvas. */
  scripts?: CenaScript[]
  /** Só no comando: o método do personagem e as escolhas. */
  method?: string
  args?: string[]
  /** Nos comandos de controle (Repetir, Se, Repetir até): os comandos de dentro. */
  body?: JSStatement[]
}

export type CenaScene = CenaStatement & {
  type: 'cv:scene'
  stage: CenaStage
  scripts: CenaScript[]
}
export type CenaCommand = CenaStatement & { type: 'cv:command'; method: string; args: string[] }

export const isCenaStatement = (node: JSStatement): node is CenaStatement =>
  node.type === 'cv:scene' || node.type === 'cv:command'
export const isCenaScene = (node: JSStatement): node is CenaScene => node.type === 'cv:scene'
export const isCenaCommand = (node: JSStatement): node is CenaCommand => node.type === 'cv:command'

/**
 * Embaixo de um chapéu e dentro dos comandos de controle só entram comandos da Cena Viva: é o
 * que o encaixe do editor permite (`CVCommand`), e o motor GRAVA o programa (código comum ali
 * rodaria no começo, não no acontecimento). Condições e quantidades são escolhas fechadas do
 * catálogo, validadas pelos mesmos argumentos dos demais comandos; não são expressões livres.
 */
export function onlyCenaCommands(body: readonly { type?: unknown }[] | undefined): boolean {
  return !body || body.every((statement) => statement?.type === 'cv:command')
}

export function validCenaScript(script: {
  quando: string
  quem: string
  com: readonly string[]
  body?: readonly { type?: unknown }[]
}): boolean {
  const hat = cenaHat(script.quando)
  return (
    hat !== undefined &&
    isCenaName(script.quem) &&
    cenaArgsFit(cenaHatArgParts(hat), script.com) &&
    onlyCenaCommands(script.body)
  )
}

export function validCenaCommand(node: {
  method: string
  args: readonly string[]
  body?: readonly { type?: unknown }[]
}): boolean {
  const entry = cenaCommand(node.method)
  if (!entry) return false
  return (
    cenaArgsFit(cenaFieldParts(entry), node.args) &&
    (node.body !== undefined) === Boolean(entry.body) &&
    onlyCenaCommands(node.body)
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
    // Quem entrou sozinho (um bloco o citou): sem isto no esquema, o `z.object` apagava a marca.
    auto: z.literal(true).optional(),
  })
  const stage = z.object({
    palco: z.enum(['2d', '3d']),
    inicio: name,
    escolhido: name.optional(),
    // Os cenários tirados da fileira (17/12/2026): sem isto no esquema, o `z.object` os apagava.
    fora: z.array(name).max(CENA_MAX_HIDDEN_SCENES).optional(),
    elenco: z
      .array(member)
      .max(CENA_MAX_CAST)
      // Um ator, uma casa: o mesmo ator duas vezes deixaria a IR guardada incoerente.
      .refine((cast) => new Set(cast.map((m) => m.quem)).size === cast.length, 'Ator repetido'),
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
