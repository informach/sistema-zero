import 'server-only'

/**
 * O endereço público do Sistema Zero Kids (`KIDS_COMMUNITY_URL`, o nome que a infraestrutura já usa
 * para o Kids). Opcional: sem ele (ou com um valor que não é http/https), `null`, e cada tela diz
 * onde fica o que ainda mora no Kids em vez de montar um link quebrado.
 */
export function kidsBaseUrl(): URL | null {
  const raw = process.env.KIDS_COMMUNITY_URL
  if (!raw) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null
  } catch {
    return null
  }
}
