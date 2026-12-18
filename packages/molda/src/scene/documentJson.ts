import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  type NamedVersion,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { MoldaUnsupportedVersionError } from '../core/documentVersion'
import { bytesToBase64 } from '../core/skinCodec'
import { sceneHasArquitetoFormat, withoutArquitetoFormat } from './arquitetoFormat'
import type {
  MoldaSceneDocument,
  MoldaSceneVersionSnapshot,
  SceneImage,
  SceneImageLayer,
} from './document'
import { sceneHasInventorFormat, withoutInventorFormat } from './inventorFormat'
import { readSceneDocument } from './readDocument'
import { SceneValidationError } from './validation'
import { sceneHasVisionarioFormat, withoutVisionarioFormat } from './visionarioFormat'

type SceneLayerJson = Omit<SceneImageLayer, 'pixels'> & { pixels: string }
type SceneImageJson = Omit<SceneImage, 'layers'> & { layers: SceneLayerJson[] }
export type MoldaSceneVersionJson = NamedVersion<
  Omit<MoldaSceneVersionSnapshot, 'images'> & { images: SceneImageJson[] }
>
export type MoldaSceneJson = Omit<MoldaSceneDocument, 'images' | 'versions'> & {
  images: SceneImageJson[]
  versions?: MoldaSceneVersionJson[]
}

function imagesToJson(images: readonly SceneImage[]): SceneImageJson[] {
  return images.map((image) => ({
    ...image,
    layers: image.layers.map(({ pixels, ...layer }) => ({
      ...layer,
      pixels: bytesToBase64(pixels),
    })),
  }))
}

/**
 * Internal codec, not an enabled persistence writer. Owns all returned arrays/objects.
 *
 * O GRAVADOR do formato: escreve `formatVersion` 3 (com `versions`) só quando o documento tem
 * versões E `CONSTRUTOR_FORMATO.grava` (passo B do rollout do Construtor). No passo A, ou sem
 * versões, escreve 2 sem `versions`, byte a byte como antes.
 *
 * Inventor (17/12/2026): escreve 4 (o trabalho do Inventor no topo e a marca `noContact` nas
 * peças) só quando o documento tem esse trabalho E `INVENTOR_FORMATO.grava` (passo B). No passo A
 * tira tudo isso e segue a regra de cima: um documento sem trabalho do Inventor sai igual.
 *
 * Arquiteto (17/12/2026): escreve 5 (o campo `arquiteto` no topo) só quando o documento tem esse
 * trabalho E `ARQUITETO_FORMATO.grava` (passo B). No passo A tira o campo e segue as regras de cima.
 *
 * Visionário (18/12/2026): escreve 6 (o campo `visionario` no topo) só quando o documento tem esse
 * trabalho E `VISIONARIO_FORMATO.grava` (passo B). No passo A tira o campo e segue as regras de cima.
 */
export function sceneToJson(source: MoldaSceneDocument): MoldaSceneJson {
  const read = readSceneDocument(source)
  if (read.status === 'unsupported') throw new MoldaUnsupportedVersionError(read.version)
  if (read.status === 'invalid') throw new SceneValidationError(read.path, read.message)
  const visionario = VISIONARIO_FORMATO.grava && sceneHasVisionarioFormat(read.document)
  const topo = visionario ? read.document : withoutVisionarioFormat(read.document)
  const arquiteto = ARQUITETO_FORMATO.grava && sceneHasArquitetoFormat(topo)
  const base = arquiteto ? topo : withoutArquitetoFormat(topo)
  const inventor = INVENTOR_FORMATO.grava && sceneHasInventorFormat(base)
  const { versions = [], ...document } = inventor ? base : withoutInventorFormat(base)
  const keep = CONSTRUTOR_FORMATO.grava && versions.length > 0
  return {
    ...document,
    formatVersion: visionario ? 6 : arquiteto ? 5 : inventor ? 4 : keep ? 3 : 2,
    images: imagesToJson(document.images),
    ...(keep
      ? {
          versions: versions.map((version) => ({
            ...version,
            snapshot: { ...version.snapshot, images: imagesToJson(version.snapshot.images) },
          })),
        }
      : {}),
  }
}
