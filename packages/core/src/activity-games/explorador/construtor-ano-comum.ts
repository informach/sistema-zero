import { AULAS_CONSTRUTOR } from '../aulas-construtor'
import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'
import type { ConfigDoCon, SolucaoDoCon } from './aula-con-ano'
import type { AulaFaiscaMomento } from './aulas-tipos'

/** A cor de cada um dos nove módulos do curso (as cinco do Construtor, em ordem). */
export const TEMA_DO_MODULO = [
  '#1b5cf3',
  '#0b7a54',
  '#6637ca',
  '#b5470a',
  '#a51957',
  '#1b5cf3',
  '#0b7a54',
  '#6637ca',
  '#b5470a',
] as const

type Textos = Pick<AulaFaiscaMomento, 'prompt' | 'hints' | 'rever' | 'nome'>

/** Um momento num dos quadros novos (`aula-con-ano.ts`). */
export const momentoNovo =
  (tema: string) =>
  (
    m: Textos &
      Readonly<{
        config: Omit<ConfigDoCon, 'mechanic' | 'tema' | 'card'>
        solution: Omit<SolucaoDoCon, 'mechanic' | 'card'>
      }>,
  ): AulaFaiscaMomento => ({
    ...m,
    config: { mechanic: 'aula_con_ano', tema, ...m.config },
    solution: { mechanic: 'aula_con_ano', ...m.solution },
  })

/** As telas de antes que escrevem números de mil em diante e sabem pôr o ponto. */
const TELAS_COM_PONTO: readonly string[] = ['aula_con_escala', 'aula_con_unidade']
/** Os campos que não são texto da criança. */
const NAO_E_TEXTO: readonly string[] = ['mechanic', 'tema']

/**
 * O ponto dos milhares, que a aula 2 ensina, em todo texto da criança: “4006 − 1756” vira
 * “4.006 − 1.756”. Os valores que a tela confere são números e não mudam.
 */
export function comPontoDosMilhares<T>(valor: T): T {
  if (typeof valor === 'string') {
    return valor.replace(/(?<![\d.,#])\d{4,6}(?!\d|[.,]\d)/g, (n) =>
      n.replace(/\B(?=(\d{3})+$)/g, '.'),
    ) as T
  }
  if (Array.isArray(valor)) return valor.map(comPontoDosMilhares) as T
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(
      Object.entries(valor).map(([campo, v]) => [
        campo,
        NAO_E_TEXTO.includes(campo) ? v : comPontoDosMilhares(v),
      ]),
    ) as T
  }
  return valor
}

/**
 * Um momento das 25 aulas de antes (já com a revisão de 22/12/2026) dentro da aula nova: a tela, os
 * números e os porquês são os mesmos; mudam a cor do módulo, a frase do vídeo e o que a aula nova
 * precisa mudar.
 */
export const momentoDeAntes =
  (tema: string) =>
  (
    aula: number,
    momento: 1 | 2,
    muda: Partial<Textos> &
      Readonly<{
        rever: string
        config?: Readonly<Record<string, unknown>>
        solution?: Readonly<Record<string, unknown>>
      }>,
  ): AulaFaiscaMomento => {
    const base = AULAS_CONSTRUTOR[aula]?.[momento - 1]
    if (!base) throw new Error(`A aula ${aula} de antes não tem o momento ${momento}.`)
    const ponto = TELAS_COM_PONTO.includes(base.config.mechanic) ? { ponto: true } : {}
    return comPontoDosMilhares({
      ...base,
      ...muda,
      config: { ...base.config, tema, ...ponto, ...muda.config } as FaiscaGameConfig,
      solution: { ...base.solution, ...muda.solution } as FaiscaGameSolution,
    })
  }
