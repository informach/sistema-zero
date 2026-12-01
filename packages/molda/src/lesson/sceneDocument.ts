/**
 * `@sistemazero/molda/scene-document`: o documento 3D da geração 2 (`MoldaSceneDocument`,
 * `formatVersion: 2`) como DADO PURO — zero React, zero zustand, zero three, zero IndexedDB.
 *
 * Consumidores:
 * - **members** (serviço Bun, sem React): valida a entrega do bloco de Molda na borda
 *   (`readSceneDocument`, `sceneTriangleCount`) e guarda o JSON canônico (`sceneToJson`);
 * - **member-shell/admin** (navegador): criam o documento inicial do bloco
 *   (`createLessonSceneDocument`) e serializam o que a criança fez antes de enviar.
 *
 * A separação é do GRAFO DE MÓDULOS: `assets/purity.test.ts` anda os imports a partir deste arquivo
 * e reprova qualquer import de UI. O `./lesson` (React) reexporta daqui; o servidor importa só daqui.
 */

import { isMoldaAssetId } from '../core/id'
import { MOLDA_LIMITS } from '../core/limits'
import { MOLDA_TOOL_BANDS, type MoldaToolBandId, moldaToolFamilyIds } from '../core/toolFamilies'
import { createSceneProject } from '../scene/createProject'
import type { MoldaSceneDocument } from '../scene/document'
import { indexSceneDocument } from '../scene/documentIndex'
import { type MoldaSceneJson, sceneToJson } from '../scene/documentJson'
import { readSceneDocument as readSceneDocumentInternal } from '../scene/readDocument'
import { SceneValidationError } from '../scene/validation'
import { MOLDA_TEMPLATE_IDS, type MoldaTemplateId } from '../templates/types'

export type { MoldaSceneDocument } from '../scene/document'
export type { MoldaSceneJson } from '../scene/documentJson'
export { MOLDA_TEMPLATE_IDS, type MoldaTemplateId, SceneValidationError, sceneToJson }

/** O teto de triângulos do Molda: o bloco só pode apertar (`maxTriangles`). */
export const MOLDA_MAX_TRIANGLES = MOLDA_LIMITS.maxTriangles

/**
 * As faixas de ferramentas que um bloco de aula escolhe (`allowTools`), CUMULATIVAS: `intermediate`
 * libera o básico e o intermediário. São as `MOLDA_TOOL_BANDS` da oficina.
 */
export const MOLDA_LESSON_TOOL_TIERS = MOLDA_TOOL_BANDS
export type MoldaLessonToolTier = MoldaToolBandId

export function isMoldaTemplateId(value: unknown): value is MoldaTemplateId {
  return typeof value === 'string' && (MOLDA_TEMPLATE_IDS as readonly string[]).includes(value)
}

export function isMoldaLessonToolTier(value: unknown): value is MoldaLessonToolTier {
  return typeof value === 'string' && (MOLDA_LESSON_TOOL_TIERS as readonly string[]).includes(value)
}

/** As famílias liberadas por uma faixa (ela e as de baixo), no formato do `toolAccess.allow`. */
export function moldaLessonToolFamilies(tier: MoldaLessonToolTier): string[] {
  const upTo = MOLDA_LESSON_TOOL_TIERS.indexOf(tier)
  return moldaToolFamilyIds(MOLDA_LESSON_TOOL_TIERS.slice(0, upTo + 1))
}

export type SceneDocumentRead =
  | { status: 'valid'; document: MoldaSceneDocument }
  | { status: 'unsupported'; version: number }
  | { status: 'invalid'; path: string; message: string }

/**
 * Lê um documento da geração 2: o objeto em memória, o JSON de `sceneToJson` (pixels em base64) ou
 * o TEXTO desse JSON. Nunca lança. `unsupported` = outra geração (a 1, ou uma futura); `invalid`
 * diz o caminho e a frase do primeiro problema. O documento devolvido é uma cópia saneada.
 */
export function readSceneDocument(raw: unknown): SceneDocumentRead {
  let source = raw
  if (typeof raw === 'string') {
    try {
      source = JSON.parse(raw)
    } catch {
      return { status: 'invalid', path: '$', message: 'O arquivo do modelo não é um JSON válido.' }
    }
  }
  try {
    const read = readSceneDocumentInternal(source)
    if (read.status === 'valid') return { status: 'valid', document: read.document }
    if (read.status === 'unsupported') return { status: 'unsupported', version: read.version }
    return { status: 'invalid', path: read.path, message: read.message }
  } catch (error) {
    return {
      status: 'invalid',
      path: '$',
      message: error instanceof Error ? error.message : 'Documento inválido.',
    }
  }
}

/** `readSceneDocument` sem o motivo: o documento ou `null`. */
export function sceneFromJson(raw: unknown): MoldaSceneDocument | null {
  const read = readSceneDocument(raw)
  return read.status === 'valid' ? read.document : null
}

/** Triângulos que o modelo desenha (espelhos incluídos): a régua do `maxTriangles` do bloco. */
export function sceneTriangleCount(document: MoldaSceneDocument): number {
  return indexSceneDocument(document).triangleCount
}

export type LessonSceneStart = { kind: 'empty' } | { kind: 'template'; templateId: string }

/**
 * O documento com que a criança começa o bloco: vazio ou um modelo pronto, com o nome do modelo.
 * `id` (opcional) fixa a identidade, para o host reabrir o MESMO rascunho a cada visita (um id por
 * bloco + perfil); ausente, nasce um id novo. Lança `SceneValidationError` com a frase da criança
 * quando o começo, o nome ou o id são inválidos.
 *
 * Determinismo (review de 29/11/2026): com `id`, os ids INTERNOS (peças, geometrias, materiais e
 * qualquer outro que o molde gere) são derivados dele, então o mesmo bloco começa com o MESMO
 * conteúdo em qualquer aparelho e a impressão (`moldaContentFingerprint`, que ignora id, nome e
 * datas) sai igual. Só `createdAt`/`updatedAt` são do relógio de agora. Sem `id`, tudo é novo.
 */
export function createLessonSceneDocument(input: {
  start: LessonSceneStart
  modelName: string
  id?: string
}): MoldaSceneDocument {
  if (input.id !== undefined && !isMoldaAssetId(input.id))
    throw new SceneValidationError('id', 'Identificador de criação inválido.')
  const document = createSceneProject(
    input.start.kind === 'template'
      ? { kind: 'template', templateId: input.start.templateId, name: input.modelName }
      : { kind: 'empty', name: input.modelName },
  )
  if (input.id === undefined) return document
  return { ...withDerivedIds(document, input.id), id: input.id }
}

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g

/** Um UUID (mesmo formato do `newId`) derivado de `seed` e da ordem: FNV-1a 32 bits, 4 voltas. */
function derivedUuid(seed: string, index: number): string {
  let hex = ''
  for (let salt = 0; salt < 4; salt++) {
    let hash = 0x811c9dc5
    for (const char of `${seed}#${index}#${salt}`) {
      hash ^= char.charCodeAt(0)
      hash = Math.imul(hash, 0x01000193)
    }
    hex += (hash >>> 0).toString(16).padStart(8, '0')
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * Troca cada UUID gerado pelo molde (nas peças e nas referências, como `geometry:<peça>`) por um
 * derivado do `seed`, na ordem em que aparece. A ordem do molde é fixa, então o resultado também
 * é. Pixels (`Uint8Array`) passam intactos.
 */
function withDerivedIds(document: MoldaSceneDocument, seed: string): MoldaSceneDocument {
  const derived = new Map<string, string>()
  const swap = (text: string) =>
    text.replace(UUID_PATTERN, (uuid) => {
      let next = derived.get(uuid)
      if (next === undefined) {
        next = derivedUuid(seed, derived.size)
        derived.set(uuid, next)
      }
      return next
    })
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') return swap(value)
    if (Array.isArray(value)) return value.map(walk)
    if (value === null || typeof value !== 'object' || ArrayBuffer.isView(value)) return value
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)]))
  }
  return walk(document) as MoldaSceneDocument
}

/** O texto que trafega (entrega e rascunho): `JSON.stringify(sceneToJson(document))`. */
export function sceneToJsonText(document: MoldaSceneDocument): string {
  return JSON.stringify(sceneToJson(document) satisfies MoldaSceneJson)
}
