import 'server-only'
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { SchoolLearningScopeRequestSchema } from '@sistemazero/core/learning-identity'
import {
  isStudioClassicPublication,
  isStudioProjectId,
  isStudioProPublication,
  isStudioPublication,
  isStudioPublicationId,
  isStudioPythonPublication,
  STUDIO_PRO_PUBLICATION_LIMITS,
  type StudioClassicPublication,
  type StudioProPublication,
  type StudioPublication,
  type StudioPythonPublication,
} from '@sistemazero/core/studio'
import {
  type StudioRoomPinReply,
  StudioRoomPinReplySchema,
  type StudioRoomPinRequest,
} from '@sistemazero/core/studio/artifact-authorization'
import { pintaImageRequiredRuntimeFeature } from '@sistemazero/core/studio/pinta-image'
import { assertLegacyStudioProjectMaterials } from '@sistemazero/core/studio/pinta-regional-reference'
import {
  PYTHON_MOLDA_SCENE_FEATURE,
  PYTHON_PINTA_REGIONS_FEATURE,
  PYTHON_PINTA_WORLD_FEATURE,
} from '@sistemazero/core/studio/python-runtime-features'
import {
  STUDIO_RECORDED_VOICE,
  STUDIO_RECORDED_VOICE_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import type {
  StudioPublicationRuntimeDecision,
  StudioRuntimeCandidate,
} from '@sistemazero/core/studio/runtime-authorization'
import { selectStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import type { EditableStudioProject, Project, PythonProjectDocument } from '@sistemazero/studio'
import { isCourseModelLibId } from '@sistemazero/studio/course-models'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import {
  admitRegionalProjectAssets,
  assertRegionalProjectAssetProof,
  type PintaRegionalProjectAdmissions,
} from '@sistemazero/studio/pinta-regional-admission'
import { withoutProjectPublication } from '@sistemazero/studio/project-publication'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/python-snapshot'
import { getEnv } from '../lib/env'
import {
  buildStudioProProject,
  isProStudioProject,
  opaqueStudioRuntimeExecutionId,
  proProjectTemplateId,
} from './studio-pro-runtime'

/** The selected Python release does not declare `publish`, or this context does not grant it. */
export const STUDIO_RUNTIME_PUBLISH_NOT_ALLOWED = 'RUNTIME_PUBLISH_NOT_ALLOWED'
export const STUDIO_PINTA_READER_OUTDATED = 'RUNTIME_PINTA_READER_OUTDATED'

export class StudioPublicationError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Specific public error code; callers fall back to their generic publication code. */
    readonly code?:
      | typeof STUDIO_RUNTIME_PUBLISH_NOT_ALLOWED
      | typeof STUDIO_PINTA_READER_OUTDATED
      | typeof STUDIO_RECORDED_VOICE
      /** MP-26: o jogo está guardado pela regra de hospedagem. */
      | 'STUDIO_PLAY_DORMANT',
  ) {
    super(message)
  }
}

/**
 * Proteção do menor (07/12/2026): a fala gravada pela criança nunca fica pública. A mesma recusa
 * (409, `STUDIO_RECORDED_VOICE`) vale para publicar, comparar, reativar uma versão e jogar.
 */
export function assertStudioProjectWithoutRecordedVoice(project: unknown): void {
  if (studioProjectHasRecordedVoice(project))
    throw new StudioPublicationError(409, STUDIO_RECORDED_VOICE_REFUSAL, STUDIO_RECORDED_VOICE)
}

/** Capture this requirement before stripping private recipe/provenance for publication. */
type PintaRuntimeFeature =
  | NonNullable<ReturnType<typeof pintaImageRequiredRuntimeFeature>>
  | typeof PYTHON_PINTA_REGIONS_FEATURE
export function studioRequiredPintaRuntimeFeatures(
  project: EditableStudioProject,
): PintaRuntimeFeature[] {
  if (project.programmingLanguage !== 'python') return []
  const required = new Set<PintaRuntimeFeature>()
  for (const asset of project.assets ?? []) {
    if (asset.regional) required.add(PYTHON_PINTA_REGIONS_FEATURE)
    const feature = asset.pintaImage && pintaImageRequiredRuntimeFeature(asset.pintaImage)
    if (feature) required.add(feature)
  }
  return [...required]
}
export function studioRequiresPintaSceneReader(project: EditableStudioProject): boolean {
  return studioRequiredPintaRuntimeFeatures(project).length > 0
}

/** Publish game content, never private tutoring notes or links to the author's workspace. */
export function studioPublicProject(
  project: Project,
  proof?: PintaRegionalProjectAdmissions,
): Project
export function studioPublicProject(
  project: PythonProjectDocument,
  proof?: PintaRegionalProjectAdmissions,
): PythonProjectDocument
export function studioPublicProject(
  project: EditableStudioProject,
  proof?: PintaRegionalProjectAdmissions,
): EditableStudioProject
export function studioPublicProject(
  project: EditableStudioProject,
  proof?: PintaRegionalProjectAdmissions,
): EditableStudioProject {
  // A versão pública nunca leva a voz da criança (cobre as revisões clássica e Python).
  assertStudioProjectWithoutRecordedVoice(project)
  if (proof) assertRegionalProjectAssetProof(project.assets, proof)
  else assertLegacyStudioProjectMaterials(project)
  const assets = project.assets?.map(
    // The published image is detached from the author's private Pinta recipe/provenance.
    // A course model keeps its library reference: it is public course art, and without it
    // the published game would only carry the empty placeholder model.
    ({ libId, libOrigin: _origin, libRevision: _revision, pintaImage: _pinta, ...asset }) =>
      isCourseModelLibId(libId) ? { ...asset, libId } : asset,
  )
  if (project.programmingLanguage === 'python') {
    if (project.kind === 'classic') return { ...withoutProjectPublication(project), assets }
    return { ...project, assets, proMeta: { templateId: project.proMeta.templateId } }
  }
  if (project.kind !== 'pro' || !project.proMeta) {
    // As versões guardadas dos blocos são o caderno da criança: o jogo publicado leva só os blocos
    // de agora (e a impressão do jogo não muda quando ela guarda uma versão).
    const { blockVersions: _versions, ...published } = project
    return { ...published, assets }
  }
  return {
    ...project,
    proMeta: { templateId: project.proMeta.templateId, devScript: project.proMeta.devScript },
    assets,
  }
}

export async function prepareStudioPublicProject(raw: unknown): Promise<EditableStudioProject> {
  const project = await prepareEditableStudioProject(raw)
  if (!project) throw new StudioPublicationError(400, 'Projeto inválido.')
  const proof = await admitRegionalProjectAssets(project.assets)
  return studioPublicProject(project, proof)
}

export function studioPublicationOwner(
  userId: string,
  accountId: string | null,
  school?: { profileId: string; institutionId: string; sessionId: string },
): string {
  if (accountId === null) {
    const principal = SchoolLearningScopeRequestSchema.safeParse({
      purpose: 'school_learning_scope_v1',
      ...school,
    })
    if (!principal.success || principal.data.profileId !== userId)
      throw new StudioPublicationError(400, 'A sessão escolar precisa ser conferida.')
    return createHash('sha256')
      .update(
        JSON.stringify(['studio-school-publication-v1', principal.data.institutionId, userId]),
      )
      .digest('hex')
  }
  return createHash('sha256')
    .update(JSON.stringify(['studio-publication-v1', accountId, userId]))
    .digest('hex')
}

/** Stable across a lost publish response; never based on a browser-supplied play id. */
export function studioPublicationPlayId(owner: string, context: string, requestId: string): string {
  const hash = createHash('sha256')
    .update(JSON.stringify([owner, context, requestId]))
    .digest('hex')
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

type PublicationResponse =
  | StudioPublication
  | { source: string; publication: StudioPublication }
  | { png: string }
  | { deleted: true }
  | { exists: boolean; disabled: boolean }
  | null
export async function callStudioPublication(
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<PublicationResponse> {
  const value = await requestStudioPublication(body, signal)
  return publicationResponse(body, value)
}

/** MP-27: prende a revisão ativa a uma sala nova (o Worker devolve o pin e as capacidades). */
export async function pinStudioPublicationRoom(
  body: StudioRoomPinRequest,
  signal?: AbortSignal,
): Promise<StudioRoomPinReply> {
  const pin = StudioRoomPinReplySchema.safeParse(await requestStudioPublication(body, signal))
  if (!pin.success || pin.data.playId !== body.playId || pin.data.revision !== body.revision)
    throw new StudioPublicationError(502, 'O serviço devolveu um pin de sala inválido.')
  return pin.data
}

async function requestStudioPublication(
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<unknown> {
  const env = getEnv()
  if (!env.STUDIO_PRO_RUNTIME_URL || !env.STUDIO_PRO_RUNTIME_TOKEN)
    throw new StudioPublicationError(503, 'A publicação ainda não está disponível neste ambiente.')
  const serialized = JSON.stringify(body)
  if (Buffer.byteLength(serialized) > STUDIO_PRO_PUBLICATION_LIMITS.maxRequestBytes)
    throw new StudioPublicationError(413, 'O projeto ficou grande demais para publicar.')
  const response = await fetch(`${env.STUDIO_PRO_RUNTIME_URL.replace(/\/$/, '')}/v1/publications`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STUDIO_PRO_RUNTIME_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: serialized,
    redirect: 'error',
    cache: 'no-store',
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(45_000)])
      : AbortSignal.timeout(45_000),
  })
  const value: unknown = await readJsonBodyWithLimit(
    response,
    STUDIO_PRO_PUBLICATION_LIMITS.maxRequestBytes,
  )
  if (!response.ok) {
    let message = 'Não foi possível atualizar a publicação. Consulte o histórico antes de repetir.'
    if (
      value &&
      typeof value === 'object' &&
      'error' in value &&
      value.error &&
      typeof value.error === 'object' &&
      'message' in value.error &&
      typeof value.error.message === 'string'
    )
      message = value.error.message.slice(0, 1000)
    throw new StudioPublicationError(
      [400, 403, 404, 409, 413, 429].includes(response.status) ? response.status : 502,
      message,
    )
  }
  return value
}

function publicationResponse(body: Record<string, unknown>, value: unknown): PublicationResponse {
  if (value === null) return value
  if (isStudioPublication(value) && value.playId === body.playId) return value
  if (
    (body.operation === 'purge' || body.operation === 'retire-reservation') &&
    value &&
    typeof value === 'object' &&
    'deleted' in value &&
    value.deleted === true
  )
    return { deleted: true }
  if (
    body.operation === 'resolve-status' &&
    value &&
    typeof value === 'object' &&
    'exists' in value &&
    typeof value.exists === 'boolean' &&
    'disabled' in value &&
    typeof value.disabled === 'boolean'
  )
    return { exists: value.exists, disabled: value.disabled }
  if (
    value &&
    typeof value === 'object' &&
    'png' in value &&
    typeof value.png === 'string' &&
    value.png.length <= 3_333_336 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(value.png)
  )
    return { png: value.png }
  if (
    value &&
    typeof value === 'object' &&
    'source' in value &&
    typeof value.source === 'string' &&
    'publication' in value &&
    isStudioPublication(value.publication) &&
    value.publication.playId === body.playId
  )
    return { source: value.source, publication: value.publication }
  throw new StudioPublicationError(502, 'O serviço devolveu uma publicação inválida.')
}

export async function publishStudioProRevision(options: {
  project: Project
  source: string
  playId: string
  owner: string
  requestId: string
  expectedVersion: number
  parentOrigin: string
  signal?: AbortSignal
}): Promise<StudioProPublication> {
  const env = getEnv()
  const { project } = options
  const templateId = proProjectTemplateId(project)
  if (!isProStudioProject(project) || !templateId)
    throw new StudioPublicationError(400, 'Projeto Pro inválido.')
  if (!env.STUDIO_PRO_RUNTIME_URL || !env.STUDIO_PRO_RUNTIME_TOKEN)
    throw new StudioPublicationError(
      503,
      'A publicação Pro ainda não está disponível neste ambiente.',
    )
  if (!isStudioPublicationId(options.playId))
    throw new StudioPublicationError(400, 'Publicação inválida.')
  const sourceHash = createHash('sha256').update(options.source).digest('hex')
  const replay = await callStudioPublication(
    {
      operation: 'lookup',
      playId: options.playId,
      owner: options.owner,
      requestId: options.requestId,
      sourceHash,
    },
    options.signal,
  )
  if (isStudioProPublication(replay)) return replay
  const previous = await callStudioPublication(
    { operation: 'get', playId: options.playId, owner: options.owner },
    options.signal,
  )
  if (
    previous &&
    isStudioProPublication(previous) &&
    previous.version !== options.expectedVersion
  ) {
    throw new StudioPublicationError(
      409,
      'A publicação mudou. Atualize o histórico antes de publicar outra versão.',
    )
  }
  const built = await buildStudioProProject({
    project,
    templateId,
    executionId: await opaqueStudioRuntimeExecutionId('publication', options.owner, project.id),
    runtimeUrl: env.STUDIO_PRO_RUNTIME_URL,
    runtimeToken: env.STUDIO_PRO_RUNTIME_TOKEN,
    parentOrigin: options.parentOrigin,
    signal: options.signal,
    validate: true,
  })
  if (!built.artifact)
    throw new StudioPublicationError(502, 'A compilação não produziu um artefato publicável.')
  const result = await callStudioPublication(
    {
      operation: 'promote',
      playId: options.playId,
      owner: options.owner,
      requestId: options.requestId,
      expectedVersion: options.expectedVersion,
      projectId: project.id,
      parentOrigin: options.parentOrigin,
      source: options.source,
      artifactId: built.artifact.id,
      artifactHash: built.artifact.sha256,
    },
    options.signal,
  )
  if (!isStudioProPublication(result))
    throw new StudioPublicationError(502, 'Não foi possível confirmar a revisão publicada.')
  return result
}

/** Approval is obtained server-side for this exact sanitized immutable snapshot.
 * A client cannot supply a catalog, URL, capability list or revision to grant publication.
 */
export async function publishStudioPythonRevision(options: {
  project: PythonProjectDocument
  /** Server-only requirement captured from the private validated project, never a request flag. */
  requiresPintaSceneReader?: boolean
  requiredPintaRuntimeFeatures?: readonly PintaRuntimeFeature[]
  playId: string
  owner: string
  requestId: string
  expectedVersion: number
  parentOrigin: string
  authorize: (candidate: StudioRuntimeCandidate) => Promise<StudioPublicationRuntimeDecision>
  signal?: AbortSignal
}): Promise<StudioPythonPublication> {
  options.signal?.throwIfAborted()
  const capturedPintaFeatures: PintaRuntimeFeature[] = [
    ...(options.requiredPintaRuntimeFeatures ?? []),
    ...(options.requiresPintaSceneReader ? [PYTHON_PINTA_WORLD_FEATURE] : []),
  ]
  // Validate private metadata and byte hashes before the deliberate privacy projection.
  const original = await prepareEditableStudioProject(options.project)
  if (original?.programmingLanguage !== 'python')
    throw new StudioPublicationError(400, 'Projeto Python inválido.')
  const project = await prepareStudioPublicProject(original)
  if (project.programmingLanguage !== 'python')
    throw new StudioPublicationError(400, 'Projeto Python inválido.')
  const snapshot = await preparePythonExecutionSnapshot(project, { signal: options.signal })
  const source = JSON.stringify(project)
  const subject = studioRuntimeSubject(project)
  const subjectSha256 = createHash('sha256').update(canonicalJson(subject)).digest('hex')
  const decision = await options.authorize({
    operation: 'execute',
    subject,
    revision: snapshot.revision,
  })
  if (
    studioPublicationOwner(
      decision.actor.userId,
      decision.actor.accountId,
      // C2b: a vista do tablet (só a sessão) nunca publica; sem o perfil, a conferência recusa.
      'school' in decision.actor && decision.actor.school.purpose === 'school_learning_scope_v1'
        ? decision.actor.school
        : undefined,
    ) !== options.owner ||
    decision.operation !== 'execute' ||
    decision.projectId !== project.id ||
    decision.revision !== snapshot.revision ||
    decision.subjectSha256 !== subjectSha256 ||
    decision.runtime.profileId !== project.runtime.profileId ||
    decision.runtime.releaseId !== project.runtime.releaseId ||
    decision.runtime.manifestSha256 !== project.runtime.manifestSha256 ||
    !decision.capabilities.includes('execute') ||
    decision.expiresAt <= Date.now() ||
    decision.expiresAt - decision.issuedAt <= 0 ||
    decision.expiresAt - decision.issuedAt > 30_000 ||
    decision.releaseStatus === 'revoked' ||
    options.signal?.aborted
  )
    throw new StudioPublicationError(
      403,
      'A publicação precisa de uma autorização atual para este projeto.',
    )
  // Members resolves `publish` from the exact release, context grants and curation.
  if (!decision.capabilities.includes('publish'))
    throw new StudioPublicationError(
      403,
      'O ambiente Python deste projeto ainda não permite publicar no Mural.',
      STUDIO_RUNTIME_PUBLISH_NOT_ALLOWED,
    )
  const requiredPintaFeatures = new Set<PintaRuntimeFeature>([
    ...studioRequiredPintaRuntimeFeatures(original),
    ...capturedPintaFeatures,
  ])
  const availablePintaFeatures =
    selectStudioRuntimeRelease(decision.catalog, project.runtime)?.manifest.python?.features ?? []
  if ([...requiredPintaFeatures].some((feature) => !availablePintaFeatures.includes(feature)))
    throw new StudioPublicationError(
      409,
      'O ambiente deste projeto precisa ser atualizado para publicar este cenário. O mapa e o programa foram preservados.',
      STUDIO_PINTA_READER_OUTDATED,
    )
  // O cenário do Molda só abre num ambiente que traz o leitor de cenas (`cenario.py`).
  if (
    original.assets?.some((asset) => asset.kind === 'scene3d') &&
    !availablePintaFeatures.includes(PYTHON_MOLDA_SCENE_FEATURE)
  )
    throw new StudioPublicationError(
      409,
      'O ambiente deste projeto precisa ser atualizado para publicar este cenário 3D. Os materiais e o programa foram preservados.',
      STUDIO_PINTA_READER_OUTDATED,
    )
  const result = await callStudioPublication(
    {
      operation: 'promote-python',
      playId: options.playId,
      owner: options.owner,
      requestId: options.requestId,
      expectedVersion: options.expectedVersion,
      projectId: project.id,
      parentOrigin: options.parentOrigin,
      source,
      approval: {
        kind: 'python-browser',
        runtime: project.runtime,
        snapshotSha256: snapshot.revision,
      },
    },
    options.signal,
  )
  if (!isStudioPythonPublication(result))
    throw new StudioPublicationError(502, 'Não foi possível confirmar a revisão Python publicada.')
  return result
}

/**
 * O jogo clássico (JavaScript, sem Pro) guarda versões no mesmo serviço do Pro e do
 * Python. Sem o serviço configurado (desenvolvimento), a publicação clássica segue como
 * sempre: um retrato só, sem histórico.
 */
export function studioClassicHistoryAvailable(): boolean {
  const env = getEnv()
  return Boolean(env.STUDIO_PRO_RUNTIME_URL && env.STUDIO_PRO_RUNTIME_TOKEN)
}

/** Projeto JavaScript clássico que pode ter histórico (id no formato que o serviço aceita). */
export function isStudioClassicHistoryProject(project: EditableStudioProject | null): boolean {
  return Boolean(
    project &&
      project.programmingLanguage !== 'python' &&
      project.kind !== 'pro' &&
      isStudioProjectId(project.id) &&
      studioClassicHistoryAvailable(),
  )
}

/**
 * Impressão do JOGO publicado: o projeto público sem o que muda sem mudar o jogo (nome,
 * datas e a capa escolhida do card). Republicar com a mesma impressão não atualiza nada.
 */
export function studioGameFingerprint(project: unknown): string {
  if (!project || typeof project !== 'object' || Array.isArray(project))
    throw new StudioPublicationError(400, 'Projeto inválido.')
  // Mesmo formato do que foi gravado: o objeto em memória pode ter chaves `undefined`.
  const plain: unknown = JSON.parse(JSON.stringify(project))
  const {
    name: _name,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    coverAssetName: _cover,
    ...game
  } = plain as Record<string, unknown>
  return createHash('sha256').update(canonicalJson(game)).digest('hex')
}

/** Revisão source-only do jogo clássico: o player público roda a própria fonte. */
export async function publishStudioClassicRevision(options: {
  project: Project
  source: string
  playId: string
  owner: string
  requestId: string
  expectedVersion: number
  parentOrigin: string
  signal?: AbortSignal
}): Promise<StudioClassicPublication> {
  await prepareStudioPublicProject(options.project)
  if (!isStudioPublicationId(options.playId))
    throw new StudioPublicationError(400, 'Publicação inválida.')
  const sourceHash = createHash('sha256').update(options.source).digest('hex')
  const replay = await callStudioPublication(
    {
      operation: 'lookup',
      playId: options.playId,
      owner: options.owner,
      requestId: options.requestId,
      sourceHash,
    },
    options.signal,
  )
  if (isStudioClassicPublication(replay)) return replay
  const result = await callStudioPublication(
    {
      operation: 'promote-classic',
      playId: options.playId,
      owner: options.owner,
      requestId: options.requestId,
      expectedVersion: options.expectedVersion,
      projectId: options.project.id,
      parentOrigin: options.parentOrigin,
      source: options.source,
    },
    options.signal,
  )
  if (!isStudioClassicPublication(result))
    throw new StudioPublicationError(502, 'Não foi possível confirmar a versão publicada.')
  return result
}
