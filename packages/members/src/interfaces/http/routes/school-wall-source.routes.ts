import { Elysia, t } from 'elysia'
import type {
  SchoolWallRuntimeService,
  SchoolWallRuntimeViewerKind,
} from '../../../application/school-access/school-wall-runtime.service'
import type { SchoolWallSourceService } from '../../../application/school-access/school-wall-source.service'
import { assertInternalCaller } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_WALL_SOURCE_UNAVAILABLE',
    message: 'A fonte do mural da escola não está disponível.',
  },
}
const FORBIDDEN_CONSUMER = { error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' } }
const PERSON_HEADERS = {
  error: { code: 'FORBIDDEN', message: 'Use a consulta interna do serviço.' },
}

// Todo campo do fio PRECISA estar declarado (o Elysia apaga o que não está); a forma de cada um é
// conferida pelo serviço (zod).
const SourcesBody = t.Object({ items: t.Optional(t.Unknown()) })
const DownloadBody = t.Object({
  profileId: t.Optional(t.Unknown()),
  lessonId: t.Optional(t.Unknown()),
  blockId: t.Optional(t.Unknown()),
  revision: t.Optional(t.Unknown()),
  contentFingerprint: t.Optional(t.Unknown()),
})
const RuntimeBody = t.Object({
  viewer: t.Optional(t.Unknown()),
  source: t.Optional(t.Unknown()),
  request: t.Optional(t.Unknown()),
})

export interface SchoolWallSourceRoutesDeps {
  /** Token interno do gateway (defesa em profundidade). Vazio → a rota recusa. */
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: SchoolWallSourceService
  /** D2: o ambiente Python do jogo do mural (só o BFF, consumidor `member-shell`). Sem ele, 424. */
  runtime?: SchoolWallRuntimeService
}

/**
 * C4 (Sistema Zero Escola, S03): a fonte do jogo do mural da escola, só para o consumidor
 * `institutions` (o `x-consumer-id` que a borda re-injeta depois do HMAC) com o token interno; senão
 * 403. Nenhum cabeçalho de pessoa (`x-auth-*`, `authorization`) é aceito. `private, no-store`.
 *
 * - `POST /members/internal/school-wall/sources` `{items: [{profileId, lessonId, blockId}]}`.
 * - `POST /members/internal/school-wall/download` `{profileId, lessonId, blockId, revision,
 *   contentFingerprint}`: o que o BFF precisa para derivar os endereços (409 se o jogo mudou).
 * - D2: `POST /members/internal/school-wall/runtime/{student,staff}` `{viewer, source, request}`: o
 *   ambiente Python do jogo, só para o consumidor `member-shell` (o BFF do tablet e o do Escola, que
 *   acabaram de confirmar o envio no serviço das escolas e conferiram os bytes). 409 se o jogo mudou.
 *   Revisão do D2: uma rota por quem joga (o crachá e a equipe), porque a borda limita cada uma pelo
 *   campo de quem joga; o corpo de outro tipo é 400.
 */
export function schoolWallSourceRoutes(deps: SchoolWallSourceRoutesDeps) {
  const refusal = (
    headers: Record<string, string | undefined>,
    consumer: 'institutions' | 'member-shell' = 'institutions',
  ) => {
    if (!deps.internalToken || headers['x-consumer-id'] !== consumer) return FORBIDDEN_CONSUMER
    if (
      headers.authorization !== undefined ||
      Object.keys(headers).some((name) => name.toLowerCase().startsWith('x-auth-'))
    )
      return PERSON_HEADERS
    return null
  }
  return new Elysia({ prefix: '/members/internal/school-wall' })
    .onTransform(({ headers, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/sources',
      async ({ headers, body, set }) => {
        const refused = refusal(headers)
        if (refused) {
          set.status = 403
          return refused
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.sources(body)
      },
      { body: SourcesBody },
    )
    .post(
      '/download',
      async ({ headers, body, set }) => {
        const refused = refusal(headers)
        if (refused) {
          set.status = 403
          return refused
        }
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.download(body)
      },
      { body: DownloadBody },
    )
    .post(
      '/runtime/student',
      async ({ headers, body, set }) => {
        const answer = await runtime('school_student', headers, body)
        set.status = answer.status
        return answer.body
      },
      { body: RuntimeBody },
    )
    .post(
      '/runtime/staff',
      async ({ headers, body, set }) => {
        const answer = await runtime('school_staff', headers, body)
        set.status = answer.status
        return answer.body
      },
      { body: RuntimeBody },
    )

  async function runtime(
    kind: SchoolWallRuntimeViewerKind,
    headers: Record<string, string | undefined>,
    body: unknown,
  ): Promise<{ status: number; body: unknown }> {
    const refused = refusal(headers, 'member-shell')
    if (refused) return { status: 403, body: refused }
    if (!deps.runtime) return { status: 424, body: UNAVAILABLE }
    return { status: 200, body: await deps.runtime.execute(body, kind) }
  }
}
