/**
 * Dicionário comum de nomes e letras das ferramentas (decisão de 17/12/2026: tela própria em toda
 * faixa). Cada faixa ESCOLHE quais ferramentas mostra, mas nunca renomeia nem troca a letra de uma
 * ferramenta: quem sobe de faixa encontra "Escolher" no V em todas as telas. As cascas de faixa do
 * Pinta e do Molda leem daqui o nome e a letra (os ids são os da curadoria do Pinta,
 * `pinta/src/core/toolCuration.ts`, e os jeitos do Molda). Teste: `tool-names.test.ts` e os testes
 * de cada casca.
 *
 * ⚠️ Mudar um nome ou uma letra aqui muda em TODAS as faixas de uma vez. Ferramenta nova entra no
 * fim do grupo dela.
 */
export interface CreatorToolName {
  nome: string
  tecla: string
}

/** Pinta, desenho vetorial. */
export const PINTA_VECTOR_TOOL_NAMES = {
  select: { nome: 'Escolher', tecla: 'V' },
  reshape: { nome: 'Pontos', tecla: 'A' },
  pan: { nome: 'Mão', tecla: 'H' },
  brush: { nome: 'Lápis', tecla: 'B' },
  eraser: { nome: 'Apagar', tecla: 'E' },
  fill: { nome: 'Balde', tecla: 'G' },
  pen: { nome: 'Caneta', tecla: 'P' },
  rect: { nome: 'Retângulo', tecla: 'U' },
  ellipse: { nome: 'Círculo', tecla: 'O' },
  line: { nome: 'Linha', tecla: 'L' },
  polygon: { nome: 'Polígono', tecla: 'Y' },
  star: { nome: 'Estrela', tecla: 'S' },
  text: { nome: 'Texto', tecla: 'T' },
  picker: { nome: 'Pegar cor', tecla: 'I' },
} as const satisfies Record<string, CreatorToolName>

/** Pinta, desenho em pixel. */
export const PINTA_PIXEL_TOOL_NAMES = {
  pencil: { nome: 'Lápis', tecla: 'P' },
  eraser: { nome: 'Apagar', tecla: 'E' },
  fill: { nome: 'Balde', tecla: 'G' },
  recolor: { nome: 'Trocar cor', tecla: 'R' },
  select: { nome: 'Escolher', tecla: 'M' },
  line: { nome: 'Linha', tecla: 'L' },
  rect: { nome: 'Retângulo', tecla: 'U' },
  ellipse: { nome: 'Círculo', tecla: 'O' },
  picker: { nome: 'Pegar cor', tecla: 'I' },
} as const satisfies Record<string, CreatorToolName>

/** Molda: os jeitos de mexer na peça (as letras do `sceneCommandRegistry`). */
export const MOLDA_TOOL_NAMES = {
  select: { nome: 'Escolher', tecla: 'V' },
  move: { nome: 'Mover', tecla: 'G' },
  rotate: { nome: 'Girar', tecla: 'R' },
  scale: { nome: 'Tamanho', tecla: 'S' },
  /** As do Arquiteto (letras que a carta dele já mostrava), as Cotas e o Corte do Visionário. */
  pivot: { nome: 'Pivô', tecla: 'P' },
  extrude: { nome: 'Puxar', tecla: 'X' },
  mesh: { nome: 'Malha', tecla: 'E' },
  join: { nome: 'Unir', tecla: 'J' },
  dimensions: { nome: 'Cotas', tecla: 'K' },
  /** O Corte do Visionário: um plano que corta o modelo só na tela (C; Ctrl/Cmd+C segue copiar). */
  section: { nome: 'Corte', tecla: 'C' },
} as const satisfies Record<string, CreatorToolName>

export type PintaVectorToolNameId = keyof typeof PINTA_VECTOR_TOOL_NAMES
export type PintaPixelToolNameId = keyof typeof PINTA_PIXEL_TOOL_NAMES
export type MoldaToolNameId = keyof typeof MOLDA_TOOL_NAMES
