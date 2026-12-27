// Os testes de interação montam o quadro de forma síncrona. Prepare aqui as
// edições com o mesmo carregador que a tela usa ao abrir cada jogo.
import { EDICOES } from '@sistemazero/core/activity-games/edicoes-financas'
import { mountFinance as montar } from '../../src/components/activity-library/games/construtor-financeira/board.js'
import { prepararJogo } from '../../src/components/activity-library/games/construtor-financeira/preparar-jogo'
import type { FinanceHost } from '../../src/components/activity-library/games/construtor-financeira/screen'

const edicoes = await Promise.all(EDICOES.map(prepararJogo))
export function mountFinance(element: HTMLElement, host: Omit<FinanceHost, 'edicao'>) {
  const edicao = edicoes.find((e) => e.tier === (host.tier ?? 'basico'))
  if (!edicao) throw Error('Edição de teste desconhecida')
  return montar(element, { ...host, edicao })
}
