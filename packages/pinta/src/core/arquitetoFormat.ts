/**
 * O formato do Arquiteto no Pinta (17/12/2026, proposta "Pinta e Molda para o Arquiteto"): o molde
 * do formato do Inventor (`vectorNeedsInventorFormat`, carimbo 2, envelope 11), um degrau acima.
 *
 * - **Vetor** (`vector-sprite`/`vector-background`): o trabalho do Arquiteto mora num campo só,
 *   `arquiteto` (`@sistemazero/core/creations/arquiteto-work`: critérios, comparação, decisões,
 *   pendências, referências, cores com nome, variações e, desde 18/12/2026, as setas dos
 *   Estados). Com ele o desenho leva o carimbo `PINTA_VECTOR_ARQUITETO_SCHEMA` (3); o leitor do
 *   Inventor (até 2) recusa o desenho inteiro.
 * - **Pixel** (`pixel-sprite`/`pixel-background`, as telas de faixa em pixel): o trabalho do
 *   Inventor (`plan`, `testLog`, `checks`; os `credits` já eram lidos) e o do Arquiteto. O pixel não
 *   tem carimbo: a proteção é o envelope e a ordem A→B do rollout.
 * - **Envelope** `.pinta.json` 12 com qualquer um dos dois (`assetNeedsArquitetoEnvelope`).
 *
 * Os LEITORES entendem tudo já no passo A. Os GRAVADORES passam por `withPintaWriterGates` (chamado
 * pelo `withPintaSchemaStamp`, por onde passa toda gravação): sem `ARQUITETO_FORMATO.grava` o vetor
 * sai sem `arquiteto`; sem `FAIXA_NO_PIXEL.liga` o pixel sai sem os campos novos. Desligado, o
 * arquivo sai byte a byte como antes.
 *
 * ⚠️ O trabalho do Arquiteto não é o desenho: as impressões das conferências e da aula o ignoram
 * (`semTrabalhoDoArquiteto`), e o retrato das versões nunca o guarda.
 */
import {
  ARQUITETO_WORK_KEY,
  type ArquitetoWork,
  sanitizeArquitetoWork,
  withoutArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import { type InventorWork, sanitizeInventorWork } from '@sistemazero/core/creations/inventor-work'
import { ARQUITETO_FORMATO, FAIXA_NO_PIXEL } from '@sistemazero/core/creations/named-versions'
import {
  VISIONARIO_WORK_KEY,
  type VisionarioWork,
  withoutVisionarioWork,
} from '@sistemazero/core/creations/visionario-work'
import type {
  PintaAsset,
  PixelBackgroundAsset,
  PixelSpriteAsset,
  VectorBackgroundAsset,
  VectorSpriteAsset,
} from './project'
import { sanitizeVisionarioField, withVisionarioWriterGate } from './visionarioFormat'

/**
 * Os campos de trabalho que o pixel ganhou com as telas de faixa (os `credits` já eram do 11). O
 * `visionario` (18/12/2026, `core/visionarioFormat.ts`) pede o envelope 13.
 */
export const PIXEL_FAIXA_KEYS = [
  'plan',
  'testLog',
  'checks',
  ARQUITETO_WORK_KEY,
  VISIONARIO_WORK_KEY,
] as const

type DesenhoVetorial = VectorSpriteAsset | VectorBackgroundAsset
type DesenhoDePixel = PixelSpriteAsset | PixelBackgroundAsset

const ehVetorial = (asset: PintaAsset): asset is DesenhoVetorial =>
  asset.kind === 'vector-sprite' || asset.kind === 'vector-background'

const ehPixel = (asset: PintaAsset): asset is DesenhoDePixel =>
  asset.kind === 'pixel-sprite' || asset.kind === 'pixel-background'

/** O personagem ou o cenário vetorial tem trabalho do Arquiteto? Decide o carimbo 3. */
export function vectorNeedsArquitetoFormat(asset: DesenhoVetorial): boolean {
  return asset.arquiteto !== undefined
}

/** O desenho de pixel tem plano, registro, conferências ou trabalho do Arquiteto? Envelope 12. */
export function pixelNeedsFaixaFormat(asset: PintaAsset): boolean {
  if (!ehPixel(asset)) return false
  const record = asset as unknown as Record<string, unknown>
  return PIXEL_FAIXA_KEYS.some((key) => record[key] !== undefined)
}

/** O desenho usa algo que só o envelope 12 descreve? */
export function assetNeedsArquitetoEnvelope(asset: PintaAsset): boolean {
  return ehVetorial(asset) ? vectorNeedsArquitetoFormat(asset) : pixelNeedsFaixaFormat(asset)
}

/** O campo `arquiteto` saneado pelo núcleo, só quando sobra algo (sem ele, o desenho de sempre). */
export function sanitizeArquitetoField(record: Record<string, unknown>): {
  arquiteto?: ArquitetoWork
} {
  const arquiteto = sanitizeArquitetoWork(record[ARQUITETO_WORK_KEY])
  return arquiteto ? { arquiteto } : {}
}

/**
 * O trabalho do pixel: plano, registro, créditos e conferências (núcleo do Inventor), o Arquiteto e
 * o Visionário.
 */
export function sanitizePixelWork(
  record: Record<string, unknown>,
): InventorWork & { arquiteto?: ArquitetoWork; visionario?: VisionarioWork } {
  return {
    ...sanitizeInventorWork(record),
    ...sanitizeArquitetoField(record),
    ...sanitizeVisionarioField(record),
  }
}

/**
 * O desenho como os gravadores podem escrevê-lo agora (o passo A do rollout): sem
 * `ARQUITETO_FORMATO.grava`, o vetor perde o `arquiteto`; sem `VISIONARIO_FORMATO.grava`, o vetor e
 * o pixel perdem o `visionario` (e o pixel, as `versions`); sem `FAIXA_NO_PIXEL.liga`, o pixel perde
 * os campos novos e as `versions`. A MESMA referência quando não há nada a tirar.
 */
export function withPintaWriterGates<T extends PintaAsset>(input: T): T {
  const asset = withVisionarioWriterGate(input)
  if (ehVetorial(asset)) {
    if (ARQUITETO_FORMATO.grava || asset.arquiteto === undefined) return asset
    return withoutArquitetoWork(asset) as T
  }
  if (ehPixel(asset)) {
    // As versões do pixel (Visionário) também são das telas de faixa: saem sem `FAIXA_NO_PIXEL`.
    if (FAIXA_NO_PIXEL.liga || (!pixelNeedsFaixaFormat(asset) && asset.versions === undefined))
      return asset
    const copy: Record<string, unknown> = { ...asset }
    for (const key of PIXEL_FAIXA_KEYS) delete copy[key]
    delete copy.versions
    return copy as T
  }
  return asset
}

/**
 * O transporte do desenho sem o trabalho do Arquiteto e sem o do Visionário (para as impressões:
 * marcar um critério, escrever uma decisão, a Proposta ou um teste não muda o desenho). A MESMA
 * referência quando não há os campos.
 */
export function semTrabalhoDoArquiteto<T extends object>(
  wire: T,
): Omit<T, 'arquiteto' | 'visionario'> {
  return withoutVisionarioWork(withoutArquitetoWork(wire)) as Omit<T, 'arquiteto' | 'visionario'>
}
