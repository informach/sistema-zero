import type { LearnerToolsView } from '@sistemazero/core/creator-tools'

/** A resposta de `getStudioUnlocksReadonly()`, ou `null` quando a busca falhou. */
export interface StudioUnlocksResult {
  status: number
  body?: { blocks: readonly string[] } | null
}

/**
 * Pode oferecer o atalho "abrir/criar no Estúdio" para esta criança?
 *
 * São TRÊS condições, e cada uma já foi um clique morto real:
 * - a **posse** do produto (vendido à parte);
 * - o **Estúdio** nas ferramentas da faixa (`tools`): sem ele, o botão levaria direto para a tela
 *   de Estúdio travado pela faixa;
 * - algum **bloco conquistado** nos cursos (desde 02/10/2026 eles são a paleta inteira, sem
 *   reserva). Sem a terceira, um Construtor sem nenhum bloco via o atalho e caía na porta
 *   trancada do `/estudio` (`studioGate`).
 *
 * ⚠️ A lista que NÃO chegou (soluço de rede) não esconde o atalho: o `/estudio` mostra o
 * "tente de novo", e esconder aqui faria a ferramenta sumir de quem já a conquistou.
 *
 * Vive num helper próprio porque o atalho aparece em várias telas (mapa, trilha, perfil,
 * ranking) e a régua tem que ser a mesma em todas.
 */
export function canOpenFreeStudio(
  ownsStudio: boolean,
  tools: LearnerToolsView | null,
  unlocks: StudioUnlocksResult | null,
): boolean {
  if (!ownsStudio || !tools?.capabilities.includes('studio')) return false
  // A equipe (`catalog: 'all'`) não depende dos blocos conquistados.
  if (tools.catalog === 'all') return true
  const blocks = unlocks?.status === 200 && unlocks.body ? unlocks.body.blocks : null
  return blocks === null || blocks.length > 0
}
