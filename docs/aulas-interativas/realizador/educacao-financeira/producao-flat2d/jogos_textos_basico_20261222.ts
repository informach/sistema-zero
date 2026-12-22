// Caderno (words) do básico do Realizador trocado na revisão de 22/12/2026 (aplicado por
// jogos_dicas_basico_20261222.ts). Cada entrada é [posição, texto de antes, texto novo]; a posição é
// "jogo.words.índice". O registro recusa rodar se o texto de antes não estiver lá.
// words[3] (a lâmpada da justificativa do relatório) acompanha o h de cada caso novo e words[2] dos bilhetes
// acompanha as fichas trocadas: os dois saem dos casos. Aqui ficam só os exemplos do caderno que davam a conta
// pronta de um laboratório ou tinham o dinheiro fora da escala nova do jogo.
export type Troca = [posicao: string, antes: string, depois: string]

export const TEXTOS_BASICO: Troca[] = [
  [
    // A conta pronta do laboratório 14 (o preço da peça divide a receita).
    '14.words.2',
    'Divida os R$ 120 pelo preço de cada peça.',
    'Exemplo: 5 diárias de R$ 200 rendem R$ 1.000. Se a diária sobe para R$ 250, 4 diárias rendem os mesmos R$ 1.000.',
  ],
  [
    // O laboratório 26 passou a R$ 5.000 hoje (escala 25): o caderno não fixa o valor.
    '26.words.2',
    'Atualize os R$ 200 multiplicando por 1,05 para cada mês.',
    'Atualize o valor de hoje multiplicando por 1,05 para cada mês.',
  ],
]
