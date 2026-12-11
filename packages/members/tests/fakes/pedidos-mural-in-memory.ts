import { PEDIDO_MURAL_ABERTOS } from '@sistemazero/core/mural/pedidos'
import type {
  PedidoMuralGuardado,
  PedidoMuralRepository,
} from '../../src/domain/ports/pedido-mural-repository.port'

const aberto = (pedido: PedidoMuralGuardado) =>
  (PEDIDO_MURAL_ABERTOS as readonly string[]).includes(pedido.estado)

/**
 * Espelho em memória de `mural_requests`: um pedido aberto (`pendente` ou `aprovado`) por perfil e
 * projeto, como o índice único parcial; as transições só a partir do estado certo.
 */
export class InMemoryPedidoMuralRepository implements PedidoMuralRepository {
  readonly rows: PedidoMuralGuardado[] = []
  private seq = 0
  private nextId() {
    this.seq += 1
    return `00000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  async abrir(input: Parameters<PedidoMuralRepository['abrir']>[0]) {
    const existente = this.rows.find(
      (row) =>
        row.profileId === input.profileId && row.projetoId === input.projetoId && aberto(row),
    )
    if (existente) return { pedido: { ...existente }, criado: false }
    const pedido: PedidoMuralGuardado = {
      id: this.nextId(),
      profileId: input.profileId,
      projetoId: input.projetoId,
      titulo: input.titulo,
      descricao: input.descricao,
      capa: input.capa,
      estado: 'pendente',
      recado: null,
      playId: null,
      criadoEm: input.agora,
      decididoEm: null,
      publicadoEm: null,
    }
    this.rows.push(pedido)
    return { pedido: { ...pedido }, criado: true }
  }

  async contarAbertos(profileId: string) {
    return this.rows.filter((row) => row.profileId === profileId && aberto(row)).length
  }

  async doPerfil(profileId: string, limite: number) {
    return this.rows
      .filter((row) => row.profileId === profileId)
      .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime() || b.id.localeCompare(a.id))
      .slice(0, limite)
      .map((row) => ({ ...row }))
  }

  async pendentes(profileId: string, limite: number) {
    return this.rows
      .filter((row) => row.profileId === profileId && row.estado === 'pendente')
      .sort((a, b) => a.criadoEm.getTime() - b.criadoEm.getTime() || a.id.localeCompare(b.id))
      .slice(0, limite)
      .map((row) => ({ ...row }))
  }

  async decidir(input: Parameters<PedidoMuralRepository['decidir']>[0]) {
    const row = this.rows.find(
      (item) =>
        item.id === input.id && item.profileId === input.profileId && item.estado === 'pendente',
    )
    if (!row) return null
    row.estado = input.estado
    row.recado = input.recado
    row.decididoEm = input.agora
    return { ...row }
  }

  async aprovado(profileId: string, projetoId: string) {
    const row = this.rows.find(
      (item) =>
        item.profileId === profileId && item.projetoId === projetoId && item.estado === 'aprovado',
    )
    return row ? { ...row } : null
  }

  async publicar(input: Parameters<PedidoMuralRepository['publicar']>[0]) {
    const row = this.rows.find(
      (item) =>
        item.id === input.id && item.profileId === input.profileId && item.estado === 'aprovado',
    )
    if (!row) return null
    row.estado = 'publicado'
    row.playId = input.playId
    row.publicadoEm = input.agora
    return { ...row }
  }
}
