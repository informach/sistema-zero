import type { CreatorCapability, LearnerToolsView } from '@sistemazero/core/creator-tools'

/** Como cada capacidade nova é dita à criança (prancha Kids-Criar). */
const ADDS: Record<CreatorCapability, string> = {
  studio: 'o Estúdio',
  pinta: 'o Pinta',
  'pinta-complete': 'o Pinta completo',
  molda: 'o Molda',
  'molda-intermediate': 'o Molda intermediário',
  'molda-professional': 'o Molda profissional',
  pensa: 'o Pensa',
  ai: 'o Zappy para ajudar no Estúdio e no Pensa',
  bridge: 'a Ponte, que leva os blocos para o código',
  pro: 'o Estúdio Pro, com código',
}

function joinPt(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`
}

/**
 * Trilhas por faixa (U1): o aviso do Criar sobre a próxima faixa ("Na faixa Construtor chegam mais
 * coisas: o Zappy…, o Pinta completo e o Molda intermediário."). A ordem é a do Zappy primeiro, como
 * na prancha, e depois a do catálogo. Sem faixa à frente ou sem nada novo nela → `null`.
 */
export function nextBandToolsLine(
  tools: LearnerToolsView | null,
  bandName: (band: NonNullable<LearnerToolsView['band']>) => string,
): string | null {
  const next = tools?.upcoming[0]
  if (!next || next.adds.length === 0) return null
  const order: CreatorCapability[] = [
    'ai',
    ...(Object.keys(ADDS) as CreatorCapability[]).filter((capability) => capability !== 'ai'),
  ]
  const adds = order.filter((capability) => next.adds.includes(capability)).map((c) => ADDS[c])
  return `Na faixa ${bandName(next.band)} chegam mais coisas: ${joinPt(adds)}.`
}
