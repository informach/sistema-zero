// Formato dos casos próprios do intermediário de finanças do Realizador (revisão de 22/12/2026), aplicados por
// jogos_dicas_intermediario_20261222.ts. O caso de cada rodada usa o formato do Visionário (o mesmo registro,
// a mesma mecânica, o mesmo accepted e a alternativa certa na mesma posição); aqui entram também as duas
// coisas que o Realizador tem a mais no relatório (3ª estrela): a investigação por fontes dos jogos sem teste
// numérico e as trocas do caderno que acompanham os casos novos.
import type { Caso } from '../../../visionario/educacao-financeira/producao-flat2d/jogos_casos_tipos'

export type { Caso }

/**
 * "Investigar o caso" do relatório nos jogos sem teste numérico (campo `sources` do jogo), lido por
 * arquiteto-intermediario.js e realizador-intermediario-evidencias.js:
 * [título, opção A, opção B, o que A mostra, o que B mostra,
 *  outra pista A, outra pista B, o que a pista A mostra, o que a pista B mostra].
 * No Realizador a pessoa registra A e B (as duas opções do primeiro bloco) antes de justificar.
 */
export type Fontes = Record<number, string[]>

/** Caderno do jogo (words): [jogo, índice, texto de antes, texto novo]. words[3] é a lâmpada das fichas. */
export type Palavra = [jogo: number, indice: number, antes: string, depois: string]
