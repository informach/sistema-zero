import type { AgeBand } from '@sistemazero/core/age-bands'
import type { ArtesDaTela } from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import { arteDaFamilia } from '@/components/kids/moldura/familia'
import { cenaDaVitoria } from '@/components/kids/moldura/vitoria-da-faixa'

/** As figuras que a tela de um jogo pede à plataforma, na idade da faixa. */
export const artesDaTela = (faixa: AgeBand | null): ArtesDaTela => ({
  helena: arteDaFamilia('rosto-helena', faixa),
  cena: cenaDaVitoria(faixa, '/zappy/celebrating.webp'),
})
