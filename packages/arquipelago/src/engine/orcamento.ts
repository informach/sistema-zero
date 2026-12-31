/** A cadência de desenho não altera a frequência do passo físico. */
export type MetaDeQuadros = 30 | 60
export const orcamentoMs = (meta: MetaDeQuadros) => 1000 / meta
