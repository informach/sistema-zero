import type { AulasExploradorDoGrupo } from './explorador/aulas-tipos'
import { CONSTRUTOR_ANO_1 } from './explorador/construtor-ano-1'
import { CONSTRUTOR_ANO_2 } from './explorador/construtor-ano-2'
import { CONSTRUTOR_ANO_3 } from './explorador/construtor-ano-3'

/**
 * O "Faça você" das 45 aulas do curso de matemática do Construtor (plano aprovado em 27/12/2026,
 * `docs/aulas-interativas/construtor/matematica-olimpica/PLANO-DE-AULAS-2026-12-27.md`): dois ou três
 * momentos por aula, com o programa da olimpíada e as habilidades da BNCC do 4º e do 5º ano.
 *
 * As 25 aulas de antes continuam em `aulas-construtor.ts`: as outras faixas partem delas e as provas
 * de lá conferem que nenhum caso se repete.
 */
export const AULAS_CONSTRUTOR_ANO: AulasExploradorDoGrupo = {
  ...CONSTRUTOR_ANO_1,
  ...CONSTRUTOR_ANO_2,
  ...CONSTRUTOR_ANO_3,
}
