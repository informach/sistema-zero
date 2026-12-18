// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.

/**
 * O Simulado do Arquiteto (13 e 14 anos) em regras puras, para o player, o gerador das provas e
 * os testes. Os 25 jogos do Básico do Arquiteto e a tabela aula → jogo moram no core
 * (`activity-games/arquiteto-basico`), que o relatório do responsável também usa.
 */
export {
  JOGO_DA_AULA_DO_ARQUITETO,
  JOGOS_DO_ARQUITETO,
  jogoDaAulaDoArquiteto,
} from '@sistemazero/core/activity-games/arquiteto-basico'
