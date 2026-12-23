import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { REVISAO_DO_INVENTOR } from './explorador/inventor-revisao'
import { N1_AULAS } from './explorador/n1-aulas'
import { N2_AULAS } from './explorador/n2-aulas'
import { N3_AULAS } from './explorador/n3-aulas'
import { NR1_AULAS } from './explorador/nr1-aulas'
import { NR2_AULAS } from './explorador/nr2-aulas'
import { comRevisaoDoFacaVoce } from './explorador/revisao-do-faca-voce'

/**
 * As experiências "Faça você" das 32 aulas do curso de matemática do Inventor ("Estratégias para
 * problemas novos", canvas de 18/12/2026): dois momentos por aula. Nas aulas 1 a 18 a seção vem
 * antes do vídeo 7; nas aulas 19 a 32, depois do vídeo 2. Cada momento tem o passo do Inventor:
 * prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e, depois do
 * acerto, escolher a razão entre três cartões ("Por quê?"). 21 aulas reaproveitam o brinquedo do
 * Construtor (`aula_con_*`); 11 usam as mecânicas novas (`aula_inv_*`).
 *
 * Estes são os momentos de antes da revisão do "Faça você" (22/12/2026): o Arquiteto e o Realizador
 * partem deles (`qr1-aulas.ts` a `qr3-aulas.ts`, `rr2-aulas.ts`) e eles não mudam.
 */
export const AULAS_INVENTOR_BASE: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...NR1_AULAS, ...NR2_AULAS, ...N1_AULAS, ...N2_AULAS, ...N3_AULAS }

/**
 * O que o curso usa: a base com a revisão do "Faça você" de 22/12/2026 por cima (pedidos com uma
 * ação por vez e sem o dado que entrega a resposta; `explorador/inventor-revisao.ts`).
 */
export const AULAS_INVENTOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = comRevisaoDoFacaVoce(AULAS_INVENTOR_BASE, REVISAO_DO_INVENTOR)

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_INVENTOR = MOMENTOS_FAISCA
