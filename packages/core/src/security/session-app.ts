/**
 * Jornada única (J4b): o aplicativo em que a sessão foi aberta, atestado pelo Auth na claim `app`
 * do access token e repassado pelo gateway no cabeçalho `x-auth-app` (o que o navegador mandar é
 * removido antes da injeção). O Members usa o app para decidir onde vale um curso específico.
 *
 * - `kids`: toda sessão do Kids (aluno e responsável) e a sessão de perfil de criança.
 * - `familia`: a sessão regular do adulto. Token antigo sem a claim também cai aqui.
 * - `escola`: a sessão regular aberta pelo app Escola. O Auth só a abre para quem tem vínculo de
 *   equipe ativo com uma escola; o vínculo continua sendo conferido a cada uso (claim `inst`).
 */
export const SESSION_APPS = ['kids', 'familia', 'escola'] as const
export type SessionApp = (typeof SESSION_APPS)[number]

/** O app que uma sessão REGULAR pode pedir no login (o Kids vem do contexto da sessão). */
export const REGULAR_SESSION_APPS = ['familia', 'escola'] as const
export type RegularSessionApp = (typeof REGULAR_SESSION_APPS)[number]

export const SESSION_APP_HEADER = 'x-auth-app'

export function parseSessionApp(value: unknown): SessionApp | null {
  return typeof value === 'string' && (SESSION_APPS as readonly string[]).includes(value)
    ? (value as SessionApp)
    : null
}

export function parseRegularSessionApp(value: unknown): RegularSessionApp | null {
  return typeof value === 'string' && (REGULAR_SESSION_APPS as readonly string[]).includes(value)
    ? (value as RegularSessionApp)
    : null
}

/**
 * O app de uma sessão a partir do contexto verificado do token. O contexto manda sobre a claim:
 * sessão do Kids ou de perfil é sempre `kids`, e só a sessão regular pode ser do Escola. A sessão
 * do desktop de marketing não é de nenhum app de aprendizagem.
 */
export function resolveSessionApp(input: {
  claim: unknown
  kids: boolean
  profile: boolean
  desktop: boolean
}): SessionApp | null {
  if (input.desktop) return null
  if (input.kids || input.profile) return 'kids'
  return parseRegularSessionApp(input.claim) ?? 'familia'
}
