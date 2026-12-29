/**
 * As medidas do palco da Cena Viva e o começo de uma criação nova, sem o catálogo de figuras: a
 * janela da nova criação (`CenaVivaStartDialog`) desenha as figuras com elas sem carregar o
 * catálogo, o codec nem a IR (C7b-a). `stage.ts` e `starter.ts` reexportam/usam daqui.
 *
 * O palco tem 6 casas de largura e 4 de altura, nos dois palcos (2D e 3D): o mesmo programa anda
 * igual nos dois. A coluna 0 é a da esquerda e a linha 0 é a de cima.
 */
import {
  CENA_DEFAULT_SCENE_ID,
  CENA_FALLBACK_ACTOR_ID,
  CENA_VIVA_PALCO_2D,
} from '@sistemazero/core/cena-art/defaults'

export const { columns: CENA_COLUMNS, rows: CENA_ROWS } = CENA_VIVA_PALCO_2D

export const CENA_DEFAULT_SCENE = `pronta:${CENA_DEFAULT_SCENE_ID}` as const

/**
 * O personagem que já está em cena (e escolhido) numa criação nova: o Zappy (16/12/2026), um
 * material do próprio projeto com este nome (`zappy.ts`: a folha 2D no palco, o modelo do
 * Arquipélago na mesa 3D). O gato continua entre os personagens prontos.
 */
export const CENA_STARTER_ACTOR = 'zappy'
/** Identificadores reservados às cópias do quadro do Pensa nos projetos novos. */
export const CENA_PENSA_DRAWINGS = { quem: 'meu-desenho', onde: 'meu-cenario' } as const
/** O personagem pronto de reserva: a ideia do Pensa sem um "Quem" que o palco conheça. */
export const CENA_READY_FALLBACK_ACTOR = `pronta:${CENA_FALLBACK_ACTOR_ID}` as const
/** A casa onde ele começa: a primeira das casas livres do palco (`stage.ts`, `DEFAULT_CELLS`). */
export const CENA_STARTER_CELL = { coluna: 1, linha: 2 } as const
