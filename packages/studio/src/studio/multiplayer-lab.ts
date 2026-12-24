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

/**
 * SALAS DA CRIANÇA (MP-45, proposta aprovada em 23/12/2026): a criança abre salas com os jogos que
 * criou na aba "Jogar junto", sem o laboratório da equipe. O HOST liga só quando o Multiplayer está
 * aberto para as famílias e a chave "Abrir salas com os jogos que criou" do responsável está ligada;
 * quem decide se a sala abre continua sendo o servidor (`HostingPolicy`). Default `false`; latchado
 * por instância no {@link StudioCore}.
 */
const StudioMultiplayerChildContext = createContext<boolean>(false)

export const StudioMultiplayerChildProvider = StudioMultiplayerChildContext.Provider

/** `true` só quando o host liberou as salas da criança (aba "Jogar junto"). */
export function useStudioMultiplayerChild(): boolean {
  return useContext(StudioMultiplayerChildContext)
}

/**
 * MULTIPLAYER NA ESCOLA (proposta aprovada em 23/12/2026): no Estúdio da aula do tablet, as salas da
 * criança na variante da escola (aba "Jogar com a turma", sem convite: a sala aparece para os
 * colegas da turma). O host liga com o combinado da turma ligado; quem decide se a sala abre é o
 * servidor (a turma de agora, o rascunho do próprio aluno). Default `false`; latchado.
 */
const StudioMultiplayerSchoolContext = createContext<boolean>(false)

export const StudioMultiplayerSchoolProvider = StudioMultiplayerSchoolContext.Provider

/** `true` quando as salas são as da turma (a aba "Jogar com a turma" do tablet da escola). */
export function useStudioMultiplayerSchool(): boolean {
  return useContext(StudioMultiplayerSchoolContext)
}
