/**
 * Versões nomeadas do personagem e do cenário vetoriais do Construtor (proposta "Pinta e Molda
 * para o Construtor", 17/12/2026). Funções PURAS: recebem o desenho e devolvem outro, sem tocar no
 * de entrada. A lista e os tetos são os do núcleo (`@sistemazero/core/creations/named-versions`):
 * até 12 versões, nome de até 60 letras, 4 milhões de caracteres somados; passou, saem as mais
 * antigas, e uma versão sozinha grande demais é recusada (`null`).
 *
 * O retrato guarda o desenho SEM as próprias versões (`PintaVectorVersionSnapshot`): tamanho do
 * quadro/folha, animações ou formas e as camadas com nome. Id, nome e datas são do desenho e não
 * mudam ao voltar a uma versão. Quem chama decide o `updatedAt` (o commit do editor).
 *
 * ⚠️ Formato novo: o desenho com `versions` grava o carimbo `PINTA_VECTOR_SCHEMA` e o envelope 10.
 * A tela só deve oferecer isto com `CONSTRUTOR_FORMATO.grava` (passo B).
 *
 * Inventor (17/12/2026): o retrato guarda também os grupos de camadas (`vectorLayerGroups`), e a
 * versão pode guardar "o que mudou e por quê" (`why`, texto da criança). Plano, registro,
 * créditos e conferências NÃO entram no retrato: voltar a uma versão não apaga o trabalho.
 * O mesmo vale para o trabalho do Arquiteto (`arquiteto`) e o do Visionário (`visionario`,
 * 18/12/2026): o retrato é uma lista do que é desenho, e nenhum dos dois entra nela.
 */
import {
  appendNamedVersion,
  CREATION_VERSION_LIMITS,
  NAMED_VERSION_ID_PATTERN,
  type NamedVersion,
  restoreNamedVersion,
} from '@sistemazero/core/creations/named-versions'
import {
  PINTA_VERSION_WHY_MAX,
  type PintaVectorVersion,
  type PintaVectorVersionSnapshot,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
  withPintaSchemaStamp,
} from './project'

export type VectorVersionedAsset = VectorSpriteAsset | VectorBackgroundAsset

/** O retrato do desenho de agora, sem as versões. Cópia funda: editar depois não muda o retrato. */
export function snapshotVectorAsset(asset: VectorVersionedAsset): PintaVectorVersionSnapshot {
  const layers = {
    ...(asset.vectorLayers?.length ? { vectorLayers: structuredClone(asset.vectorLayers) } : {}),
    ...(asset.vectorLayerGroups?.length
      ? { vectorLayerGroups: structuredClone(asset.vectorLayerGroups) }
      : {}),
  }
  if (asset.kind === 'vector-sprite')
    return {
      kind: asset.kind,
      frameWidth: asset.frameWidth,
      frameHeight: asset.frameHeight,
      animations: structuredClone(asset.animations),
      ...layers,
    }
  return {
    kind: asset.kind,
    width: asset.width,
    height: asset.height,
    shapes: structuredClone(asset.shapes),
    ...layers,
  }
}

/** O nome que a criança escreveu, aparado; `null` vazio ou acima do teto. */
function versionName(name: string): string | null {
  const trimmed = name.trim()
  return trimmed && trimmed.length <= CREATION_VERSION_LIMITS.nameMax ? trimmed : null
}

/** O desenho com a lista nova (o carimbo acompanha: entra com versões, sai sem nada novo). */
function withVersions<T extends VectorVersionedAsset>(
  asset: T,
  versions: readonly (NamedVersion<PintaVectorVersionSnapshot> | PintaVectorVersion)[],
): T {
  const { versions: _old, ...rest } = asset
  return withPintaSchemaStamp((versions.length ? { ...rest, versions } : rest) as unknown as T)
}

/**
 * "Guardar versão": acrescenta o retrato de agora no fim. `null` quando o nome está vazio ou passa
 * do teto, o id não é um id de versão, ou a versão sozinha não cabe no teto de tamanho.
 */
export function saveVectorVersion<T extends VectorVersionedAsset>(
  asset: T,
  options: { name: string; now: number; id: string; why?: string },
): T | null {
  const name = versionName(options.name)
  if (!name || !NAMED_VERSION_ID_PATTERN.test(options.id)) return null
  if (asset.versions?.some((version) => version.id === options.id)) return null
  // "O que mudou e por quê" (Inventor): opcional; vazio não grava o campo.
  const why = (options.why ?? '').replace(/\s+/g, ' ').trim().slice(0, PINTA_VERSION_WHY_MAX)
  const version: PintaVectorVersion = {
    id: options.id,
    name,
    createdAt: options.now,
    snapshot: snapshotVectorAsset(asset),
    ...(why ? { why } : {}),
  }
  const versions = appendNamedVersion<PintaVectorVersion>(
    asset.versions ?? [],
    version,
    CREATION_VERSION_LIMITS,
  )
  return versions ? withVersions(asset, versions) : null
}

/**
 * "Voltar a esta": guarda ANTES o desenho de agora como "Antes de voltar a …" (id `newId`) e troca
 * o conteúdo pelo retrato escolhido. Id, nome e datas ficam. `null` quando a versão não existe,
 * é de outro tipo, o `newId` não serve ou o retrato de agora não cabe.
 */
export function restoreVectorVersion<T extends VectorVersionedAsset>(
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
  const restored = restoreNamedVersion(versions, versionId, snapshotVectorAsset(asset), {
    now: options.now,
    newId: options.newId,
    limits: CREATION_VERSION_LIMITS,
  })
  if (!restored) return null
  const snapshot = structuredClone(restored.snapshot)
  const { vectorLayers: _layers, vectorLayerGroups: _groups, ...rest } = asset
  const layers = {
    ...(snapshot.vectorLayers?.length ? { vectorLayers: snapshot.vectorLayers } : {}),
    ...(snapshot.vectorLayerGroups?.length
      ? { vectorLayerGroups: snapshot.vectorLayerGroups }
      : {}),
  }
  const content =
    snapshot.kind === 'vector-sprite'
      ? {
          frameWidth: snapshot.frameWidth,
          frameHeight: snapshot.frameHeight,
          animations: snapshot.animations,
        }
      : { width: snapshot.width, height: snapshot.height, shapes: snapshot.shapes }
  return withVersions({ ...rest, ...content, ...layers } as unknown as T, restored.versions)
}
