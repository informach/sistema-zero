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
    return {
      ...base,
      ...muda,
      config: { ...base.config, tema, ...muda.config } as FaiscaGameConfig,
      solution: { ...base.solution, ...muda.solution } as FaiscaGameSolution,
    }
  }
