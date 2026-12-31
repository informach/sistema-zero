import type { ServicoDoJogo } from '@sistemazero/arquipelago-contracts'

/** Se a conferência expirar durante a auditoria, pedir uma nova decisão uma vez.
 * Só nas duas leituras da abertura. Negativas, escritas e outros erros seguem intactos. */
export async function lerNaAbertura(servico: ServicoDoJogo, rota: '/acesso' | '/salvamento') {
  const resposta = await servico.buscar(rota)
  const codigo = (resposta.corpo as { error?: { code?: unknown } } | null)?.error?.code
  if (resposta.status === 424 && codigo === 'DIREITO_INDISPONIVEL') return servico.buscar(rota)
  return resposta
}
