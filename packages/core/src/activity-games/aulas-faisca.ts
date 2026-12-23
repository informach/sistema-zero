import { A1_AULAS } from './explorador/a1-aulas'
import { A2_AULAS } from './explorador/a2-aulas'
import { A3_AULAS } from './explorador/a3-aulas'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'

export type { AulaFaiscaMomento } from './explorador/aulas-tipos'

/**
 * As experiências "Faça você" das 12 aulas do curso de matemática da Faísca (canvas de
 * 17/12/2026): dois momentos por aula, logo depois do vídeo 2. O curso modela e a biblioteca
 * pratica: o momento 1 é o caso em que o vídeo 2 para, na pergunta e sem a resposta; o momento 2
 * é um caso novo. O `rever` cita uma frase da fala da aula (`FAISCA_VIDEO`, em
 * `docs/aulas-interativas-tecnico/matematica-olimpica/producao/pedagogia.py`; revisão de 22/12/2026).
 */
export const AULAS_FAISCA: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = { ...A1_AULAS, ...A2_AULAS, ...A3_AULAS }

/** As chaves e os títulos dos dois momentos, iguais em todas as aulas. */
export const MOMENTOS_FAISCA = [
  { key: 'como-no-video', title: 'Como no vídeo' },
  { key: 'outro-caso', title: 'Agora outro caso' },
] as const
