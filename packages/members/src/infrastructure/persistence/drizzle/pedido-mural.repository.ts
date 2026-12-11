import { randomUUID } from 'node:crypto'
import { PEDIDO_MURAL_ABERTOS } from '@sistemazero/core/mural/pedidos'
import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm'
import type {
  PedidoMuralGuardado,
  PedidoMuralRepository,
} from '../../../domain/ports/pedido-mural-repository.port'
import type { Database } from './db'
import { muralRequests } from './schema'

const colunas = {
  id: muralRequests.id,
  profileId: muralRequests.profileId,
  projetoId: muralRequests.projectId,
  titulo: muralRequests.title,
  descricao: muralRequests.description,
  capa: muralRequests.cover,
  estado: muralRequests.status,
  recado: muralRequests.refusalNote,
  playId: muralRequests.playId,
  criadoEm: muralRequests.createdAt,
  decididoEm: muralRequests.decidedAt,
  publicadoEm: muralRequests.publishedAt,
}

const abertos = inArray(muralRequests.status, [...PEDIDO_MURAL_ABERTOS])

/** Os pedidos do Mural do Explorador, na conta (`mural_requests`, members 0321). */
export class DrizzlePedidoMuralRepository implements PedidoMuralRepository {
  constructor(
    private readonly db: Database,
    private readonly id: () => string = randomUUID,
  ) {}

  /**
   * Um pedido aberto por perfil e projeto (`mural_requests_open_uq`, parcial): o segundo pedido cai
   * no `on conflict do nothing` e devolve o que já estava aberto, sem trocar nada.
   */
  async abrir(input: Parameters<PedidoMuralRepository['abrir']>[0]) {
    const [criado] = await this.db
      .insert(muralRequests)
      .values({
        id: this.id(),
        profileId: input.profileId,
        projectId: input.projetoId,
        title: input.titulo,
        description: input.descricao,
        cover: input.capa,
        status: 'pendente',
        createdAt: input.agora,
      })
      .onConflictDoNothing({
        target: [muralRequests.profileId, muralRequests.projectId],
        // O predicado do índice parcial, sem qualificar a coluna (o `on conflict` casa o índice).
        where: sql.raw(
          `status in (${PEDIDO_MURAL_ABERTOS.map((estado) => `'${estado}'`).join(', ')})`,
        ),
      })
      .returning(colunas)
    if (criado) return { pedido: criado, criado: true }
    const [existente] = await this.db
      .select(colunas)
      .from(muralRequests)
      .where(
        and(
          eq(muralRequests.profileId, input.profileId),
          eq(muralRequests.projectId, input.projetoId),
          abertos,
        ),
      )
      .limit(1)
    if (!existente) throw new Error('O pedido aberto do projeto sumiu durante o pedido.')
    return { pedido: existente, criado: false }
  }

  async contarAbertos(profileId: string) {
    const [row] = await this.db
      .select({ total: count() })
      .from(muralRequests)
      .where(and(eq(muralRequests.profileId, profileId), abertos))
    return row?.total ?? 0
  }

  async doPerfil(profileId: string, limite: number): Promise<PedidoMuralGuardado[]> {
    return this.db
      .select(colunas)
      .from(muralRequests)
      .where(eq(muralRequests.profileId, profileId))
      .orderBy(desc(muralRequests.createdAt), desc(muralRequests.id))
      .limit(limite)
  }

  async pendentes(profileId: string, limite: number): Promise<PedidoMuralGuardado[]> {
    return this.db
      .select(colunas)
      .from(muralRequests)
      .where(and(eq(muralRequests.profileId, profileId), eq(muralRequests.status, 'pendente')))
      .orderBy(asc(muralRequests.createdAt), asc(muralRequests.id))
      .limit(limite)
  }

  async decidir(input: Parameters<PedidoMuralRepository['decidir']>[0]) {
    const [row] = await this.db
      .update(muralRequests)
      .set({ status: input.estado, refusalNote: input.recado, decidedAt: input.agora })
      .where(
        and(
          eq(muralRequests.id, input.id),
          eq(muralRequests.profileId, input.profileId),
          eq(muralRequests.status, 'pendente'),
        ),
      )
      .returning(colunas)
    return row ?? null
  }

  async aprovado(profileId: string, projetoId: string) {
    const [row] = await this.db
      .select(colunas)
      .from(muralRequests)
      .where(
        and(
          eq(muralRequests.profileId, profileId),
          eq(muralRequests.projectId, projetoId),
          eq(muralRequests.status, 'aprovado'),
        ),
      )
      .limit(1)
    return row ?? null
  }

  async publicar(input: Parameters<PedidoMuralRepository['publicar']>[0]) {
    const [row] = await this.db
      .update(muralRequests)
      .set({ status: 'publicado', playId: input.playId, publishedAt: input.agora })
      .where(
        and(
          eq(muralRequests.id, input.id),
          eq(muralRequests.profileId, input.profileId),
          eq(muralRequests.status, 'aprovado'),
        ),
      )
      .returning(colunas)
    return row ?? null
  }
}
