import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { comCasosDoRealizador } from './explorador/realizador-casos'
import { REVER_DO_REALIZADOR } from './explorador/rever-do-realizador'
import { RR1_AULAS } from './explorador/rr1-aulas'
import { RR2_AULAS } from './explorador/rr2-aulas'
import { RR3_AULAS } from './explorador/rr3-aulas'
import { RR4_AULAS } from './explorador/rr4-aulas'
import { CASOS_RV1 } from './explorador/rv1-casos'
import { CASOS_RV2 } from './explorador/rv2-casos'
import { CASOS_RV3 } from './explorador/rv3-casos'
import { CASOS_RV4 } from './explorador/rv4-casos'
import { CASOS_RV5 } from './explorador/rv5-casos'
import { CASOS_RV6 } from './explorador/rv6-casos'
import { CASOS_RV7 } from './explorador/rv7-casos'
import { CASOS_RV8 } from './explorador/rv8-casos'
import { CASOS_RV9 } from './explorador/rv9-casos'
import { CASOS_RV10 } from './explorador/rv10-casos'
import { CASOS_RV11 } from './explorador/rv11-casos'
import { Y1_AULAS } from './explorador/y1-aulas'
import { Y2_AULAS } from './explorador/y2-aulas'
import { Y3_AULAS } from './explorador/y3-aulas'

type Catalogo = Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>

/**
 * Os protótipos das 68 aulas do curso de matemática do Realizador ("Matemática olímpica para
 * retomar e avançar", canvas de 19/12/2026): dois momentos por aula. Cada momento tem o passo do
 * Realizador: prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e,
 * depois do acerto, a situação nova (tocar, num caso do dia a dia adulto, o caminho que usa a mesma
 * matemática da aula e escolher entre três cartões a razão da escolha). 59 aulas reaproveitam o
 * brinquedo do Visionário, do Arquiteto ou do Inventor (`rr1…rr4`); 9 usam as mecânicas novas
 * (`aula_rea_*`, `y1…y3`). Nunca mudam com a revisão do Realizador (os testes de protótipo importam
 * daqui).
 */
export const AULAS_REALIZADOR_BASE: Catalogo = {
  ...RR1_AULAS,
  ...RR2_AULAS,
  ...RR3_AULAS,
  ...RR4_AULAS,
  ...Y1_AULAS,
  ...Y2_AULAS,
  ...Y3_AULAS,
}

/**
 * As experiências "Faça você" das 68 aulas do Realizador, como o curso as usa (revisão dos vídeos
 * flat 2D de 22/12/2026): os protótipos (`AULAS_REALIZADOR_BASE`) com o caso próprio do Realizador
 * onde o protótipo repetia o caso de outra faixa com os mesmos números, as dicas e os retornos que
 * entregavam a resposta corrigidos (`rv1-casos.ts` a `rv11-casos.ts`) e o "No vídeo:" que cita os
 * vídeos do Realizador (`rever-do-realizador.ts`, copiado da fonte dos vídeos pelo
 * `docs/aulas-interativas-tecnico/matematica-olimpica/producao/realizador_video/rever_no_core.py`). Nas
 * aulas 1 a 47 a seção vem antes do vídeo 3; nas aulas 48 a 68, depois do vídeo 2, e fecha a aula.
 */
export const AULAS_REALIZADOR: Catalogo = comCasosDoRealizador(
  AULAS_REALIZADOR_BASE,
  {
    ...CASOS_RV1,
    ...CASOS_RV2,
    ...CASOS_RV3,
    ...CASOS_RV4,
    ...CASOS_RV5,
    ...CASOS_RV6,
    ...CASOS_RV7,
    ...CASOS_RV8,
    ...CASOS_RV9,
    ...CASOS_RV10,
    ...CASOS_RV11,
  },
  REVER_DO_REALIZADOR,
)

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_REALIZADOR = MOMENTOS_FAISCA
