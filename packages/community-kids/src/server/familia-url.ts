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

/**
 * Um endereço absoluto do Família para links e redirecionamentos do Kids (o "Eu sou responsável"
 * do `/login`, a "Área dos pais" do menu, a sessão parental antiga que cai na área da criança).
 * `null` sem a origem: quem chama decide o que mostrar no lugar.
 */
export function familiaHref(path: string): string | null {
  const origin = familiaBaseUrl()
  return origin ? new URL(path, origin).toString() : null
}
