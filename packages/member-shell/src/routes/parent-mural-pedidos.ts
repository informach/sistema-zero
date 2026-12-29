import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  DecisaoPedidoMuralFeitaSchema,
  DecisaoPedidoMuralSchema,
  PedidosMuralDoResponsavelSchema,
} from '@sistemazero/core/mural/pedidos'
import { pilotoMural } from '@sistemazero/core/mural/triagem'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'
import { createParentReportRoute } from './parent-report-source'

type Gateway = (path: string, options: CallOpts) => Promise<GatewayResponse>
type DecisaoContext = { params: Promise<{ id: string; pedidoId: string }> }

const indisponivel = () =>
  error('PEDIDOS_MURAL_INDISPONIVEIS', 'Não conseguimos registrar a decisão agora.', 503)
const invalido = () => error('VALIDATION_ERROR', 'Revise a decisão antes de continuar.', 400)

/**
 * Os pedidos do Mural do Explorador no Família (11/12/2026): o responsável lê os que esperam, com a
 * capa e o nome, e aprova ou recusa. Mesma sessão e mesmo transporte dos outros dados do
 * acompanhamento; o Members confere `manage_consents` no Auth. Resposta de outro perfil ou fora do
 * contrato vira indisponível.
 *
 * Desde 16/12/2026 (Mesa da família, lote 3) o recado curto vale também no aprovar, e a lista pode
 * trazer `apelidoPublico` e o `projetoId` de cada pedido (opcionais, o contrato do core).
 */
export function createParentMuralPedidosRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: Gateway,
) {
  const lista = createParentReportRoute(
    session,
    (path, options) =>
      gateway(path, { ...options, headers: { ...options.headers, 'x-family-view-version': '2' } }),
    (params: { id: string }) => {
      const profile = IdentityUuidSchema.safeParse(params.id)
      if (!profile.success) return null
      return {
        path: `/members/parents/children/${profile.data}/mural-pedidos`,
        parse(body: unknown) {
          const parsed = PedidosMuralDoResponsavelSchema.safeParse(body)
          return parsed.success && parsed.data.profileId === profile.data ? parsed.data : null
        },
      }
    },
  )
  const decisao = {
    POST: async (request: Request, context: DecisaoContext) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      if (
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host:
            request.headers.get('x-forwarded-host') ??
            request.headers.get('host') ??
            new URL(request.url).host,
        })
      )
        return error('FORBIDDEN', 'Abra a área dos responsáveis para continuar.', 403)
      const params = await context.params
      const profile = IdentityUuidSchema.safeParse(params.id)
      const pedido = IdentityUuidSchema.safeParse(params.pedidoId)
      if (!profile.success || !pedido.success) return invalido()
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(request, 2 * 1024, request.signal)
      } catch (cause) {
        request.signal.throwIfAborted()
        return cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o tamanho permitido.', 413)
          : invalido()
      }
      if (
        pilotoMural(process.env) &&
        body &&
        typeof body === 'object' &&
        'decisao' in body &&
        body.decisao === 'retirar' &&
        Object.keys(body).length === 1
      ) {
        // Para uma retirada, o identificador é o do jogo publicado. O Hub confere a autoria.
        try {
          const playId = pedido.data
          const result = await gateway(
            `/members/parents/children/${profile.data}/mural-pedidos/${playId}/retirar`,
            { method: 'POST', signal: request.signal, timeoutMs: 10000, body: {} },
          )
          if (result.status === 403 || result.status === 404)
            return error(
              'FORBIDDEN',
              'Confira se você pode decidir por esta criança e se o jogo ainda está no Mural.',
              403,
            )
          const data = result.body as { playId?: unknown; retirado?: unknown } | null
          if (result.status !== 200 || data?.playId !== playId || data.retirado !== true)
            return indisponivel()
          return response({ playId, retirado: true })
        } catch {
          request.signal.throwIfAborted()
          return indisponivel()
        }
      }
      const command = DecisaoPedidoMuralSchema.safeParse(body)
      if (!command.success) return invalido()
      // Aprovar sem recado vai sem o campo, como antes: o Members de antes recusa `recado` no aprovar.
      const decisaoDoCorpo =
        command.data.decisao === 'aprovar' && !command.data.recado
          ? { decisao: 'aprovar' as const }
          : command.data
      let result: GatewayResponse
      try {
        result = await gateway(
          `/members/parents/children/${profile.data}/mural-pedidos/${pedido.data}/decisao`,
          { method: 'POST', body: decisaoDoCorpo, signal: request.signal, timeoutMs: 10_000 },
        )
      } catch {
        request.signal.throwIfAborted()
        return indisponivel()
      }
      request.signal.throwIfAborted()
      if (result.status === 401)
        return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
      if (result.status === 403)
        return error('FORBIDDEN', 'Esta decisão não está disponível para sua conta.', 403)
      if (result.status === 404)
        return error(
          'PEDIDO_MURAL_NAO_ENCONTRADO',
          'Este pedido não está mais esperando. Abra a página de novo.',
          404,
        )
      if (result.status !== 200) return indisponivel()
      const parsed = DecisaoPedidoMuralFeitaSchema.safeParse(result.body)
      const esperado = command.data.decisao === 'aprovar' ? 'aprovado' : 'recusado'
      if (!parsed.success || parsed.data.id !== pedido.data || parsed.data.estado !== esperado)
        return indisponivel()
      return response(parsed.data)
    },
  }
  return { lista, decisao }
}
