import { PedidoDePermissoesSchema, PerfisDaFamiliaSchema } from '@sistemazero/arquipelago-contracts'
import { Elysia } from 'elysia'
import type { ServicoDaFamilia } from '../../application/servico-da-familia'
import { exigirGateway, lerJogador, lerResponsavel } from './identidade'
import { CorpoInvalidoError } from './rotas-do-jogo'

function validar<T>(
  schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } },
  corpo: unknown,
): T {
  const r = schema.safeParse(corpo)
  if (!r.success) throw new CorpoInvalidoError()
  return r.data
}

/**
 * A área dos pais do Kids (28/10/2026, fase1-18): a semana das crianças e as permissões de visita
 * (da família e, desde 16/12/2026, de cada criança).
 * Só o responsável, na sessão da conta (`lerResponsavel`, o mesmo do limite da família). A criança
 * lê só "Fotos no Clube" (N08b, `GET /clube`), para o modo foto saber se oferece o envio.
 */
export function rotasDaFamilia(deps: { familia: ServicoDaFamilia; tokenInterno?: string }) {
  const { familia } = deps
  return (
    new Elysia({ prefix: '/arquipelago' })
      .onBeforeHandle(({ headers }) =>
        exigirGateway(headers['x-internal-token'], deps.tokenInterno),
      )
      .get('/familia/semana', ({ headers, query }) =>
        familia.semana(lerResponsavel(headers), validar(PerfisDaFamiliaSchema, query.perfis)),
      )
      // `?porCrianca=1` (16/12/2026): a resposta traz também as crianças com escolha própria.
      .get('/familia/permissoes', ({ headers, query }) =>
        familia.lerPermissoes(lerResponsavel(headers), query.porCrianca === '1'),
      )
      .put('/familia/permissoes', ({ headers, body, query }) =>
        familia.gravarPermissoes(
          lerResponsavel(headers),
          validar(PedidoDePermissoesSchema, body),
          query.porCrianca === '1',
        ),
      )
      .get('/clube', ({ headers }) => familia.fotosNoClube(lerJogador(headers)))
  )
}
