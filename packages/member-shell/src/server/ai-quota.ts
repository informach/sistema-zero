import type { AiCreditsView, AiUsageConsumeView } from '../lib/types'
import type { MembersClient } from './clients'

/**
 * Quota de IA por CONTA (50/dia + 500/mês, ajustável no members) — consumida
 * ANTES de cada ida ao serviço de IA. 1 crédito por INTERAÇÃO (mensagem do chat,
 * síntese, descrição), independente de quantas chamadas LLM internas o recurso
 * faça. Recurso novo = string nova (o members valida o formato e o admin ganha
 * o breakdown de custo automaticamente).
 */
export type AiFeature = 'pensa-chat' | 'pensa-synthesis' | 'studio-describe' | 'studio-zappy'

/**
 * `credits` é o saldo FRESCO depois deste consumo — quem chamou atualiza o medidor
 * sem uma 2ª ida. AUSENTE = "não sei" (members antigo em skew de deploy, ou o
 * fail-open abaixo): quem renderiza mantém o último valor e NUNCA assume zero.
 */
/** Quem recusou: o teto do dia ou do mês, os pais (`parent`) ou a regra do Zappy da escola (`school`). */
export type AiQuotaRefusalScope = 'day' | 'month' | 'parent' | 'school'

export type AiQuotaResult =
  | { allowed: true; credits?: AiCreditsView }
  | {
      allowed: false
      scope: AiQuotaRefusalScope
      /** E6: a frase do Members quando a escola desligou (diz por quê). */
      message?: string
      credits?: AiCreditsView
    }
export type StrictAiQuotaResult = AiQuotaResult | { allowed: false; scope: 'unavailable' }

/**
 * Consome 1 crédito da conta. **FAIL-OPEN**: se o members estiver fora / a
 * resposta vier malformada, libera com log — indisponibilidade da quota não
 * pode derrubar o Pensa/Mural (o rate-limit in-process de 10/min continua como
 * anti-burst local). Só recusa com um `allowed:false` EXPLÍCITO do members.
 */
export async function consumeAiQuota(
  members: MembersClient,
  feature: AiFeature,
): Promise<AiQuotaResult> {
  try {
    const res = await members.aiUsageConsume(feature)
    if (res.status !== 200 || !res.body || typeof res.body.allowed !== 'boolean') {
      console.error(`[ai-quota] consumo indisponível (status ${res.status}) — liberando`, {
        feature,
      })
      return { allowed: true }
    }
    const body = res.body as AiUsageConsumeView
    if (body.allowed) return { allowed: true, credits: body.credits }
    return refusal(body)
  } catch (error) {
    console.error('[ai-quota] falha ao consumir — liberando', { feature, error })
    return { allowed: true }
  }
}

/**
 * Variante fail-closed para recursos que só podem chamar o provedor depois de
 * um consumo confirmado. Falha do members vira indisponibilidade, nunca crédito grátis.
 */
export async function consumeAiQuotaStrict(
  members: MembersClient,
  feature: AiFeature,
): Promise<StrictAiQuotaResult> {
  try {
    const res = await members.aiUsageConsume(feature)
    if (res.status !== 200 || !res.body || typeof res.body.allowed !== 'boolean') {
      console.error(`[ai-quota] consumo indisponível (status ${res.status}) — bloqueando`, {
        feature,
      })
      return { allowed: false, scope: 'unavailable' }
    }
    const body = res.body as AiUsageConsumeView
    if (body.allowed) return { allowed: true, credits: body.credits }
    return refusal(body)
  } catch (error) {
    console.error('[ai-quota] falha ao consumir — bloqueando', { feature, error })
    return { allowed: false, scope: 'unavailable' }
  }
}

/**
 * Qual teto (ou chave) recusou: `parent` = os pais desligaram a conversa com o Zappy; `school` =
 * a regra do Zappy da escola (E6), com a frase do Members que diz por quê.
 */
function refusal(body: AiUsageConsumeView): Extract<AiQuotaResult, { allowed: false }> {
  const scope: AiQuotaRefusalScope =
    body.scope === 'month' || body.scope === 'parent' || body.scope === 'school'
      ? body.scope
      : 'day'
  return {
    allowed: false,
    scope,
    ...(scope === 'school' && typeof body.message === 'string' && body.message
      ? { message: body.message }
      : {}),
    credits: body.credits,
  }
}

/** A frase da escola quando o Members não mandou a dela (versão antiga). */
const SCHOOL_AI_OFF_FALLBACK = 'A sua escola desligou a conversa com o Zappy por enquanto.'

/**
 * Copy da recusa (tom Zappy, público inclui crianças) por escopo. Na recusa da escola vale a frase
 * que o Members mandou (o motivo: o ano, a aula ou a turma).
 */
export function aiQuotaMessage(scope: AiQuotaRefusalScope, message?: string): string {
  if (scope === 'school') return message || SCHOOL_AI_OFF_FALLBACK
  if (scope === 'parent') return 'Seus responsáveis desligaram a conversa com o Zappy por enquanto.'
  return scope === 'day'
    ? 'Por hoje a gente já pensou bastante! Amanhã tem mais ✨'
    : 'Uau, você usou toda a ajuda do Zappy deste mês! No mês que vem tem mais ✨'
}
