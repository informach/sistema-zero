import 'server-only'
import {
  parseSchoolWallReviewItem,
  SCHOOL_WALL_STAFF_TEXTS,
  type SchoolStaffRole,
  type SchoolWallReviewItemView,
} from '@sistemazero/core/institutions'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  readSchoolWallProject,
  SchoolWallFileInvalidError,
  type SchoolWallProject,
  type SchoolWallStorage,
  SchoolWallUnreleasedExtensionError,
} from '@sistemazero/member-shell/server/school-wall-files'
import {
  type SchoolWallProBuild,
  SchoolWallRuntimeError,
  schoolWallProArtifact,
  schoolWallPythonDecision,
} from '@sistemazero/member-shell/server/school-wall-runtime'
import { shell } from './shell'
import {
  type EscolaCaller,
  errorResponse,
  escolaCaller,
  gatewayCall,
  isUuid,
  jsonResponse,
  schoolPath,
} from './space-bff'

/** Quem joga antes de decidir: a gestão, a coordenação e o professor (o serviço confere a turma). */
const EQUIPE: readonly SchoolStaffRole[] = ['gestao', 'coordenacao', 'professor']
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/

type WallDeps = {
  storage: SchoolWallStorage
  read?: typeof readSchoolWallProject
}

/**
 * O envio, de novo e agora: o serviço das escolas confere quem alcança o envio e devolve a versão
 * do envio (a revisão e a impressão) com o que o Members leu da fonte. O BFF lê os bytes no
 * servidor, deriva os endereços e confere a impressão contra a do envio que a pessoa vê.
 */
async function confirmedGame(
  deps: WallDeps,
  request: Request,
  rawId: string,
): Promise<
  | { caller: EscolaCaller; post: SchoolWallReviewItemView; game: SchoolWallProject }
  | { denied: Response }
> {
  if (!isUuid(rawId)) return { denied: errorResponse('NOT_FOUND', 'Página não encontrada.', 404) }
  const postId = rawId.toLowerCase()
  const caller = await escolaCaller(EQUIPE)
  if (caller instanceof Response) return { denied: caller }
  const result = await gatewayCall<{ post?: unknown; download?: unknown }>(
    schoolPath(caller, `/wall/posts/${postId}/play`),
    { method: 'POST', body: {}, timeoutMs: 20_000 },
  )
  if (result.status !== 200) {
    // A recusa do serviço volta com o código e a frase dele (já escrita para a equipe).
    const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
    const code = typeof error?.code === 'string' && ERROR_CODE.test(error.code) ? error.code : null
    const message = typeof error?.message === 'string' ? error.message.slice(0, 300) : ''
    if (result.status < 400 || result.status > 599 || !code)
      return {
        denied: errorResponse('UPSTREAM_ERROR', SCHOOL_WALL_STAFF_TEXTS.playUnavailable, 502),
      }
    return {
      denied: errorResponse(
        code,
        message || SCHOOL_WALL_STAFF_TEXTS.playUnavailable,
        result.status,
      ),
    }
  }
  const post = parseSchoolWallReviewItem(result.body?.post)
  if (!post || post.id !== postId)
    return {
      denied: errorResponse('UPSTREAM_ERROR', SCHOOL_WALL_STAFF_TEXTS.playUnavailable, 502),
    }
  try {
    const game = await (deps.read ?? readSchoolWallProject)({
      raw: result.body?.download,
      storage: deps.storage,
      signal: request.signal,
      // A versão que a pessoa vê na lista é a que abre: a aula, o bloco, a revisão e a impressão.
      expected: {
        lessonId: post.lessonId,
        blockId: post.blockId,
        revision: post.revision,
        contentFingerprint: post.contentFingerprint,
      },
    })
    return { caller, post, game }
  } catch (cause) {
    return { denied: failure(cause) }
  }
}

function failure(cause: unknown): Response {
  if (cause instanceof SchoolWallFileInvalidError)
    return errorResponse(cause.code, cause.message, 409)
  // D2: o jogo com a extensão em construção (o Multiplayer escondido), com a frase da regra.
  if (cause instanceof SchoolWallUnreleasedExtensionError)
    return errorResponse(cause.code, cause.message, 409)
  if (cause instanceof SchoolWallRuntimeError)
    return errorResponse(
      cause.code,
      cause.code === 'SCHOOL_WALL_SOURCE_CHANGED'
        ? SCHOOL_WALL_STAFF_TEXTS.changed
        : SCHOOL_WALL_STAFF_TEXTS.playUnavailable,
      cause.status,
    )
  return errorResponse('SCHOOL_WALL_FILE_UNAVAILABLE', SCHOOL_WALL_STAFF_TEXTS.playUnavailable, 503)
}

/**
 * C4 (Sistema Zero Escola, S03): "Jogar" no mural da turma (P2). Nenhum endereço assinado vai ao
 * navegador, e o jogo que mudou não abre. D2: devolve também a versão do envio e quem joga
 * (`viewerId`, a pessoa da equipe): o player do Python confere a decisão contra os dois.
 */
export function createWallPlay(deps: WallDeps) {
  return async function play(request: Request, rawId: string): Promise<Response> {
    const confirmed = await confirmedGame(deps, request, rawId)
    if ('denied' in confirmed) return confirmed.denied
    const { caller, post, game } = confirmed
    return jsonResponse({
      post,
      project: game.project,
      version: { revision: game.revision, contentFingerprint: game.contentFingerprint },
      viewerId: caller.userId.toLowerCase(),
    })
  }
}

/**
 * D2 (Sistema Zero Escola): o Python e o Pro do mural da turma, com a sessão adulta da equipe. Os
 * dois começam pelo envio confirmado agora (o serviço das escolas e os bytes conferidos aqui).
 *
 * - `environment`: a decisão do ambiente Python que o Members dá para esta pessoa, este envio e
 *   esta versão (conferida inteira aqui), no quadro isolado da aula.
 * - `pro`: o artefato que o compilador do Pro (o mesmo da aula) faz do projeto lido aqui; o projeto
 *   do navegador nunca é usado.
 */
export function createWallRuntime(
  deps: WallDeps & {
    gateway?: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
    proBuild?: SchoolWallProBuild
    proEnv?: { url?: string; token?: string }
  },
) {
  return {
    async environment(request: Request, rawId: string): Promise<Response> {
      const confirmed = await confirmedGame(deps, request, rawId)
      if ('denied' in confirmed) return confirmed.denied
      const { caller, post, game } = confirmed
      try {
        return jsonResponse(
          await schoolWallPythonDecision({
            project: game.project,
            post: {
              id: post.id,
              revision: game.revision,
              contentFingerprint: game.contentFingerprint,
            },
            source: game.source,
            viewer: { kind: 'school_staff', userId: caller.userId.toLowerCase() },
            gateway: deps.gateway ?? shell.gateway,
            signal: request.signal,
          }),
        )
      } catch (cause) {
        return failure(cause)
      }
    },
    async pro(request: Request, rawId: string): Promise<Response> {
      const confirmed = await confirmedGame(deps, request, rawId)
      if ('denied' in confirmed) return confirmed.denied
      const { caller, post, game } = confirmed
      try {
        return jsonResponse(
          await schoolWallProArtifact({
            project: game.project,
            postId: post.id,
            viewerKey: caller.userId.toLowerCase(),
            origin: new URL(request.url).origin,
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(55_000)]),
            env: deps.proEnv,
            build: deps.proBuild,
          }),
        )
      } catch (cause) {
        return failure(cause)
      }
    },
  }
}
