/**
 * Os dados da oficina da Faísca (16/12/2026, prancha 3 do canvas): as cinco peças do trilho, as
 * nove cores e as contas que não dependem de tela (a peça de um nó, o passo das setas). Puro. O
 * Explorador (17/12/2026) usa a mesma oficina com sete peças (mais Rampa e Anel) e oito cores.
 */
import type { FaiscaPieceId } from '../../../../core/faiscaSceneCopy'
import { scenePaletteSwatches } from '../../../../core/sanitize'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { SCENE_ROOF, SCENE_STACK_STEP, type SceneStackedKind } from '../../../../scene/placement'
import { type SceneTurntableStop, turntableGroundAxes } from '../../../../viewport/viewportCamera'

export interface FaiscaColor {
  name: string
  hex: string
}

/** As nove cores da coluna, na ordem do canvas (três colunas). */
export const FAISCA_COLORS: readonly FaiscaColor[] = [
  { name: 'Amarelo', hex: '#FFC02E' },
  { name: 'Vermelho', hex: '#FF5A4E' },
  { name: 'Laranja', hex: '#FF9F43' },
  { name: 'Verde', hex: '#2FBF71' },
  { name: 'Azul', hex: '#1B5CF3' },
  { name: 'Roxo', hex: '#6D3BF5' },
  { name: 'Rosa', hex: '#F368A6' },
  { name: 'Marrom', hex: '#8B5A3C' },
  { name: 'Branco', hex: '#FFFFFF' },
]

export interface FaiscaPiece {
  id: FaiscaPieceId
  label: string
  kind: SceneStackedKind
  /** O ladrilho de 52 px do trilho. */
  tile: string
  /** A tinta do desenho do ladrilho (o telhado amarelo leva o desenho escuro). */
  ink: string
  /** A cor com que a peça nasce, uma das nove da coluna. */
  color: string
}

/** O trilho, de cima para baixo. */
export const FAISCA_PIECES: readonly FaiscaPiece[] = [
  { id: 'bloco', label: 'Bloco', kind: 'box', tile: '#1B5CF3', ink: '#FFFFFF', color: '#1B5CF3' },
  { id: 'bola', label: 'Bola', kind: 'sphere', tile: '#CF3F36', ink: '#FFFFFF', color: '#FF5A4E' },
  {
    id: 'tubo',
    label: 'Tubo',
    kind: 'cylinder',
    tile: '#0B7A54',
    ink: '#FFFFFF',
    color: '#2FBF71',
  },
  { id: 'cone', label: 'Cone', kind: 'cone', tile: '#C8246F', ink: '#FFFFFF', color: '#F368A6' },
  {
    id: 'telhado',
    label: 'Telhado',
    kind: 'roof',
    tile: '#FFC02E',
    ink: '#0F1A33',
    color: '#FFC02E',
  },
]

/** As oito cores da coluna do Explorador, na ordem do canvas (quatro colunas). */
export const EXPLORADOR_COLORS: readonly FaiscaColor[] = [
  { name: 'Verde-água', hex: '#2FB8C2' },
  { name: 'Azul', hex: '#1B5CF3' },
  { name: 'Vermelho', hex: '#FF5A4E' },
  { name: 'Amarelo', hex: '#FFC02E' },
  { name: 'Verde', hex: '#2FBF71' },
  { name: 'Roxo', hex: '#6D3BF5' },
  { name: 'Marrom', hex: '#8B5A3C' },
  { name: 'Branco', hex: '#FFFFFF' },
]

/**
 * O trilho do Explorador: as cinco da Faísca e mais a Rampa (`wedge`) e o Anel (`torus`), que o
 * arquivo já conhece (nada muda no formato). O ladrilho é o do canvas do Explorador.
 */
export const EXPLORADOR_PIECES: readonly FaiscaPiece[] = [
  ...FAISCA_PIECES,
  { id: 'rampa', label: 'Rampa', kind: 'wedge', tile: '#0E7C86', ink: '#FFFFFF', color: '#2FB8C2' },
  { id: 'anel', label: 'Anel', kind: 'torus', tile: '#6D3BF5', ink: '#FFFFFF', color: '#6D3BF5' },
]

/** `#rrggbb` → a cor `rgba` do material (sRGB de 0 a 1, opaca). */
export function faiscaRgba(hex: string): [number, number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [((value >> 16) & 0xff) / 255, ((value >> 8) & 0xff) / 255, (value & 0xff) / 255, 1]
}

function pieceByShape(
  document: MoldaSceneDocument,
  nodeId: string | undefined,
): FaiscaPieceId | null {
  const node = document.nodes.find((entry) => entry.id === nodeId)
  if (node?.kind !== 'mesh') return null
  const geometry = document.geometries.find((entry) => entry.id === node.geometryId)
  if (!geometry) return null
  if (geometry.kind === 'box') return 'bloco'
  if (geometry.kind === 'sphere') return 'bola'
  if (geometry.kind === 'cylinder') return 'tubo'
  if (geometry.kind === 'cone')
    return geometry.tessellation?.around === SCENE_ROOF.around ? 'telhado' : 'cone'
  if (geometry.kind === 'wedge') return 'rampa'
  if (geometry.kind === 'torus') return 'anel'
  return null
}

/**
 * Qual das peças do trilho (`pieces`; as cinco da Faísca por padrão) um nó é, pela forma; outra
 * forma qualquer = `null` ("a peça"). Na Faísca a rampa e o anel continuam "a peça".
 */
export function faiscaPieceOf(
  document: MoldaSceneDocument,
  nodeId: string | undefined,
  pieces: readonly FaiscaPiece[] = FAISCA_PIECES,
): FaiscaPieceId | null {
  const piece = pieceByShape(document, nodeId)
  return piece && pieces.some((entry) => entry.id === piece) ? piece : null
}

/** A cor da peça quando ela é uma das cores da coluna (`null` com paleta ou outra cor). */
export function faiscaColorOf(
  document: MoldaSceneDocument,
  nodeId: string | undefined,
  colors: readonly FaiscaColor[] = FAISCA_COLORS,
): string | null {
  const node = document.nodes.find((entry) => entry.id === nodeId)
  if (node?.kind !== 'mesh') return null
  const material = document.materials.find((entry) => entry.id === node.materialId)
  if (material?.baseColor.kind !== 'rgba') return null
  const value = material.baseColor.value
  return (
    colors.find(({ hex }) =>
      faiscaRgba(hex).every((channel, i) => Math.abs(channel - value[i]!) < 1e-6),
    )?.hex ?? null
  )
}

/**
 * A cor que o ladrilho da peça escolhida mostra: qualquer cor de base, da paleta do modelo (a peça
 * que já vem no modelo novo) ou das nove. `null` só quando a peça não tem cor lisa.
 */
export function faiscaSwatchOf(
  document: MoldaSceneDocument,
  nodeId: string | undefined,
): string | null {
  const node = document.nodes.find((entry) => entry.id === nodeId)
  if (node?.kind !== 'mesh') return null
  const material = document.materials.find((entry) => entry.id === node.materialId)
  if (!material) return null
  if (material.baseColor.kind === 'palette') {
    const index = material.baseColor.index
    return scenePaletteSwatches(document).find((swatch) => swatch.index === index)?.hex ?? null
  }
  const [r, g, b] = material.baseColor.value
  const byte = (channel: number) => Math.round(Math.min(1, Math.max(0, channel)) * 255)
  return `rgb(${byte(r)} ${byte(g)} ${byte(b)})`
}

export type FaiscaArrow = 'left' | 'back' | 'front' | 'right'

/** O passo de uma seta, no chão, a partir de quem olha (uma casa da mesa = um bloco). */
export function faiscaArrowDelta(
  stop: SceneTurntableStop,
  arrow: FaiscaArrow,
): [number, number, number] {
  const { right, away } = turntableGroundAxes(stop)
  const [axis, sign] =
    arrow === 'left'
      ? [right, -1]
      : arrow === 'right'
        ? [right, 1]
        : arrow === 'back'
          ? [away, 1]
          : [away, -1]
  return axis.map((value) => value * sign * SCENE_STACK_STEP || 0) as [number, number, number]
}

/** Maior e Menor: ×1,25 e ÷1,25. */
export const FAISCA_SCALE_STEP = 1.25
