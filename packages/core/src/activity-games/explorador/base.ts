import { z } from 'zod'
import type { FaiscaCardOption } from '../comum'
import type { FaiscaGameEvaluation } from '../evaluate'
import type { ActivityFaiscaGameState } from '../schemas'

/**
 * As peças comuns das mecânicas do Explorador (7–8 anos). Cada jogo é uma mecânica própria do
 * motor `faisca_game`, com as variantes da rodada (objeto, desenho, brinquedo do cartão). Os
 * arquivos `m1.ts`…`m5.ts` (um por acampamento) só importam daqui, de `../comum` e TIPOS de
 * `../schemas` / `../evaluate`: nunca valores, para não criar import circular.
 *
 * Números em algarismos, até 999 (o Explorador não conta bolinhas).
 */

export const xid = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/)
export const xint = (min: number, max: number) => z.number().int().min(min).max(max)
export const xunique = (values: readonly unknown[]) =>
  new Set(values.map((value) => JSON.stringify(value))).size === values.length
/** O que o Zappy diz ao vencer a rodada (a solução privada). */
export const xexplanation = z.string().trim().min(1).max(800)
export const xshortText = z.string().trim().min(1).max(200)
/** Cartas de algarismos para escolher (2 a 5). */
export const xoptions = z.array(xint(0, 999)).min(2).max(5).refine(xunique).readonly()
/** O porquê das cartas erradas que valem uma fala própria (“Quatro é das soltas.”). */
export const xwhys = z
  .array(
    z.strictObject({ value: xint(0, 999), text: z.string().trim().min(1).max(300) }).readonly(),
  )
  .max(6)
  .refine((items) => xunique(items.map((item) => item.value)))
  .readonly()
  .optional()
/** A variante da rodada: o objeto (R1), o desenho (R2) ou o brinquedo do cartão (R3). */
export const xstage = z.enum(['objeto', 'desenho', 'brinquedo'])

export const xok = (feedback: string, summary: string): FaiscaGameEvaluation => ({
  result: 'passed',
  feedback,
  summary,
})
export const xnotYet = (
  feedback: string,
  summary: string,
  marks?: readonly string[],
): FaiscaGameEvaluation => ({
  result: 'not_yet',
  feedback,
  summary,
  ...(marks?.length ? { marks: marks.slice(0, 60) } : {}),
})

/**
 * O comportamento de uma mecânica do Explorador. `C`, `P` e `S` são a configuração (pública),
 * a jogada (o que a criança fez com as mãos) e a solução (privada, só no servidor).
 */
/**
 * Métodos (e não propriedades com flecha) de propósito: os parâmetros ficam bivariantes e o
 * registro de todas as mecânicas cabe num só tipo largo.
 */
export type ExploradorLogica<C, P, S> = Readonly<{
  /** Nome curto para a equipe (Admin). */
  label: string
  /** O que treina e como ajudar em casa (gaveta “Para o adulto”). */
  guide: Readonly<{ skill: string; home: string }>
  /** Erro editorial da configuração: [caminho, mensagem], ou `null`. */
  configIssue?(config: C): [string[], string] | null
  /** Erro editorial entre a configuração e a solução, ou `null`. */
  solutionIssue?(config: C, solution: S): string | null
  /** A alternativa certa do cartão que o brinquedo garante (índice), ou `null` se não calcula. */
  cardExpected?(config: C, options: readonly FaiscaCardOption[]): number | null
  /** A jogada vazia, antes de a criança mexer. */
  initialPlay(config: C): P
  /** Jogada impossível para esta configuração (peça desconhecida, fora da malha), ou `null`. */
  playIssue?(config: C, play: P): string | null
  /** A criança já mexeu o suficiente para conferir. */
  answered(config: C, play: P): boolean
  /** A conferência: curta, para o Zappy falar; `marks` são o que a tela destaca. */
  evaluate(config: C, solution: S, play: P, state: ActivityFaiscaGameState): FaiscaGameEvaluation
  /** Tem botão Conferir (montar e arrumar) ou confere no toque que decide. */
  hasCheckButton(config: C): boolean
  /** A mudança de jogada que decide e já confere (sem botão). */
  decides?(config: C, before: P, after: P): boolean
}>

/** Liga a lógica aos schemas da mecânica, com os tipos certos. */
export function defineExplorador<C extends z.ZodType, P extends z.ZodType, S extends z.ZodType>(
  _schemas: Readonly<{ config: C; play: P; solution: S }>,
  logica: NoInfer<ExploradorLogica<z.infer<C>, z.infer<P>, z.infer<S>>>,
): ExploradorLogica<z.infer<C>, z.infer<P>, z.infer<S>> {
  return logica
}

// ── Peças do Intermediário (canvas de 16/12/2026: cada jogo junta duas ideias e pede um passo a mais) ──

/**
 * A placa “conferir”: o Dedé ou a Debinha dá uma resposta e a criança diz se está certa. Fica na
 * config (é pública: a afirmação faz parte do enunciado). Não se chama `claim` de propósito: a
 * placa do Zappy do Faísca Avançado usa o estado da rodada; aqui o veredito vai na jogada.
 */
export const xplaca = z
  .strictObject({ quem: z.enum(['dede', 'debinha']), texto: xshortText })
  .readonly()
/** O que a criança respondeu à placa: “Está certo”, “Não está” ou ainda nada. */
export const xveredito = z.enum(['certo', 'errado']).nullable()

/** “Está certo” acabou de ser tocado: decide e o avaliador devolve o porquê (o erro típico). */
export const xconcordou = (
  before: Readonly<{ veredito?: 'certo' | 'errado' | null }>,
  after: Readonly<{ veredito?: 'certo' | 'errado' | null }>,
) => after.veredito === 'certo' && before.veredito !== 'certo'

/** Achar todos / dois jeitos: a lista guardada na jogada (cada item é a chave do achado). */
export const xachados = z.array(z.string().trim().min(1).max(60)).max(24).refine(xunique).readonly()
