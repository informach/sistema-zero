import type { PublicoJogo } from '@sistemazero/arquipelago-contracts'

/**
 * Quem está chamando, como o gateway injetou nos headers `x-auth-*`.
 * - Criança do Kids: `id` é o perfil e `contaId` é a conta do responsável (limite da família).
 * - Membro da comunidade adulta: `id` é a conta e não há `contaId`.
 * - Responsável do Kids não joga: só ajusta o limite da família (`Responsavel`).
 */
export interface Jogador {
  id: string
  publico: PublicoJogo
  contaId: string | null
  equipe: boolean
  /** Suporte navegando como a pessoa sem permissão de escrita: só lê. */
  somenteLeitura: boolean
  /** A sessão do Kids (`x-auth-kids-session-id`), que o Members prova de novo no Auth. */
  sessaoId?: string | null
  /**
   * Direito positivo ao jogo (P1-03): só `liberado` joga; `negado` fecha com o motivo do jogo e
   * `indisponivel` (Members ou Auth fora) responde indisponível, nunca liberado. Ausente = não
   * lido (equipe, adulto, ou quem decide não precisou).
   */
  direito?: DireitoNoJogo
}

export type DireitoNoJogo = 'liberado' | 'negado' | 'indisponivel'

export interface Responsavel {
  contaId: string
  /** A sessão do responsável no Kids; a cobertura de cada perfil exige `read_progress` atual. */
  sessaoId?: string | null
  /** Papel de equipe na conta: os perfis das crianças entram com o mesmo papel. */
  equipe: boolean
  somenteLeitura: boolean
}

/** Alguém da equipe na seção Jogo do Admin. */
export interface Equipe {
  id: string
  /** Administração (superadmin/admin) fora de sessão de suporte; o resto da equipe só lê. */
  podeEscrever: boolean
  /**
   * Responde à revisão humana da Lenda (lacunas, 01/11/2026): toda a equipe, fora de sessão de
   * suporte. É trabalho de professor, não de quem cuida do cadastro dos desafios.
   */
  podeRevisar: boolean
}

export const PAPEIS_DA_EQUIPE = new Set(['superadmin', 'admin', 'staff'])
