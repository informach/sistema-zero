import type { PedidoMuralEstado } from '@sistemazero/core/mural/pedidos'

/** Um pedido do Mural do Explorador como está na conta (`mural_requests`). */
export interface PedidoMuralGuardado {
  revisao?:
    | (import('@sistemazero/core/mural/pedidos').RevisaoMural & { automatico?: boolean })
    | null
  id: string
  profileId: string
  projetoId: string
  titulo: string
  descricao: string | null
  capa: string | null
  estado: PedidoMuralEstado
  /**
   * O recado curto do adulto (`refusal_note`, nome de antes): na recusa e, desde 16/12/2026, na
   * aprovação; publicar não o apaga.
   */
  recado: string | null
  playId: string | null
  criadoEm: Date
  decididoEm: Date | null
  publicadoEm: Date | null
}

export interface PedidoMuralRepository {
  /**
   * Abre o pedido do perfil para o projeto. Já havendo um aberto (`pendente` ou `aprovado`) para o
   * mesmo projeto, devolve esse, sem trocar nada (`criado: false`).
   */
  avisos?(profileId: string): Promise<PedidoMuralGuardado[]>
  abrir(input: {
    revisao?: import('@sistemazero/core/mural/pedidos').RevisaoMural
    aviso?: string
    profileId: string
    projetoId: string
    titulo: string
    descricao: string | null
    capa: string | null
    agora: Date
  }): Promise<{ pedido: PedidoMuralGuardado; criado: boolean }>
  /** Quantos pedidos abertos o perfil tem. */
  contarAbertos(profileId: string): Promise<number>
  /** Os pedidos do perfil, do mais novo para o mais antigo. */
  doPerfil(profileId: string, limite: number): Promise<PedidoMuralGuardado[]>
  /** Os pendentes do perfil (o que o responsável decide), do mais antigo para o mais novo. */
  pendentes(profileId: string, limite: number): Promise<PedidoMuralGuardado[]>
  /** Decide um pendente do perfil; `null` quando não há pendente com esse id. */
  decidir(input: {
    profileId: string
    id: string
    estado: 'aprovado' | 'recusado'
    recado: string | null
    agora: Date
  }): Promise<PedidoMuralGuardado | null>
  /** O pedido aprovado (ainda sem publicar) do perfil para o projeto. */
  aprovado(profileId: string, projetoId: string): Promise<PedidoMuralGuardado | null>
  /**
   * Marca o aprovado como publicado (o recado da aprovação continua); `null` quando o pedido não
   * está aprovado.
   */
  publicar(input: {
    profileId: string
    id: string
    playId: string
    agora: Date
  }): Promise<PedidoMuralGuardado | null>
}
