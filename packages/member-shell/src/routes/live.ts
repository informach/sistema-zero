import 'server-only'
import { LiveRecordingConsentDecisionSchema } from '@sistemazero/core/live'
import { StudioLiveRuntimeRequestSchema } from '@sistemazero/core/studio/runtime-authorization'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation, isSupportSession } from '../lib/act'
import { type LiveRouteScope, liveUpstreamPath } from '../lib/live-route-policy'
import {
  documentMatchesParentSession,
  type ParentSession,
  parentSessionOf,
} from '../lib/parent-session'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { r2PresignGetPrivate } from '../server/r2'
import type { SessionModule } from '../server/session'
import { createLiveProRuntimeBuild } from './live-pro-runtime'

const error = (status: number, code: string, message: string) =>
  NextResponse.json(
    { error: { code, message } },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  )

const recordingAssetSchema = z.strictObject({
  storageKey: z.string().min(1).max(2048),
  actorSessionId: z.uuid(),
  occurrenceId: z.uuid(),
  expiresAt: z.iso.datetime(),
  retentionExpiresAt: z.iso.datetime(),
  admissionUntil: z.iso.datetime(),
  admissionCheckedAt: z.iso.datetime(),
  version: z.number().int().positive(),
})

/** Shared by Kids and Admin. Authorization remains authoritative in Members on every call. */
export function createLiveRouteHandler(deps: {
  scope: LiveRouteScope
  gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse>
  /** `support`: any support/impersonation session (`act`), read-only or not. */
  session: () => Promise<{
    readonly: boolean
    support?: boolean
    parent?: ParentSession | null
    sessionExpiresAt?: string
    actorSessionId?: string
  } | null>
  signAsset?: typeof r2PresignGetPrivate
}) {
  return async (request: Request, context: { params: Promise<{ path: string[] }> }) => {
    const startedAt = Date.now(),
      startedMonotonic = performance.now()
    const path = liveUpstreamPath(deps.scope, request.method, (await context.params).path)
    if (!path) return error(404, 'NOT_FOUND', 'Este caminho não existe.')
    const user = await deps.session()
    if (!user) return error(401, 'UNAUTHORIZED', 'Entre novamente para continuar.')
    const jwtExpiresAt =
      user.sessionExpiresAt === undefined
        ? Number.POSITIVE_INFINITY
        : Date.parse(user.sessionExpiresAt)
    const actorSessionId = user.actorSessionId
    if (request.method !== 'GET' && user.support)
      return error(403, 'SUPPORT_SESSION', 'A sessão de suporte não pode agir na oficina ao vivo.')
    if (request.method !== 'GET' && user.readonly)
      return error(403, 'IMPERSONATION_READONLY', 'A sessão de suporte é somente leitura.')
    if (path.endsWith('/recording-consent')) {
      if (!user.parent)
        return error(403, 'PARENT_SESSION_REQUIRED', 'Entre como responsável para decidir.')
      if (!documentMatchesParentSession(request, user.parent))
        return error(409, 'SESSION_CHANGED', 'A sessão mudou. Abra a página novamente.')
    }
    let body: unknown
    if (request.method !== 'GET') {
      if (
        path.endsWith('/runtime') &&
        (request.headers.get('content-encoding') ||
          !request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
      )
        return error(415, 'UNSUPPORTED_MEDIA_TYPE', 'Envie os dados do projeto em JSON.')
      // Read with a bound even for chunked requests; Content-Length is not trusted.
      const reader = request.body?.getReader()
      if (!reader) return error(400, 'INVALID_INPUT', 'Envie os dados da ação.')
      const chunks: Uint8Array[] = []
      let length = 0
      try {
        while (true) {
          const chunk = await reader.read()
          if (chunk.done) break
          length += chunk.value.byteLength
          const limit =
            /\/(?:commits|accept|return|templates|runtime)$/.test(path) ||
            /\/admin\/live\/programs(?:\/[\da-f-]+)?$/.test(path)
              ? 2_000_000
              : 256_000
          if (length > limit) {
            await reader.cancel()
            return error(413, 'BODY_TOO_LARGE', 'Os dados ultrapassam o tamanho permitido.')
          }
          chunks.push(chunk.value)
        }
        const bytes = new Uint8Array(length)
        let offset = 0
        for (const chunk of chunks) {
          bytes.set(chunk, offset)
          offset += chunk.byteLength
        }
        body = JSON.parse(new TextDecoder().decode(bytes))
      } catch {
        return error(400, 'INVALID_INPUT', 'Confira os dados enviados.')
      }
    }
    if (path.endsWith('/runtime')) {
      const parsed = StudioLiveRuntimeRequestSchema.safeParse(body)
      if (
        !parsed.success ||
        !path.endsWith(`/workspaces/${parsed.data.context.workspaceId}/runtime`)
      )
        return error(400, 'INVALID_INPUT', 'Confira o contexto de execução do projeto.')
      body = parsed.data
    }
    if (path.endsWith('/recording-consent')) {
      const parsed = LiveRecordingConsentDecisionSchema.safeParse(body)
      if (!parsed.success)
        return error(400, 'INVALID_INPUT', 'Leia a finalidade e o prazo antes de decidir.')
      body = parsed.data
    }
    const url = new URL(request.url)
    const deviceId = url.searchParams.get('deviceId')
    const version = url.searchParams.get('version')
    const revision = url.searchParams.get('revision')
    const planRevision = url.searchParams.get('planRevision')
    const sessionId = url.searchParams.get('sessionId')
    const occurrenceId = url.searchParams.get('occurrenceId')
    // O projeto ao vivo do BLOCO Estúdio (`workspaces?sessionId=&blockId=`; a professora acompanha
    // uma criança com `learnerId`).
    const blockId = url.searchParams.get('blockId')
    const learnerId = url.searchParams.get('learnerId')
    const cursor = url.searchParams.get('cursor'),
      limit = url.searchParams.get('limit')
    if (
      path.endsWith('/recording') &&
      ((occurrenceId !== null && !z.uuid().safeParse(occurrenceId).success) ||
        (version !== null && !/^[1-9]\d{0,8}$/.test(version)))
    )
      return error(400, 'INVALID_INPUT', 'Confira a versão e o encontro da gravação.')
    const query = {
      ...(cursor && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(cursor) ? { cursor } : {}),
      ...(limit && /^(?:[1-9]|[1-4][0-9]|50)$/.test(limit) ? { limit } : {}),
      ...(sessionId && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(sessionId)
        ? { sessionId }
        : {}),
      ...(deviceId ? { deviceId } : {}),
      ...(version && /^\d{1,9}$/.test(version) ? { version } : {}),
      ...(revision && /^\d{1,9}$/.test(revision) ? { revision } : {}),
      ...(planRevision && /^[a-f0-9]{64}$/.test(planRevision) ? { planRevision } : {}),
      ...(occurrenceId && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(occurrenceId)
        ? { occurrenceId }
        : {}),
      ...(blockId && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(blockId)
        ? { blockId }
        : {}),
      ...(learnerId && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(learnerId)
        ? { learnerId }
        : {}),
    }
    try {
      const response = await deps.gatewayFetch(path, {
        method: request.method as CallOpts['method'],
        body,
        query,
      })
      if (response.status === 200 && path.endsWith('/recording')) {
        const decoded = recordingAssetSchema.safeParse(response.body)
        if (!decoded.success)
          return error(503, 'LIVE_UNAVAILABLE', 'O prazo da gravação não pôde ser conferido.')
        const asset = decoded.data
        const key = asset.storageKey.replace(/^r2priv:/, '')
        if (
          !z.uuid().safeParse(actorSessionId).success ||
          asset.actorSessionId !== actorSessionId ||
          (occurrenceId !== null &&
            asset.occurrenceId.toLowerCase() !== occurrenceId.toLowerCase()) ||
          (version !== null && String(asset.version) !== version) ||
          !key.startsWith(`live/recordings/${asset.occurrenceId}/`) ||
          key.includes('\\') ||
          key.split('/').some((part) => part === '..' || part === '.' || !part)
        )
          return error(503, 'LIVE_UNAVAILABLE', 'O contexto da gravação não pôde ser conferido.')
        const deadline = Math.min(Date.parse(asset.expiresAt), Date.parse(asset.retentionExpiresAt))
        const admissionUntil = Math.min(
          startedAt + 2000,
          Date.parse(asset.admissionUntil),
          jwtExpiresAt,
        )
        // Auth's lease duration is anchored before this RPC, even if its civil clock is ahead.
        const sourceDuration =
          Date.parse(asset.admissionUntil) - Date.parse(asset.admissionCheckedAt)
        const admissionDuration = Math.min(2000, sourceDuration, jwtExpiresAt - startedAt)
        const signedAt = Date.now()
        const signingDate = new Date(Math.floor(signedAt / 1000) * 1000)
        const ttl = Math.min(300, Math.floor((deadline - signingDate.getTime()) / 1000))
        const signedExpiry = signingDate.getTime() + ttl * 1000
        let closed = false,
          last = startedAt,
          lastMonotonic = startedMonotonic
        const failure = () => {
          const now = Date.now(),
            monotonic = performance.now(),
            elapsed = monotonic - startedMonotonic
          if (request.signal.aborted) {
            closed = true
            return error(499, 'REQUEST_ABORTED', 'A consulta foi cancelada.')
          }
          if (
            closed ||
            !Number.isFinite(startedAt) ||
            !Number.isFinite(now) ||
            !Number.isFinite(elapsed) ||
            !Number.isFinite(admissionUntil) ||
            !Number.isFinite(sourceDuration) ||
            sourceDuration <= 0 ||
            sourceDuration > 2000 ||
            now < last ||
            monotonic < lastMonotonic ||
            elapsed < 0 ||
            signedAt < startedAt ||
            now < signedAt ||
            now >= admissionUntil ||
            elapsed >= admissionUntil - startedAt ||
            elapsed >= admissionDuration
          ) {
            closed = true
            return error(
              503,
              'LIVE_UNAVAILABLE',
              'A autorização da gravação expirou. Consulte novamente.',
            )
          }
          last = now
          lastMonotonic = monotonic
          if (ttl <= 0 || now >= signedExpiry || elapsed >= signedExpiry - startedAt) {
            closed = true
            return error(403, 'LIVE_ACCESS_EXPIRED', 'O prazo desta gravação terminou.')
          }
          return null
        }
        const before = failure()
        if (before) return before
        const url = await (deps.signAsset ?? r2PresignGetPrivate)(key, {
          expiresInSeconds: ttl,
          signingDate,
          responseContentDisposition: 'inline',
          responseCacheControl: 'private, no-store',
        })
        const after = failure()
        if (after) return after
        const result = NextResponse.json(
          { url, expiresAt: new Date(signedExpiry).toISOString(), version: asset.version },
          {
            headers: { 'Cache-Control': 'private, no-store' },
          },
        )
        return failure() ?? result
      }
      if (response.status === 200 && /\/materials\/[\da-f-]+\/download$/.test(path)) {
        const asset = response.body as {
          storageKey: string
          expiresAt: string
          fileName?: string
          version?: number
        }
        const ttl = Math.min(300, Math.floor((Date.parse(asset.expiresAt) - Date.now()) / 1000))
        if (!Number.isFinite(ttl) || ttl <= 0 || !asset.storageKey)
          return error(403, 'LIVE_ACCESS_EXPIRED', 'O prazo deste encontro terminou.')
        const fileName =
          asset.fileName?.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'material'
        const url = await (deps.signAsset ?? r2PresignGetPrivate)(
          asset.storageKey.replace(/^r2priv:/, ''),
          {
            expiresInSeconds: ttl,
            responseContentDisposition: asset.fileName
              ? `attachment; filename="${fileName}"`
              : 'inline',
          },
        )
        if (asset.fileName)
          return new NextResponse(null, {
            status: 302,
            headers: {
              Location: url,
              'Cache-Control': 'private, no-store',
              'Referrer-Policy': 'no-referrer',
            },
          })
        return NextResponse.json(
          {
            url,
            expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
            version: asset.version,
          },
          { headers: { 'Cache-Control': 'private, no-store' } },
        )
      }
      if (response.status === 204)
        return new NextResponse(null, {
          status: 204,
          headers: { 'Cache-Control': 'private, no-store' },
        })
      if (response.status >= 500)
        return error(
          response.status,
          'LIVE_UNAVAILABLE',
          'A oficina não respondeu agora. Tente novamente.',
        )
      return NextResponse.json(response.body, {
        status: response.status,
        headers: { 'Cache-Control': 'private, no-store' },
      })
    } catch {
      return error(503, 'LIVE_UNAVAILABLE', 'A conexão com a oficina caiu. Tente novamente.')
    }
  }
}

export function createLiveRoutes({
  gateway,
  session,
}: {
  gateway: GatewayModule
  session: SessionModule
}) {
  const resolveSession = async () => {
    const user = await session.getSession()
    return user
      ? {
          readonly: isReadonlyImpersonation(user),
          support: isSupportSession(user),
          parent: parentSessionOf(user),
          sessionExpiresAt: user.sessionExpiresAt,
          actorSessionId: user.kids?.sessionId ?? user.regularSessionId,
        }
      : null
  }
  return {
    liveProBuild: createLiveProRuntimeBuild({
      gatewayFetch: gateway.gatewayFetch,
      session: resolveSession,
    }),
    live: createLiveRouteHandler({
      scope: 'learner',
      gatewayFetch: gateway.gatewayFetch,
      session: resolveSession,
    }),
    parentLive: createLiveRouteHandler({
      scope: 'parent',
      gatewayFetch: gateway.gatewayFetch,
      session: resolveSession,
    }),
    // Oficinas da escola E-9: a sala da educadora no app Escola (conduzir e ajudar no projeto).
    schoolLive: createLiveRouteHandler({
      scope: 'school',
      gatewayFetch: gateway.gatewayFetch,
      session: resolveSession,
    }),
  }
}
