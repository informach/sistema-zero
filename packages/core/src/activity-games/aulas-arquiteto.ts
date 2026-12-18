import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { Q1_AULAS } from './explorador/q1-aulas'
import { Q2_AULAS } from './explorador/q2-aulas'
import { QR1_AULAS } from './explorador/qr1-aulas'
import { QR2_AULAS } from './explorador/qr2-aulas'
import { QR3_AULAS } from './explorador/qr3-aulas'

/**
 * As experiências "Faça você" das 38 aulas do curso de matemática do Arquiteto ("A arquitetura de
 * uma boa solução", canvas de 18/12/2026): dois momentos por aula. Nas aulas 1 a 22 a seção vem
 * antes do vídeo 7; nas aulas 23 a 38, depois do vídeo 2. Cada momento tem o passo do Arquiteto:
 * prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e, depois do
 * acerto, revisar a solução de um colega (tocar a linha com o erro e escolher a correção entre
 * três cartões). 31 aulas reaproveitam o brinquedo do Inventor (`aula_inv_*`) ou do Construtor
 * (`aula_con_*`); 7 usam as mecânicas novas (`aula_arq_*`).
 */
export const AULAS_ARQUITETO: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...QR1_AULAS, ...QR2_AULAS, ...QR3_AULAS, ...Q1_AULAS, ...Q2_AULAS }

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_ARQUITETO = MOMENTOS_FAISCA
