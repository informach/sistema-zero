/**
 * O retorno depois de entrar (ou de criar a conta): só a entrada das portas do funil
 * (`/conta/assinar`, com `plano` e `porta` conhecidos), remontada aqui. Qualquer outro destino,
 * outra origem ou outro parâmetro cai fora (sem redirecionamento aberto). O login do Família
 * continua levando ao Início no resto dos casos.
 */
const SUBSCRIBE = '/conta/assinar'
/** O aceite do convite de outro responsável (#32): volta sem parâmetros, o convite fica na aba. */
export const GUARDIAN_INVITATION_ACCEPT = '/minha-familia/responsaveis/convite'
const BASE = 'https://familia.invalid'

export function safeLoginNext(raw: unknown): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string' || value.length > 200) return null
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null
  let url: URL
  try {
    url = new URL(value, BASE)
  } catch {
    return null
  }
  if (url.origin !== BASE) return null
  if (url.pathname === GUARDIAN_INVITATION_ACCEPT) return GUARDIAN_INVITATION_ACCEPT
  if (url.pathname !== SUBSCRIBE) return null
  const query = new URLSearchParams()
  const plano = url.searchParams.get('plano')
  if (plano === 'mensal' || plano === 'anual') query.set('plano', plano)
  const porta = url.searchParams.get('porta')
  if (porta === 'pais' || porta === 'kids') query.set('porta', porta)
  const search = query.toString()
  return search ? `${SUBSCRIBE}?${search}` : SUBSCRIBE
}

/**
 * Para onde ir depois de entrar: com retorno, pelas boas-vindas (quem ainda não escolheu o
 * apelido passa por elas; quem já escolheu segue direto ao retorno); sem retorno, o Início.
 */
export function afterLoginHref(next: string | null): string {
  return next ? `/boas-vindas?next=${encodeURIComponent(next)}` : '/'
}

/** O link para criar a conta, levando o mesmo retorno. */
export function signupHref(next: string | null): string {
  return next ? `/criar-conta?next=${encodeURIComponent(next)}` : '/criar-conta'
}

export function loginHref(next: string | null): string {
  return next ? `/login?next=${encodeURIComponent(next)}` : '/login'
}
