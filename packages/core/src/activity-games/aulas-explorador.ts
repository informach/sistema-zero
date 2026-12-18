import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { X1_AULAS } from './explorador/x1-aulas'
import { X2_AULAS } from './explorador/x2-aulas'
import { X3_AULAS } from './explorador/x3-aulas'
import { X4_AULAS } from './explorador/x4-aulas'

/**
 * As experiências "Faça você" das 18 aulas do curso de matemática do Explorador ("Detetives dos
 * números e das formas", canvas de 17/12/2026): dois momentos por aula. Nas aulas 1 a 13 a seção
 * vem antes do vídeo 7 (o erro comum, que fecha a aula); nas aulas 14 a 18, depois do vídeo 2.
 * O momento 1 repete um exemplo com pausa do vídeo; o momento 2 é a verificação do roteiro
 * (nas aulas 2 e 12, que não tinham pergunta, um caso novo do roteiro com um dado trocado).
 */
export const AULAS_EXPLORADOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...X1_AULAS, ...X2_AULAS, ...X3_AULAS, ...X4_AULAS }

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_EXPLORADOR = MOMENTOS_FAISCA
