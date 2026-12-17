/**
 * Os dados do editor da Faísca (16/12/2026, prancha 2 do canvas aprovado): os seis instrumentos
 * na ordem do trilho, as 12 cores da coluna e as três grossuras. Sem React.
 */
import { COPY } from '../../../core/copy'
import type { VectorShape } from '../../../vector/model'
import type { VectorTool } from '../vector/vectorTools'

export type FaiscaTool = 'lapis' | 'balde' | 'formas' | 'pecas' | 'mexer' | 'apagar'

export interface FaiscaToolInfo {
  id: FaiscaTool
  label: string
  /** O ladrilho de 52 px. */
  tile: string
  /** A tinta do ícone no ladrilho (o amarelo das Formas leva o ícone escuro). */
  ink: string
  /** A ferramenta do escopo vetorial que o instrumento liga. */
  vectorTool: VectorTool
}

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
  if (tool === 'fill') return 'balde'
  if (tool === 'eraser') return 'apagar'
  if (tool === 'select') return current === 'formas' || current === 'pecas' ? current : 'mexer'
  return null
}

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
