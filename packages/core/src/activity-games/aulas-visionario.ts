import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { REVER_DO_VISIONARIO } from './explorador/rever-do-visionario'
import { comCasosDoVisionario } from './explorador/visionario-casos'
import { W1_AULAS } from './explorador/w1-aulas'
import { W2_AULAS } from './explorador/w2-aulas'
import { W3_AULAS } from './explorador/w3-aulas'
import { W4_AULAS } from './explorador/w4-aulas'
import { WR1_AULAS } from './explorador/wr1-aulas'
import { WR2_AULAS } from './explorador/wr2-aulas'
import { WR3_AULAS } from './explorador/wr3-aulas'
import { WR4_AULAS } from './explorador/wr4-aulas'
import { CASOS_WV1 } from './explorador/wv1-casos'
import { CASOS_WV2 } from './explorador/wv2-casos'
import { CASOS_WV3 } from './explorador/wv3-casos'
import { CASOS_WV4 } from './explorador/wv4-casos'
import { CASOS_WV5 } from './explorador/wv5-casos'
import { CASOS_WV6 } from './explorador/wv6-casos'
import { CASOS_WV7 } from './explorador/wv7-casos'
import { CASOS_WV8 } from './explorador/wv8-casos'

type Catalogo = Readonly<Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>>

/**
 * Os protótipos das 42 aulas do curso de matemática do Visionário ("Matemática para pensar longe",
 * canvas de 18/12/2026): dois momentos por aula. Cada momento tem o passo do Visionário: prever
 * antes de fazer (a previsão não é corrigida, volta no fim para comparar) e, depois do acerto,
 * testar a fronteira (tocar o caso que testa de verdade uma afirmação que parece valer sempre e
 * escolher entre três cartões a condição que a deixa verdadeira). 33 aulas reaproveitam o brinquedo
 * do Arquiteto (protótipo) ou do Inventor; 9 usam as mecânicas novas (`aula_vis_*`).
 *
 * É daqui que o Realizador (`rr1-aulas.ts` a `rr4-aulas.ts`) parte: ele continua com estes
 * momentos, com os números e o "No vídeo:" do protótipo, até a revisão dos vídeos e dos jogos dele.
 */
export const AULAS_VISIONARIO_BASE: Catalogo = {
  ...WR1_AULAS,
  ...WR2_AULAS,
  ...WR3_AULAS,
  ...WR4_AULAS,
  ...W1_AULAS,
  ...W2_AULAS,
  ...W3_AULAS,
  ...W4_AULAS,
}

/**
 * As experiências "Faça você" das 42 aulas do Visionário, como o curso as usa (revisão dos vídeos
 * flat 2D de 22/12/2026): os protótipos (`AULAS_VISIONARIO_BASE`) com o caso próprio do Visionário
 * onde o protótipo repetia o caso de outra faixa com os mesmos números, as dicas e os retornos que
 * entregavam a resposta corrigidos (`wv1-casos.ts` a `wv8-casos.ts`) e o "No vídeo:" que cita os
 * vídeos do Visionário (`rever-do-visionario.ts`, copiado da fonte dos vídeos pelo
 * `docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/rever_no_core.py`). Nas
 * aulas 1 a 23 a seção vem antes do vídeo 3; nas aulas 24 a 42, depois do vídeo 2, e fecha a aula.
 */
export const AULAS_VISIONARIO: Catalogo = comCasosDoVisionario(
  AULAS_VISIONARIO_BASE,
  {
    ...CASOS_WV1,
    ...CASOS_WV2,
    ...CASOS_WV3,
    ...CASOS_WV4,
    ...CASOS_WV5,
    ...CASOS_WV6,
    ...CASOS_WV7,
    ...CASOS_WV8,
  },
  REVER_DO_VISIONARIO,
)

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_VISIONARIO = MOMENTOS_FAISCA
