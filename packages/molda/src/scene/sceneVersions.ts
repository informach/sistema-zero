/**
 * Versões nomeadas do modelo do Construtor (proposta "Pinta e Molda para o Construtor",
 * 17/12/2026). Funções PURAS: recebem o documento e devolvem outro, sem tocar no de entrada. A
 * lista e os tetos são os do núcleo (`@sistemazero/core/creations/named-versions`): até 12
 * versões, nome de até 60 letras, 4 milhões de caracteres somados (os pixels contados como
 * base64, `sceneVersionsChars`); passou, saem as mais antigas, e uma versão sozinha grande demais
 * é recusada (`null`).
 *
 * O retrato guarda a cena SEM as próprias versões, com a paleta e a grade (`snapshotScene`). Id,
 * nome e datas são do documento e não mudam ao voltar a uma versão. Documento com versões é
 * `formatVersion` 3; o gravador (`sceneToJson`) só escreve as versões com
 * `CONSTRUTOR_FORMATO.grava` (passo B), e a tela só deve oferecer isto nesse passo.
 */
import {
  appendNamedVersion,
  CREATION_VERSION_LIMITS,
  NAMED_VERSION_ID_PATTERN,
  restoreNamedVersion,
} from '@sistemazero/core/creations/named-versions'
import type { MoldaSceneDocument, MoldaSceneVersion, MoldaSceneVersionSnapshot } from './document'
import { withSceneFormat } from './inventorFormat'
import { sceneVersionsChars } from './versionSize'

/** O retrato da cena de agora, sem as versões. Cópia funda (pixels incluídos). */
export function snapshotScene(doc: MoldaSceneDocument): MoldaSceneVersionSnapshot {
  const snapshot: MoldaSceneVersionSnapshot = {
    paletteId: doc.paletteId,
    ...(doc.customPalette === undefined ? {} : { customPalette: doc.customPalette }),
    ...(doc.extraColors === undefined ? {} : { extraColors: doc.extraColors }),
    settings: doc.settings,
    nodes: doc.nodes,
    geometries: doc.geometries,
    materials: doc.materials,
    images: doc.images,
    mirrors: doc.mirrors,
    ...(doc.animations === undefined ? {} : { animations: doc.animations }),
    ...(doc.skins === undefined ? {} : { skins: doc.skins }),
  }
  return structuredClone(snapshot)
}

/** O documento com a lista nova: 3 com versões, 2 sem nenhuma (4 com trabalho do Inventor). */
function withVersions(doc: MoldaSceneDocument, versions: MoldaSceneVersion[]): MoldaSceneDocument {
  const { versions: _old, ...rest } = doc
  return withSceneFormat(
    versions.length ? { ...rest, formatVersion: 3, versions } : { ...rest, formatVersion: 2 },
  )
}

/**
 * "Guardar versão": acrescenta o retrato de agora no fim. `null` quando o nome está vazio ou passa
 * do teto, o id não é um id de versão (ou já existe), ou a versão sozinha não cabe no teto.
 */
export function saveSceneVersion(
  doc: MoldaSceneDocument,
  options: { name: string; now: number; id: string },
): MoldaSceneDocument | null {
  const name = options.name.trim()
  if (!name || name.length > CREATION_VERSION_LIMITS.nameMax) return null
  if (!NAMED_VERSION_ID_PATTERN.test(options.id)) return null
  if (doc.versions?.some((version) => version.id === options.id)) return null
  const versions = appendNamedVersion(
    doc.versions ?? [],
    { id: options.id, name, createdAt: options.now, snapshot: snapshotScene(doc) },
    CREATION_VERSION_LIMITS,
    sceneVersionsChars,
  )
  return versions ? withVersions(doc, versions) : null
}

/**
 * "Voltar a esta": guarda ANTES a cena de agora como "Antes de voltar a …" (id `newId`) e troca o
 * conteúdo pelo retrato escolhido. Id, nome e datas ficam. `null` quando a versão não existe, o
 * `newId` não serve ou o retrato de agora não cabe.
 */
export function restoreSceneVersion(
  doc: MoldaSceneDocument,
  versionId: string,
  options: { now: number; newId: string },
): MoldaSceneDocument | null {
  const versions = doc.versions ?? []
  if (
    !NAMED_VERSION_ID_PATTERN.test(options.newId) ||
    versions.some((version) => version.id === options.newId)
  )
    return null
  const restored = restoreNamedVersion(versions, versionId, snapshotScene(doc), {
    now: options.now,
    newId: options.newId,
    limits: CREATION_VERSION_LIMITS,
    measure: sceneVersionsChars,
  })
  if (!restored) return null
  const {
    customPalette: _customPalette,
    extraColors: _extraColors,
    animations: _animations,
    skins: _skins,
    ...identity
  } = doc
  return withVersions({ ...identity, ...structuredClone(restored.snapshot) }, restored.versions)
}
