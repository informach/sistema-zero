import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento } from './aulas-tipos'
import type { PreverVis } from './wr-comum'

export { momentoDe } from './wr-comum'

/**
 * O comum das aulas do Realizador ("Matemática olímpica para retomar e avançar", canvas de
 * 19/12/2026): os temas dos 17 módulos, os dados do passo do Realizador como estão nos protótipos
 * (`gen-aulas-rea/rNN.py`: `PREVER[r]` e `SITUACAO[r]`) e a montagem de um momento a partir do
 * momento do Visionário, do Arquiteto ou do Inventor com o mesmo brinquedo: tira o `porque`, a
 * `revisao` e a `fronteira`, troca o tema e põe a previsão e a situação nova. A fala da razão certa
 * da situação é a da festa (`explanation`).
 */

/** O tema de cada módulo de 4 aulas do Realizador (`tema(n)` do protótipo). */
export const TEMAS_REALIZADOR = [
  '#2b3d6e', // A · aulas 1–4
  '#1b5cf3', // B · aulas 5–8
  '#0b7a3e', // C · aulas 9–12
  '#7036a7', // D · aulas 13–16
  '#b5470a', // E · aulas 17–20
  '#0b6e8a', // F · aulas 21–24
  '#a51957', // G · aulas 25–28
  '#8a5a00', // H · aulas 29–32
  '#3f3fb5', // I · aulas 33–36
  '#a3271f', // J · aulas 37–40
  '#1f6f5c', // K · aulas 41–44
  '#6b4fa0', // L · aulas 45–48
  '#2d6a1f', // M · aulas 49–52
  '#9c3d6b', // N · aulas 53–56
  '#0f5f9e', // O · aulas 57–60
  '#7a4b14', // P · aulas 61–64
  '#455066', // Q · aulas 65–68
] as const

/** O tema da aula `n` (1…68) do Realizador. */
export function temaRealizador(n: number): string {
  const tema = TEMAS_REALIZADOR[Math.floor((n - 1) / 4)]
  if (!tema) throw new Error(`Aula do Realizador fora do curso: ${n}.`)
  return tema
}

/** `PREVER[r]` do protótipo (o mesmo formato do Visionário). */
export type PreverRea = PreverVis

/**
 * `SITUACAO[r]` do protótipo, como está lá: o caso do dia a dia, a fala que abre (`perg1`, se
 * houver), os 3 caminhos (texto e fala), o caminho que usa a mesma matemática, a pergunta da razão,
 * as 3 razões (texto e porquê; o da certa fica vazio: a fala dela é a festa) e a certa.
 */
export type SituacaoRea = Readonly<{
  contexto: string
  perg1?: string
  metodos: readonly Readonly<{ t: string; fala: string }>[]
  metodoCerto: number
  perg: string
  razoes: readonly Readonly<{ t: string; porque: string }>[]
  certa: number
}>

/** O passo do Realizador de um momento: a previsão e a situação nova do protótipo. */
export type PassoRea = Readonly<{ prever: PreverRea; situacao: SituacaoRea }>

const sem = (obj: object, chaves: readonly string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(obj).filter(([chave]) => !chaves.includes(chave)))

/** O que sai do momento de base: o passo final do curso de origem e a previsão dele. */
const PASSOS_DE_BASE = ['porque', 'revisao', 'fronteira', 'previsao'] as const

/** Só a parte do Realizador na config: a previsão e a situação (públicas). */
export function reaConfig(passo: PassoRea) {
  const { prever, situacao: s } = passo
  return {
    previsao: { pergunta: prever.perg, opcoes: prever.ops },
    situacao: {
      contexto: s.contexto,
      ...(s.perg1 ? { pedido: s.perg1 } : {}),
      metodos: s.metodos.map((m) => m.t),
      pergunta: s.perg,
      razoes: s.razoes.map((r) => r.t),
    },
  }
}

/** Só a parte do Realizador na solução (privada); `explanation` é a fala da festa do momento. */
export function reaSolucao(passo: PassoRea, explanation: string) {
  const { prever, situacao: s } = passo
  return {
    previsao: prever.certo,
    situacao: {
      metodo: s.metodoCerto,
      falasMetodos: s.metodos.map((m) => m.fala),
      certa: s.certa,
      falas: s.razoes.map((r, i) => (i === s.certa ? explanation : r.porque)),
    },
  }
}

/** O que muda no momento de base, como no protótipo do Realizador. */
export type MudaRea = Readonly<{
  prompt?: string
  hints?: readonly string[]
  rever?: string
  explanation?: string
  config?: Record<string, unknown>
  solution?: Record<string, unknown>
}>

/**
 * Um momento do Realizador a partir de um momento de base com o mesmo brinquedo: tira o `porque`,
 * a `revisao`, a `fronteira` e a previsão de origem, aplica `config`/`solution` (o que mudou no
 * protótipo do Realizador: números, plano, registro…), troca o tema e põe a previsão e a situação.
 * `prompt`, `hints`, `rever` e `explanation` vêm em `muda` quando mudaram.
 */
export function realizador(
  base: AulaFaiscaMomento,
  tema: string,
  passo: PassoRea,
  muda: MudaRea = {},
): AulaFaiscaMomento {
  const explanation =
    muda.explanation ?? (base.solution as Readonly<{ explanation: string }>).explanation
  return {
    ...base,
    ...(muda.prompt !== undefined ? { prompt: muda.prompt } : {}),
    ...(muda.hints !== undefined ? { hints: muda.hints } : {}),
    ...(muda.rever !== undefined ? { rever: muda.rever } : {}),
    config: {
      ...sem(base.config, PASSOS_DE_BASE),
      ...muda.config,
      tema,
      ...reaConfig(passo),
    } as unknown as FaiscaGameConfig,
    solution: {
      ...sem(base.solution, PASSOS_DE_BASE),
      ...muda.solution,
      explanation,
      ...reaSolucao(passo, explanation),
    } as unknown as FaiscaGameSolution,
  }
}
