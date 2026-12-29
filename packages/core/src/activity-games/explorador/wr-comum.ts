import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { AulaFaiscaMomento, AulasFaiscaDoGrupo } from './aulas-tipos'

/**
 * O comum das aulas do Visionário ("Matemática para pensar longe", canvas de 18/12/2026): os temas
 * dos módulos, os dados do passo do Visionário como estão nos protótipos (`gen-aulas-vis/vNN.py`:
 * `PREVER[r]` e `FRONTEIRA[r]`) e a montagem de um momento a partir do momento do Arquiteto (ou do
 * Inventor) com o mesmo brinquedo: tira o `porque` e a `revisao`, troca o tema e põe a previsão e
 * a fronteira. A fala da condição certa da fronteira é a da festa (`explanation`).
 */

/** O tema de cada módulo de 4 aulas do Visionário (`tema(n)` do protótipo). */
export const TEMAS_VISIONARIO = [
  '#a3271f', // A · aulas 1–4
  '#1b5cf3', // B · aulas 5–8
  '#0b7a3e', // C · aulas 9–12
  '#7036a7', // D · aulas 13–16
  '#b5470a', // E · aulas 17–20
  '#0b6e8a', // F · aulas 21–24
  '#a51957', // G · aulas 25–28
  '#8a5a00', // H · aulas 29–32
  '#3f3fb5', // I · aulas 33–36
  '#6b4fa0', // J · aulas 37–40
  '#1f6f5c', // K · aulas 41–42
] as const

/** O tema da aula `n` (1…42) do Visionário. */
export function temaVisionario(n: number): string {
  const tema = TEMAS_VISIONARIO[Math.floor((n - 1) / 4)]
  if (!tema) throw new Error(`Aula do Visionário fora do curso: ${n}.`)
  return tema
}

/** `PREVER[r]` do protótipo: a pergunta, os botões e qual deles acontece de fato. */
export type PreverVis = Readonly<{ perg: string; ops: readonly string[]; certo: number }>

/**
 * `FRONTEIRA[r]` do protótipo, como está lá: a afirmação, a fala que abre (`perg1`, se houver), os
 * 3 casos (texto e fala), o caso que testa de verdade, a pergunta da condição, as 3 condições
 * (texto e porquê; o da certa fica vazio: a fala dela é a festa) e a certa.
 */
export type FronteiraVis = Readonly<{
  afirmacao: string
  perg1?: string
  casos: readonly Readonly<{ t: string; fala: string }>[]
  casoCerto: number
  perg: string
  condicoes: readonly Readonly<{ t: string; porque: string }>[]
  certa: number
}>

/** O passo do Visionário de um momento: a previsão e a fronteira do protótipo. */
export type PassoVis = Readonly<{ prever: PreverVis; fronteira: FronteiraVis }>

const sem = (obj: object, chaves: readonly string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(obj).filter(([chave]) => !chaves.includes(chave)))

/** Só a parte do Visionário na config: a previsão e a fronteira (públicas). */
export function visConfig(passo: PassoVis) {
  const { prever, fronteira: f } = passo
  return {
    previsao: { pergunta: prever.perg, opcoes: prever.ops },
    fronteira: {
      afirmacao: f.afirmacao,
      ...(f.perg1 ? { pedido: f.perg1 } : {}),
      casos: f.casos.map((c) => c.t),
      pergunta: f.perg,
      condicoes: f.condicoes.map((c) => c.t),
    },
  }
}

/** Só a parte do Visionário na solução (privada); `explanation` é a fala da festa do momento. */
export function visSolucao(passo: PassoVis, explanation: string) {
  const { prever, fronteira: f } = passo
  return {
    previsao: prever.certo,
    fronteira: {
      caso: f.casoCerto,
      falasCasos: f.casos.map((c) => c.fala),
      certa: f.certa,
      falas: f.condicoes.map((c, i) => (i === f.certa ? explanation : c.porque)),
    },
  }
}

/** O momento de outro curso (`grupo[aula][m - 1]`), ou um erro claro se não existir. */
export function momentoDe(grupo: AulasFaiscaDoGrupo, aula: number, m: 1 | 2): AulaFaiscaMomento {
  const momento = grupo[aula]?.[m - 1]
  if (!momento) throw new Error(`Momento de base ausente: aula ${aula}, momento ${m}.`)
  return momento
}

/**
 * Um momento do Visionário a partir de um momento de base com o mesmo brinquedo: tira o `porque`
 * e a `revisao`, aplica `config`/`solution` (o que mudou no protótipo do Visionário: números,
 * plano, registro…), troca o tema e põe a previsão e a fronteira. `prompt`, `hints`, `rever` e
 * `explanation` vêm em `textos` quando mudaram.
 */
export function visionario(
  base: AulaFaiscaMomento,
  tema: string,
  passo: PassoVis,
  muda: Readonly<{
    prompt?: string
    hints?: readonly string[]
    rever?: string
    explanation?: string
    config?: Record<string, unknown>
    solution?: Record<string, unknown>
  }> = {},
): AulaFaiscaMomento {
  const explanation =
    muda.explanation ?? (base.solution as Readonly<{ explanation: string }>).explanation
  return {
    ...base,
    ...(muda.prompt !== undefined ? { prompt: muda.prompt } : {}),
    ...(muda.hints !== undefined ? { hints: muda.hints } : {}),
    ...(muda.rever !== undefined ? { rever: muda.rever } : {}),
    config: {
      ...sem(base.config, ['porque', 'revisao']),
      ...muda.config,
      tema,
      ...visConfig(passo),
    } as unknown as FaiscaGameConfig,
    solution: {
      ...sem(base.solution, ['porque', 'revisao']),
      ...muda.solution,
      explanation,
      ...visSolucao(passo, explanation),
    } as unknown as FaiscaGameSolution,
  }
}
