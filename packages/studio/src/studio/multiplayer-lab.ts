import { createContext, useContext } from 'react'

/**
 * LABORATÓRIO DO MULTIPLAYER — a extensão segue oculta na loja até a partida online existir.
 * Durante a construção (decisão de 06/12/2026), a equipe interna testa o simulador de quatro
 * jogadores no editor: o HOST liga `multiplayerLab` pelo papel da conta (superadmin, admin,
 * staff), nunca pelo projeto, pelo nível ou por um parâmetro de URL. Default `false`: alunos e
 * hosts que não liberaram não veem a extensão nem o simulador. Latchado uma vez por instância no
 * {@link StudioCore}, como {@link useStudioExamplesVisible}.
 */
const StudioMultiplayerLabContext = createContext<boolean>(false)

export const StudioMultiplayerLabProvider = StudioMultiplayerLabContext.Provider

/** `true` só quando o host liberou o laboratório do Multiplayer para a equipe. */
export function useStudioMultiplayerLab(): boolean {
  return useContext(StudioMultiplayerLabContext)
}
