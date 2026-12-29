import 'server-only'
import {
  parseSchoolWallReviewItem,
  SCHOOL_WALL_STAFF_TEXTS,
  type SchoolStaffRole,
  type SchoolWallReviewItemView,
} from '@sistemazero/core/institutions'
import { STUDIO_RECORDED_VOICE_VIEWER_REFUSAL } from '@sistemazero/core/studio/recorded-voice'
import {
  SCHOOL_WALL_RUNTIME_DEADLINES,
  SCHOOL_WALL_TIMEOUT_CODE,
  SCHOOL_WALL_TIMEOUT_TEXT,
} from '@sistemazero/member-shell/lib/school-wall-runtime-limits'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  readSchoolWallProject,
  SchoolWallFileInvalidError,
  type SchoolWallProject,
  SchoolWallRecordedVoiceError,
  type SchoolWallStorage,
  SchoolWallUnreleasedExtensionError,
} from '@sistemazero/member-shell/server/school-wall-files'
import {
  createSchoolWallProCache,
  createSchoolWallPythonCache,
  type SchoolWallProBuild,
  SchoolWallRuntimeError,
  schoolWallProArtifact,
  schoolWallPythonRun,
  withSchoolWallDeadline,
} from '@sistemazero/member-shell/server/school-wall-runtime'
import { shell } from './shell-context'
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

/** Quem joga: a pessoa da equipe da sessão, com o envio do endereço (o id torto nem sai daqui). */
async function staffCaller(
  rawId: string,
): Promise<{ caller: EscolaCaller; postId: string } | { denied: Response }> {
  if (!isUuid(rawId)) return { denied: errorResponse('NOT_FOUND', 'Página não encontrada.', 404) }
  const caller = await escolaCaller(EQUIPE)
  if (caller instanceof Response) return { denied: caller }
  return { caller, postId: rawId.toLowerCase() }
}

/**
 * O envio, de novo e agora: o serviço das escolas confere quem alcança o envio e devolve a versão
 * do envio (a revisão e a impressão) com o que o Members leu da fonte. O BFF lê os bytes no
 * servidor, deriva os endereços e confere a impressão contra a do envio que a pessoa vê.
 */
async function confirmedGame(
  deps: WallDeps,
  caller: EscolaCaller,
  postId: string,
  signal: AbortSignal,
): Promise<{ post: SchoolWallReviewItemView; game: SchoolWallProject } | { denied: Response }> {
  const result = await gatewayCall<{ post?: unknown; download?: unknown }>(
    schoolPath(caller, `/wall/posts/${postId}/play`),
    { method: 'POST', body: {}, timeoutMs: 20_000, signal },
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
      signal,
      // A versão que a pessoa vê na lista é a que abre: a aula, o bloco, a revisão e a impressão.
      expected: {
        lessonId: post.lessonId,
        blockId: post.blockId,
        revision: post.revision,
        contentFingerprint: post.contentFingerprint,
      },
    })
    return { post, game }
  } catch (cause) {
    return { denied: failure(cause) }
  }
}

/** Revisão do D2: o prazo da cadeia inteira acabou (a tela diz "demorou demais"). */
function timedOut(): Response {
  return errorResponse(SCHOOL_WALL_TIMEOUT_CODE, SCHOOL_WALL_TIMEOUT_TEXT, 504)
}

function failure(cause: unknown): Response {
  if (cause instanceof SchoolWallFileInvalidError)
    return errorResponse(cause.code, cause.message, 409)
  // D2: o jogo com a extensão em construção (o Multiplayer escondido), com a frase da regra.
  if (cause instanceof SchoolWallUnreleasedExtensionError)
    return errorResponse(cause.code, cause.message, 409)
  // Proteção do menor: o jogo com a voz gravada da criança não abre para a turma. A professora só vê
  // o jogo: a frase neutra do core, nunca "a sua voz".
  if (cause instanceof SchoolWallRecordedVoiceError)
    return errorResponse(cause.code, STUDIO_RECORDED_VOICE_VIEWER_REFUSAL, 409)
  if (cause instanceof SchoolWallRuntimeError) {
    if (cause.code === SCHOOL_WALL_TIMEOUT_CODE) return timedOut()
    return errorResponse(
      cause.code,
      cause.code === 'SCHOOL_WALL_SOURCE_CHANGED'
        ? SCHOOL_WALL_STAFF_TEXTS.changed
        : SCHOOL_WALL_STAFF_TEXTS.playUnavailable,
      cause.status,
    )
  }
  return errorResponse('SCHOOL_WALL_FILE_UNAVAILABLE', SCHOOL_WALL_STAFF_TEXTS.playUnavailable, 503)
}

/**
 * C4 (Sistema Zero Escola, S03): "Jogar" no mural da turma (P2). Nenhum endereço assinado vai ao
 * navegador, e o jogo que mudou não abre. D2: devolve também a versão do envio e quem joga
 * (`viewerId`, a pessoa da equipe): o player do Python confere a decisão contra os dois.
 */
export function createWallPlay(deps: WallDeps) {
  return async function play(request: Request, rawId: string): Promise<Response> {
    const who = await staffCaller(rawId)
    if ('denied' in who) return who.denied
    const { caller } = who
    const confirmed = await confirmedGame(deps, caller, who.postId, request.signal)
    if ('denied' in confirmed) return confirmed.denied
    const { post, game } = confirmed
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
 *
 * Revisão do D2: cada um tem um prazo só para a cadeia inteira, contado da chegada do pedido e
 * abaixo do prazo da página (504 `SCHOOL_WALL_TIMEOUT`, com "tente de novo"). Reiniciar o Python só
 * pede ao Members (a leitura conferida fica guardada por pouco tempo, por pessoa e envio); o
 * artefato do Pro fica guardado por envio e impressão, e quem abre junto espera a mesma compilação.
 */
export function createWallRuntime(
  deps: WallDeps & {
    gateway?: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
    proBuild?: SchoolWallProBuild
    proEnv?: { url?: string; token?: string }
    /** O relógio dos caches (nos testes). */
    now?: () => number
  },
) {
  const pythonCache = createSchoolWallPythonCache(deps.now)
  const proCache = createSchoolWallProCache(deps.now)
  return {
    environment(request: Request, rawId: string): Promise<Response> {
      return withSchoolWallDeadline(
        request.signal,
        SCHOOL_WALL_RUNTIME_DEADLINES.ambiente.serverMs,
        async (signal) => {
          const who = await staffCaller(rawId)
          if ('denied' in who) return who.denied
          const { caller, postId } = who
          try {
            const outcome = await schoolWallPythonRun({
              cache: pythonCache,
              viewer: { kind: 'school_staff', userId: caller.userId.toLowerCase() },
              postId,
              signal,
              gateway: deps.gateway ?? shell.gateway,
              confirm: async (inner) => {
                const confirmed = await confirmedGame(deps, caller, postId, inner)
                return 'denied' in confirmed ? confirmed : { game: confirmed.game }
              },
            })
            if ('denied' in outcome) return outcome.denied
            return jsonResponse(outcome.decision)
          } catch (cause) {
            return failure(cause)
          }
        },
        timedOut,
      )
    },
    pro(request: Request, rawId: string): Promise<Response> {
      return withSchoolWallDeadline(
        request.signal,
        SCHOOL_WALL_RUNTIME_DEADLINES.pro.serverMs,
        async (signal) => {
          const who = await staffCaller(rawId)
          if ('denied' in who) return who.denied
          const { caller, postId } = who
          const confirmed = await confirmedGame(deps, caller, postId, signal)
          if ('denied' in confirmed) return confirmed.denied
          const { post, game } = confirmed
          try {
            return jsonResponse(
              await schoolWallProArtifact({
                project: game.project,
                postId: post.id,
                contentFingerprint: game.contentFingerprint,
                viewerKey: caller.userId.toLowerCase(),
                origin: new URL(request.url).origin,
                signal,
                cache: proCache,
                env: deps.proEnv,
                build: deps.proBuild,
                now: deps.now,
              }),
            )
          } catch (cause) {
            return failure(cause)
          }
        },
        timedOut,
      )
    },
  }
}
