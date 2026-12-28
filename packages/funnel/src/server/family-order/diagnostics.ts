import {
  CreditRefusedError,
  DeliveryRefusedError,
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from './ports'

const dependencies = {
  referrals: 'Serviço de indicações indisponível.',
  'P1-02': 'Autoridade familiar indisponível.',
  'P1-10': 'Biblioteca publicada indisponível.',
  'P1-16': 'Ingressos indisponíveis.',
  catalog: 'Catálogo indisponível.',
  payments: 'Payments indisponível.',
  members: 'Members indisponível.',
} as const

/** Apenas categorias controladas: mensagens externas/SQL podem conter dados privados. */
export function familyOrderDiagnostic(error: unknown): string {
  if (error instanceof OrderDependencyUnavailableError)
    return dependencies[error.dependency] ?? 'Dependência indisponível.'
  if (error instanceof DeliveryRefusedError)
    return 'A entrega foi recusada pelo Members; conferir o componente.'
  if (error instanceof CreditRefusedError)
    return error.reason === 'not_available'
      ? 'Crédito insuficiente para este pedido.'
      : 'A aplicação de crédito precisa de revisão.'
  if (error instanceof FamilyOrderConflictError) return 'A operação do pedido exige conferência.'
  if (error instanceof FamilyOrderValidationError) return 'O pedido precisa de correção.'
  if (error instanceof FamilyOrderNotFoundError) return 'Pedido não encontrado.'
  return 'Falha inesperada na operação; conferir o pedido.'
}
