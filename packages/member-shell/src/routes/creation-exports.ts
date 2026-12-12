import { ExportacaoPedidoSchema, ExportacaoSchema } from '@sistemazero/core/creations/exportacoes'
import {
  awaitWithSignal,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { readLearningDeliveryRequest } from '../server/learning-delivery-session'
import type { SessionModule } from '../server/session'

const headers = { 'Cache-Control': 'private, no-store' }
const erro = (code: string, message: string, status: number) =>
  NextResponse.json({ error: { code, message } }, { status, headers })

/**
 * A imagem que a criança baixou do Pinta (o selo "Imagem" do Meu acervo do Construtor, proposta
 * visual de 11/12/2026), no BFF: o navegador manda a ferramenta, o id do desenho e o formato; a conta
 * guarda o formato e a data (nunca o arquivo). Best-effort do lado do Pinta: a resposta não muda o
 * download.
 */
export function createCreationExportsRoutes(deps: {
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
  gateway: {
    gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse>
    refreshSession: GatewayModule['refreshSession']
  }
}) {
  return {
    POST: async (req: Request) => {
      let current: Awaited<ReturnType<typeof readLearningDeliveryRequest>>
      try {
        current = await awaitWithSignal(
          () => readLearningDeliveryRequest(deps.session, deps.gateway, req, 'learner_profile'),
          req.signal,
        )
      } catch {
        return req.signal.aborted
          ? erro('REQUEST_CANCELLED', 'Pedido cancelado.', 499)
          : erro('SESSION_UNAVAILABLE', 'Não foi possível conferir sua sessão agora.', 503)
      }
      if (current.state === 'denied') return erro(current.code, current.message, current.status)
      if (current.actor.kind !== 'learner_profile' || current.user.kids?.kind !== 'student')
        return erro('FORBIDDEN', 'Só o perfil da criança guarda as imagens que baixou.', 403)
      if (req.headers.get('x-sz-session') !== current.actor.actor.sessionId)
        return erro('SESSION_CHANGED', 'A sessão mudou. Reabra esta página.', 409)
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(req, 1024, req.signal)
      } catch (cause) {
        if (req.signal.aborted) return erro('REQUEST_CANCELLED', 'Pedido cancelado.', 499)
        return cause instanceof RequestBodyTooLargeError
          ? erro('PAYLOAD_TOO_LARGE', 'O pedido passou do limite.', 413)
          : erro('VALIDATION_ERROR', 'O pedido está incompleto.', 400)
      }
      const pedido = ExportacaoPedidoSchema.safeParse(body)
      if (!pedido.success) return erro('VALIDATION_ERROR', 'O pedido está incompleto.', 400)
      let result: GatewayResponse
      try {
        result = await deps.gateway.gatewayFetch('/members/creation-exports', {
          method: 'POST',
          body: pedido.data,
          signal: req.signal,
        })
      } catch {
        return req.signal.aborted
          ? erro('REQUEST_CANCELLED', 'Pedido cancelado.', 499)
          : erro('UPSTREAM_ERROR', 'Não deu para guardar agora.', 502)
      }
      if (req.signal.aborted) return erro('REQUEST_CANCELLED', 'Pedido cancelado.', 499)
      if (result.status === 401) return erro('UNAUTHORIZED', 'Sessão expirada.', 401)
      if (result.status === 403)
        return erro('FORBIDDEN', 'Só o perfil da criança guarda as imagens que baixou.', 403)
      const guardada = ExportacaoSchema.safeParse(result.status === 200 ? result.body : null)
      if (
        !guardada.success ||
        guardada.data.itemId !== pedido.data.itemId ||
        guardada.data.formato !== pedido.data.formato ||
        guardada.data.ferramenta !== pedido.data.ferramenta ||
        Date.parse(guardada.data.exportadoEm) > Date.now()
      )
        return erro('UPSTREAM_ERROR', 'Não deu para guardar agora.', 502)
      return NextResponse.json(guardada.data, { headers })
    },
  }
}
