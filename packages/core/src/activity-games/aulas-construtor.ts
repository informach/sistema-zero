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
 * vem antes do vídeo 3 (o engano comum, que fecha a aula); nas aulas 16 a 25, depois do vídeo 2.
 * O momento 1 é o caso em que o vídeo 2 para, sem a resposta, com o plano que o vídeo apresenta e
 * um registro parcial para completar pelo teclado de toque; o momento 2 é um caso novo, com uma
 * etapa de apoio a menos. O `rever` de cada momento cita uma frase dita nos vídeos que vêm antes do
 * jogo (revisão de 22/12/2026), nunca o resultado.
 */
export const AULAS_CONSTRUTOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...K1_AULAS, ...K2_AULAS, ...K3_AULAS, ...K4_AULAS, ...K5_AULAS }

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_CONSTRUTOR = MOMENTOS_FAISCA
