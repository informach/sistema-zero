import 'server-only'
import { createHash } from 'node:crypto'
import { studioContentFingerprint } from '@sistemazero/core/creations'
import { StudioSealedManifestSchema } from '@sistemazero/core/creations/studio-sealed-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import { readVerifiedCreationGzip, UnverifiedGzipContent } from '@sistemazero/core/http/gzip-file'
import {
  GalleryCopyGenerationSchema,
  type GallerySubmission,
  galleryCopyItemPrefix,
  isGallerySubmission,
  type SchoolLessonGalleryDeliveryInput,
  SchoolLessonGalleryDeliveryInputSchema,
} from '@sistemazero/core/learning'
import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { hasRegionalPintaReference } from '@sistemazero/core/studio/pinta-regional-reference'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { admitRegionalProjectAssets } from '@sistemazero/studio/pinta-regional-admission'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from './gateway'
import { readVerifiedPintaLessonGzip } from './pinta-lesson-file'
import { r2CopyObjectUgc, r2GetObjectUgc } from './r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from './read-json-body'
import { schoolLessonActor, schoolLessonObjectKey } from './school-lesson-creation-files'
import type { SchoolTabletClaims } from './session'

const NO_STORE = { 'cache-control': 'private, no-store' }
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/
/** Os códigos de 403 do Members que a página do tablet pode ler (o resto é defeito de borda). */
const SCHOOL_403: ReadonlySet<string> = new Set(['ACCESS_DENIED', 'SCHOOL_SEAT_REQUIRED'])
/** Preparar, conferir o plano, copiar e ler as cópias (o prazo de sempre da entrega). */
const DELIVERY_BUDGET_MS = 50_000
/** O confirmar tem prazo próprio, contado do começo dele (a borda dá 55 s na rota do confirmar). */
export const SCHOOL_GALLERY_COMMIT_BUDGET_MS = 60_000
const LIMITS = { compressedBytes: 40 * 1024 * 1024, jsonBytes: 128 * 1024 * 1024 }
const digest = (value: string) => createHash('sha256').update(value).digest('hex')

function error(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}) } },
    { status, headers: NO_STORE },
  )
}
const failed = (message: string) => error(503, 'GALLERY_DELIVERY_FAILED', message)
/**
 * O confirmar foi enviado e a resposta não veio (prazo, borda que desistiu ou Members indisponível).
 * O recibo pode existir: o cliente repete o MESMO pedido e recebe o recibo guardado.
 */
function uncertain() {
  return NextResponse.json(
    {
      error: {
        code: 'GALLERY_DELIVERY_UNCERTAIN',
        message: 'O envio pode já ter chegado. Tente de novo; seus trabalhos continuam guardados.',
      },
    },
    { status: 503, headers: { ...NO_STORE, 'retry-after': '1' } },
  )
}
/** A recusa do Members vai só com o código e a frase; 401/403 estranhos no HMAC são defeito (502). */
function refusal(response: GatewayResponse<unknown>, allowed403: ReadonlySet<string>) {
  const envelope = response.body as { error?: { code?: unknown; message?: unknown } } | null
  const raw = envelope?.error?.code,
    code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  if (
    response.status < 400 ||
    response.status > 599 ||
    response.status === 401 ||
    (response.status === 403 && !allowed403.has(code))
  )
    return error(502, 'UPSTREAM_ERROR')
  const message = envelope?.error?.message
  return error(
    response.status,
    code,
    typeof message === 'string' && message.length <= 500 ? message : undefined,
  )
}

const Hash = z.string().regex(/^[a-f0-9]{64}$/)
const Work = z.strictObject({
  itemId: z.uuid(),
  revision: z.number().int().positive(),
  contentFingerprint: z.string().regex(/^v[12]:[a-f0-9]{64}$/),
  parts: z
    .array(
      z.strictObject({
        hash: Hash,
        bytes: z.number().int().positive(),
        rev: z.number().int().positive(),
      }),
    )
    .max(128),
})
type Work = z.infer<typeof Work>
const Plan = z.union([
  z.strictObject({
    completed: z.literal(true),
    result: z.object({ submittedAt: z.string() }).passthrough(),
  }),
  z.strictObject({
    completed: z.literal(false),
    copyGeneration: z.uuid(),
    snapshot: z.unknown(),
    copies: z.array(z.strictObject({ source: z.string(), destination: z.string() })).max(1600),
    source: z.strictObject({
      identity: z.unknown(),
      generationCreatedAt: z.iso.datetime({ precision: 6 }),
    }),
    works: z.array(Work).min(1).max(12),
  }),
])

/**
 * Quem entrega pelo transporte privado: o tablet (a sessão do crachá) e a casa do perfil que a
 * família assumiu da escola usam o mesmo protocolo; cada um diz o ator conferido, o perfil, o
 * caminho privado do Members e os 403 que a página pode ler.
 */
export interface GalleryDeliveryPrincipal {
  /** As claims conferidas que vão ao Members (ele confere a fonte atual no Auth). */
  actor: unknown
  profileId: string
  /** `/members/internal/.../lesson-deliveries/gallery/:lessonId/:blockId`, sem a operação. */
  path: string
  allowed403: ReadonlySet<string>
  /** Em casa, a fonte privada também precisa da conta criadora nula (a origem da escola). */
  schoolOrigin?: true
}

export interface SchoolGalleryStorage {
  copy: typeof r2CopyObjectUgc
  open: typeof r2GetObjectUgc
}

class GalleryCopyInvalid extends Error {}
function invalid(): never {
  throw new GalleryCopyInvalid('A cópia não confere com o trabalho guardado.')
}

/**
 * O plano do Members conferido contra o pedido e o perfil: cada trabalho é o bloco escolhido, na
 * revisão escolhida; as origens são as derivadas aqui (sujeito, geração, ferramenta, bloco, revisão
 * e partes) e os destinos, as cópias da entrega deste perfil. Nada que o Members mandou pronto é
 * copiado sem bater com o derivado.
 */
function checkPlan(
  plan: Extract<z.infer<typeof Plan>, { completed: false }>,
  input: SchoolLessonGalleryDeliveryInput,
  principal: GalleryDeliveryPrincipal,
  blockId: string,
): { snapshot: GallerySubmission; works: Work[]; identity: LearningStorageIdentity } {
  const identity = LearningStorageIdentitySchema.parse(plan.source.identity)
  if (
    identity.kind !== 'learner_profile' ||
    identity.profileId !== principal.profileId ||
    (principal.schoolOrigin && identity.creatorAccountSnapshotId !== null)
  )
    invalid()
  const snapshot = plan.snapshot
  if (
    !isGallerySubmission(snapshot) ||
    snapshot.requestId !== input.requestId ||
    snapshot.copyGeneration !== plan.copyGeneration ||
    snapshot.items.length !== input.items.length ||
    plan.works.length !== input.items.length
  )
    invalid()
  const lessonTool = snapshot.tool === 'studio' ? 'lesson-studio' : 'lesson-pinta'
  const expected: { source: string; destination: string }[] = []
  snapshot.items.forEach((item, index) => {
    const asked = input.items[index],
      work = plan.works[index]
    if (
      !asked ||
      !work ||
      item.itemId !== asked.itemId.toLowerCase() ||
      work.itemId !== item.itemId ||
      item.revision !== asked.revision ||
      work.revision !== item.revision ||
      item.causalSha256 !== undefined ||
      // Revisão do D3: a entrega grava a impressão do trabalho que este BFF confere nos bytes.
      item.contentFingerprint !== work.contentFingerprint ||
      item.parts.length !== work.parts.length ||
      (lessonTool === 'lesson-pinta' && work.parts.length !== 0)
    )
      invalid()
    const prefix = galleryCopyItemPrefix({
      userId: principal.profileId,
      blockId,
      requestId: input.requestId,
      generation: plan.copyGeneration,
      itemId: item.itemId,
      revision: item.revision,
    })
    if (item.storageKey !== `${prefix}/project.gz`) invalid()
    const source = (revision: number, part?: string) =>
      schoolLessonObjectKey({
        identity,
        generationCreatedAt: plan.source.generationCreatedAt,
        tool: lessonTool,
        blockId: item.itemId,
        revision,
        ...(part ? { part } : {}),
      })
    expected.push({ source: source(item.revision), destination: item.storageKey })
    item.parts.forEach((part, partIndex) => {
      const declared = work.parts[partIndex]
      if (
        !declared ||
        part.hash !== declared.hash ||
        part.storageKey !== `${prefix}/parts/${part.hash}.gz`
      )
        invalid()
      expected.push({ source: source(declared.rev, declared.hash), destination: part.storageKey })
    })
  })
  if (
    expected.length !== plan.copies.length ||
    expected.some(
      (copy, index) =>
        copy.source !== plan.copies[index]?.source ||
        copy.destination !== plan.copies[index]?.destination,
    )
  )
    invalid()
  return { snapshot, works: plan.works, identity }
}

async function openCopy(
  storage: SchoolGalleryStorage,
  key: string,
  signal: AbortSignal,
  expectedBytes?: number,
) {
  signal.throwIfAborted()
  const blob = await awaitWithSignal(() => storage.open(key, signal), signal)
  if (!blob || blob.contentLength === null || blob.contentLength > LIMITS.compressedBytes) invalid()
  if (expectedBytes !== undefined && blob.contentLength !== expectedBytes) invalid()
  return { body: blob.body, contentType: blob.contentType, contentLength: blob.contentLength }
}

/**
 * O desenho copiado é o documento completo da aula com a impressão do objeto confirmado. Devolve a
 * impressão calculada nos bytes da cópia (a que vai ao Members como conferida).
 */
async function verifyPintaCopy(
  storage: SchoolGalleryStorage,
  item: GallerySubmission['items'][number],
  work: Work,
  signal: AbortSignal,
): Promise<string> {
  const blob = await openCopy(storage, item.storageKey, signal)
  const verified = await readVerifiedPintaLessonGzip(
    blob,
    {
      bytes: blob.contentLength,
      name: item.name,
      kind: item.kind,
      contentFingerprint: work.contentFingerprint,
    },
    signal,
  )
  return verified.fingerprint
}

/**
 * O projeto copiado: o manifesto selado, cada parte, os materiais, o programa e a impressão. Devolve
 * a impressão calculada nos bytes da cópia (a que vai ao Members como conferida).
 */
async function verifyStudioCopy(
  storage: SchoolGalleryStorage,
  item: GallerySubmission['items'][number],
  work: Work,
  signal: AbortSignal,
): Promise<string> {
  let remaining = LIMITS.jsonBytes
  const main = await openCopy(storage, item.storageKey, signal)
  const manifest = await readVerifiedCreationGzip(
    main,
    { bytes: main.contentLength },
    { compressedBytes: LIMITS.compressedBytes, jsonBytes: remaining },
    signal,
  )
  remaining -= manifest.jsonBytes
  const document = StudioSealedManifestSchema.parse(JSON.parse(manifest.text))
  const parts = new Map<
    string,
    { part: GallerySubmission['items'][number]['parts'][number]; work: Work['parts'][number] }
  >()
  item.parts.forEach((part, index) => {
    const declared = work.parts[index]
    if (!declared || declared.hash !== part.hash) invalid()
    parts.set(part.hash, { part, work: declared })
  })
  if (
    document.program.id !== item.itemId ||
    document.assets.length !== item.parts.length ||
    document.assets.some((hash) => !parts.has(hash))
  )
    invalid()
  const assets: unknown[] = []
  for (const hash of document.assets) {
    const entry = parts.get(hash)
    if (!entry) invalid()
    const blob = await openCopy(storage, entry.part.storageKey, signal, entry.work.bytes)
    const bytes = await readVerifiedCreationGzip(
      blob,
      { bytes: blob.contentLength },
      { compressedBytes: LIMITS.compressedBytes, jsonBytes: remaining },
      signal,
    )
    remaining -= bytes.jsonBytes
    if (digest(bytes.text) !== hash) invalid()
    assets.push(JSON.parse(bytes.text))
  }
  const regionalMaterials = await admitRegionalProjectAssets(assets, signal)
  if (
    (assets.some(hasRegionalPintaReference) ? 'pinta-region-5' : 'legacy') !==
    document.requirements.materials
  )
    invalid()
  const raw = copyStudioProjectJson({ ...document.program, assets })
  const project = await prepareEditableStudioProject(raw, { regionalMaterials }).catch(() =>
    invalid(),
  )
  if (!project || project.id !== item.itemId) invalid()
  const fingerprint = await studioContentFingerprint(raw)
  if (!fingerprint || fingerprint !== work.contentFingerprint) invalid()
  return fingerprint
}

/**
 * D3 (Sistema Zero Escola): a entrega da galeria da aula escolhendo entre os trabalhos DESTA aula, no
 * BFF. Vale no tablet (a sessão do crachá) e em casa do perfil que veio da escola.
 *
 * - Preparar: o Members (transporte privado, HMAC) autoriza, confere que cada escolha é um editor
 *   desta aula, lê o objeto canônico confirmado de cada uma, admite (o crachá) ou confere a admissão
 *   (casa) e reserva a cópia. O BFF confere o plano contra o pedido e o perfil e deriva ele mesmo as
 *   origens; só então copia.
 * - Conferir: lê os bytes de cada cópia (o documento do Pinta inteiro, ou o manifesto selado, as
 *   partes, os materiais e o programa do Estúdio) e confere a impressão do trabalho confirmado.
 * - Confirmar: manda ao Members só o que conferiu (o trabalho, a revisão e a impressão). Nenhum
 *   endereço assinado sai daqui, nem para o navegador nem para o Members. Nada é publicado.
 */
export function createSchoolGalleryDelivery(deps: {
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: SchoolGalleryStorage
  /** Só testes: o relógio dos prazos (`AbortSignal.timeout`). */
  timeout?: (ms: number) => AbortSignal
}) {
  const storage: SchoolGalleryStorage = deps.storage ?? {
    copy: r2CopyObjectUgc,
    open: r2GetObjectUgc,
  }
  const timeout = deps.timeout ?? ((ms: number) => AbortSignal.timeout(ms))

  /** No tablet: a sessão do crachá desta página. */
  function deliver(
    req: Request,
    session: SchoolTabletClaims,
    lessonId: string,
    blockId: string,
  ): Promise<Response> {
    return deliverAs(
      req,
      {
        actor: schoolLessonActor(session),
        profileId: session.profileId,
        path: `/members/internal/school-student/lesson-deliveries/gallery/${lessonId}/${blockId}`,
        allowed403: SCHOOL_403,
      },
      blockId,
    )
  }

  async function deliverAs(
    req: Request,
    principal: GalleryDeliveryPrincipal,
    blockId: string,
  ): Promise<Response> {
    const lifetime = AbortSignal.any([req.signal, timeout(DELIVERY_BUDGET_MS)])
    const owned = <T>(work: () => Promise<T>) => awaitWithSignal(work, lifetime)
    let raw: unknown
    try {
      raw = await owned(() => readJsonBodyWithLimit(req, 16_384, lifetime))
    } catch (cause) {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      return error(cause instanceof RequestBodyTooLargeError ? 413 : 400, 'VALIDATION_ERROR')
    }
    const parsed = SchoolLessonGalleryDeliveryInputSchema.safeParse(raw)
    if (!parsed.success) return error(400, 'VALIDATION_ERROR')
    const input = parsed.data
    const { actor, path } = principal
    let verified: { itemId: string; revision: number; contentFingerprint: string }[]
    let copyGeneration: string
    try {
      const prepared = await owned(() =>
        deps.gateway.gatewayFetchHmac(`${path}/prepare`, {
          method: 'POST',
          signal: lifetime,
          body: { actor, input },
        }),
      )
      if (prepared.status !== 200) return refusal(prepared, principal.allowed403)
      const plan = Plan.safeParse(prepared.body)
      if (!plan.success) return error(502, 'UPSTREAM_ERROR')
      if (plan.data.completed)
        return NextResponse.json(plan.data.result, { status: 200, headers: NO_STORE })
      if (!GalleryCopyGenerationSchema.safeParse(plan.data.copyGeneration).success) invalid()
      let checked: ReturnType<typeof checkPlan>
      try {
        checked = checkPlan(plan.data, input, principal, blockId)
      } catch {
        invalid()
      }
      const { snapshot, works } = checked
      const copies = plan.data.copies
      let cursor = 0
      const worker = async () => {
        while (cursor < copies.length) {
          const copy = copies[cursor++]
          if (copy) await owned(() => storage.copy(copy.source, copy.destination))
        }
      }
      await Promise.all(Array.from({ length: Math.min(4, copies.length) }, worker))
      // Os bytes copiados são o trabalho confirmado: confere cada cópia, nunca a origem. O que vai
      // ao Members é a impressão calculada aqui nos bytes (o SQL compara com a linha canônica).
      verified = []
      for (const [index, item] of snapshot.items.entries()) {
        const work = works[index]
        if (!work) invalid()
        const contentFingerprint = await (snapshot.tool === 'pinta'
          ? verifyPintaCopy(storage, item, work, lifetime)
          : verifyStudioCopy(storage, item, work, lifetime))
        verified.push({ itemId: work.itemId, revision: work.revision, contentFingerprint })
      }
      copyGeneration = plan.data.copyGeneration
    } catch (cause) {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      // Nunca apaga uma geração incerta nem devolve endereço ou erro do provedor.
      if (
        cause instanceof GalleryCopyInvalid ||
        cause instanceof UnverifiedGzipContent ||
        cause instanceof SyntaxError ||
        cause instanceof z.ZodError ||
        (cause instanceof Error && /lesson file/i.test(cause.message))
      )
        return failed(
          'Um trabalho mudou depois de escolhido. Abra a galeria de novo e escolha outra vez.',
        )
      return failed(
        'Não foi possível enviar agora. Seus trabalhos continuam guardados; tente novamente.',
      )
    }
    const confirming = AbortSignal.any([req.signal, timeout(SCHOOL_GALLERY_COMMIT_BUDGET_MS)])
    let committed: GatewayResponse
    try {
      committed = await awaitWithSignal(
        () =>
          deps.gateway.gatewayFetchHmac(`${path}/commit`, {
            method: 'POST',
            signal: confirming,
            timeoutMs: SCHOOL_GALLERY_COMMIT_BUDGET_MS,
            body: { actor, input, copyGeneration, verified },
          }),
        confirming,
      )
    } catch {
      if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
      return uncertain()
    }
    if (committed.status >= 500) return uncertain()
    if (committed.status !== 200) return refusal(committed, principal.allowed403)
    const receipt = z.object({ submittedAt: z.string() }).passthrough().safeParse(committed.body)
    return receipt.success
      ? NextResponse.json(receipt.data, { status: 200, headers: NO_STORE })
      : error(502, 'UPSTREAM_ERROR')
  }

  return { deliver, deliverAs }
}
