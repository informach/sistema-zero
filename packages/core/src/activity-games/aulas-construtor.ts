import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { K1_AULAS } from './explorador/k1-aulas'
import { K2_AULAS } from './explorador/k2-aulas'
import { K3_AULAS } from './explorador/k3-aulas'
import { K4_AULAS } from './explorador/k4-aulas'
import { K5_AULAS } from './explorador/k5-aulas'

/**
 * As experiências "Faça você" das 25 aulas do curso de matemática do Construtor ("Construindo
 * soluções matemáticas", canvas de 18/12/2026): dois momentos por aula. Nas aulas 1 a 15 a seção
 * vem antes do vídeo 7 (o erro comum, que fecha a aula); nas aulas 16 a 25, depois do vídeo 2.
 * O momento 1 repete um exemplo do vídeo com o plano e um registro parcial para completar pelo
 * teclado de toque; o momento 2 é a verificação do roteiro, com uma etapa de apoio a menos (nas
 * aulas 16 a 25, em que o vídeo 2 resolve a verificação, o mesmo problema com dados trocados).
 */
export const AULAS_CONSTRUTOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...K1_AULAS, ...K2_AULAS, ...K3_AULAS, ...K4_AULAS, ...K5_AULAS }

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_CONSTRUTOR = MOMENTOS_FAISCA
