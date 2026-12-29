import type { AtividadeNaTela } from '@sistemazero/member-shell/components/activity-library/atividade/tela'

/** O que a página do Kids dá ao player: a faixa e a volta. */
export const naTela: AtividadeNaTela = {
  faixa: 'construtor',
  voltar: { label: 'Voltar para a trilha' },
  sair: () => undefined,
}
