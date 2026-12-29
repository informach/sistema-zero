export type AvatarReturnPath = '/' | '/perfil'

/** Allowlist pequena evita que `returnTo` transforme o configurador em open redirect. */
export function resolveAvatarReturnPath(value: string | undefined): AvatarReturnPath {
  return value === '/' ? '/' : '/perfil'
}

/** O nome do Voltar da mesa do personagem. */
export function rotuloDaVolta(returnTo: AvatarReturnPath, noJogo: boolean): string {
  if (noJogo) return 'Voltar ao jogo'
  return returnTo === '/' ? 'Voltar para o Início' : 'Voltar para Meu espaço'
}
