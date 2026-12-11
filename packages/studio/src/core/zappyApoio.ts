/**
 * O bloco que veio do Zappy (proposta visual do Inventor, 11/12/2026, pranchas F4 e P11). O Zappy
 * não põe blocos no projeto: ele aponta o bloco na gaveta. O bloco daquele tipo que a criança tira
 * logo depois fica marcado como apoio do Zappy, NESTE aparelho e por projeto, e os créditos do
 * Mural contam quantos deles ainda estão no projeto.
 */

/** Quanto tempo depois de apontar o bloco a criança ainda está seguindo a sugestão. */
export const APOIO_JANELA_MS = 2 * 60_000
/** Quantos blocos marcados um projeto guarda. */
export const APOIO_MAX = 200

export const chaveDoApoio = (projectId: string) => `sz:estudio:zappy:${projectId}`

/** Lê os ids marcados; o que não tem o formato é descartado. */
export function lerApoio(valor: string | null): string[] {
  try {
    const bruto = JSON.parse(valor ?? '[]')
    if (!Array.isArray(bruto)) return []
    return [
      ...new Set(bruto.filter((id): id is string => typeof id === 'string' && id.length <= 64)),
    ].slice(-APOIO_MAX)
  } catch {
    return []
  }
}

/** Os ids de todos os blocos guardados no estado do Blockly (blocos, entradas e próximos). */
export function idsDosBlocos(estado: unknown): Set<string> {
  const ids = new Set<string>()
  const visitar = (valor: unknown, profundidade: number) => {
    if (profundidade > 400 || !valor || typeof valor !== 'object') return
    if (Array.isArray(valor)) {
      for (const item of valor) visitar(item, profundidade + 1)
      return
    }
    const objeto = valor as Record<string, unknown>
    if (typeof objeto.type === 'string' && typeof objeto.id === 'string') ids.add(objeto.id)
    for (const filho of Object.values(objeto)) visitar(filho, profundidade + 1)
  }
  visitar(estado, 0)
  return ids
}

/** Quantos blocos marcados como apoio do Zappy ainda estão no projeto. */
export function blocosDoZappy(marcados: readonly string[], estado: unknown): number {
  if (marcados.length === 0) return 0
  const ids = idsDosBlocos(estado)
  return marcados.filter((id) => ids.has(id)).length
}

let pendente: { type: string; ate: number } | null = null

/** O Zappy apontou este bloco na gaveta. */
export function marcarSugestaoDoZappy(type: string, agora = Date.now()) {
  pendente = { type, ate: agora + APOIO_JANELA_MS }
}

/** O bloco criado é o que o Zappy apontou há pouco? Se for, a sugestão é usada uma vez só. */
export function usarSugestaoDoZappy(type: string, agora = Date.now()): boolean {
  if (!pendente || pendente.type !== type || agora > pendente.ate) return false
  pendente = null
  return true
}
