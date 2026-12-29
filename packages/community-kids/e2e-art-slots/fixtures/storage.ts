import { mock } from 'bun:test'
import { gunzipSync } from 'node:zlib'
import type { SessionUser } from '../../../member-shell/src/lib/types'
import type { CallOpts, GatewayModule } from '../../../member-shell/src/server/gateway'
import type { SessionModule } from '../../../member-shell/src/server/session'
import { PintaLessonSourceService } from '../../../members/src/application/learning/pinta-lesson-source.service'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../../../member-shell/src/server/clients')
const { createCreationsRoutes } = await import('../../../member-shell/src/routes/creations')
const { createCurrentOwnedLessonAccess } = await import(
  '../../../member-shell/src/routes/current-owned-lesson-creations'
)
const { createPintaLessonDraftCommit } = await import(
  '../../../member-shell/src/routes/pinta-lesson-draft'
)
const { createPintaLessonDeliveryRoutes } = await import(
  '../../../member-shell/src/routes/pinta-lesson-delivery'
)
const { createPintaLessonReadRoutes, createPintaLessonModelReadRoute } = await import(
  '../../../member-shell/src/routes/pinta-lesson-read'
)

type App = { handle(request: Request): Promise<Response> }
/** Replace only authenticated identity and object storage; production BFFs and Members run. */
export function createArtSlotsStorage(
  userId: string,
  token: string,
  modelBytes: (key: string) => Uint8Array | undefined,
) {
  const files = new Map<string, Uint8Array>()
  const identity = Object.freeze({
    accountId: userId,
    sessionId: '7c1b8f0e-5d2a-4e63-9b7a-2f4d6c8e0a13',
    sessionExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  })
  const puts = new Map<string, number>()
  const objects = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const key = new URL(request.url).pathname.slice(1)
      const bytes = files.get(key) ?? modelBytes(key)
      return bytes
        ? new Response(Uint8Array.from(bytes), { headers: { 'content-type': 'application/gzip' } })
        : new Response(null, { status: 404 })
    },
  })
  const source = new PintaLessonSourceService({
    storageBaseURL: objects.url.href,
    allowLoopbackHttp: true,
  })
  const sign = async (key: string) => 'https://art-slots-storage.test/fixture-storage/' + key
  return {
    source,
    identity,
    connect(app: App) {
      const forward = async (path: string, opts: CallOpts = {}, consumer?: string) => {
        const url = new URL(path, 'http://localhost')
        for (const [key, value] of Object.entries(opts.query ?? {}))
          if (value != null) url.searchParams.set(key, String(value))
        const response = await app.handle(
          new Request(url, {
            method: opts.method ?? 'GET',
            signal: opts.signal,
            // Como a borda: a chamada de serviço (HMAC) chega sem identidade de usuário; o ator vai
            // no corpo e o members recusa `x-auth-*` nessas rotas.
            headers: {
              'x-internal-token': token,
              'content-type': 'application/json',
              ...(consumer ? { 'x-consumer-id': consumer } : { 'x-auth-user-id': userId }),
            },
            ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
          }),
        )
        return { status: response.status, body: await response.json() }
      }
      const gateway = {
        gatewayFetch: forward,
        gatewayFetchHmac: (path: string, opts: CallOpts) => forward(path, opts, 'member-shell'),
        // A sessão abaixo nunca expira durante o ensaio; se o envio pedir renovação, é defeito.
        refreshSession: async () => ({ state: 'unavailable' }),
      } as unknown as GatewayModule
      // Os envios da aula exigem o portador verificado (SID regular e validade), como o BFF real.
      const session = {
        audience: 'adult',
        getSession: async () =>
          ({
            id: userId,
            email: '',
            firstName: 'Aluno',
            lastName: '',
            role: 'customer',
            status: 'active',
            regularSessionId: identity.sessionId,
            sessionExpiresAt: identity.sessionExpiresAt,
          }) as SessionUser,
      } as SessionModule
      const members = createMembersClient(gateway, { audience: 'adult' })
      const currentOwnedLesson = createCurrentOwnedLessonAccess({ session, gateway })
      const creations = createCreationsRoutes({
        session,
        members,
        currentOwnedLesson,
        defer: (work) => {
          void work()
        },
        pintaLessonDraftCommit: createPintaLessonDraftCommit({
          session,
          gateway,
          currentOwnedLesson,
          storage: {
            open: async (key) => {
              const bytes = files.get(key)
              return bytes
                ? {
                    contentType: 'application/gzip',
                    contentLength: bytes.length,
                    body: new ReadableStream<Uint8Array>({
                      start(controller) {
                        controller.enqueue(Uint8Array.from(bytes))
                        controller.close()
                      },
                    }),
                  }
                : null
            },
            create: async (input) => {
              if (files.has(input.key)) return false
              files.set(input.key, Uint8Array.from(Buffer.from(input.body)))
              return true
            },
          },
        }),
        storage: {
          readJson: async (key) => {
            const bytes = files.get(key)
            if (!bytes) throw Error('Missing creation')
            return JSON.parse(gunzipSync(bytes).toString('utf8'))
          },
          presignPut: async (input) => {
            puts.set(input.key, input.contentLength)
            return sign(input.key)
          },
          presignGet: sign,
          deleteObject: async (key) => {
            files.delete(key)
          },
          headObject: async (key) => files.has(key),
        },
      })
      const reads = createPintaLessonReadRoutes(session, members, sign)
      const model = createPintaLessonModelReadRoute(session, members, sign)
      const delivery = createPintaLessonDeliveryRoutes(session, gateway, {
        copy: async (from, to) => {
          const bytes = files.get(from)
          if (!bytes) throw Error('Missing delivery source')
          files.set(to, Uint8Array.from(bytes))
        },
        sign: async (key) => new URL(key, objects.url).href,
      })
      return async (request: Request): Promise<Response | null> => {
        const path = new URL(request.url).pathname
        if (path.startsWith('/fixture-storage/')) {
          const key = path.slice('/fixture-storage/'.length)
          if (request.method === 'PUT') {
            const bytes = new Uint8Array(await request.arrayBuffer())
            if (puts.get(key) !== bytes.length) return new Response(null, { status: 403 })
            files.set(key, bytes)
            return new Response(null, { status: 200 })
          }
          const bytes = files.get(key) ?? modelBytes(key)
          return bytes
            ? new Response(Uint8Array.from(bytes), {
                headers: { 'content-type': 'application/gzip' },
              })
            : new Response(null, { status: 404 })
        }
        const block =
          /^\/api\/members\/lessons\/([^/]+)\/blocks\/([^/]+)\/(pinta-document-delivery|pinta-submission|pinta-carryover|pinta-model|art-slots)$/.exec(
            path,
          )
        if (block) {
          const context = { params: Promise.resolve({ lessonId: block[1]!, blockId: block[2]! }) }
          if (block[3] === 'pinta-model') return model.GET(request, context)
          if (block[3] === 'pinta-document-delivery') return delivery.POST(request, context)
          return (
            block[3] === 'pinta-submission'
              ? reads.own
              : block[3] === 'pinta-carryover'
                ? reads.chain
                : reads.art
          ).GET(request, context)
        }
        const creation =
          /^\/api\/creations\/(lesson-pinta|lesson-studio|lesson-molda)\/([^/]+)\/(upload|commit|download)$/.exec(
            path,
          )
        if (!creation) return null
        const context = { params: Promise.resolve({ tool: creation[1]!, itemId: creation[2]! }) }
        return creation[3] === 'upload'
          ? creations.creationsUploadUrl.POST(request, context)
          : creation[3] === 'commit'
            ? creations.creationsCommit.POST(request, context)
            : creations.creationsDownloadUrl.GET(request, context)
      }
    },
  }
}
