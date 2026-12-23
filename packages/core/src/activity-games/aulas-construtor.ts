import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { REVISAO_DO_CONSTRUTOR } from './explorador/construtor-revisao'
import { K1_AULAS } from './explorador/k1-aulas'
import { K2_AULAS } from './explorador/k2-aulas'
import { K3_AULAS } from './explorador/k3-aulas'
import { K4_AULAS } from './explorador/k4-aulas'
import { K5_AULAS } from './explorador/k5-aulas'
import { comRevisaoDoFacaVoce } from './explorador/revisao-do-faca-voce'

/**
 * As experiências "Faça você" das 25 aulas do curso de matemática do Construtor ("Construindo
 * soluções matemáticas", canvas de 18/12/2026): dois momentos por aula. Nas aulas 1 a 15 a seção
 * vem antes do vídeo 3 (o engano comum, que fecha a aula); nas aulas 16 a 25, depois do vídeo 2.
 * O momento 1 é o caso em que o vídeo 2 para, sem a resposta, com o plano que o vídeo apresenta e
 * um registro parcial para completar pelo teclado de toque; o momento 2 é um caso novo, com uma
 * etapa de apoio a menos. O `rever` de cada momento cita uma frase dita nos vídeos que vêm antes do
 * jogo (revisão de 22/12/2026), nunca o resultado.
 *
 * Estes são os momentos de antes da revisão do "Faça você" (22/12/2026): o Inventor e o Arquiteto
 * partem deles (`nr2-aulas.ts`, `antes-do-inventor.ts`) e eles não mudam.
 */
export const AULAS_CONSTRUTOR_BASE: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...K1_AULAS, ...K2_AULAS, ...K3_AULAS, ...K4_AULAS, ...K5_AULAS }

/**
 * O que o curso usa: a base com a revisão do "Faça você" de 22/12/2026 por cima (pedidos com uma
 * ação por vez e sem o dado que entrega a resposta; `explorador/construtor-revisao.ts`).
 */
export const AULAS_CONSTRUTOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = comRevisaoDoFacaVoce(AULAS_CONSTRUTOR_BASE, REVISAO_DO_CONSTRUTOR)

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_CONSTRUTOR = MOMENTOS_FAISCA
