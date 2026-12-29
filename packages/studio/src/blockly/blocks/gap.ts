import type { BlockDefinition } from './types'

/**
 * LACUNA: o "?" que a professora deixa num soquete para dizer "encaixe um bloco aqui" (atividade
 * guiada). É sempre uma SOMBRA: a criança arrasta um bloco por cima e, se tirar o bloco, o "?"
 * volta. Fica fora da paleta (`hidden`), porque só nasce pelo menu de autoria "Virar lacuna".
 *
 * Na IR a lacuna vira `null` (o "nada" que já existe, o mesmo do bloco "nada"): o programa continua
 * válido e roda, mas `null` nunca é a resposta certa de um jogo, e a conferência de "usou o bloco"
 * não conta a lacuna (ela não é nenhum dos blocos que um objetivo pede). Pela Ponte, o `null`
 * volta como o bloco "nada": a lacuna é marca do bloco, não do código.
 */
export const GAP_BLOCK_TYPE = 'sz_gap'

/** O texto que aparece nos Problemas (e no balão do bloco que tem a lacuna). */
export const GAP_MISSING_MESSAGE = 'Falta encaixar um bloco no espaço com ?'

/**
 * Lilás claro, fora do arco-íris das categorias (nenhuma família usa esse tom): a lacuna não pode
 * parecer bloco de nenhuma categoria. O desenho final (miolo claro, borda tracejada e "?" escuro)
 * vem do CSS (`.sz_gap` em `styles/studio.css`), que contrasta com qualquer cor de bloco em volta,
 * porque todas as cores de categoria são saturadas o bastante para letra branca.
 */
export const GAP_COLOUR = '#8f89f5'

export const GAP_BLOCKS: BlockDefinition[] = [
  {
    type: GAP_BLOCK_TYPE,
    message0: '%1',
    // O Blockly apara os espaços do texto da mensagem; num rótulo eles ficam (e alargam o "?").
    args0: [{ type: 'field_label', text: '      ?      ', class: 'sz-gap-label' }],
    output: 'JSValue',
    colour: GAP_COLOUR,
    hidden: true,
    tooltip: 'Encaixe um bloco aqui.',
  },
]
