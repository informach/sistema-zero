/**
 * MP-45: quando a criança VÊ as salas de jogo no Kids (a aba "Jogar junto" do Estúdio e a página do
 * convite). Segue o mesmo princípio do Família: nada aparece enquanto o Multiplayer não estiver
 * aberto para as famílias (`MULTIPLAYER_FAMILY_CONTROLS=on`, lida no servidor a cada página, a
 * mesma chave do app Família). A aba "Jogar junto" só aparece com a chave do responsável "Abrir salas
 * com os jogos que criou" ligada. Entrar na sala de outra pessoa não se esconde antes: a criança
 * abre o convite e, sem a chave "Entrar em salas de jogo de outras pessoas", o servidor recusa e a
 * tela diz o motivo (a frase aprovada na prancha "Criança: o convite não vale mais").
 *
 * Isto só decide o que a tela mostra. Quem decide se a sala abre ou se a criança entra é o
 * servidor das salas (`HostingPolicy`: o direito do editor, as chaves e o limite do dia).
 */
export type Viewer = {
  readonly id?: string
  readonly kids?: { readonly kind: string } | null
  readonly act?: unknown
} | null

type Controls = {
  readonly parentControls?: {
    readonly multiplayerHost?: boolean
  } | null
} | null

export function multiplayerOpenForFamilies(): boolean {
  return process.env.MULTIPLAYER_FAMILY_CONTROLS === 'on'
}

/** Só a criança na própria sessão de aluno (nunca suporte nem sessão de leitura). */
export function isChild(viewer: Viewer): boolean {
  return viewer?.kids?.kind === 'student' && !viewer.act
}

/** A chave "Abrir salas de jogo" (os jogos que criou e, desde 28/12/2026, os do Mural). */
export function childMayOpenRooms(viewer: Viewer, gamification: Controls): boolean {
  return (
    multiplayerOpenForFamilies() &&
    isChild(viewer) &&
    gamification?.parentControls?.multiplayerHost === true
  )
}
