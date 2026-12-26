import type { AgeBand } from '@sistemazero/core/age-bands'
/** Os endereços que o Mural, os pedidos e os avisos da equipe dividem. */

export const MURAL = '/mural-dos-criadores'

/** Onde a criança joga, em outra aba. */
export const enderecoDeJogar = (playId: string) => `/jogar/${encodeURIComponent(playId)}`

/** Abre um jogo dentro do Mural. */
export const jogoNoMural = (playId: string) => `${MURAL}?jogo=${encodeURIComponent(playId)}`

/** O jogo no Estúdio, o mesmo endereço do Início e do Criar. */
export const estudioDoProjeto = (projetoId: string) =>
  `/estudio?projeto=${encodeURIComponent(projetoId)}`

/** O projeto feito dentro de uma aula ou de uma oficina: mora lá, não na galeria do Estúdio. */
export const lugarDaAtividade = (projetoId: string): 'aula' | 'oficina' | null =>
  projetoId.startsWith('sz_aula_') ? 'aula' : projetoId.startsWith('sz_oficina_') ? 'oficina' : null

/** O convite de pôr um jogo no Mural: o mesmo nome no botão, no título e em quem manda tocar nele. */
export const conviteDeMostrar = (faixa: AgeBand | null) =>
  faixa === 'faisca' ? 'Mostrar o meu' : 'Mostrar uma criação'
