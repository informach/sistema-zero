import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import {
  STUDIO_SEALED_PARTS_VERSION,
  STUDIO_SEALED_STORAGE_PROTOCOL,
  StudioSealedManifestSchema,
  type StudioSealedPartRef,
  type StudioSealedReceipt,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type {
  SavedProjectRoomRequest,
  SchoolLessonDraftRoomRequest,
} from '@sistemazero/multiplayer-client/room-protocol'

const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const encoder = new TextEncoder()

/** Um PNG de 1×1 de verdade (o saneamento do projeto confere a assinatura da imagem). */
export const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

export interface SealedProject {
  receipt: StudioSealedReceipt
  manifestKey: string
  parts: { ref: StudioSealedPartRef; storageKey: string }[]
  /** Os bytes de cada chave, como o R2 guarda (gzip). */
  objects: Map<string, Uint8Array>
}

/**
 * Sela um projeto como o "Guardado na sua conta" do Estúdio (`sz-studio-parts` v2): o manifesto
 * com o programa sem os materiais e cada material numa parte endereçada pelo conteúdo.
 *
 * `canonical`: a cópia no armazenamento canônico do sujeito (Virada), nos endereços que o Members
 * deriva (`canonicalCreationObjectKey`): o mesmo selo imutável, com o prefixo do sujeito.
 */
export function sealProject(
  project: { formatVersion: number; assets?: unknown[] } & Record<string, unknown>,
  locator: { userId: string; audience: 'kids' | 'adult'; itemId: string },
  options: { canonical?: LearningStorageIdentity } = {},
): SealedProject {
  const { canonical } = options
  const at = (physical: string) =>
    canonical ? canonicalCreationObjectKey(canonical, physical) : physical
  const nonce = randomUUID()
  const objects = new Map<string, Uint8Array>()
  const parts: SealedProject['parts'] = []
  const hashes: string[] = []
  for (const asset of project.assets ?? []) {
    const json = encoder.encode(JSON.stringify(asset))
    const hash = sha256(json)
    const gz = gzipSync(json)
    const partNonce = randomUUID()
    const storageKey = at(studioSealedBlobKey(locator, partNonce, 'sealed', hash))
    objects.set(storageKey, gz)
    hashes.push(hash)
    parts.push({
      ref: {
        protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
        hash,
        bytes: gz.byteLength,
        nonce: partNonce,
        gzipSha256: sha256(gz),
      },
      storageKey,
    })
  }
  // Python declara a linguagem nos requisitos, como o selador do Estúdio (JavaScript omite).
  const requirements = {
    envelopeVersion: STUDIO_SEALED_PARTS_VERSION,
    projectFormat: project.formatVersion,
    materials: 'legacy',
    ...(project.programmingLanguage === 'python' ? { programmingLanguage: 'python' } : {}),
  } as const
  const manifest = StudioSealedManifestSchema.parse({
    format: 'sz-studio-parts',
    version: STUDIO_SEALED_PARTS_VERSION,
    requirements,
    program: { ...project, assets: [] },
    assets: hashes,
  })
  const json = encoder.encode(JSON.stringify(manifest))
  const gz = gzipSync(json)
  const manifestKey = at(studioSealedBlobKey(locator, nonce, 'sealed'))
  objects.set(manifestKey, gz)
  return {
    receipt: {
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      nonce,
      requirements: manifest.requirements,
      gzipSha256: sha256(gz),
      jsonSha256: sha256(json),
      manifestBytes: gz.byteLength,
    },
    manifestKey,
    parts,
    objects,
  }
}

/** A assinatura de mentira do armazenamento: só o endereço com ela é servido. */
export const SIGNATURE = 'X-Amz-Signature=assinado'

const urlOf = (base: string, key: string) =>
  `${base}${key.split('/').map(encodeURIComponent).join('/')}?${SIGNATURE}`

/** O pedido de sala que o BFF monta: o recibo do Members e os endereços que ele assinou. */
export function savedProjectRequest(
  base: string,
  sealed: SealedProject,
  options: { projectId: string; revision: number; audience: 'kids' | 'adult' },
): SavedProjectRoomRequest {
  return {
    kind: 'saved-project',
    projectId: options.projectId,
    revision: options.revision,
    audience: options.audience,
    receipt: sealed.receipt,
    source: { storageKey: sealed.manifestKey, url: urlOf(base, sealed.manifestKey) },
    parts: sealed.parts.map((part) => ({
      ref: part.ref,
      storageKey: part.storageKey,
      url: urlOf(base, part.storageKey),
    })),
  }
}

/** O armazenamento privado de mentira (o R2 atrás dos endereços assinados), em loopback. */
/**
 * O armazenamento selado de mentira. `presigned` (MP-57, parte 2): aceita também a leitura assinada
 * pelo R2 do app Kids (o `r2PresignGetUgc` do member-shell, `X-Amz-Signature` entre os parâmetros),
 * além da assinatura fixa do ensaio. A assinatura em si não é conferida aqui; sem ela, 403.
 */
export function startSealedStorage(
  objects: Map<string, Uint8Array>,
  options: {
    readonly presigned?: boolean
    /**
     * MP-45 (ensaio do Mural): o bucket PRIVADO do R2 do app (`R2_PRIVATE_BUCKET`) no mesmo
     * endereço (o app tem um `R2_S3_ENDPOINT` só), em `/<name>/<chave>`: o recibo de propriedade e
     * o retrato jogável da publicação. Só HEAD e GET, com a assinatura SigV4 no cabeçalho da
     * credencial do app (`accessKeyId`), como o cliente S3 do member-shell manda.
     */
    readonly privateBucket?: {
      readonly name: string
      readonly accessKeyId: string
      readonly objects: Map<string, Uint8Array>
    }
  } = {},
) {
  const reads: string[] = []
  const server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch(request) {
      const url = new URL(request.url)
      const privado = options.privateBucket
      if (privado && url.pathname.startsWith(`/${privado.name}/`))
        return privateObject(request, url, privado)
      const key = decodeURIComponent(url.pathname.replace(/^\/bucket\//, ''))
      reads.push(key)
      const signed =
        url.search === `?${SIGNATURE}` ||
        (options.presigned === true && url.searchParams.has('X-Amz-Signature'))
      if (!signed) return new Response('sem assinatura', { status: 403 })
      const bytes = objects.get(key)
      return bytes
        ? new Response(new Uint8Array(bytes), { headers: { 'content-type': 'application/gzip' } })
        : new Response('ausente', { status: 404 })
    },
  })
  return {
    base: `http://127.0.0.1:${server.port}/bucket/`,
    reads,
    async stop() {
      await server.stop(true)
    },
  }
}

/** O erro do S3 em XML (o cliente lê o `Code`: `NoSuchKey`, `AccessDenied`). */
function s3Error(status: number, code: string, head: boolean): Response {
  return new Response(
    head ? null : `<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code></Error>`,
    { status, headers: { 'content-type': 'application/xml' } },
  )
}

/** Um objeto do bucket privado do ensaio (HEAD e GET assinados pela credencial do app). */
function privateObject(
  request: Request,
  url: URL,
  bucket: {
    readonly name: string
    readonly accessKeyId: string
    readonly objects: Map<string, Uint8Array>
  },
): Response {
  const head = request.method === 'HEAD'
  if (!head && request.method !== 'GET') return s3Error(405, 'MethodNotAllowed', false)
  const authorization = request.headers.get('authorization') ?? ''
  if (!authorization.startsWith(`AWS4-HMAC-SHA256 Credential=${bucket.accessKeyId}/`))
    return s3Error(403, 'AccessDenied', head)
  const key = decodeURIComponent(url.pathname.slice(bucket.name.length + 2))
  const bytes = bucket.objects.get(key)
  if (!bytes) return s3Error(404, 'NoSuchKey', head)
  const headers = {
    'content-type': 'application/json',
    'content-length': String(bytes.byteLength),
    etag: `"${sha256(bytes)}"`,
  }
  return new Response(head ? null : new Uint8Array(bytes), { headers })
}

/**
 * Multiplayer na escola: o rascunho do bloco do Estúdio da aula como o C1 guarda no tablet (o
 * manifesto selado na chave da revisão e cada parte na chave do hash e da revisão em que subiu, no
 * armazenamento canônico do perfil).
 */
export interface SealedLessonDraft {
  profileId: string
  blockId: string
  revision: number
  generation: string
  manifestKey: string
  manifestJsonSha256: string
  parts: { hash: string; bytes: number; rev: number; storageKey: string }[]
  objects: Map<string, Uint8Array>
}

export const LESSON_DRAFT_GENERATION = '2026-12-05T12:00:00.123456Z'

export function sealLessonDraft(
  project: { formatVersion: number; assets?: unknown[] } & Record<string, unknown>,
  options: { profileId: string; revision?: number; generation?: string },
): SealedLessonDraft {
  const profileId = options.profileId.toLowerCase()
  const blockId = String(project.id).toLowerCase()
  const revision = options.revision ?? 3
  const generation = options.generation ?? LESSON_DRAFT_GENERATION
  const objects = new Map<string, Uint8Array>()
  const parts: SealedLessonDraft['parts'] = []
  const hashes: string[] = []
  for (const asset of project.assets ?? []) {
    const json = encoder.encode(JSON.stringify(asset))
    const hash = sha256(json)
    const gz = gzipSync(json)
    const storageKey = canonicalLearnerLessonCreationObjectKey(
      profileId,
      generation,
      creationPartStorageKey(profileId, 'lesson-studio', blockId, hash, 2, 'kids'),
    )
    objects.set(storageKey, gz)
    hashes.push(hash)
    parts.push({ hash, bytes: gz.byteLength, rev: 2, storageKey })
  }
  const requirements = {
    envelopeVersion: STUDIO_SEALED_PARTS_VERSION,
    projectFormat: project.formatVersion,
    materials: 'legacy',
    ...(project.programmingLanguage === 'python' ? { programmingLanguage: 'python' } : {}),
  } as const
  const manifest = StudioSealedManifestSchema.parse({
    format: 'sz-studio-parts',
    version: STUDIO_SEALED_PARTS_VERSION,
    requirements,
    program: { ...project, id: blockId, assets: [] },
    assets: hashes,
  })
  const json = encoder.encode(JSON.stringify(manifest))
  const manifestKey = canonicalLearnerLessonCreationObjectKey(
    profileId,
    generation,
    creationStorageKey(profileId, 'lesson-studio', blockId, revision, 'kids'),
  )
  objects.set(manifestKey, gzipSync(json))
  return {
    profileId,
    blockId,
    revision,
    generation,
    manifestKey,
    manifestJsonSha256: sha256(json),
    parts,
    objects,
  }
}

/** O pedido que o BFF do tablet monta: só os endereços assinados e o que cada parte deve ter. */
export function schoolLessonDraftRequest(
  base: string,
  draft: SealedLessonDraft,
  options: { lessonId: string },
): SchoolLessonDraftRoomRequest {
  return {
    kind: 'school-lesson-draft',
    lessonId: options.lessonId,
    blockId: draft.blockId,
    revision: draft.revision,
    generationCreatedAt: draft.generation,
    source: { url: urlOf(base, draft.manifestKey) },
    parts: draft.parts.map((part) => ({
      hash: part.hash,
      bytes: part.bytes,
      rev: part.rev,
      url: urlOf(base, part.storageKey),
    })),
  }
}
