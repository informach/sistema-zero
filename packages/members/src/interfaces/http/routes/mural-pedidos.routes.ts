import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PEDIDO_MURAL_CAPA_MAX,
  PEDIDO_MURAL_DESCRICAO_MAX,
  PEDIDO_MURAL_RECADO_MAX,
  PEDIDO_MURAL_TITULO_MAX,
} from '@sistemazero/core/mural/pedidos'
import { Elysia, t } from 'elysia'
import type { PedidosMuralDoResponsavelService } from '../../../application/guardians/pedidos-mural-do-responsavel.service'
import type {
  CriancaDoMural,
  PedidosMuralService,
} from '../../../application/mural/pedidos-mural.service'
import {
  PedidoMuralSoDaCriancaError,
  PedidosMuralIndisponiveisError,
} from '../../../domain/mural/pedido-mural.errors'
import { assertInternalCaller, resolveAccountId, resolveUserId } from '../auth'
import { resolveParentActor } from '../parent-actor'

/**
 * O perfil da criança na própria sessão (`x-auth-kids-context: student`): nem a conta adulta, nem o
 * suporte, nem o tablet da escola pedem ou publicam pelo pedido.
 */
export function criancaDoMural(headers: Record<string, string | undefined>): CriancaDoMural {
  if (
    headers['x-auth-kids-context'] !== 'student' ||
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new PedidoMuralSoDaCriancaError()
  const profileId = resolveUserId(headers)
  if (profileId === resolveAccountId(headers)) throw new PedidoMuralSoDaCriancaError()
  return { profileId }
}

const ProjetoId = t.String({ pattern: '^[A-Za-z0-9_-]{1,128}$' })
const PedidoBody = t.Object(
  {
    projetoId: ProjetoId,
    revisao: t.Optional(
      t.Object(
        {
          galeria: t.Optional(t.Boolean()),
          versao: t.String({ pattern: '^[a-f0-9]{64}$' }),
          texto: t.String({ maxLength: 280 }),
          detalhes: t.String({ maxLength: 480 }),
        },
        { additionalProperties: false },
      ),
    ),
    aviso: t.Optional(t.String({ format: 'uuid' })),
    combinados: t.Literal(true),
    titulo: t.String({ minLength: 1, maxLength: PEDIDO_MURAL_TITULO_MAX }),
    descricao: t.Optional(
      t.Union([t.String({ minLength: 1, maxLength: PEDIDO_MURAL_DESCRICAO_MAX }), t.Null()]),
    ),
    capa: t.Optional(t.Union([t.String({ maxLength: PEDIDO_MURAL_CAPA_MAX }), t.Null()])),
  },
  { additionalProperties: false },
)
// O recado curto vale nas duas decisões (no aprovar desde 16/12/2026); o core confere o resto.
const Recado = t.Optional(
  t.Union([t.String({ minLength: 1, maxLength: PEDIDO_MURAL_RECADO_MAX }), t.Null()]),
)
const DecisaoBody = t.Union([
  t.Object({ decisao: t.Literal('aprovar'), recado: Recado }, { additionalProperties: false }),
  t.Object({ decisao: t.Literal('recusar'), recado: Recado }, { additionalProperties: false }),
])
const semFiltros = (request: Request) => {
  if (new URL(request.url).searchParams.size > 0)
    throw new ValidationError('A consulta dos pedidos não aceita filtros.')
}

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026):
 * - a criança (`/members/mural/pedidos`): lê os pedidos, pede, e a publicação do Estúdio pergunta se
 *   o projeto está liberado e avisa que publicou;
 * - o responsável (`/members/parents/children/:profileId/mural-pedidos`): lê os pendentes e decide,
 *   com a permissão `manage_consents` conferida no Auth.
 */
export function muralPedidosRoutes(deps: {
  service: Pick<PedidosMuralService, 'listar' | 'pedir' | 'liberacao' | 'publicado'> | undefined
  responsavel?: Pick<PedidosMuralDoResponsavelService, 'listar' | 'decidir'> &
    Partial<Pick<PedidosMuralDoResponsavelService, 'retirar'>>
  internalToken: string | undefined
}) {
  const servico = () => {
    if (!deps.service) throw new PedidosMuralIndisponiveisError()
    return deps.service
  }
  const responsavel = () => {
    if (!deps.responsavel) throw new PedidosMuralIndisponiveisError()
    return deps.responsavel
  }
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get('/members/mural/pedidos', ({ headers, request }) => {
      semFiltros(request)
      return servico().listar(criancaDoMural(headers))
    })
    .post(
      '/members/mural/pedidos',
      ({ headers, body }) => servico().pedir(criancaDoMural(headers), body),
      { body: PedidoBody },
    )
    .get(
      '/members/mural/pedidos/liberacao',
      ({ headers, query }) => servico().liberacao(criancaDoMural(headers), query.projetoId),
      { query: t.Object({ projetoId: ProjetoId }, { additionalProperties: false }) },
    )
    .post(
      '/members/mural/pedidos/:id/publicado',
      ({ headers, params, body }) => servico().publicado(criancaDoMural(headers), params.id, body),
      {
        params: t.Object({ id: t.String({ format: 'uuid' }) }),
        body: t.Object({ playId: t.String({ format: 'uuid' }) }, { additionalProperties: false }),
      },
    )
    .get(
      '/members/parents/children/:profileId/mural-pedidos',
      async ({ headers, params, request }) => {
        semFiltros(request)
        const view = await responsavel().listar(resolveParentActor(headers), params.profileId)
        // A interface anterior valida a lista e cada item com um contrato estrito.
        if (headers['x-family-view-version'] === '2') return view
        return {
          profileId: view.profileId,
          pedidos: view.pedidos.map(({ projetoId: _projetoId, ...pedido }) => pedido),
        }
      },
      { params: t.Object({ profileId: t.String({ format: 'uuid' }) }) },
    )
    .post(
      '/members/parents/children/:profileId/mural-pedidos/:id/retirar',
      ({ headers, params }) => {
        const service = responsavel()
        if (!service.retirar) throw new PedidosMuralIndisponiveisError()
        return service.retirar(resolveParentActor(headers), params.profileId, params.id)
      },
      {
        params: t.Object({
          profileId: t.String({ format: 'uuid' }),
          id: t.String({ format: 'uuid' }),
        }),
      },
    )
    .post(
      '/members/parents/children/:profileId/mural-pedidos/:id/decisao',
      ({ headers, params, body }) =>
        responsavel().decidir(resolveParentActor(headers), params.profileId, params.id, body),
      {
        params: t.Object({
          profileId: t.String({ format: 'uuid' }),
          id: t.String({ format: 'uuid' }),
        }),
        body: DecisaoBody,
      },
    )
}
