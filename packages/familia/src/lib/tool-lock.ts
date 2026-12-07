import type { CreatorCapability, LearnerToolsView } from '@sistemazero/core/creator-tools'

/** As ferramentas de criação do adulto; a chave também é o `utm_content` (`ferramenta-<chave>`). */
export type CreativeToolKey = 'estudio' | 'pinta' | 'molda' | 'pensa' | 'estudio-pro'

interface CreativeToolInfo {
  name: string
  /** A licença que a ferramenta pede em `/members/access` (sem o prefixo `adult-`). */
  ref: string
  /** O que as ferramentas da faixa (Realizador) precisam ter para a ferramenta abrir. */
  capabilities: readonly CreatorCapability[]
}

export const CREATIVE_TOOLS: Record<CreativeToolKey, CreativeToolInfo> = {
  estudio: { name: 'Estúdio', ref: 'estudio-completo', capabilities: ['studio'] },
  pinta: { name: 'Pinta', ref: 'pinta', capabilities: ['pinta'] },
  molda: { name: 'Molda', ref: 'molda', capabilities: ['molda'] },
  pensa: { name: 'Pensa', ref: 'pensa', capabilities: ['pensa', 'ai'] },
  'estudio-pro': { name: 'Estúdio Pro', ref: 'estudio-completo', capabilities: ['studio', 'pro'] },
}

/**
 * Por que a ferramenta está fechada (Trilhas por faixa, T8): `plan` sem a licença na conta, `band`
 * quando a faixa Realizador não a libera (só se a equipe editar a política da faixa) e `no-blocks`
 * quando o Estúdio livre ainda não tem nenhum bloco conquistado nos cursos.
 */
export type ToolLockReason = 'plan' | 'band' | 'no-blocks'

export interface ToolAccessState {
  access: Record<string, boolean>
  /** As ferramentas da faixa, do `/gamification/me`. */
  tools: LearnerToolsView
  tier: { hasPalette: boolean; pro: boolean }
}

/**
 * A MESMA régua do quadro `/criar` e das páginas de cada ferramenta. `null` = nada na conta nem na
 * faixa fecha a ferramenta.
 */
export function toolLockReason(
  tool: CreativeToolKey,
  state: ToolAccessState,
): ToolLockReason | null {
  if (state.access[CREATIVE_TOOLS[tool].ref] !== true) return 'plan'
  if (!toolInBand(tool, state.tools)) return 'band'
  if (tool === 'estudio-pro' && !state.tier.pro) return 'band'
  if ((tool === 'estudio' || tool === 'estudio-pro') && !state.tier.hasPalette) return 'no-blocks'
  return null
}

/** As ferramentas da faixa já têm tudo o que a ferramenta pede (ficam mesmo sem a licença). */
export function toolInBand(tool: CreativeToolKey, tools: LearnerToolsView): boolean {
  return CREATIVE_TOOLS[tool].capabilities.every((capability) =>
    tools.capabilities.includes(capability),
  )
}

export interface ToolLock {
  reason: ToolLockReason
  /** Só em `plan`: a ferramenta faz parte da faixa e volta a abrir ao assinar. */
  earned: boolean
}

/** O motivo do cadeado, pronto para o `ToolNotice` (dados simples, atravessam para o cliente). */
export function toolLock(tool: CreativeToolKey, state: ToolAccessState): ToolLock | null {
  const reason = toolLockReason(tool, state)
  if (!reason) return null
  return { reason, earned: reason === 'plan' && toolInBand(tool, state.tools) }
}
