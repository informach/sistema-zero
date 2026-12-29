/** An explicit BFF allowlist: neither a browser-selected upstream nor a generic SFU proxy. */
/**
 * `school`: a educadora do app Escola (oficinas da escola E-9): as rotas da sala de sempre, conduzir
 * e a ajuda no projeto pelas rotas da escola. O Members confere a delegação a cada pedido.
 */
export type LiveRouteScope = 'learner' | 'parent' | 'admin' | 'teacher' | 'school'

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
const session = `sessions/${UUID}`
const media = `occurrences/${UUID}/media`

export function liveUpstreamPath(
  scope: LiveRouteScope,
  method: string,
  segments: string[],
): string | null {
  if (!segments.length || segments.some((part) => !/^[a-zA-Z0-9-]+$/.test(part))) return null
  const path = segments.join('/')
  // A aula do encontro (cursos ao vivo, 14/10/2026): a sala monta o player pela rota de aula de
  // SEMPRE (`/members/courses/:slug/lessons/:id`), em que o members confere a vaga na turma. Só
  // leitura, só para quem está na sala da criança; a professora lê a versão publicada no Admin.
  if (
    scope === 'learner' &&
    method === 'GET' &&
    new RegExp(`^courses/[a-z0-9-]{1,120}/lessons/${UUID}$`).test(path)
  )
    return `/members/${path}`
  if (scope === 'parent')
    return (method === 'GET' &&
      (path === 'enrollments' ||
        path === 'groups' ||
        // Item 10: as criações do Estúdio da criança para trazer à oficina.
        new RegExp(`^enrollments/${UUID}/home-copy$`).test(path))) ||
      (method === 'POST' &&
        (new RegExp(`^enrollments/${UUID}/(?:assign|recording-consent|home-copy)$`).test(path) ||
          // Turma exclusiva: quem comprou convida e libera; a família convidada vê e aceita.
          new RegExp(`^groups/${UUID}/slots/${UUID}/(?:invite|release)$`).test(path) ||
          /^invitations\/(?:preview|accept)$/.test(path)))
      ? `/members/parents/live/${path}`
      : null
  if (scope === 'admin') {
    const patterns: Record<string, string[]> = {
      GET: [
        'catalog',
        'templates',
        `cohorts/${UUID}/enrollments`,
        // As anotações da professora por parte (da versão PUBLICADA da aula; nunca à criança).
        `lessons/${UUID}/teacher-notes`,
      ],
      POST: [
        'programs',
        'templates',
        `programs/${UUID}/cohorts`,
        `cohorts/${UUID}/enrollments`,
        `enrollments/${UUID}/(?:revoke|assign)`,
        `${session}/recording/(?:publish|pause|resume|stop)`,
        `${session}/occurrences`,
        `workspaces/${UUID}/(?:assistance|cancel-assistance|attach|return|cursor)`,
      ],
      PATCH: [`programs/${UUID}`, `cohorts/${UUID}`],
    }
    return patterns[method]?.some((pattern) => new RegExp(`^${pattern}$`).test(path))
      ? `/members/admin/live/${path}`
      : null
  }
  const patterns: Record<string, string[]> = {
    GET: [
      'catalog',
      'workspaces',
      session,
      `${media}/publications`,
      `${session}/materials/${UUID}/download`,
      `${session}/recording`,
      `${session}/replay-progress`,
      `workspaces/${UUID}`,
    ],
    POST: [
      `${session}/(?:join|heartbeat|requests|chat|workspace)`,
      `workspaces/${UUID}/(?:claim|renew|commits|accept|revoke|acknowledge|runtime)`,
      `${media}/(?:join|publish|subscribe|complete|close|heartbeat|unpublish|unsubscribe)`,
    ],
    PUT: [`${session}/replay-progress`],
  }
  if (scope === 'teacher') patterns.GET?.push(`${session}/published-lesson`)
  if (scope === 'teacher' || scope === 'school') {
    patterns.POST?.push(`${session}/control`)
    patterns.GET?.push(`${session}/demonstration`)
  }
  if (scope === 'school')
    patterns.POST?.push(
      `school/workspaces/${UUID}/(?:assistance|cancel-assistance|attach|return|cursor)`,
    )
  return patterns[method]?.some((pattern) => new RegExp(`^${pattern}$`).test(path))
    ? `/members/live/${path}`
    : null
}
