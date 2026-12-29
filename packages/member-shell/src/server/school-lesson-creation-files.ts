import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import 'server-only'
import { createHash } from 'node:crypto'
import {
  canonicalJson,
  creationPartStorageKey,
  creationStorageKey,
  studioContentFingerprint,
} from '@sistemazero/core/creations'
import {
  canonicalLessonCreationObjectKey,
  type LessonCreationProof,
  LessonCreationProofSchema,
  type LessonCreationRequest,
  LessonCreationRequestSchema,
  type LessonCreationTicket,
  LessonCreationTicketSchema,
  type LessonCreationTool,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { StudioSealedManifestSchema } from '@sistemazero/core/creations/studio-sealed-storage'
import { readVerifiedCreationGzip, UnverifiedGzipContent } from '@sistemazero/core/http/gzip-file'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
  type SchoolLearningDeliveryActor,
} from '@sistemazero/core/learning-identity'
import { hasRegionalPintaReference } from '@sistemazero/core/studio/pinta-regional-reference'
import { studioProjectIndexName } from '@sistemazero/core/studio/project-index-name'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { MOLDA_LIMITS, MOLDA_MAX_READ_VERSION } from '@sistemazero/molda/assets'
import { readSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { admitRegionalProjectAssets } from '@sistemazero/studio/pinta-regional-admission'
import { z } from 'zod'
import { CREATION_BLOB_CONTENT_TYPE } from './creation-download'
import { sealVerifiedPintaLessonFile } from './pinta-lesson-file'
import {
  type r2CreateObjectUgc,
  type r2GetObjectUgc,
  type r2PresignGetUgc,
  type r2PresignPutUgc,
  UGC_SHA256_CHECKSUM_HEADER,
  ugcSha256ChecksumBase64,
} from './r2'
import type { SchoolTabletClaims } from './session'

/**
 * C1 (Sistema Zero Escola): os arquivos dos rascunhos da aula da sessão do crachá. O BFF calcula
 * sozinho o hash do pedido, confere o tíquete aceito pelo Members contra o perfil do crachá, assina
 * só os endereços derivados da fonte (sujeito, geração, ferramenta, bloco e revisão) e, depois de
 * ler os bytes, monta a prova que o Members confirma com uma fonte atual nova. Nenhum recibo de
 * ferramenta livre, ator de responsável ou permissão de outra operação entra aqui.
 */
const LIMITS = { compressedBytes: 40 * 1024 * 1024, jsonBytes: 128 * 1024 * 1024 }
/**
 * Folga do relógio só no começo do tíquete: o `acceptedAt` vem do relógio do Members, e o BFF um
 * pouco atrás recusaria toda reserva recém-aceita. O fim (`expiresAt`) continua exato.
 */
const SCHOOL_LESSON_TICKET_CLOCK_SKEW_MS = 30_000
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const digest = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const objectHash = (value: unknown) => digest(canonicalJson(value))

export type SchoolLessonStorage = {
  open: typeof r2GetObjectUgc
  create: typeof r2CreateObjectUgc
  presignPut: typeof r2PresignPutUgc
  presignGet: typeof r2PresignGetUgc
}
export class SchoolLessonFileInvalidError extends Error {
  readonly code = 'SCHOOL_LESSON_FILE_INVALID'
  constructor() {
    super('O arquivo não corresponde ao trabalho reservado. O trabalho deste aparelho continua.')
  }
}
export class SchoolLessonFileUnavailableError extends Error {
  readonly code = 'SCHOOL_LESSON_FILE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o trabalho guardado agora. Tente novamente.')
  }
}
function invalid(): never {
  throw new SchoolLessonFileInvalidError()
}

/** As claims do crachá conferidas no BFF; o Members ainda revalida a sessão no Auth. */
export function schoolLessonActor(claims: SchoolTabletClaims): SchoolLearningDeliveryActor {
  return {
    kind: 'school_student',
    school: {
      purpose: 'school_learning_scope_v1',
      profileId: claims.profileId,
      sessionId: claims.sessionId,
      institutionId: claims.institutionId,
    },
    sessionExpiresAt: claims.expiresAt,
  }
}

/**
 * O sujeito que a sessão conferida no BFF pede: o perfil do crachá (C1), o da sessão do perfil em
 * casa (C3b; `schoolOrigin` exige também a origem da escola, conta criadora nula) ou, desde a
 * virada (lote V5), o perfil de qualquer origem e a conta adulta (`accountId`) no transporte
 * canônico de todo sujeito.
 */
export type LessonDraftSubject = { profileId: string; schoolOrigin?: true } | { accountId: string }

/** O sujeito da fonte privada precisa ser o da sessão (e, em casa da escola, da origem da escola). */
function schoolSubject(input: unknown, claims: LessonDraftSubject): LearningStorageIdentity {
  const identity = LearningStorageIdentitySchema.parse(input)
  if ('accountId' in claims) {
    if (identity.kind !== 'adult_account' || identity.accountId !== claims.accountId) invalid()
    return identity
  }
  if (identity.kind !== 'learner_profile' || identity.profileId !== claims.profileId) invalid()
  if (claims.schoolOrigin && identity.creatorAccountSnapshotId !== null) invalid()
  return identity
}

/** O endereço que a fonte permite: sempre derivado aqui, nunca recebido pronto. */
export function schoolLessonObjectKey(input: {
  identity: LearningStorageIdentity
  generationCreatedAt: string
  tool: LessonCreationTool
  blockId: string
  revision: number
  part?: string
}) {
  // Virada, lote V5: a conta adulta guarda no espaço adulto (`creations/adult/<conta>/`), o mesmo
  // que a importação da V4 e o gravador canônico derivam.
  const owner =
      input.identity.kind === 'learner_profile'
        ? input.identity.profileId
        : input.identity.accountId,
    audience = input.identity.kind === 'learner_profile' ? 'kids' : 'adult'
  const physical = input.part
    ? creationPartStorageKey(owner, input.tool, input.blockId, input.part, input.revision, audience)
    : creationStorageKey(owner, input.tool, input.blockId, input.revision, audience)
  return canonicalLessonCreationObjectKey(input.identity, input.generationCreatedAt, physical)
}

export interface CapturedSchoolLessonIntent {
  ticket: LessonCreationTicket
  ticketHash: string
  request: LessonCreationRequest
}

/**
 * O tíquete aceito, conferido contra o pedido que o BFF hasheou e contra o crachá. Vale para a
 * reserva (com a revisão) e para a intenção relida antes da confirmação.
 */
export function captureSchoolLessonIntent(input: {
  ticket: unknown
  ticketHash: unknown
  request: unknown
  claims: LessonDraftSubject
  tool: LessonCreationTool
  blockId: string
  now: number
}): CapturedSchoolLessonIntent {
  try {
    const ticket = LessonCreationTicketSchema.parse(input.ticket),
      ticketHash = hash.parse(input.ticketHash),
      request = LessonCreationRequestSchema.parse(input.request)
    schoolSubject(ticket.identity, input.claims)
    const declared = new Map(request.parts.map((part) => [part.hash, part]))
    if (
      objectHash(ticket) !== ticketHash ||
      ticket.requestHash !== objectHash(request) ||
      ticket.operationId !== request.operationId ||
      ticket.tool !== input.tool ||
      request.tool !== input.tool ||
      ticket.blockId !== input.blockId ||
      request.blockId !== input.blockId ||
      ticket.baseRevision !== request.baseRevision ||
      ticket.manifestBytes !== request.bytes ||
      ticket.gzipSha256 !== request.gzipSha256 ||
      canonicalJson(ticket.encoding) !== canonicalJson(request.encoding) ||
      ticket.parts.length !== request.parts.length ||
      ticket.parts.some((part) => {
        const asked = declared.get(part.hash)
        return !asked || asked.gzipSha256 !== part.gzipSha256 || asked.bytes !== part.bytes
      }) ||
      ticket.storageKey !==
        schoolLessonObjectKey({
          identity: ticket.identity,
          generationCreatedAt: ticket.generationCreatedAt,
          tool: ticket.tool,
          blockId: ticket.blockId,
          revision: ticket.revision,
        }) ||
      ticket.parts.some(
        (part) =>
          part.storageKey !==
          schoolLessonObjectKey({
            identity: ticket.identity,
            generationCreatedAt: ticket.generationCreatedAt,
            tool: ticket.tool,
            blockId: ticket.blockId,
            revision: part.rev,
            part: part.hash,
          }),
      ) ||
      !Number.isFinite(input.now) ||
      input.now < Date.parse(ticket.acceptedAt) - SCHOOL_LESSON_TICKET_CLOCK_SKEW_MS ||
      input.now >= Date.parse(ticket.expiresAt)
    )
      invalid()
    return { ticket, ticketHash, request }
  } catch {
    throw new SchoolLessonFileInvalidError()
  }
}

/** PUT criado uma vez, com tamanho e SHA-256 do gzip assinados, só nos endereços do tíquete. */
export async function signSchoolLessonUpload(
  intent: CapturedSchoolLessonIntent,
  presignPut: SchoolLessonStorage['presignPut'],
  now: number,
) {
  const { ticket } = intent,
    expiresInSeconds = Math.min(600, Math.floor((Date.parse(ticket.expiresAt) - now) / 1000))
  if (expiresInSeconds < 1) invalid()
  const sign = (key: string, bytes: number, sha256: string) =>
    presignPut({
      key,
      contentType: CREATION_BLOB_CONTENT_TYPE,
      contentLength: bytes,
      checksumSha256: sha256,
      criarUmaVez: true,
      signingDate: new Date(now),
      expiresInSeconds,
    })
  const headers = (sha256: string) => ({
    'content-type': CREATION_BLOB_CONTENT_TYPE,
    'if-none-match': '*',
    [UGC_SHA256_CHECKSUM_HEADER]: ugcSha256ChecksumBase64(sha256),
  })
  try {
    return {
      operationId: ticket.operationId,
      revision: ticket.revision,
      expiresAt: ticket.expiresAt,
      method: 'PUT' as const,
      uploadUrl: await sign(ticket.uploadKey, ticket.manifestBytes, ticket.gzipSha256),
      headers: headers(ticket.gzipSha256),
      parts: await Promise.all(
        ticket.parts
          .filter((part) => part.upload)
          .map(async (part) => ({
            hash: part.hash,
            uploadUrl: await sign(part.storageKey, part.bytes, part.gzipSha256),
            headers: headers(part.gzipSha256),
          })),
      ),
    }
  } catch {
    throw new SchoolLessonFileUnavailableError()
  }
}

async function readBlob(
  storage: Pick<SchoolLessonStorage, 'open'>,
  key: string,
  expected: { bytes: number; sha256: string },
  jsonBytes: number,
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  const blob = await storage.open(key, signal)
  if (!blob) invalid()
  return readVerifiedCreationGzip(
    blob,
    expected,
    { compressedBytes: LIMITS.compressedBytes, jsonBytes },
    signal,
  )
}

async function verifyStudio(
  intent: CapturedSchoolLessonIntent,
  storage: Pick<SchoolLessonStorage, 'open'>,
  signal: AbortSignal,
) {
  const { ticket, request } = intent
  if (ticket.encoding.kind !== 'studio_parts') invalid()
  const requirements = ticket.encoding.requirements
  let remaining = LIMITS.jsonBytes
  const manifest = await readBlob(
    storage,
    ticket.storageKey,
    { bytes: ticket.manifestBytes, sha256: ticket.gzipSha256 },
    remaining,
    signal,
  )
  remaining -= manifest.jsonBytes
  const document = StudioSealedManifestSchema.parse(JSON.parse(manifest.text))
  if (
    document.program.id !== ticket.blockId ||
    canonicalJson(document.requirements) !== canonicalJson(requirements) ||
    document.assets.length !== ticket.parts.length ||
    document.assets.some((partHash, index) => partHash !== ticket.parts[index]?.hash)
  )
    invalid()
  const assets: unknown[] = []
  for (const part of ticket.parts) {
    const bytes = await readBlob(
      storage,
      part.storageKey,
      { bytes: part.bytes, sha256: part.gzipSha256 },
      remaining,
      signal,
    )
    remaining -= bytes.jsonBytes
    if (digest(bytes.text) !== part.hash) invalid()
    assets.push(JSON.parse(bytes.text))
  }
  const regionalMaterials = await admitRegionalProjectAssets(assets, signal)
  if (
    (assets.some(hasRegionalPintaReference) ? 'pinta-region-5' : 'legacy') !==
    requirements.materials
  )
    invalid()
  const raw = copyStudioProjectJson({ ...document.program, assets })
  const project = await prepareEditableStudioProject(raw, { regionalMaterials })
  if (
    !project ||
    project.id !== ticket.blockId ||
    (project.kind ?? 'classic') !== request.kind ||
    project.formatVersion !== requirements.projectFormat ||
    project.formatVersion !== request.formatVersion ||
    (project.programmingLanguage ?? 'javascript') !==
      (requirements.programmingLanguage ?? 'javascript') ||
    new Date(project.updatedAt).toISOString() !== request.itemUpdatedAt ||
    studioProjectIndexName(project.name) !== request.name ||
    (await studioContentFingerprint(raw)) !== request.contentFingerprint
  )
    invalid()
  return manifest
}

async function verifyPensa(
  intent: CapturedSchoolLessonIntent,
  storage: Pick<SchoolLessonStorage, 'open'>,
  signal: AbortSignal,
) {
  const { ticket, request } = intent
  if (ticket.encoding.kind !== 'pensa_board_document' || request.formatVersion !== 1) invalid()
  const verified = await readBlob(
    storage,
    ticket.storageKey,
    { bytes: ticket.manifestBytes, sha256: ticket.gzipSha256 },
    2_000_000,
    signal,
  )
  const raw: unknown = JSON.parse(verified.text)
  const parsed = PensaBoardDocumentSchema.safeParse(raw)
  if (
    !parsed.success ||
    canonicalJson(parsed.data) !== canonicalJson(raw) ||
    parsed.data.title !== request.name ||
    request.kind !== 'board' ||
    (await pensaContentFingerprint(raw)) !== request.contentFingerprint
  )
    invalid()
  return verified
}

async function verifyMolda(
  intent: CapturedSchoolLessonIntent,
  storage: Pick<SchoolLessonStorage, 'open'>,
  signal: AbortSignal,
) {
  const { ticket, request } = intent
  // 2 a 6 (17/12/2026, 6 desde o Visionário): a página da aula declara a geração do documento com o piso do passo
  // publicado (`lessonMoldaDeclaredFormatVersion`), nunca acima do que o Molda lê.
  if (
    ticket.encoding.kind !== 'molda_document' ||
    !Number.isSafeInteger(request.formatVersion) ||
    request.formatVersion < 2 ||
    request.formatVersion > MOLDA_MAX_READ_VERSION
  )
    invalid()
  const verified = await readBlob(
    storage,
    ticket.storageKey,
    { bytes: ticket.manifestBytes, sha256: ticket.gzipSha256 },
    MOLDA_LIMITS.maxDocumentBytes,
    signal,
  )
  const raw: unknown = JSON.parse(verified.text)
  const read = readSceneDocument(raw)
  if (read.status !== 'valid') invalid()
  const canonical = sceneToJson(read.document)
  if (
    // O documento nunca é de uma geração acima da declarada (o leitor antigo o abriria cortado).
    canonical.formatVersion > request.formatVersion ||
    canonicalJson(canonical) !== canonicalJson(raw) ||
    (await moldaContentFingerprint(raw)) !== request.contentFingerprint
  )
    invalid()
  return verified
}

/**
 * Lê só os endereços do tíquete e confere bytes, gzip, formato, impressão digital e partes. O
 * desenho do Pinta é selado (criação única) do endereço de envio para o definitivo. A prova sai
 * desta leitura; quem confirma é o Members, com uma fonte atual nova.
 */
export async function verifySchoolLessonUpload(input: {
  intent: CapturedSchoolLessonIntent
  storage: Pick<SchoolLessonStorage, 'open' | 'create'>
  signal: AbortSignal
  now: () => number
}): Promise<LessonCreationProof> {
  const { intent } = input,
    { ticket, request } = intent,
    remaining = Date.parse(ticket.expiresAt) - input.now()
  if (!(remaining > 0)) throw new SchoolLessonFileInvalidError()
  const signal = AbortSignal.any([input.signal, AbortSignal.timeout(Math.min(remaining, 50_000))])
  try {
    let main: { gzip: Uint8Array; sha256: string; text: string }
    if (ticket.tool === 'lesson-pinta') {
      if (ticket.encoding.kind !== 'pinta_lesson_document') invalid()
      main = await sealVerifiedPintaLessonFile(
        input.storage,
        { staged: ticket.uploadKey, final: ticket.storageKey },
        {
          bytes: ticket.manifestBytes,
          name: request.name,
          kind: request.kind,
          contentFingerprint: request.contentFingerprint,
          rootId: ticket.encoding.rootId,
          sha256: ticket.gzipSha256,
        },
        signal,
      )
    } else if (ticket.tool === 'lesson-studio')
      main = await verifyStudio(intent, input.storage, signal)
    else if (ticket.tool === 'lesson-pensa') main = await verifyPensa(intent, input.storage, signal)
    else main = await verifyMolda(intent, input.storage, signal)
    if (main.sha256 !== ticket.gzipSha256 || main.gzip.byteLength !== ticket.manifestBytes)
      invalid()
    if (input.now() >= Date.parse(ticket.expiresAt)) invalid()
    return LessonCreationProofSchema.parse({
      operationId: ticket.operationId,
      ticketHash: intent.ticketHash,
      gzipSha256: main.sha256,
      jsonSha256: digest(main.text),
      manifestBytes: main.gzip.byteLength,
      verifiedFormatVersion: request.formatVersion,
      parts: ticket.parts.map(({ hash: partHash, gzipSha256, bytes }) => ({
        hash: partHash,
        gzipSha256,
        bytes,
      })),
    })
  } catch (error) {
    input.signal.throwIfAborted()
    if (
      signal.aborted ||
      error instanceof SchoolLessonFileInvalidError ||
      error instanceof UnverifiedGzipContent ||
      error instanceof SyntaxError ||
      error instanceof z.ZodError
    )
      throw new SchoolLessonFileInvalidError()
    // A selagem do Pinta e as leituras dos materiais falham fechadas: nunca confirmar no escuro.
    if (error instanceof Error && /lesson file|lesson winner/i.test(error.message))
      throw new SchoolLessonFileInvalidError()
    throw new SchoolLessonFileUnavailableError()
  }
}

/** O ACK só vale se prende a operação, o tíquete, a prova e a revisão aceitos. */
export function readSchoolLessonAck(
  raw: unknown,
  intent: CapturedSchoolLessonIntent,
  proof?: LessonCreationProof,
) {
  try {
    const parsed = z
        .object({
          state: z.literal('committed'),
          ack: z.object({
            operationId: z.uuid(),
            ticketHash: hash,
            proofHash: hash,
            item: z.object({
              tool: z.string(),
              itemId: z.string(),
              name: z.string(),
              kind: z.string(),
              itemUpdatedAt: z.string(),
              revision: z.number().int().positive(),
              formatVersion: z.number().int().positive(),
              bytes: z.number().int().nonnegative(),
              thumb: z.string().nullable(),
              syncedAt: z.string(),
              contentFingerprint: z.string(),
            }),
          }),
        })
        .parse(raw),
      { ack } = parsed,
      { ticket, request } = intent
    if (
      ack.operationId !== ticket.operationId ||
      ack.ticketHash !== intent.ticketHash ||
      (proof !== undefined && ack.proofHash !== objectHash(proof)) ||
      ack.item.tool !== ticket.tool ||
      ack.item.itemId !== ticket.blockId ||
      ack.item.revision !== ticket.revision ||
      ack.item.formatVersion !== request.formatVersion ||
      ack.item.contentFingerprint !== request.contentFingerprint
    )
      invalid()
    return { item: ack.item }
  } catch {
    throw new SchoolLessonFileInvalidError()
  }
}

/** As URLs de leitura da revisão de agora, só para os endereços derivados da fonte. */
export async function signSchoolLessonDownload(input: {
  raw: unknown
  claims: LessonDraftSubject
  tool: LessonCreationTool
  blockId: string
  presignGet: SchoolLessonStorage['presignGet']
}) {
  let derived: {
    item: { revision: number }
    main: string
    parts: Array<{ hash: string; bytes: number; key: string }>
  }
  try {
    const parsed = z
        .object({
          item: z.object({ revision: z.number().int().positive() }).passthrough().nullable(),
          storageRef: z.string().nullable(),
          parts: z.array(
            z.strictObject({
              hash,
              bytes: z.number().int().positive(),
              rev: z.number().int().positive(),
            }),
          ),
          source: z.object({ identity: z.unknown(), generationCreatedAt: z.string() }),
        })
        .parse(input.raw),
      identity = schoolSubject(parsed.source.identity, input.claims)
    if (!parsed.item) return null
    const key = (revision: number, part?: string) =>
        schoolLessonObjectKey({
          identity,
          generationCreatedAt: parsed.source.generationCreatedAt,
          tool: input.tool,
          blockId: input.blockId,
          revision,
          ...(part ? { part } : {}),
        }),
      main = key(parsed.item.revision)
    if (parsed.storageRef !== main) invalid()
    derived = {
      item: parsed.item,
      main,
      parts: parsed.parts.map((part) => ({
        hash: part.hash,
        bytes: part.bytes,
        key: key(part.rev, part.hash),
      })),
    }
  } catch {
    throw new SchoolLessonFileInvalidError()
  }
  try {
    const signingDate = new Date()
    return {
      item: derived.item,
      url: await input.presignGet(derived.main, { expiresInSeconds: 300, signingDate }),
      parts: await Promise.all(
        derived.parts.map(async (part) => ({
          hash: part.hash,
          bytes: part.bytes,
          url: await input.presignGet(part.key, { expiresInSeconds: 300, signingDate }),
        })),
      ),
    }
  } catch {
    throw new SchoolLessonFileUnavailableError()
  }
}
