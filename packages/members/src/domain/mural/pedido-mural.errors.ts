import { DomainError } from '@sistemazero/core/errors'

/** O pedido não existe, é de outro perfil ou não está no estado que a operação pede. */
export class PedidoMuralNaoEncontradoError extends DomainError {
  readonly code = 'PEDIDO_MURAL_NAO_ENCONTRADO'
  constructor() {
    super('Este pedido não está mais esperando.')
  }
}

/** A criança já tem pedidos abertos demais (esperando um adulto ou aprovados sem publicar). */
export class PedidosMuralDemaisError extends DomainError {
  readonly code = 'PEDIDOS_MURAL_DEMAIS'
  constructor() {
    super('Você já tem muitos pedidos esperando. Espere um adulto responder.')
  }
}

/** Só o perfil da criança, na própria sessão, pede e publica pelo pedido. */
export class PedidoMuralSoDaCriancaError extends DomainError {
  readonly code = 'PEDIDO_MURAL_SO_DA_CRIANCA'
  constructor() {
    super('Só o perfil da criança pede para mostrar uma criação no Mural.')
  }
}

/** O serviço dos pedidos não foi montado (composição sem a porta). */
export class PedidosMuralIndisponiveisError extends DomainError {
  readonly code = 'PEDIDOS_MURAL_INDISPONIVEIS'
  constructor() {
    super('Não foi possível abrir os pedidos do Mural agora. Tente de novo.')
  }
}
