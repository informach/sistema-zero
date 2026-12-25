const UM_DIA = 24 * 60 * 60 * 1_000
const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
})

/**
 * Até quando o curso fica aberto, quando o acesso tem prazo. Nos últimos sete dias, também quantos
 * faltam.
 */
export function prazoDeAcesso(
  ate: string | null | undefined,
  agora: Date = new Date(),
): { data: string; falta: string | null } | null {
  const fim = ate ? new Date(ate) : null
  if (!fim || !Number.isFinite(fim.getTime())) return null
  const dias = Math.ceil(Math.max(0, fim.getTime() - agora.getTime()) / UM_DIA)
  return {
    data: `Este curso fica aberto até ${DATA.format(fim)}.`,
    falta: dias === 1 ? 'Falta 1 dia.' : dias >= 2 && dias <= 7 ? `Faltam ${dias} dias.` : null,
  }
}
