import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { X1_AULAS } from './explorador/x1-aulas'
import { X2_AULAS } from './explorador/x2-aulas'
import { X3_AULAS } from './explorador/x3-aulas'
import { X4_AULAS } from './explorador/x4-aulas'
import { X5_AULAS } from './explorador/x5-aulas'

/**
 * As experiências "Faça você" das 32 aulas do curso de matemática do Explorador ("Detetives dos
 * números e das formas", canvas de 17/12/2026): dois momentos por aula. Nas aulas 1 a 13 a seção
 * vem antes do vídeo 3 (o engano comum, que fecha a aula); nas aulas 14 a 32, depois do vídeo 2.
 * O momento 1 é o caso em que o vídeo 2 para, sem a resposta; o momento 2 é um caso novo. O `rever`
 * de cada momento cita uma frase dita nos vídeos da aula (revisão de 22/12/2026), nunca o resultado.
 */
export const AULAS_EXPLORADOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...X1_AULAS, ...X2_AULAS, ...X3_AULAS, ...X4_AULAS, ...X5_AULAS }

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_EXPLORADOR = [
  ...MOMENTOS_FAISCA,
  /** Só nas aulas que pedem um terceiro: montar a planta, inventar o problema… */
  { key: 'crie-o-seu', title: 'Agora crie o seu' },
] as const
