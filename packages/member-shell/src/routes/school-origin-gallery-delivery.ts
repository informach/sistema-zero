import 'server-only'
import { awaitWithSignal } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { readLearningDeliveryRequest } from '../server/learning-delivery-session'
import { createSchoolGalleryDelivery } from '../server/school-gallery-delivery'
import type { SessionModule } from '../server/session'

const NO_STORE = { 'cache-control': 'private, no-store' }
/** Em casa, só a fonte do perfil negada no Auth passa com o código; outro 401/403 vira 502. */
const HOME_403: ReadonlySet<string> = new Set(['ACCESS_DENIED'])
type Ctx = { params: Promise<{ lessonId: string; blockId: string }> }

function error(status: number, code: string, message?: string) {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}) } },
    { status, headers: NO_STORE },
  )
}

/**
 * D3 (Sistema Zero Escola): o BFF da galeria da aula EM CASA do perfil que a família assumiu da
 * escola (`/api/aulas/:lessonId/entregas/galeria/:blockId` no Kids). A criança escolhe entre os
 * trabalhos desta aula (os rascunhos canônicos do C3b, os mesmos do tablet), nunca as criações
 * livres. O mesmo protocolo da galeria do tablet sobre o transporte privado de casa
 * (`/members/internal/school-origin/lesson-deliveries/gallery/...`): o Members autoriza sem gravar,
 * confere cada escolha, lê o objeto canônico confirmado, confere a admissão que já existe e reserva
 * a cópia; o BFF confere o plano contra o perfil (com a conta criadora nula), copia, confere os
 * bytes de cada cópia e confirma com o que conferiu.
 *
 * - Só a sessão do perfil do Kids (nunca o responsável, o suporte ou o crachá), com a prova da
 *   página (`x-sz-session` igual à sessão do perfil) e o perfil da aba (`x-sz-viewer`).
 * - A sessão que falha ao ser lida vira 503 `SESSION_UNAVAILABLE` em JSON, sem cache.
 * - O player só chama esta rota quando a leitura da aula diz `lessonDraftSource: 'canonical'` sem
 *   `creationSource` (galeria da aula em casa, 09/12/2026: com a fonte em `canonical` o player usa a
 *   galeria de sempre; a rota segue aceitando, em qualquer modo); o perfil criado pela família segue
 *   na galeria de sempre.
 */
export function createSchoolOriginGalleryDeliveryRoutes(deps: {
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
  refresh: Pick<GatewayModule, 'refreshSession'>
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  delivery?: Pick<ReturnType<typeof createSchoolGalleryDelivery>, 'deliverAs'>
}) {
  const delivery = deps.delivery ?? createSchoolGalleryDelivery({ gateway: deps.gateway })
  return {
    schoolOriginGalleryDelivery: {
      POST: async (req: Request, ctx: Ctx) => {
        const raw = await ctx.params
        const lessonId = z.uuid().safeParse(raw.lessonId),
          blockId = z.uuid().safeParse(raw.blockId)
        if (!lessonId.success || !blockId.success) return error(400, 'VALIDATION_ERROR')
        let current: Awaited<ReturnType<typeof readLearningDeliveryRequest>>
        try {
          current = await awaitWithSignal(
            () => readLearningDeliveryRequest(deps.session, deps.refresh, req, 'learner_profile'),
            req.signal,
          )
        } catch {
          if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
          return error(503, 'SESSION_UNAVAILABLE')
        }
        if (current.state === 'denied') return error(current.status, current.code, current.message)
        const actor = current.actor
        if (actor.kind !== 'learner_profile') return error(403, 'KIDS_PROFILE_SESSION_REQUIRED')
        if (req.headers.get('x-sz-session') !== actor.actor.sessionId)
          return error(409, 'SESSION_CHANGED')
        if (req.headers.get('x-sz-viewer') !== actor.actor.profileId)
          return error(409, 'VIEWER_CHANGED', 'O perfil mudou. Abra esta página de novo.')
        const lesson = lessonId.data.toLowerCase(),
          block = blockId.data.toLowerCase()
        return delivery.deliverAs(
          req,
          {
            actor,
            profileId: actor.actor.profileId,
            path: `/members/internal/school-origin/lesson-deliveries/gallery/${lesson}/${block}`,
            allowed403: HOME_403,
            schoolOrigin: true,
          },
          block,
        )
      },
    },
  }
}
