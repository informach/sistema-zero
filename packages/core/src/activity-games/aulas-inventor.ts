import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { N1_AULAS } from './explorador/n1-aulas'
import { N2_AULAS } from './explorador/n2-aulas'
import { N3_AULAS } from './explorador/n3-aulas'
import { NR1_AULAS } from './explorador/nr1-aulas'
import { NR2_AULAS } from './explorador/nr2-aulas'

/**
 * As experiências "Faça você" das 32 aulas do curso de matemática do Inventor ("Estratégias para
 * problemas novos", canvas de 18/12/2026): dois momentos por aula. Nas aulas 1 a 18 a seção vem
 * antes do vídeo 7; nas aulas 19 a 32, depois do vídeo 2. Cada momento tem o passo do Inventor:
 * prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e, depois do
 * acerto, escolher a razão entre três cartões ("Por quê?"). 21 aulas reaproveitam o brinquedo do
 * Construtor (`aula_con_*`); 11 usam as mecânicas novas (`aula_inv_*`).
 */
export const AULAS_INVENTOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...NR1_AULAS, ...NR2_AULAS, ...N1_AULAS, ...N2_AULAS, ...N3_AULAS }

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_INVENTOR = MOMENTOS_FAISCA
