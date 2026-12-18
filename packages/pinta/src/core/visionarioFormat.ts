/**
 * O formato do Visionário no Pinta (18/12/2026, proposta "Pinta e Molda para o Visionário"): o molde
 * do formato do Arquiteto (`core/arquitetoFormat.ts`, carimbo 3, envelope 12), um degrau acima.
 *
 * - **Vetor** (`vector-sprite`/`vector-background`): o trabalho do Visionário mora num campo só,
 *   `visionario` (`@sistemazero/core/creations/visionario-work`: Proposta, marcos, testes com
 *   pessoas, licenças e "o que mudei", limites, próximo passo, fase do desenho, versão do protótipo,
 *   intenções dos estados e o que quer aprender), AO LADO do `arquiteto`, que o Visionário continua
 *   usando por baixo. Com ele o desenho leva o carimbo `PINTA_VECTOR_VISIONARIO_SCHEMA` (4); o
 *   leitor do Arquiteto (até 3) recusa o desenho inteiro.
 * - **Pixel** (`pixel-sprite`/`pixel-background`, as telas de faixa em pixel): o mesmo campo, lido
 *   pelo `sanitizePixelWork`. Sem carimbo: a proteção é o envelope e a ordem A→B do rollout.
 * - **Versões no pixel** (18/12/2026, `core/pixelVersions.ts`): `versions` no `pixel-sprite` e no
 *   `pixel-background`, gravadas pelo mesmo portão (sem `VISIONARIO_FORMATO.grava` ou sem
 *   `FAIXA_NO_PIXEL.liga` elas saem) e com o envelope 13. ⚠️ O pixel não tem carimbo: um leitor
 *   anterior apaga `versions` calado ao regravar. A produção recebe este leitor no passo A.
 * - **Envelope** `.pinta.json` 13 com o campo no vetor ou no pixel, ou com versões no pixel
 *   (`assetNeedsVisionarioEnvelope`).
 *
 * Os LEITORES entendem já no passo A. Os GRAVADORES passam por `withPintaWriterGates`
 * (`core/arquitetoFormat.ts`, chamado pelo `withPintaSchemaStamp`): sem `VISIONARIO_FORMATO.grava`
 * o campo sai do vetor e do pixel (no pixel, também sem `FAIXA_NO_PIXEL.liga`). Desligado, o
 * arquivo sai byte a byte como antes.
 *
 * ⚠️ O trabalho do Visionário não é o desenho: as impressões das conferências o ignoram
 * (`semTrabalhoDoArquiteto` tira os dois campos), e o retrato das versões nunca o guarda.
 */
import { VISIONARIO_FORMATO } from '@sistemazero/core/creations/named-versions'
import {
  sanitizeVisionarioWork,
  VISIONARIO_WORK_KEY,
  type VisionarioWork,
  withoutVisionarioWork,
} from '@sistemazero/core/creations/visionario-work'
import type { PintaAsset } from './project'

const temVisionario = (asset: PintaAsset): boolean =>
  (asset.kind === 'vector-sprite' ||
    asset.kind === 'vector-background' ||
    asset.kind === 'pixel-sprite' ||
    asset.kind === 'pixel-background') &&
  asset.visionario !== undefined

/**
 * O desenho de pixel tem versões (`core/pixelVersions.ts`, 18/12/2026)? Elas são do formato do
 * Visionário: gravam só com `VISIONARIO_FORMATO.grava` e pedem o envelope 13.
 */
export function pixelTemVersoes(asset: PintaAsset): boolean {
  return (
    (asset.kind === 'pixel-sprite' || asset.kind === 'pixel-background') &&
    asset.versions !== undefined
  )
}

/** O personagem ou o cenário vetorial tem trabalho do Visionário? Decide o carimbo 4. */
export function vectorNeedsVisionarioFormat(asset: { visionario?: VisionarioWork }): boolean {
  return asset.visionario !== undefined
}

/** O desenho (vetor ou pixel) usa algo que só o envelope 13 descreve? */
export function assetNeedsVisionarioEnvelope(asset: PintaAsset): boolean {
  return temVisionario(asset) || pixelTemVersoes(asset)
}

/** O campo `visionario` saneado pelo núcleo, só quando sobra algo (sem ele, o desenho de sempre). */
export function sanitizeVisionarioField(record: Record<string, unknown>): {
  visionario?: VisionarioWork
} {
  const visionario = sanitizeVisionarioWork(record[VISIONARIO_WORK_KEY])
  return visionario ? { visionario } : {}
}

/**
 * O desenho sem o `visionario` (e, no pixel, sem as `versions`) enquanto o gravador do Visionário
 * está desligado (passo A). A MESMA referência quando não há nada a tirar.
 */
export function withVisionarioWriterGate<T extends PintaAsset>(asset: T): T {
  if (VISIONARIO_FORMATO.grava) return asset
  const semTrabalho = temVisionario(asset) ? (withoutVisionarioWork(asset) as T) : asset
  if (!pixelTemVersoes(semTrabalho)) return semTrabalho
  const { versions: _versions, ...resto } = semTrabalho as T & { versions?: unknown }
  return resto as unknown as T
}

/**
 * O transporte do desenho sem o trabalho do Visionário (para as impressões: escrever a Proposta ou
 * registrar um teste não muda o desenho). A MESMA referência quando não há o campo.
 */
export function semTrabalhoDoVisionario<T extends object>(wire: T): Omit<T, 'visionario'> {
  return withoutVisionarioWork(wire)
}
