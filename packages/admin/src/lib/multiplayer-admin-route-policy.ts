/**
 * A lista EXPLÍCITA do que o BFF `/api/admin/multiplayer/[...path]` repassa ao serviço de salas
 * (MP-48, `/multiplayer/v1/admin/...`). O navegador nunca escolhe o caminho de cima: o que não está
 * aqui é 404 no próprio painel, e cada operação diz se só lê (equipe) ou se age (moderação).
 *
 * MP-48 (28/12/2026): o direito de quem abriu (`rooms/:id/rights`, leitura) e a fila das
 * publicações (`publications`, as salas de jogos publicados com o estado de revisão do Mural, que
 * o BFF lê no Hub), com as duas ações que o Hub já tinha: aprovar (`publications/:postId/approve`)
 * e retirar do Mural (`publications/:postId/withdraw`, o "esconder" do Hub, que avisa o serviço de
 * salas e fecha as salas da publicação).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type MultiplayerAdminOperation =
  | { kind: 'rooms'; path: string; query: Record<string, string>; write: false }
  | { kind: 'reports'; path: string; query: Record<string, string>; write: false }
  | { kind: 'usage'; path: string; query: Record<string, string>; write: false }
  | { kind: 'capacity'; path: string; query: Record<string, string>; write: false }
  | { kind: 'room-rights'; path: string; query: Record<string, string>; write: false }
  | { kind: 'publications'; path: string; query: Record<string, string>; write: false }
  | { kind: 'room-close'; path: string; query: Record<string, string>; write: true }
  | { kind: 'report-decision'; path: string; query: Record<string, string>; write: true }
  | { kind: 'publication-approve'; path: string; query: Record<string, string>; write: true }
  | { kind: 'publication-withdraw'; path: string; query: Record<string, string>; write: true }

/** As chaves de busca de cada lista; os valores o serviço confere (e recusa o que não conhece). */
const QUERY_KEYS = {
  rooms: ['status', 'state', 'engine', 'origin', 'cursor', 'limit'],
  reports: ['status', 'reason', 'cursor', 'limit'],
  // A fila das publicações: a origem é sempre a publicação (posta pelo próprio BFF).
  publications: ['status', 'engine', 'cursor', 'limit'],
} as const

/**
 * A busca livre da tela (`q`, "Buscar por sala, jogo ou família"): até 60 caracteres. O BFF a
 * traduz para o serviço (começo do código, nome do jogo e as pessoas achadas pelo nome no Auth).
 */
export const MULTIPLAYER_ADMIN_SEARCH_MAX = 60
export function multiplayerAdminSearchOf(search: URLSearchParams | undefined): string | null {
  const raw = search?.get('q')?.replace(/\s+/g, ' ').trim() ?? ''
  if (!raw) return null
  return raw.length > MULTIPLAYER_ADMIN_SEARCH_MAX ? '' : raw
}
/** Cada valor de busca é curto e sem caractere estranho; o resto cai. */
const QUERY_VALUE = /^[A-Za-z0-9_-]{1,200}$/

function queryOf(
  keys: readonly string[],
  search: URLSearchParams | undefined,
): Record<string, string> {
  const query: Record<string, string> = {}
  if (!search) return query
  for (const key of keys) {
    const value = search.get(key)
    if (value && QUERY_VALUE.test(value)) query[key] = value
  }
  return query
}

/** A operação cadastrada para este método e caminho, ou `null` (404 no painel). */
export function multiplayerAdminUpstream(
  method: string,
  segments: readonly string[],
  search?: URLSearchParams,
): MultiplayerAdminOperation | null {
  const [head, id, action, ...rest] = segments
  if (rest.length) return null
  if (method === 'GET' && id === undefined) {
    if (head === 'rooms')
      return {
        kind: 'rooms',
        path: '/multiplayer/v1/admin/rooms',
        query: queryOf(QUERY_KEYS.rooms, search),
        write: false,
      }
    if (head === 'reports')
      return {
        kind: 'reports',
        path: '/multiplayer/v1/admin/reports',
        query: queryOf(QUERY_KEYS.reports, search),
        write: false,
      }
    if (head === 'usage')
      return { kind: 'usage', path: '/multiplayer/v1/admin/usage', query: {}, write: false }
    // MP-54: a capacidade global e o custo medido (Uso e Negócio › Custos de uso).
    if (head === 'capacity')
      return { kind: 'capacity', path: '/multiplayer/v1/admin/capacity', query: {}, write: false }
    if (head === 'publications')
      return {
        kind: 'publications',
        path: '/multiplayer/v1/admin/rooms',
        query: { ...queryOf(QUERY_KEYS.publications, search), origin: 'publication' },
        write: false,
      }
    return null
  }
  if (method === 'GET' && head === 'rooms' && id && UUID.test(id) && action === 'rights')
    return {
      kind: 'room-rights',
      path: `/multiplayer/v1/admin/rooms/${id.toLowerCase()}/rights`,
      query: {},
      write: false,
    }
  if (method !== 'POST' || !id || !UUID.test(id)) return null
  if (head === 'publications' && (action === 'approve' || action === 'withdraw'))
    return {
      kind: action === 'approve' ? 'publication-approve' : 'publication-withdraw',
      // Retirar é o "esconder" do Hub: o post sai do Mural e as salas da publicação fecham.
      path: `/hub/admin/threads/${id.toLowerCase()}/${action === 'approve' ? 'approve' : 'hide'}`,
      query: {},
      write: true,
    }
  if (head === 'rooms' && action === 'close')
    return {
      kind: 'room-close',
      path: `/multiplayer/v1/admin/rooms/${id.toLowerCase()}/close`,
      query: {},
      write: true,
    }
  if (head === 'reports' && action === 'decision')
    return {
      kind: 'report-decision',
      path: `/multiplayer/v1/admin/reports/${id.toLowerCase()}/decision`,
      query: {},
      write: true,
    }
  return null
}

/** Atalho do plano (MP-48): a operação existe na lista cadastrada? */
export function multiplayerAdminRouteAllowed(method: string, segments: readonly string[]): boolean {
  return multiplayerAdminUpstream(method, segments) !== null
}
