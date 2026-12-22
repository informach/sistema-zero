/**
 * Os dados do editor da Faísca (16/12/2026, prancha 2 do canvas aprovado): os seis instrumentos
 * na ordem do trilho, as 12 cores da coluna e as três grossuras. Sem React.
 *
 * Desde 17/12/2026 o mesmo editor serve o Explorador (7 e 8 anos, prancha 2 do canvas do
 * Explorador): a faixa escolhe o trilho (`toolsDaFaixa`), as grossuras e as formas da carta.
 */
import { COPY } from '../../../core/copy'
import type { VectorShape } from '../../../vector/model'
import type { VectorTool } from '../vector/vectorTools'
import type { FaiscaForma } from './pecas'

/**
 * As faixas com editor próprio. Compare a faixa EXATA, nunca o `creatorBandLayout`. O Inventor
 * (17/12/2026) monta a tela dele (`InventorEditor`), com o trilho próprio (`INVENTOR_TOOLS`).
 */
export type FaixaDoEditor =
  | 'faisca'
  | 'explorador'
  | 'construtor'
  | 'inventor'
  | 'arquiteto'
  | 'visionario'

export type FaiscaTool = 'lapis' | 'balde' | 'formas' | 'pecas' | 'mexer' | 'apagar'
/** O trilho do Explorador: sem Peças, com a Linha, e o Mexer vira Escolher. */
export type ExploradorTool = 'lapis' | 'linha' | 'formas' | 'balde' | 'escolher' | 'apagar'
/** O trilho do Construtor (17/12/2026): Escolher primeiro, com a Linha e o Pegar cor. */
export type ConstrutorTool =
  | 'escolher'
  | 'lapis'
  | 'linha'
  | 'formas'
  | 'balde'
  | 'apagar'
  | 'pegar'
/** Um instrumento de qualquer dos três trilhos. */
export type TrilhoTool = FaiscaTool | ExploradorTool | ConstrutorTool

export interface TrilhoToolInfo<T extends TrilhoTool = TrilhoTool> {
  id: T
  label: string
  /** O ladrilho de 52 px. */
  tile: string
  /** A tinta do ícone no ladrilho (o amarelo das Formas leva o ícone escuro). */
  ink: string
  /** A ferramenta do escopo vetorial que o instrumento liga. */
  vectorTool: VectorTool
}

export type FaiscaToolInfo = TrilhoToolInfo<FaiscaTool>

/** A ordem do trilho, de cima para baixo. Abre em Lápis. */
export const FAISCA_TOOLS: readonly FaiscaToolInfo[] = [
  {
    id: 'lapis',
    label: COPY.faisca.tool.lapis,
    tile: '#1B5CF3',
    ink: '#FFFFFF',
    vectorTool: 'brush',
  },
  {
    id: 'balde',
    label: COPY.faisca.tool.balde,
    tile: '#0B7A54',
    ink: '#FFFFFF',
    vectorTool: 'fill',
  },
  {
    id: 'formas',
    label: COPY.faisca.tool.formas,
    tile: '#FFC02E',
    ink: '#0F1A33',
    vectorTool: 'select',
  },
  {
    id: 'pecas',
    label: COPY.faisca.tool.pecas,
    tile: '#C8246F',
    ink: '#FFFFFF',
    vectorTool: 'select',
  },
  {
    id: 'mexer',
    label: COPY.faisca.tool.mexer,
    tile: '#6D3BF5',
    ink: '#FFFFFF',
    vectorTool: 'select',
  },
  {
    id: 'apagar',
    label: COPY.faisca.tool.apagar,
    tile: '#B55A00',
    ink: '#FFFFFF',
    vectorTool: 'eraser',
  },
]

/** O instrumento que corresponde a uma ferramenta do escopo (atalho de teclado, inserir). */
export function faiscaToolFor(tool: VectorTool, current: FaiscaTool): FaiscaTool | null {
  if (tool === 'brush') return 'lapis'
  if (tool === 'line' && current === 'formas') return 'formas'
  if (tool === 'fill') return 'balde'
  if (tool === 'eraser') return 'apagar'
  if (tool === 'select') return current === 'formas' || current === 'pecas' ? current : 'mexer'
  return null
}

/** O trilho do Explorador, na ordem do canvas. Abre em Lápis. */
export const EXPLORADOR_TOOLS: readonly TrilhoToolInfo<ExploradorTool>[] = [
  {
    id: 'lapis',
    label: COPY.explorador.tool.lapis,
    tile: '#1B5CF3',
    ink: '#FFFFFF',
    vectorTool: 'brush',
  },
  {
    id: 'linha',
    label: COPY.explorador.tool.linha,
    tile: '#0E7C86',
    ink: '#FFFFFF',
    vectorTool: 'line',
  },
  {
    id: 'formas',
    label: COPY.explorador.tool.formas,
    tile: '#FFC02E',
    ink: '#0F1A33',
    vectorTool: 'select',
  },
  {
    id: 'balde',
    label: COPY.explorador.tool.balde,
    tile: '#0B7A54',
    ink: '#FFFFFF',
    vectorTool: 'fill',
  },
  {
    id: 'escolher',
    label: COPY.explorador.tool.escolher,
    tile: '#6D3BF5',
    ink: '#FFFFFF',
    vectorTool: 'select',
  },
  {
    id: 'apagar',
    label: COPY.explorador.tool.apagar,
    tile: '#B55A00',
    ink: '#FFFFFF',
    vectorTool: 'eraser',
  },
]

/** O instrumento do Explorador que corresponde a uma ferramenta do escopo. */
export function exploradorToolFor(tool: VectorTool, current: TrilhoTool): ExploradorTool | null {
  if (tool === 'brush') return 'lapis'
  if (tool === 'line') return 'linha'
  if (tool === 'fill') return 'balde'
  if (tool === 'eraser') return 'apagar'
  if (tool === 'select') return current === 'formas' ? 'formas' : 'escolher'
  return null
}

/**
 * O trilho do Construtor, na ordem do canvas. Abre em Escolher. As Formas ligam a ferramenta de
 * arrastar da forma escolhida (`rect` de partida; o instrumento troca para `ellipse`, `polygon` ou
 * `star`), e o Pegar cor é o conta-gotas do escopo.
 */
export const CONSTRUTOR_TOOLS: readonly TrilhoToolInfo<ConstrutorTool>[] = [
  {
    id: 'escolher',
    label: COPY.construtor.tool.escolher,
    tile: '#6D3BF5',
    ink: '#FFFFFF',
    vectorTool: 'select',
  },
  {
    id: 'lapis',
    label: COPY.construtor.tool.lapis,
    tile: '#1B5CF3',
    ink: '#FFFFFF',
    vectorTool: 'brush',
  },
  {
    id: 'linha',
    label: COPY.construtor.tool.linha,
    tile: '#0E7C86',
    ink: '#FFFFFF',
    vectorTool: 'line',
  },
  {
    id: 'formas',
    label: COPY.construtor.tool.formas,
    tile: '#FFC02E',
    ink: '#0F1A33',
    vectorTool: 'rect',
  },
  {
    id: 'balde',
    label: COPY.construtor.tool.balde,
    tile: '#0B7A54',
    ink: '#FFFFFF',
    vectorTool: 'fill',
  },
  {
    id: 'apagar',
    label: COPY.construtor.tool.apagar,
    tile: '#B55A00',
    ink: '#FFFFFF',
    vectorTool: 'eraser',
  },
  {
    id: 'pegar',
    label: COPY.construtor.tool.pegar,
    tile: '#C8246F',
    ink: '#FFFFFF',
    vectorTool: 'picker',
  },
]

/** As ferramentas do escopo que são "uma forma de arrastar" (o instrumento Formas). */
export const CONSTRUTOR_SHAPE_TOOLS: readonly VectorTool[] = ['rect', 'ellipse', 'polygon', 'star']

/** O instrumento do Construtor que corresponde a uma ferramenta do escopo. */
export function construtorToolFor(tool: VectorTool): ConstrutorTool | null {
  if (tool === 'select') return 'escolher'
  if (tool === 'brush') return 'lapis'
  if (tool === 'line') return 'linha'
  if (CONSTRUTOR_SHAPE_TOOLS.includes(tool)) return 'formas'
  if (tool === 'fill') return 'balde'
  if (tool === 'eraser') return 'apagar'
  if (tool === 'picker') return 'pegar'
  return null
}

/** O trilho da faixa. */
export function toolsDaFaixa(band: FaixaDoEditor): readonly TrilhoToolInfo[] {
  if (band === 'construtor' || band === 'inventor') return CONSTRUTOR_TOOLS
  return band === 'explorador' ? EXPLORADOR_TOOLS : FAISCA_TOOLS
}

/** O instrumento da faixa que corresponde a uma ferramenta do escopo (atalho de teclado). */
export function trilhoToolFor(
  band: FaixaDoEditor,
  tool: VectorTool,
  current: TrilhoTool,
): TrilhoTool | null {
  if (band === 'construtor' || band === 'inventor') return construtorToolFor(tool)
  if (band === 'explorador') return exploradorToolFor(tool, current)
  return faiscaToolFor(tool, current as FaiscaTool)
}

/** As cinco formas da carta do Explorador, na ordem do canvas (sem a Nuvem da Faísca). */
export const EXPLORADOR_FORMAS: readonly FaiscaForma[] = [
  'quadrado',
  'bola',
  'triangulo',
  'estrela',
  'coracao',
]

export interface FaiscaColor {
  name: string
  hex: string
}

/** As 12 cores da coluna, na ordem do canvas (3 por linha). */
export const FAISCA_COLORS: readonly FaiscaColor[] = [
  { name: COPY.faisca.color.preto, hex: '#0F1A33' },
  { name: COPY.faisca.color.branco, hex: '#FFFFFF' },
  { name: COPY.faisca.color.vermelho, hex: '#FF5A4E' },
  { name: COPY.faisca.color.laranja, hex: '#FF9F43' },
  { name: COPY.faisca.color.amarelo, hex: '#FFC02E' },
  { name: COPY.faisca.color.verde, hex: '#2FBF71' },
  { name: COPY.faisca.color.verdeEscuro, hex: '#0B7A54' },
  { name: COPY.faisca.color.azulClaro, hex: '#4FC3F7' },
  { name: COPY.faisca.color.azul, hex: '#1B5CF3' },
  { name: COPY.faisca.color.roxo, hex: '#6D3BF5' },
  { name: COPY.faisca.color.rosa, hex: '#F368A6' },
  { name: COPY.faisca.color.marrom, hex: '#8B5A3C' },
]

/** A cor com que o editor abre (a do canvas). */
export const FAISCA_START_COLOR = '#1B5CF3'

export interface FaiscaThickness {
  label: string
  /** A bolinha da carta, em px de tela. */
  dot: number
  /** A grossura do traço, em unidades do desenho (folha de 480 x 360). */
  width: number
}

export const FAISCA_THICKNESS: readonly FaiscaThickness[] = [
  { label: COPY.faisca.thin, dot: 12, width: 3 },
  { label: COPY.faisca.medium, dot: 24, width: 8 },
  { label: COPY.faisca.thick, dot: 40, width: 16 },
]

/** O médio: a grossura com que o Lápis abre. */
export const FAISCA_START_WIDTH = 8

/** As quatro grossuras do Construtor (as bolinhas do canvas: 8, 14, 22 e 30 px). Abre na Média. */
export const CONSTRUTOR_THICKNESS: readonly FaiscaThickness[] = [
  { label: COPY.construtor.grossuras.fina, dot: 8, width: 3 },
  { label: COPY.construtor.grossuras.media, dot: 14, width: 6 },
  { label: COPY.construtor.grossuras.grossa, dot: 22, width: 10 },
  { label: COPY.construtor.grossuras.bemGrossa, dot: 30, width: 16 },
]

/** As grossuras do Explorador (as bolinhas do canvas: 10, 20 e 34 px). Abre no Médio, 8. */
export const EXPLORADOR_THICKNESS: readonly FaiscaThickness[] = [
  { label: COPY.faisca.thin, dot: 10, width: 4 },
  { label: COPY.faisca.medium, dot: 20, width: 8 },
  { label: COPY.faisca.thick, dot: 34, width: 16 },
]

/**
 * Pinta uma forma com a cor tocada (a régua do Balde): o traço do pincel e a linha não têm miolo,
 * então mudam o fio; as outras mudam o miolo e guardam o contorno. A figura não tem tinta.
 */
export function paintShape(shape: VectorShape, color: string): VectorShape {
  if (shape.type === 'image') return shape
  if ((shape.fill === 'none' || shape.type === 'line') && shape.stroke)
    return shape.stroke.color === color ? shape : { ...shape, stroke: { ...shape.stroke, color } }
  return shape.fill === color ? shape : { ...shape, fill: color }
}

// ── A tela da faixa no bloco de aula (`FAIXA_NA_AULA`, 17/12/2026) ─────────────

/** As ferramentas de forma da curadoria (`core/toolCuration.ts`), as do instrumento Formas. */
export const FERRAMENTAS_DE_FORMA: readonly VectorTool[] = ['rect', 'ellipse', 'polygon', 'star']

/** O que cada forma pronta da Faísca e do Explorador desenha (o coração e a nuvem são caminhos). */
const FERRAMENTA_DA_FORMA: Partial<Record<FaiscaForma, VectorTool>> = {
  bola: 'ellipse',
  quadrado: 'rect',
  triangulo: 'polygon',
  estrela: 'star',
}

/**
 * A forma pronta que a aula deixa: a da ferramenta que ela desenha; o coração e a nuvem (caminhos,
 * sem ferramenta própria) seguem o instrumento Formas.
 */
export function formaLiberada(forma: FaiscaForma, liberada: (toolId: string) => boolean): boolean {
  const ferramenta = FERRAMENTA_DA_FORMA[forma]
  return ferramenta ? liberada(ferramenta) : FERRAMENTAS_DE_FORMA.some((id) => liberada(id))
}

/**
 * O instrumento do trilho que a aula deixa (`useFaixaNaAula().liberada`, ids da curadoria). Cada
 * instrumento vale pela ferramenta do escopo que liga (`vectorTool`, os mesmos ids da curadoria:
 * `brush`, `line`, `fill`, `eraser`, `select`, `picker`, `pan`). Os que dependem de outras:
 * - Formas: alguma ferramenta de forma; na Faísca e no Explorador a forma entra pronta e o trilho
 *   vai para o Mexer/Escolher, então pede também o `select`;
 * - Linha da Faísca: fica em Formas e só precisa do `line`.
 * - Peças (Faísca): entram prontas e se mexem pelo Mexer (`select`).
 * Instrumento não liberado SOME do trilho (decisão de 17/12/2026: nada de cadeado na aula).
 */
export function instrumentoLiberado(
  band: FaixaDoEditor,
  info: { id: string; vectorTool: VectorTool },
  liberada: (toolId: string) => boolean,
): boolean {
  if (info.id === 'formas') {
    if (band === 'faisca' && liberada('line')) return true
    const algumaForma = FERRAMENTAS_DE_FORMA.some((id) => liberada(id))
    const pronta = band === 'faisca' || band === 'explorador'
    return algumaForma && (!pronta || liberada('select'))
  }
  if (info.id === 'pecas') return liberada('select')
  return liberada(info.vectorTool)
}
