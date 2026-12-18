/**
 * Versões nomeadas do desenho de PIXEL (Visionário, 18/12/2026, plano
 * `implemmente-a-proposta-transient-spindle.md` §A), no molde de `core/vectorVersions.ts`. Funções
 * PURAS: recebem o desenho e devolvem outro, sem tocar no de entrada. A lista e os tetos são os do
 * núcleo (`@sistemazero/core/creations/named-versions`): até 12 versões, nome de até 60 letras, 4
 * milhões de caracteres somados; passou, saem as mais antigas, e uma versão sozinha grande demais é
 * recusada (`null`).
 *
 * O retrato (`PintaPixelVersionSnapshot`) guarda o conteúdo do desenho: paleta, cores extras,
 * camadas e quadros (ou cels), com os bitmaps CODIFICADOS (`encodeBitmap`, RLE em base64). Assim o
 * retrato é JSON puro e o tamanho medido pelo núcleo (`namedVersionsChars`) é o do arquivo. Id,
 * nome, datas, a ligação com o jogo e o trabalho de faixa (plano, registro, créditos, conferências,
 * Arquiteto, Visionário) NÃO entram no retrato: voltar a uma versão não apaga o trabalho.
 *
 * ⚠️ O pixel não tem carimbo. Quem grava `versions` é o gravador do Visionário
 * (`withPintaWriterGates`: só com `VISIONARIO_FORMATO.grava` e `FAIXA_NO_PIXEL.liga`, envelope 13).
 * Um leitor antigo apaga `versions` calado ao regravar: a produção recebe este leitor no passo A.
 */
import {
  appendNamedVersion,
  CREATION_VERSION_LIMITS,
  NAMED_VERSION_ID_PATTERN,
  restoreNamedVersion,
} from '@sistemazero/core/creations/named-versions'
import { flattenCels } from '../pixel/layers'
import { decodeBitmap, type EncodedBitmap, encodeBitmap } from './bitmapCodec'
import {
  PINTA_VERSION_WHY_MAX,
  type PintaAnimation,
  type PintaAsset,
  type PintaBitmap,
  type PintaPixelFrame,
  type PintaPixelVersion,
  type PintaPixelVersionSnapshot,
  type PixelLayeredAsset,
  resolveAssetPalette,
} from './project'

/** O retrato do desenho de agora, sem as versões nem o trabalho de faixa. */
export function snapshotPixelAsset(asset: PixelLayeredAsset): PintaPixelVersionSnapshot {
  const base = {
    paletteId: asset.paletteId,
    ...(asset.customPalette ? { customPalette: structuredClone(asset.customPalette) } : {}),
    ...(asset.extraColors?.length ? { extraColors: [...asset.extraColors] } : {}),
    layers: asset.layers.map((layer) => ({ ...layer })),
  }
  if (asset.kind === 'pixel-sprite')
    return {
      kind: asset.kind,
      frameWidth: asset.frameWidth,
      frameHeight: asset.frameHeight,
      animations: asset.animations.map((animation) => ({
        ...animation,
        frames: animation.frames.map((cels) => cels.map((cel) => encodeBitmap(cel))),
      })),
      ...base,
    }
  const first = asset.cels[0]
  return {
    kind: asset.kind,
    width: first?.width ?? 1,
    height: first?.height ?? 1,
    cels: asset.cels.map((cel) => encodeBitmap(cel)),
    ...base,
  }
}

function decodeFrame(cels: readonly EncodedBitmap[]): PintaPixelFrame | null {
  const out: PintaBitmap[] = []
  for (const cel of cels) {
    const bitmap = decodeBitmap(cel)
    if (!bitmap) return null
    out.push(bitmap)
  }
  return out
}

/** O conteúdo que o retrato devolve ao desenho (`null` se algum bitmap não decodificar). */
function conteudoDoRetrato(snapshot: PintaPixelVersionSnapshot): Record<string, unknown> | null {
  const base = {
    paletteId: snapshot.paletteId,
    ...(snapshot.customPalette ? { customPalette: structuredClone(snapshot.customPalette) } : {}),
    ...(snapshot.extraColors?.length ? { extraColors: [...snapshot.extraColors] } : {}),
    layers: snapshot.layers.map((layer) => ({ ...layer })),
  }
  if (snapshot.kind === 'pixel-background') {
    const cels = decodeFrame(snapshot.cels)
    return cels ? { ...base, cels } : null
  }
  const animations: PintaAnimation<PintaPixelFrame>[] = []
  for (const animation of snapshot.animations) {
    const frames: PintaPixelFrame[] = []
    for (const cels of animation.frames) {
      const frame = decodeFrame(cels)
      if (!frame) return null
      frames.push(frame)
    }
    animations.push({ ...animation, frames })
  }
  return {
    ...base,
    frameWidth: snapshot.frameWidth,
    frameHeight: snapshot.frameHeight,
    animations,
  }
}

/** As chaves do conteúdo (as que o retrato troca). O resto do desenho fica. */
const CHAVES_DO_CONTEUDO = [
  'paletteId',
  'customPalette',
  'extraColors',
  'layers',
  'frameWidth',
  'frameHeight',
  'animations',
  'cels',
  'versions',
] as const

/** O nome que a pessoa escreveu, aparado; `null` vazio ou acima do teto. */
function versionName(name: string): string | null {
  const trimmed = name.trim()
  return trimmed && trimmed.length <= CREATION_VERSION_LIMITS.nameMax ? trimmed : null
}

/** O desenho com a lista nova (vazia = sem o campo). */
function withVersions<T extends PixelLayeredAsset>(
  asset: T,
  versions: readonly PintaPixelVersion[],
): T {
  const { versions: _old, ...rest } = asset
  return (versions.length ? { ...rest, versions: [...versions] } : rest) as T
}

/**
 * "Guardar versão": acrescenta o retrato de agora no fim. `null` quando o nome está vazio ou passa
 * do teto, o id não serve ou já existe, ou a versão sozinha não cabe no teto de tamanho.
 */
export function savePixelVersion<T extends PixelLayeredAsset>(
  asset: T,
  options: { name: string; now: number; id: string; why?: string },
): T | null {
  const name = versionName(options.name)
  if (!name || !NAMED_VERSION_ID_PATTERN.test(options.id)) return null
  if (asset.versions?.some((version) => version.id === options.id)) return null
  const why = (options.why ?? '').replace(/\s+/g, ' ').trim().slice(0, PINTA_VERSION_WHY_MAX)
  const version: PintaPixelVersion = {
    id: options.id,
    name,
    createdAt: options.now,
    snapshot: snapshotPixelAsset(asset),
    ...(why ? { why } : {}),
  }
  const versions = appendNamedVersion<PintaPixelVersion>(
    asset.versions ?? [],
    version,
    CREATION_VERSION_LIMITS,
  )
  return versions ? withVersions(asset, versions) : null
}

/**
 * "Voltar a esta": guarda ANTES o desenho de agora como "Antes de voltar a …" (id `newId`) e troca
 * o conteúdo pelo retrato escolhido. Id, nome, datas, a ligação com o jogo e o trabalho de faixa
 * ficam. `null` quando a versão não existe, é de outro tipo, não decodifica, o `newId` não serve
 * ou o retrato de agora não cabe.
 */
export function restorePixelVersion<T extends PixelLayeredAsset>(
  asset: T,
  versionId: string,
  options: { now: number; newId: string },
): T | null {
  const versions = asset.versions ?? []
  if (
    !NAMED_VERSION_ID_PATTERN.test(options.newId) ||
    versions.some((version) => version.id === options.newId)
  )
    return null
  const chosen = versions.find((version) => version.id === versionId)
  if (!chosen || chosen.snapshot.kind !== asset.kind) return null
  const conteudo = conteudoDoRetrato(chosen.snapshot)
  if (!conteudo) return null
  const restored = restoreNamedVersion(versions, versionId, snapshotPixelAsset(asset), {
    now: options.now,
    newId: options.newId,
    limits: CREATION_VERSION_LIMITS,
  })
  if (!restored) return null
  // A versão guardada antes de voltar não tem `why`; as outras seguem como estavam.
  const lista = restored.versions as PintaPixelVersion[]
  const resto: Record<string, unknown> = { ...asset }
  for (const chave of CHAVES_DO_CONTEUDO) delete resto[chave]
  return withVersions({ ...resto, ...conteudo } as unknown as T, lista)
}

/**
 * A miniatura de uma versão: o primeiro quadro do retrato com as camadas visíveis achatadas, e as
 * cores da paleta DO RETRATO. `null` no bitmap sem nada visível ou se não decodificar.
 */
export function quadroDoRetratoDoPixel(snapshot: PintaPixelVersionSnapshot): {
  bitmap: PintaBitmap | null
  colors: readonly string[]
} {
  const colors = resolveAssetPalette({
    kind: snapshot.kind,
    paletteId: snapshot.paletteId,
    ...(snapshot.customPalette ? { customPalette: snapshot.customPalette } : {}),
    ...(snapshot.extraColors ? { extraColors: snapshot.extraColors } : {}),
  } as unknown as PintaAsset)
  const cels =
    snapshot.kind === 'pixel-background' ? snapshot.cels : snapshot.animations[0]?.frames[0]
  const frame = cels ? decodeFrame(cels) : null
  return { bitmap: frame ? flattenCels(frame, snapshot.layers) : null, colors }
}
