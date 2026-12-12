import { ValidationError } from '@sistemazero/core/errors'
import { PayloadTooLargeError } from '@sistemazero/core/http'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import {
  STUDIO_PROJECT_FORMAT_VERSION,
  STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
} from '@sistemazero/core/studio'
import {
  readSceneDocument,
  sceneToJson,
  sceneTriangleCount,
} from '@sistemazero/molda/scene-document'
import { pintaAssetFromWire, pintaAssetToWire } from '@sistemazero/pinta/assets'
import {
  MAX_MOLDA_LESSON_CHARS,
  MAX_PINTA_ASSET_CHARS,
  MAX_STUDIO_PROJECT_CHARS,
  MAX_SUBMISSION_MESSAGE_CHARS,
  pintaLessonLimitIssue,
  type SubmissionBlockKind,
} from '../course/lesson-block'
import { validateLiveSnapshot } from '../live/workspace-snapshot'

const documentLimits: Record<SubmissionBlockKind, number> = {
  studio: MAX_STUDIO_PROJECT_CHARS,
  pinta: MAX_PINTA_ASSET_CHARS,
  molda: MAX_MOLDA_LESSON_CHARS,
  pensa: 2_000_000,
}

export function submissionNote(message: string | null | undefined, spoken: boolean) {
  const note = message?.trim() ? message.trim() : null
  if (note !== null && note.length > MAX_SUBMISSION_MESSAGE_CHARS)
    throw new ValidationError(
      `O recado para o professor pode ter até ${MAX_SUBMISSION_MESSAGE_CHARS} caracteres.`,
    )
  return { note, noteSpoken: note !== null && spoken === true }
}

/** Applies to the canonical document or the server-produced gallery snapshot. */
export function assertSubmissionDocumentSize(kind: SubmissionBlockKind, project: unknown) {
  const json = JSON.stringify(project)
  if (json === undefined) throw new ValidationError('O documento da atividade é inválido.')
  if (json.length > documentLimits[kind])
    throw new PayloadTooLargeError('Projeto excede o tamanho máximo permitido')
}

export function assertSubmissionTriangleLimit(
  triangleCount: number | null,
  max: number | undefined,
) {
  if (triangleCount !== null && max !== undefined && triangleCount > max)
    throw new ValidationError(
      `O modelo passou de ${max} triângulos, o limite desta aula. Tire algumas peças ou detalhes e envie de novo.`,
    )
}

function isRecord(project: unknown): project is Record<string, unknown> {
  return project !== null && typeof project === 'object' && !Array.isArray(project)
}

/**
 * Caller owns the captured JSON. No lesson, baseline, runtime permission or gallery admission.
 * Omit current maxTriangles when canonicalizing a request for a historical receipt probe;
 * apply assertSubmissionTriangleLimit only to a genuinely new effect after that probe.
 */
export function prepareInlineSubmissionDocument(
  kind: SubmissionBlockKind,
  project: unknown,
  maxTriangles?: number,
) {
  let canonical = project,
    triangleCount: number | null = null
  if (kind === 'pensa') {
    const parsed = PensaBoardDocumentSchema.safeParse(project)
    if (!parsed.success) throw new ValidationError('O quadro do Pensa é inválido')
    canonical = parsed.data
  }
  if (kind === 'pinta') {
    const asset = pintaAssetFromWire(project)
    if (!asset) throw new ValidationError('O desenho do Pinta é inválido')
    canonical = pintaAssetToWire(asset)
    if (pintaLessonLimitIssue(canonical))
      throw new ValidationError('O desenho passou do tamanho que a aula aceita')
  }
  if (kind === 'molda') {
    const read = readSceneDocument(project)
    if (read.status !== 'valid')
      throw new ValidationError(
        read.status === 'unsupported'
          ? 'Atualize a página e abra o modelo no Molda antes de enviar.'
          : 'O modelo do Molda é inválido',
      )
    triangleCount = sceneTriangleCount(read.document)
    assertSubmissionTriangleLimit(triangleCount, maxTriangles)
    canonical = sceneToJson(read.document)
  }
  assertSubmissionDocumentSize(kind, canonical)
  if (kind === 'studio') {
    if (
      !isRecord(project) ||
      (project.formatVersion !== STUDIO_PROJECT_FORMAT_VERSION &&
        project.formatVersion !== STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION)
    )
      throw new ValidationError(
        'Atualize a página e abra o projeto no Estúdio antes de enviar esta versão.',
      )
    if (project.formatVersion === STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION) {
      if (typeof project.id !== 'string')
        throw new ValidationError('Identificador do projeto inválido.')
      canonical = validateLiveSnapshot(project, project.id)
    }
  }
  return { project: canonical, triangleCount }
}
