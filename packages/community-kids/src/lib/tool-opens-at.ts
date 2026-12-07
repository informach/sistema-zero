import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreativeTool,
  creativeToolState,
  type LearnerToolsView,
} from '@sistemazero/core/creator-tools'

/**
 * Trilhas por faixa (T8): a faixa em que a ferramenta chega, para as telas da ferramenta travada.
 * A pergunta é "a partir de qual faixa ela abre?", respondida pela política das faixas que o Members
 * manda (`tools.upcoming`). Sem as ferramentas ou sem faixa à frente que a traga → `null`, e a tela
 * não cita faixa nenhuma (nunca um nome digitado à mão).
 */
export function toolOpensAtBand(
  tool: CreativeTool,
  tools: LearnerToolsView | null,
): AgeBand | null {
  return creativeToolState({ tool, owned: true, tools }).opensAt
}

/**
 * A ferramenta JÁ faz parte das ferramentas da criança (pela faixa ou pelo que ela ganhou antes).
 * A tela do produto bloqueado troca a promessa da faixa por "com a assinatura volta a abrir".
 */
export function toolInBand(tool: CreativeTool, tools: LearnerToolsView | null): boolean {
  return creativeToolState({ tool, owned: true, tools }).state === 'available'
}
