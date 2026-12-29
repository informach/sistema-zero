import type { CreatorCapability, LearnerToolsView } from '@sistemazero/core/creator-tools'
import type { CreativeToolId } from '@sistemazero/core/journey'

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

/**
 * O produto que cada capacidade pede (produtos vendidos à parte: o aviso não promete o que a família
 * não tem). O Zappy ajuda no Estúdio e no Pensa: basta um dos dois.
 */
const PRODUCTS: Record<CreatorCapability, readonly CreativeToolId[]> = {
  studio: ['estudio-completo'],
  bridge: ['estudio-completo'],
  pro: ['estudio-completo'],
  ai: ['estudio-completo', 'pensa'],
  pinta: ['pinta'],
  'pinta-complete': ['pinta'],
  molda: ['molda'],
  'molda-intermediate': ['molda'],
  'molda-professional': ['molda'],
  pensa: ['pensa'],
}

function joinPt(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`
}

/**
 * Trilhas por faixa (U1): o aviso do Criar sobre a próxima faixa ("Na faixa Construtor chegam mais
 * coisas: o Zappy…, o Pinta completo e o Molda intermediário."). A ordem é a do Zappy primeiro, como
 * na prancha, e depois a do catálogo. Só entra o que a família tem (`owns`: a posse do produto;
 * a consulta que falhou conta como tem, para um soluço não sumir com o aviso). Sem faixa à frente
 * ou sem nada novo nela para esta família → `null`.
 */
export function nextBandToolsNotice(
  tools: LearnerToolsView | null,
  bandName: (band: NonNullable<LearnerToolsView['band']>) => string,
  owns: (product: CreativeToolId) => boolean,
) {
  const next = tools?.upcoming[0]
  if (!next) return null
  const order: CreatorCapability[] = [
    'ai',
    ...(Object.keys(ADDS) as CreatorCapability[]).filter((capability) => capability !== 'ai'),
  ]
  const adds = order
    .filter((capability) => next.adds.includes(capability))
    .filter((capability) => PRODUCTS[capability].some(owns))
    .map((capability) => ADDS[capability])
  if (adds.length === 0) return null
  const descricao = joinPt(adds)
  return {
    faixa: next.band,
    titulo: `Na faixa ${bandName(next.band)} chegam mais coisas`,
    frase: `${descricao.charAt(0).toUpperCase()}${descricao.slice(1)}.`,
  }
}
