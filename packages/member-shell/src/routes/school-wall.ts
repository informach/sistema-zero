import 'server-only'
import {
  isSchoolWallCursor,
  isSchoolWallView,
  normalizeSchoolWallQuery,
  parseSchoolWallListView,
  parseSchoolWallPostView,
} from '@sistemazero/core/institutions'
import { LearningStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import {
  STUDIO_RECORDED_VOICE_REFUSAL,
  STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
} from '@sistemazero/core/studio/recorded-voice'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  SCHOOL_WALL_RUNTIME_DEADLINES,
  SCHOOL_WALL_TIMEOUT_CODE,
  SCHOOL_WALL_TIMEOUT_TEXT,
} from '../lib/school-wall-runtime-limits'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import { r2GetObjectUgc } from '../server/r2'
import { schoolLessonActor } from '../server/school-lesson-creation-files'
import type { SchoolTabletModule } from '../server/school-tablet'
import {
  readSchoolWallProject,
  SchoolWallFileInvalidError,
  type SchoolWallProject,
  SchoolWallRecordedVoiceError,
  type SchoolWallStorage,
  SchoolWallUnreleasedExtensionError,
} from '../server/school-wall-files'
import {
  createSchoolWallProCache,
  createSchoolWallPythonCache,
  type SchoolWallProBuild,
  SchoolWallRuntimeError,
  schoolWallProArtifact,
  schoolWallPythonRun,
  schoolWallStudentViewer,
  schoolWallTabletDecision,
  withSchoolWallDeadline,
} from '../server/school-wall-runtime'
import type { SchoolTabletClaims } from '../server/session'

const NO_STORE = { 'cache-control': 'private, no-store' }
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/
const Id = z.uuid()
const SubmitBody = z.strictObject({ lessonId: z.uuid(), blockId: z.uuid(), requestId: z.uuid() })
const OwnDraft = z.object({
  item: z
    .object({
      revision: z.number().int().positive(),
      contentFingerprint: z
        .string()
        .regex(/^v[12]:[a-f0-9]{64}$/)
        .optional(),
    })
    .passthrough()
    .nullable(),
  storageRef: z.string().nullable(),
  parts: z.array(z.unknown()),
  source: z.object({ identity: z.unknown(), generationCreatedAt: z.string() }),
})

type PostCtx = { params: Promise<{ postId: string }> }

/** A recusa com o código; a frase só quando é nossa (a regra da extensão, o prazo). */
function error(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: NO_STORE },
  )
}

/** Revisão do D2: o prazo da cadeia inteira acabou (a página diz "demorou demais"). */
function timedOut() {
  return error(504, SCHOOL_WALL_TIMEOUT_CODE, SCHOOL_WALL_TIMEOUT_TEXT)
}
function ok(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

/** A recusa da borda volta só com o status e o código (o corpo de lá nunca chega à página). */
function upstream(response: GatewayResponse<unknown>) {
  if (response.status < 400 || response.status > 599) return error(502, 'UPSTREAM_ERROR')
  const raw = (response.body as { error?: { code?: unknown } } | null)?.error?.code
  const code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  return error(response.status, code)
}

function fileFailure(req: Request, cause: unknown, who: 'author' | 'viewer' = 'viewer') {
  if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
  if (cause instanceof SchoolWallFileInvalidError) return error(409, cause.code)
  // D2: a regra da extensão em construção, com a frase dela (a do core).
  if (cause instanceof SchoolWallUnreleasedExtensionError)
    return error(409, cause.code, cause.message)
  // Proteção do menor: o jogo com a voz gravada da criança. Quem manda lê "a sua voz"; o colega que
  // só joga, a frase neutra (as duas do core).
  if (cause instanceof SchoolWallRecordedVoiceError)
    return error(
      409,
      cause.code,
      who === 'author' ? STUDIO_RECORDED_VOICE_REFUSAL : STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
    )
  if (cause instanceof SchoolWallRuntimeError)
    return cause.code === SCHOOL_WALL_TIMEOUT_CODE ? timedOut() : error(cause.status, cause.code)
  return error(503, 'SCHOOL_WALL_FILE_UNAVAILABLE')
}

type WallDeps = {
  tablet: Pick<SchoolTabletModule, 'readSession' | 'gatewayFetch'>
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: SchoolWallStorage
  /** D2: o compilador remoto do Pro (dublê nos testes). */
  proBuild?: SchoolWallProBuild
  /** D2: o endereço e o token do compilador do Pro (nos testes; em produção, as variáveis do app). */
  proEnv?: { url?: string; token?: string }
  /** Revisão do D2: o relógio dos caches do Python e do Pro (nos testes). */
  now?: () => number
}

/**
 * C4 (Sistema Zero Escola, S03): o BFF do mural da escola no tablet (`/api/escola/mural*`).
 *
 * - Toda chamada, inclusive as leituras, pede a sessão do crachá de agora e a prova da página
 *   (`x-sz-session` igual): a página do colega anterior não lê nem manda nada.
 * - A lista, o jogo, jogar e tirar o envio vão ao serviço das escolas com o Bearer do crachá (a
 *   borda confere a sessão no Auth e abre só os caminhos exatos). O serviço decide pela matrícula
 *   de agora; a página recebe o apelido, nunca o nome nem o perfil de ninguém.
 * - Jogar: o BFF lê os bytes da versão aprovada no servidor, deriva os endereços e confere a
 *   impressão; nenhum endereço assinado vai ao navegador (revogar vale também nos arquivos).
 * - Mandar: o BFF lê a versão confirmada do rascunho da aula pelo transporte privado do C1 (a aula
 *   e o bloco autorizados pela sessão do crachá), confere os bytes e a impressão (só blocos e
 *   JavaScript) e manda a revisão e a impressão; o serviço confere de novo no Members.
 * - D2: Python e Pro vão ao mural com a mesma régua. Jogar devolve também a versão do envio
 *   (`version`). O ambiente Python (`/ambiente`) e o jogo do Pro (`/pro`) perguntam de novo ao
 *   serviço das escolas, leem e conferem os bytes da versão do envio e só então pedem a decisão ao
 *   Members (trocada pela vista do tablet) ou compilam no compilador do Pro. A página nunca manda o
 *   projeto nem recebe o perfil.
 * - Revisão do D2: `/ambiente` e `/pro` têm um prazo só para a cadeia inteira, contado da chegada
 *   do pedido e abaixo do prazo da página (504 `SCHOOL_WALL_TIMEOUT`). Reiniciar o Python só pede ao
 *   Members (a leitura conferida fica guardada por pouco tempo, por crachá e envio); o artefato do
 *   Pro fica guardado por envio e impressão, e quem abre junto espera a mesma compilação.
 */
export function createSchoolWallRoutes(deps: WallDeps) {
  const storage: SchoolWallStorage = deps.storage ?? { open: r2GetObjectUgc }
  const pythonCache = createSchoolWallPythonCache(deps.now)
  const proCache = createSchoolWallProCache(deps.now)

  async function guard(
    req: Request,
  ): Promise<{ session: SchoolTabletClaims } | { denied: ReturnType<typeof error> }> {
    let session: SchoolTabletClaims | null
    try {
      session = await deps.tablet.readSession()
    } catch {
      return { denied: error(503, 'SESSION_UNAVAILABLE') }
    }
    if (!session) return { denied: error(401, 'SCHOOL_SESSION_REQUIRED') }
    if (req.headers.get('x-sz-session') !== session.sessionId)
      return { denied: error(409, 'SESSION_CHANGED') }
    return { session }
  }

  async function postId(ctx: PostCtx) {
    const parsed = Id.safeParse((await ctx.params).postId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }

  /**
   * D2: o jogo do envio, de novo e agora: o serviço das escolas confirma para o crachá (a borda
   * confere a sessão no Auth) e o BFF lê e confere os bytes da versão do envio.
   */
  async function confirmedGame(
    req: Request,
    id: string,
    signal: AbortSignal,
  ): Promise<{ game: SchoolWallProject } | { denied: Response }> {
    const response = await deps.tablet.gatewayFetch(
      `/institutions/school-student/wall/posts/${id}/play`,
      { method: 'POST', body: {}, signal, timeoutMs: 20_000 },
    )
    if (response.status !== 200) return { denied: upstream(response) }
    const body = response.body as { post?: unknown; download?: unknown } | null
    const post = parseSchoolWallPostView(body?.post)
    if (!post || post.id !== id) return { denied: error(502, 'UPSTREAM_ERROR') }
    try {
      return { game: await readSchoolWallProject({ raw: body?.download, storage, signal }) }
    } catch (cause) {
      return { denied: fileFailure(req, cause) }
    }
  }

  return {
    /**
     * A lista do mural: `?visao=todos|turma|meus&q=&cursor=`. Revisão do C4: o cursor do "Ver mais"
     * vai ao serviço na forma do hub; o torto é 400 (nunca a primeira página de novo).
     */
    schoolWall: {
      GET: async (req: Request) => {
        const checked = await guard(req)
        if ('denied' in checked) return checked.denied
        const url = new URL(req.url)
        const view = url.searchParams.get('visao')
        const q = url.searchParams.get('q')
        const cursor = url.searchParams.get('cursor')
        if (cursor && !isSchoolWallCursor(cursor)) return error(400, 'VALIDATION_ERROR')
        const response = await deps.tablet.gatewayFetch('/institutions/school-student/wall', {
          signal: req.signal,
          query: {
            view: isSchoolWallView(view) ? view : undefined,
            // Revisão final: a busca longa vai normalizada e cortada como no serviço e no hub (60
            // letras), nunca descartada (a lista sem filtro não é o resultado da busca).
            q: normalizeSchoolWallQuery(q) ?? undefined,
            cursor: cursor || undefined,
          },
        })
        if (response.status !== 200) return upstream(response)
        const list = parseSchoolWallListView(response.body)
        return list ? ok(list) : error(502, 'UPSTREAM_ERROR')
      },
    },
    /** Um jogo do mural (o próprio envio em qualquer situação, ou o aprovado do segmento). */
    schoolWallPost: {
      GET: async (req: Request, ctx: PostCtx) => {
        const checked = await guard(req)
        if ('denied' in checked) return checked.denied
        const id = await postId(ctx)
        if (!id) return error(400, 'VALIDATION_ERROR')
        const response = await deps.tablet.gatewayFetch(
          `/institutions/school-student/wall/posts/${id}`,
          { signal: req.signal },
        )
        if (response.status !== 200) return upstream(response)
        const post = parseSchoolWallPostView(response.body)
        return post ? ok(post) : error(502, 'UPSTREAM_ERROR')
      },
    },
    /** Jogar: o projeto da versão aprovada, lido e conferido no servidor. */
    schoolWallPlay: {
      POST: async (req: Request, ctx: PostCtx) => {
        const checked = await guard(req)
        if ('denied' in checked) return checked.denied
        const id = await postId(ctx)
        if (!id) return error(400, 'VALIDATION_ERROR')
        const response = await deps.tablet.gatewayFetch(
          `/institutions/school-student/wall/posts/${id}/play`,
          { method: 'POST', body: {}, signal: req.signal, timeoutMs: 20_000 },
        )
        if (response.status !== 200) return upstream(response)
        const body = response.body as { post?: unknown; download?: unknown } | null
        const post = parseSchoolWallPostView(body?.post)
        if (!post || post.id !== id) return error(502, 'UPSTREAM_ERROR')
        try {
          const game = await readSchoolWallProject({
            raw: body?.download,
            storage,
            signal: req.signal,
          })
          return ok({
            post,
            project: game.project,
            version: { revision: game.revision, contentFingerprint: game.contentFingerprint },
          })
        } catch (cause) {
          return fileFailure(req, cause)
        }
      },
    },
    /**
     * Mandar o jogo da aula para a professora olhar: a versão confirmada do rascunho do bloco do
     * Estúdio, lida pela sessão do crachá e conferida aqui; a turma e o título vêm do servidor.
     */
    schoolWallSubmit: {
      POST: async (req: Request) => {
        const checked = await guard(req)
        if ('denied' in checked) return checked.denied
        const parsed = SubmitBody.safeParse(await req.json().catch(() => null))
        if (!parsed.success) return error(400, 'VALIDATION_ERROR')
        const lessonId = parsed.data.lessonId.toLowerCase()
        const blockId = parsed.data.blockId.toLowerCase()
        const own = await deps.gateway.gatewayFetchHmac(
          `/members/internal/school-student/lesson-creations/lesson-studio/${blockId}/download`,
          {
            method: 'POST',
            signal: req.signal,
            body: { actor: schoolLessonActor(checked.session), lessonId },
          },
        )
        if (own.status !== 200) {
          // Só a recusa do crachá de agora (a fonte negada no Auth) e a da vaga passam com o código.
          const code = (own.body as { error?: { code?: unknown } } | null)?.error?.code
          if (
            (own.status === 401 || own.status === 403) &&
            code !== 'ACCESS_DENIED' &&
            code !== 'SCHOOL_SEAT_REQUIRED'
          )
            return error(502, 'UPSTREAM_ERROR')
          return upstream(own)
        }
        const draft = OwnDraft.safeParse(own.body)
        if (!draft.success) return error(502, 'UPSTREAM_ERROR')
        const item = draft.data.item
        if (!item?.contentFingerprint || !draft.data.storageRef)
          return error(409, 'SCHOOL_WALL_NOT_SAVED')
        let identity: { kind: string; profileId?: string }
        try {
          identity = LearningStorageIdentitySchema.parse(draft.data.source.identity)
        } catch {
          return error(502, 'UPSTREAM_ERROR')
        }
        // O jogo é do perfil do crachá de agora, nunca de outro.
        if (identity.kind !== 'learner_profile' || identity.profileId !== checked.session.profileId)
          return error(502, 'UPSTREAM_ERROR')
        try {
          await readSchoolWallProject({
            raw: {
              profileId: checked.session.profileId,
              lessonId,
              blockId,
              item: { revision: item.revision, contentFingerprint: item.contentFingerprint },
              storageRef: draft.data.storageRef,
              parts: draft.data.parts,
              generationCreatedAt: draft.data.source.generationCreatedAt,
            },
            storage,
            signal: req.signal,
            expected: { profileId: checked.session.profileId, lessonId, blockId },
          })
        } catch (cause) {
          // Quem manda é a autora do jogo: a recusa da voz fala com ela.
          return fileFailure(req, cause, 'author')
        }
        const response = await deps.tablet.gatewayFetch('/institutions/school-student/wall/posts', {
          method: 'POST',
          signal: req.signal,
          timeoutMs: 20_000,
          body: {
            lessonId,
            blockId,
            revision: item.revision,
            contentFingerprint: item.contentFingerprint,
            requestId: parsed.data.requestId.toLowerCase(),
          },
        })
        if (response.status !== 200 && response.status !== 201) return upstream(response)
        const body = response.body as { post?: unknown; created?: unknown } | null
        const post = parseSchoolWallPostView(body?.post)
        if (!post?.mine) return error(502, 'UPSTREAM_ERROR')
        return ok({ post, created: body?.created === true }, response.status)
      },
    },
    /**
     * D2: o ambiente Python do jogo do mural (`POST /api/escola/mural/:postId/ambiente`, corpo
     * vazio). A decisão do Members, conferida contra o jogo lido e o crachá de agora, vai com a
     * vista do tablet no ator (só a sessão). Revisão do D2: o prazo da cadeia começa aqui; o
     * reinício do mesmo crachá no mesmo envio só pede ao Members.
     */
    schoolWallRuntime: {
      POST: (req: Request, ctx: PostCtx) =>
        withSchoolWallDeadline(
          req.signal,
          SCHOOL_WALL_RUNTIME_DEADLINES.ambiente.serverMs,
          async (signal) => {
            const checked = await guard(req)
            if ('denied' in checked) return checked.denied
            const id = await postId(ctx)
            if (!id) return error(400, 'VALIDATION_ERROR')
            try {
              const outcome = await schoolWallPythonRun({
                cache: pythonCache,
                viewer: schoolWallStudentViewer(checked.session),
                postId: id,
                signal,
                gateway: deps.gateway,
                confirm: (inner) => confirmedGame(req, id, inner),
              })
              if ('denied' in outcome) return outcome.denied
              return ok(schoolWallTabletDecision(outcome.decision, checked.session))
            } catch (cause) {
              return fileFailure(req, cause)
            }
          },
          timedOut,
        ),
    },
    /**
     * D2: o jogo do Pro (`POST /api/escola/mural/:postId/pro`, corpo vazio): o artefato isolado que
     * o compilador do Pro fez do projeto lido e conferido aqui. Revisão do D2: o prazo da cadeia
     * começa aqui; o envio é confirmado sempre, e o artefato do mesmo envio e impressão é reaproveitado.
     */
    schoolWallPro: {
      POST: (req: Request, ctx: PostCtx) =>
        withSchoolWallDeadline(
          req.signal,
          SCHOOL_WALL_RUNTIME_DEADLINES.pro.serverMs,
          async (signal) => {
            const checked = await guard(req)
            if ('denied' in checked) return checked.denied
            const id = await postId(ctx)
            if (!id) return error(400, 'VALIDATION_ERROR')
            const confirmed = await confirmedGame(req, id, signal)
            if ('denied' in confirmed) return confirmed.denied
            try {
              return ok(
                await schoolWallProArtifact({
                  project: confirmed.game.project,
                  postId: id,
                  contentFingerprint: confirmed.game.contentFingerprint,
                  viewerKey: checked.session.sessionId.toLowerCase(),
                  origin: new URL(req.url).origin,
                  signal,
                  cache: proCache,
                  env: deps.proEnv,
                  build: deps.proBuild,
                  now: deps.now,
                }),
              )
            } catch (cause) {
              return fileFailure(req, cause)
            }
          },
          timedOut,
        ),
    },
    /** Tirar o próprio envio (esperando ou no mural). */
    schoolWallWithdraw: {
      POST: async (req: Request, ctx: PostCtx) => {
        const checked = await guard(req)
        if ('denied' in checked) return checked.denied
        const id = await postId(ctx)
        if (!id) return error(400, 'VALIDATION_ERROR')
        const response = await deps.tablet.gatewayFetch(
          `/institutions/school-student/wall/posts/${id}/withdraw`,
          { method: 'POST', body: {}, signal: req.signal },
        )
        if (response.status !== 200) return upstream(response)
        return ok({ withdrawn: true })
      },
    },
  }
}
