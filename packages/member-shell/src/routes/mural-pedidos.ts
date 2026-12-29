import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import {
  capaDoPedido,
  PEDIDO_MURAL_TITULO_MAX,
  PedidoMuralCriadoSchema,
  PedidoMuralPedirSchema,
  PedidosMuralSchema,
} from '@sistemazero/core/mural/pedidos'
import { NextResponse } from 'next/server'
import { isReadonlyImpersonation } from '../lib/act'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'

/** A criação do Estúdio como está na conta da criança (o nome e a miniatura do índice). */
export interface CriacaoDoEstudio {
  titulo: string
  capa: string | null
}

const headers = { 'Cache-Control': 'private, no-store' }
const erro = (code: string, message: string, status: number) =>
  NextResponse.json({ error: { code, message } }, { status, headers })
const indisponivel = () =>
  erro('PEDIDOS_MURAL_INDISPONIVEIS', 'Não conseguimos abrir os pedidos agora. Tente de novo.', 503)
const invalido = () => erro('VALIDATION_ERROR', 'O pedido está incompleto.', 400)

function erroDoMembers(result: GatewayResponse) {
  const body = result.body as { error?: { code?: unknown; message?: unknown } } | undefined
  const code = typeof body?.error?.code === 'string' ? body.error.code : null
  const message = typeof body?.error?.message === 'string' ? body.error.message : null
  if (result.status === 401) return erro('UNAUTHORIZED', 'Sessão expirada.', 401)
  if (result.status === 403)
    return erro(
      code ?? 'FORBIDDEN',
      message ?? 'Só o perfil da criança pede para mostrar no Mural.',
      403,
    )
  if (result.status === 409 && code === 'PEDIDOS_MURAL_DEMAIS' && message)
    return erro(code, message, 409)
  if (result.status === 400 || result.status === 422) return invalido()
  return indisponivel()
}

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026), no BFF do Kids:
 * - `GET`: os pedidos recentes da criança, com o estado de cada um;
 * - `POST`: o pedido para um adulto. O navegador manda só o projeto e os três combinados; o nome e a
 *   miniatura saem da conta da criança (`criacaoDoEstudio`, o índice das criações guardadas), nunca
 *   do que a tela disse. Criação que não está na conta não vira pedido.
 * Nada aqui publica: a publicação segue o Estúdio, que confere o pedido aprovado.
 */
export function createMuralPedidosRoutes(deps: {
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  criacaoDoEstudio: (projetoId: string) => Promise<CriacaoDoEstudio | null>
}) {
  async function sessao(write: boolean) {
    const user = await deps.session.getSession()
    if (!user) return erro('UNAUTHORIZED', 'Sessão expirada.', 401)
    if (write && isReadonlyImpersonation(user))
      return erro('IMPERSONATION_READONLY', 'Sessão de suporte é somente-leitura.', 403)
    if (user.status !== 'active') return erro('FORBIDDEN', 'Conta inativa.', 403)
    return null
  }

  return {
    GET: async (req: Request) => {
      const negado = await sessao(false)
      if (negado) return negado
      if (new URL(req.url).searchParams.size > 0) return invalido()
      const result = await deps.gateway.gatewayFetch('/members/mural/pedidos', {
        method: 'GET',
        signal: req.signal,
      })
      if (result.status !== 200) return erroDoMembers(result)
      const parsed = PedidosMuralSchema.safeParse(result.body)
      return parsed.success ? NextResponse.json(parsed.data, { headers }) : indisponivel()
    },
    POST: async (req: Request) => {
      const negado = await sessao(true)
      if (negado) return negado
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(req, 2 * 1024, req.signal)
      } catch (cause) {
        return cause instanceof RequestBodyTooLargeError
          ? erro('PAYLOAD_TOO_LARGE', 'O pedido passou do limite.', 413)
          : invalido()
      }
      const pedido = PedidoMuralPedirSchema.safeParse(body)
      if (!pedido.success || /^sz_(aula|oficina)_/.test(pedido.data.projetoId)) return invalido()
      let criacao: CriacaoDoEstudio | null
      try {
        criacao = await deps.criacaoDoEstudio(pedido.data.projetoId)
      } catch {
        return indisponivel()
      }
      if (!criacao)
        return erro(
          'CRIACAO_NAO_ENCONTRADA',
          'Não achamos esta criação na sua conta. Abra o jogo no Estúdio e tente de novo.',
          404,
        )
      const titulo = criacao.titulo.trim().slice(0, PEDIDO_MURAL_TITULO_MAX) || 'Meu jogo'
      const result = await deps.gateway.gatewayFetch('/members/mural/pedidos', {
        method: 'POST',
        body: {
          projetoId: pedido.data.projetoId,
          combinados: true,
          titulo,
          descricao: pedido.data.descricao,
          capa: capaDoPedido(criacao.capa),
        },
        signal: req.signal,
      })
      if (result.status !== 200) return erroDoMembers(result)
      const parsed = PedidoMuralCriadoSchema.safeParse(result.body)
      if (!parsed.success || parsed.data.pedido.projetoId !== pedido.data.projetoId)
        return erro('UPSTREAM_ERROR', 'O pedido não foi confirmado. Tente de novo.', 502)
      return NextResponse.json(parsed.data, { headers })
    },
  }
}
