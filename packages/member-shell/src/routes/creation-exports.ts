import { ExportacaoPedidoSchema, ExportacaoSchema } from '@sistemazero/core/creations/exportacoes'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { isReadonlyImpersonation } from '../lib/act'
import type { CallOpts, GatewayResponse } from '../server/gateway'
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
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
}) {
  return {
    POST: async (req: Request) => {
      const user = await deps.session.getSession()
      if (!user) return erro('UNAUTHORIZED', 'Sessão expirada.', 401)
      if (isReadonlyImpersonation(user))
        return erro('IMPERSONATION_READONLY', 'Sessão de suporte é somente-leitura.', 403)
      if (user.status !== 'active') return erro('FORBIDDEN', 'Conta inativa.', 403)
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(req, 1024, req.signal)
      } catch (cause) {
        return cause instanceof RequestBodyTooLargeError
          ? erro('PAYLOAD_TOO_LARGE', 'O pedido passou do limite.', 413)
          : erro('VALIDATION_ERROR', 'O pedido está incompleto.', 400)
      }
      const pedido = ExportacaoPedidoSchema.safeParse(body)
      if (!pedido.success) return erro('VALIDATION_ERROR', 'O pedido está incompleto.', 400)
      const result = await deps.gateway.gatewayFetch('/members/creation-exports', {
        method: 'POST',
        body: pedido.data,
        signal: req.signal,
      })
      if (result.status === 401) return erro('UNAUTHORIZED', 'Sessão expirada.', 401)
      if (result.status === 403)
        return erro('FORBIDDEN', 'Só o perfil da criança guarda as imagens que baixou.', 403)
      const guardada = ExportacaoSchema.safeParse(result.status === 200 ? result.body : null)
      if (!guardada.success || guardada.data.itemId !== pedido.data.itemId)
        return erro('UPSTREAM_ERROR', 'Não deu para guardar agora.', 502)
      return NextResponse.json(guardada.data, { headers })
    },
  }
}
