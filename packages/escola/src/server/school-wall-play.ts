import 'server-only'
import {
  parseSchoolWallReviewItem,
  SCHOOL_WALL_STAFF_TEXTS,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import {
  readSchoolWallProject,
  SchoolWallFileInvalidError,
  SchoolWallProjectUnsupportedError,
  type SchoolWallStorage,
} from '@sistemazero/member-shell/server/school-wall-files'
import {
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

/**
 * C4 (Sistema Zero Escola, S03): "Jogar" no mural da turma (P2). O serviço das escolas confere quem
 * alcança o envio e devolve a versão do envio (a revisão e a impressão) com o que o Members leu da
 * fonte. O BFF lê os bytes no servidor, deriva os endereços e confere a impressão contra a do envio
 * que a pessoa vai aprovar: nenhum endereço assinado vai ao navegador, e o jogo que mudou não abre.
 */
export function createWallPlay(deps: {
  storage: SchoolWallStorage
  read?: typeof readSchoolWallProject
}) {
  const read = deps.read ?? readSchoolWallProject
  return async function play(request: Request, rawId: string): Promise<Response> {
    if (!isUuid(rawId)) return errorResponse('NOT_FOUND', 'Página não encontrada.', 404)
    const postId = rawId.toLowerCase()
    const caller = await escolaCaller(EQUIPE)
    if (caller instanceof Response) return caller
    const result = await gatewayCall<{ post?: unknown; download?: unknown }>(
      schoolPath(caller, `/wall/posts/${postId}/play`),
      { method: 'POST', body: {}, timeoutMs: 20_000 },
    )
    if (result.status !== 200) {
      // A recusa do serviço volta com o código e a frase dele (já escrita para a equipe).
      const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
      const code =
        typeof error?.code === 'string' && ERROR_CODE.test(error.code) ? error.code : null
      const message = typeof error?.message === 'string' ? error.message.slice(0, 300) : ''
      if (result.status < 400 || result.status > 599 || !code)
        return errorResponse('UPSTREAM_ERROR', SCHOOL_WALL_STAFF_TEXTS.playUnavailable, 502)
      return errorResponse(code, message || SCHOOL_WALL_STAFF_TEXTS.playUnavailable, result.status)
    }
    const post = parseSchoolWallReviewItem(result.body?.post)
    if (!post || post.id !== postId)
      return errorResponse('UPSTREAM_ERROR', SCHOOL_WALL_STAFF_TEXTS.playUnavailable, 502)
    try {
      const game = await read({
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
      return jsonResponse({ post, project: game.project })
    } catch (cause) {
      if (cause instanceof SchoolWallProjectUnsupportedError)
        return errorResponse(cause.code, cause.message, 409)
      if (cause instanceof SchoolWallFileInvalidError)
        return errorResponse(cause.code, cause.message, 409)
      return errorResponse(
        'SCHOOL_WALL_FILE_UNAVAILABLE',
        SCHOOL_WALL_STAFF_TEXTS.playUnavailable,
        503,
      )
    }
  }
}
