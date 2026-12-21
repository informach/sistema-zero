import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { W1_AULAS } from './explorador/w1-aulas'
import { W2_AULAS } from './explorador/w2-aulas'
import { W3_AULAS } from './explorador/w3-aulas'
import { W4_AULAS } from './explorador/w4-aulas'
import { WR1_AULAS } from './explorador/wr1-aulas'
import { WR2_AULAS } from './explorador/wr2-aulas'
import { WR3_AULAS } from './explorador/wr3-aulas'
import { WR4_AULAS } from './explorador/wr4-aulas'

/**
 * As experiências "Faça você" das 42 aulas do curso de matemática do Visionário ("Matemática para
 * pensar longe", canvas de 18/12/2026): dois momentos por aula. Nas aulas 1 a 23 a seção vem
 * antes do vídeo 7; nas aulas 24 a 42, depois do vídeo 2. Cada momento tem o passo do Visionário:
 * prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e, depois do
 * acerto, testar a fronteira (tocar o caso que testa de verdade uma afirmação que parece valer
 * sempre e escolher entre três cartões a condição que a deixa verdadeira). 33 aulas reaproveitam o
 * brinquedo do Arquiteto ou do Inventor; 9 usam as mecânicas novas (`aula_vis_*`).
 */
export const AULAS_VISIONARIO: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = {
  ...WR1_AULAS,
  ...WR2_AULAS,
  ...WR3_AULAS,
  ...WR4_AULAS,
  ...W1_AULAS,
  ...W2_AULAS,
  ...W3_AULAS,
  ...W4_AULAS,
}

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_VISIONARIO = MOMENTOS_FAISCA
