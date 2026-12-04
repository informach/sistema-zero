import 'server-only'

/**
 * O endereço público do Sistema Zero Família (`COMMUNITY_URL`, o nome que a infraestrutura já usa
 * para o app adulto). Opcional: sem ele (ou com um valor que não é http/https), `null`, e a página
 * explica onde fica o que mudou de lugar em vez de montar um link quebrado.
 */
export function familiaBaseUrl(): URL | null {
  const raw = process.env.COMMUNITY_URL
  if (!raw) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}
