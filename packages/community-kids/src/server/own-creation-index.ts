import type { CallOpts } from '@sistemazero/member-shell/server/gateway'
import { retryCreationList } from '@/lib/retry-creation-list'
import 'server-only'
import { learningDeliveryActor } from '@sistemazero/member-shell/lib/learning-delivery-actor'
import { createPintaCausalRoutes } from '@sistemazero/member-shell/routes/pinta-causal'
import { createCanonicalPintaCausalDoor } from '@sistemazero/member-shell/server/canonical-pinta-causal-door'
import {
  createNativeFreeCreationsClient,
  NativeFreeClientError,
} from '@sistemazero/member-shell/server/native-free-creations-client'
import {
  r2CreateObjectUgc,
  r2GetObjectUgc,
  r2PresignGetUgc,
  r2PresignPutUgc,
} from '@sistemazero/member-shell/server/r2'
import { cache } from 'react'
import type { RotaDoIndice } from '@/lib/ferramentas-do-criar'
import {
  causalIndexCursor,
  limitWithHidden,
  ownCreationIndex,
  withoutHiddenCreations,
} from '@/lib/own-creation-index'
import { hiddenCreationIds } from './hidden-creations'
import { getSession } from './session'
import { shell } from './shell-context'

/**
 * O índice das criações da conta, sem o que a criança tirou da galeria. Início, Criar, acervo e
 * Mural leem por aqui; a galeria de cada ferramenta lê as marcas por conta própria.
 */
export const listOwnCreationIndex = cache(
  async (tool: RotaDoIndice, limit: number, cursor?: string) => {
    const hidden = await hiddenCreationIds(tool)
    return withoutHiddenCreations(
      await readOwnCreationIndex(tool, limitWithHidden(limit, hidden), cursor),
      hidden,
    )
  },
)

const readOwnCreationIndex = cache(async (tool: RotaDoIndice, limit: number, cursor?: string) => {
  const read = () => readIndexPage(tool, limit, cursor)
  return cursor === undefined ? retryCreationList(read) : read()
})

async function readIndexPage(tool: RotaDoIndice, limit: number, cursor?: string) {
  const causalCursor = tool === 'pinta' ? causalIndexCursor(cursor) : null
  const legacy = await shell.gateway.gatewayFetchReadonly(`/members/creations/${tool}`, {
    timeoutMs: 1500,
    query: { limit, ...(cursor && !causalCursor ? { cursor } : {}) },
  })
  const session = await getSession()
  if (!session) return { status: 401, body: null }
  const native = async () => {
    try {
      const response = await createNativeFreeCreationsClient(shell.gateway, session).list({
        tool,
        catalogAudience: 'kids',
        limit,
        ...(cursor && !causalCursor ? { cursor } : {}),
      })
      return { status: 200, body: response.value }
    } catch (error) {
      if (!(error instanceof NativeFreeClientError)) throw error
      return {
        status: error.status,
        body: {
          error: { code: error.code },
          details: {
            reason: error.details?.reason,
            creationSource: error.details?.creationSource,
          },
        },
      }
    }
  }
  return ownCreationIndex(async () => legacy, native, {
    pinta: tool === 'pinta',
    hadCursor: cursor !== undefined,
    cursor: causalCursor,
    causal: async (selected, from) => {
      const actor = learningDeliveryActor(session)
      if (!actor) return { status: 403, body: null }
      const signal = AbortSignal.timeout(1500)
      const gateway = {
        gatewayFetchHmac: <T = unknown>(path: string, options?: CallOpts) =>
          shell.gateway.gatewayFetchHmac<T>(path, {
            ...options,
            timeoutMs: 1500,
            signal,
          }),
        // SSR nunca renova cookies; uma sessão vencida pede recuperação na página.
        refreshSession: async () => ({ state: 'unavailable' as const }),
      }
      const storage = {
        open: r2GetObjectUgc,
        create: r2CreateObjectUgc,
        presignPut: r2PresignPutUgc,
        presignGet: r2PresignGetUgc,
      }
      const routes = createPintaCausalRoutes({
        gateway,
        session: shell.session,
        ...(selected === 'canonical'
          ? {
              door: createCanonicalPintaCausalDoor({
                gateway,
                refresh: gateway,
                session: shell.session,
                storage,
              }),
            }
          : {}),
      })
      const query = new URLSearchParams(from ?? {})
      const response = await routes.pintaCausalGallery.GET(
        new Request(`https://kids.internal/acervo?${query}`, {
          signal,
          headers: {
            'x-sz-viewer': session.id,
            'x-sz-session':
              actor.kind === 'learner_profile' ? actor.actor.sessionId : actor.sessionId,
          },
        }),
      )
      return { status: response.status, body: await response.json() }
    },
  })
}
