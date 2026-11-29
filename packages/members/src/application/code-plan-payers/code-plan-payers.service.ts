import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'

/** O teto de contas por pergunta (a rota recusa mais que isso). */
export const CODE_PLAN_PAYERS_MAX_ACCOUNTS = 500

/**
 * Famílias e Escolas, lote 16: "destas contas, quais pagam o plano pelo código AGORA?" O serviço
 * `institutions` pergunta em páginas de até 500 contas e soma por instituição (a regra adotada 43:
 * a matrícula ATIVA paga, do plano pelo código pela oferta congelada, que não vem de instituição).
 * Responde só o subconjunto pedido, sem nada do plano: quem paga o quê nunca sai daqui.
 */
export class CodePlanPayersService {
  constructor(
    private readonly entitlements: Pick<EntitlementRepository, 'listCodePlanPayerAccounts'>,
    private readonly clock: () => Date,
  ) {}

  async execute(accountIds: readonly string[]): Promise<{ payers: string[] }> {
    const asked = [...new Set(accountIds.map((id) => id.toLowerCase()))]
    if (asked.length === 0) return { payers: [] }
    const payers = await this.entitlements.listCodePlanPayerAccounts(asked, this.clock())
    const wanted = new Set(asked)
    return {
      payers: [...new Set(payers.map((id) => id.toLowerCase()))].filter((id) => wanted.has(id)),
    }
  }
}
