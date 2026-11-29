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
import { MOLDA_TEMPLATE_IDS, type MoldaTemplateId } from '../templates/types'

export type { MoldaSceneDocument } from '../scene/document'
export type { MoldaSceneJson } from '../scene/documentJson'
export { MOLDA_TEMPLATE_IDS, type MoldaTemplateId, sceneToJson }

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
 */
export function createLessonSceneDocument(input: {
  start: LessonSceneStart
  modelName: string
  id?: string
}): MoldaSceneDocument {
  if (input.id !== undefined && !isMoldaAssetId(input.id))
    throw new TypeError('Identificador de criação inválido.')
  const document = createSceneProject(
    input.start.kind === 'template'
      ? { kind: 'template', templateId: input.start.templateId, name: input.modelName }
      : { kind: 'empty', name: input.modelName },
  )
  return input.id === undefined ? document : { ...document, id: input.id }
}

/** O texto que trafega (entrega e rascunho): `JSON.stringify(sceneToJson(document))`. */
export function sceneToJsonText(document: MoldaSceneDocument): string {
  return JSON.stringify(sceneToJson(document) satisfies MoldaSceneJson)
}
