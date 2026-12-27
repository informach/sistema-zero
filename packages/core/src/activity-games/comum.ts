import { z } from 'zod'
import { pecaDoPlano } from './planejamento'

/**
 * O que os jogos da Faísca e do Explorador dividem sem depender das mecânicas: as listas fixas
 * que o cartão usa, o cartão de desafio A–E e a sua solução. Fica fora de `schemas.ts` para as
 * mecânicas do Explorador (pasta `explorador/`) usarem o cartão sem import circular.
 */

export const FAISCA_BEAD_COLORS = [
  'amarelo',
  'azul',
  'verde',
  'rosa',
  'roxo',
  'vermelho',
  'laranja',
] as const
export const FAISCA_PAPER_SHAPES = ['bola', 'triangulo_esquerda', 'triangulo_direita'] as const
export const FAISCA_HOUSE_ITEMS = [
  'gato',
  'cachorro',
  'coelho',
  'debinha',
  'dede',
  'zappy',
  // Só em publicações antigas: o conteúdo novo usa a família.
  'ana',
  'bia',
  'caio',
  'lia',
  'teo',
] as const
/** Explorador: as figuras desenhadas do trem e do cartão. */
export const EXPLORADOR_SHAPES = ['estrela', 'bola', 'quadrado', 'triangulo', 'coracao'] as const
/** Explorador: as direções da seta (a diagonal é a alternativa “torta” do cartão). */
export const EXPLORADOR_ARROWS = ['cima', 'direita', 'baixo', 'esquerda', 'diagonal'] as const
/** Explorador Avançado: para onde aponta o bico da bota (o giro de um quarto de volta). */
export const EXPLORADOR_BOOT_DIRECTIONS = ['cima', 'direita', 'baixo', 'esquerda'] as const

/** Explorador · o conteúdo do ano: as figuras que o quadro e o cartão desenham. */
export const ANO_FIGURAS = [
  'cubo',
  'paralelepipedo',
  'piramide',
  'cone',
  'cilindro',
  'esfera',
  'planta-cubo',
  'planta-paralelepipedo',
  'planta-piramide',
  'planta-cone',
  'planta-cilindro',
  'triangulo',
  'quadrado',
  'retangulo',
  'trapezio',
  'paralelogramo',
  'losango',
  'pentagono',
  'hexagono',
  'circulo',
  'caixa',
  'dado',
  'lata',
  'bola',
  'chapeu',
  'maca',
  'banana',
  'uva',
  'laranja',
  'bolinha',
  'moeda',
  'flor',
  'lapis',
  'meia',
  'peixe',
  'estrela',
  'sol',
  'lua',
  'gato',
  'cachorro',
  'passaro',
  'coelho',
  'livro',
  'copo',
  'seta',
  'bandeira',
  'letra-a',
  'letra-f',
  'letra-f-espelhada',
  'carrinho',
  'roda',
  'cadeira',
  'cadeira-quebrada',
  'pacote-lapis',
  'camisa-azul',
  'camisa-verde',
  'camisa-vermelha',
  'camisa-amarela',
  'caixa-vermelha',
  'caixa-azul',
  'caixa-verde',
  'espelho',
  'sala',
  'corrida',
  'regua',
  'trena',
  'balanca',
  'relogio',
] as const
export type AnoFigura = (typeof ANO_FIGURAS)[number]

const id = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/)
const int = (min: number, max: number) => z.number().int().min(min).max(max)
const unique = (values: readonly unknown[]) =>
  new Set(values.map((value) => JSON.stringify(value))).size === values.length
const bead = z.enum(FAISCA_BEAD_COLORS)
const cell = z.tuple([int(-2, 12), int(-2, 12)]).readonly()
const cells = z.array(cell).min(1).max(16).refine(unique).readonly()
const shortText = z.string().trim().min(1).max(200)

/** Uma alternativa do cartão de desafio (rodada 3 do Intermediário). */
export const paperMark = z
  .strictObject({ shape: z.enum(FAISCA_PAPER_SHAPES), x: int(0, 7), y: int(0, 4) })
  .readonly()
const cardOption = z.discriminatedUnion('kind', [
  /** Educação financeira: uma compra do planejamento (de uma a três peças). */
  z
    .strictObject({
      kind: z.literal('compra'),
      label: shortText,
      pieces: z.array(pecaDoPlano).min(1).max(3).readonly(),
    })
    .readonly(),
  /**
   * Até 20 na Faísca (as cartas do Avançado erram somando tudo: 17, 13, 16); até 999 no
   * Explorador, em algarismos (“4 dezenas e 13 unidades” tem a alternativa 413).
   */
  z.strictObject({ kind: z.literal('numero'), value: int(0, 999) }).readonly(),
  /** Uma casa da malha do caminho; a figura marca a casa com a letra da alternativa. */
  z.strictObject({ kind: z.literal('casa'), x: int(0, 9), y: int(0, 9) }).readonly(),
  /** O papel aberto, com os furos nas duas metades. */
  z
    .strictObject({ kind: z.literal('folha'), marks: z.array(paperMark).min(1).max(8).readonly() })
    .readonly(),
  z.strictObject({ kind: z.literal('peca'), cells, color: bead }).readonly(),
  z.strictObject({ kind: z.literal('dia'), day: int(0, 6) }).readonly(),
  /** Uma pessoa; duas são “iguais”; nenhuma é “não dá para saber”. */
  z
    .strictObject({
      kind: z.literal('pessoas'),
      ids: z.array(z.enum(FAISCA_HOUSE_ITEMS)).max(2).refine(unique).readonly(),
    })
    .readonly(),
  /** Um dos caminhos da formiga; a figura marca o caminho com a letra da alternativa. */
  z.strictObject({ kind: z.literal('trilha'), id }).readonly(),
  /** Uma figura de casas (dominós); `label` é o nome que o Zappy lê (“cruz de cinco”). */
  z
    .strictObject({
      kind: z.literal('figura'),
      cells,
      label: z.string().trim().min(1).max(40),
    })
    .readonly(),
  /** Uma vista de cima pintada na malha: casas [x, fundo] (fundo 0 é lá atrás). */
  z.strictObject({ kind: z.literal('vista'), cells }).readonly(),
  /** Explorador: uma figura desenhada (o vagão do trem). */
  z.strictObject({ kind: z.literal('forma'), shape: z.enum(EXPLORADOR_SHAPES) }).readonly(),
  /** Explorador: para onde a seta aponta depois de girar. */
  z.strictObject({ kind: z.literal('seta'), arrow: z.enum(EXPLORADOR_ARROWS) }).readonly(),
  /** Explorador Avançado: uma caixa de cubinhos, largura × fundo × altura (as peças que enchem). */
  z.strictObject({ kind: z.literal('caixa'), w: int(1, 4), d: int(1, 4), h: int(1, 4) }).readonly(),
  /**
   * Explorador Avançado: a bota depois de girar e espelhar. `aponta` é para onde vai o bico;
   * `espelhada` diz se ela passou pelo espelho em pé (o calcanhar troca de lado).
   */
  z
    .strictObject({
      /** Explorador · o conteúdo do ano: o nome ou a medida escrita, com o desenho se ajudar. */
      kind: z.literal('texto'),
      label: z.string().trim().min(1).max(60),
      figura: z.enum(ANO_FIGURAS).optional(),
      gira: int(0, 345).optional(),
    })
    .readonly(),
  z
    .strictObject({
      kind: z.literal('bota'),
      aponta: z.enum(EXPLORADOR_BOOT_DIRECTIONS),
      espelhada: z.boolean(),
    })
    .readonly(),
])
export type FaiscaCardOption = z.infer<typeof cardOption>
/**
 * Cartão de desafio: a figura é o próprio brinquedo da rodada, parado; as alternativas ficam aqui
 * e a certa fica na solução privada. “Testar no brinquedo” abre a mesma configuração e vira apoio.
 * São cinco, como na prova. Na Faísca podem ser três (`cartaoIssue`): quem ainda não lê precisa
 * guardar de cabeça o que ouviu.
 */
export const card = z
  .strictObject({
    options: z.array(cardOption).min(3).max(5).refine(unique).readonly(),
    /** O que o Zappy diz quando a criança abre o brinquedo. */
    toyPrompt: shortText,
  })
  .readonly()
export type FaiscaCard = z.infer<typeof card>

/** A alternativa certa do cartão e o porquê de cada errada (o Zappy diz depois de conferir). */
export const cardSolution = z
  .strictObject({
    answer: int(0, 4),
    reasons: z.array(z.string().trim().max(300)).min(3).max(5).readonly(),
  })
  .readonly()

/** Quantas alternativas o cartão tem: cinco em todas as faixas; na Faísca, também três. */
export function cartaoIssue(total: number, faisca: boolean): string | null {
  if (total === 5 || (faisca && total === 3)) return null
  return faisca ? 'O cartão tem três ou cinco alternativas.' : 'O cartão tem cinco alternativas.'
}
