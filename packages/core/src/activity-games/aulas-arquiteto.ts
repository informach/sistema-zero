import { MOMENTOS_FAISCA } from './aulas-faisca'
import { comCasosDoArquiteto } from './explorador/arquiteto-casos'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { Q1_AULAS } from './explorador/q1-aulas'
import { Q2_AULAS } from './explorador/q2-aulas'
import { CASOS_QA1 } from './explorador/qa1-casos'
import { CASOS_QA2 } from './explorador/qa2-casos'
import { CASOS_QA3 } from './explorador/qa3-casos'
import { CASOS_QA4 } from './explorador/qa4-casos'
import { CASOS_QA5 } from './explorador/qa5-casos'
import { CASOS_QA6 } from './explorador/qa6-casos'
import { QR1_AULAS } from './explorador/qr1-aulas'
import { QR2_AULAS } from './explorador/qr2-aulas'
import { QR3_AULAS } from './explorador/qr3-aulas'
import { REVER_DO_ARQUITETO } from './explorador/rever-do-arquiteto'

type Catalogo = Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>

/**
 * Os protótipos das 38 aulas do curso de matemática do Arquiteto ("A arquitetura de uma boa
 * solução", canvas de 18/12/2026): dois momentos por aula. Cada momento tem o passo do Arquiteto:
 * prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e, depois do
 * acerto, revisar a solução de um colega (tocar a linha com o erro e escolher a correção entre
 * três cartões). 31 aulas reaproveitam o brinquedo do Inventor (`aula_inv_*`) ou do Construtor
 * (`aula_con_*`); 7 usam as mecânicas novas (`aula_arq_*`).
 *
 * É daqui que o Visionário (`wr1-aulas.ts` a `wr4-aulas.ts`) e o Realizador (`rr2-aulas.ts`,
 * `rr4-aulas.ts`) partem: eles continuam com estes momentos, com os números e o "No vídeo:" do
 * protótipo, até a revisão dos vídeos e dos jogos de cada faixa.
 */
export const AULAS_ARQUITETO_BASE: Catalogo = {
  ...QR1_AULAS,
  ...QR2_AULAS,
  ...QR3_AULAS,
  ...Q1_AULAS,
  ...Q2_AULAS,
}

/**
 * As experiências "Faça você" das 38 aulas do Arquiteto, como o curso as usa (revisão dos vídeos
 * flat 2D de 22/12/2026): os protótipos (`AULAS_ARQUITETO_BASE`) com o caso próprio do Arquiteto
 * onde o protótipo repetia o caso de outra faixa com os mesmos números, as dicas e os retornos que
 * entregavam a resposta corrigidos (`qa1-casos.ts` a `qa6-casos.ts`) e o "No vídeo:" que cita os
 * vídeos do Arquiteto (`rever-do-arquiteto.ts`, copiado da fonte dos vídeos pelo
 * `docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/rever_no_core.py`). Nas
 * aulas 1 a 22 a seção vem antes do vídeo 3; nas aulas 23 a 38, depois do vídeo 2, e fecha a aula.
 */
export const AULAS_ARQUITETO: Catalogo = comCasosDoArquiteto(
  AULAS_ARQUITETO_BASE,
  { ...CASOS_QA1, ...CASOS_QA2, ...CASOS_QA3, ...CASOS_QA4, ...CASOS_QA5, ...CASOS_QA6 },
  REVER_DO_ARQUITETO,
)

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_ARQUITETO = MOMENTOS_FAISCA
