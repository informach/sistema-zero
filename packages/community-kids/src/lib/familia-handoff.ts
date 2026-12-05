/**
 * Para onde foi cada endereço da área dos pais que saiu do Kids (proposta Família de 03/12/2026,
 * 1.6, e o resto com o #32 da Etapa 3: cursos para pais e aulas, certificados, Conta e Planos, as
 * dúvidas dos cursos e o aceite do convite de responsável). Enquanto uma página ainda existe no
 * Kids, ela vence esta lista. Puro: quem redireciona é a página (`FamiliaHandoff`), com a origem
 * do Família lida no servidor.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SAME_PLACE: Readonly<Record<string, string>> = {
  '': '/minha-familia',
  familia: '/minha-familia/criancas',
  'familia/nova': '/minha-familia/criancas/nova',
  'nova-crianca': '/minha-familia/nova-crianca',
  responsaveis: '/minha-familia/responsaveis',
  duplas: '/minha-familia/duplas',
  acompanhamento: '/minha-familia/acompanhamento',
  oficinas: '/minha-familia/oficinas',
  recados: '/minha-familia/recados',
  'ajuda/atendimento': '/ajuda',
  // Etapa 3 (#32): o resto da área dos pais também mora no Família.
  ajuda: '/ajuda',
  'ajuda/duvidas': '/recados',
  cursos: '/aprender',
  certificados: '/aprender/certificados',
  conta: '/conta',
  'conta/planos': '/conta/compras',
  'responsaveis/convite': '/minha-familia/responsaveis/convite',
}

/** Um slug de curso (o mesmo do catálogo), sem barra nem ponto. */
const SLUG = /^[a-z0-9][a-z0-9-]{0,159}$/

/** O que a consulta do endereço antigo leva junto (a aba do filho e a aula do link da criança). */
const KEPT_QUERY = ['aba', 'aluno', 'child', 'canal'] as const

/** O caminho no Família para `/pais/<segmentos>`, ou `null` quando não saiu do Kids. */
export function familiaPathFor(segments: readonly string[]): string | null {
  const path = segments.join('/')
  const same = SAME_PLACE[path]
  if (same) return same
  const [first, id, ...rest] = segments
  if (first === 'crianca' && id && UUID.test(id) && rest.length === 0)
    return `/minha-familia/crianca/${id.toLowerCase()}`
  // O curso para pais e a aula abrem no Família pelo mesmo endereço de conteúdo.
  if (first === 'cursos' && id && SLUG.test(id)) {
    if (rest.length === 0) return `/cursos/${id}`
    const [aulas, lessonId, ...more] = rest
    if (aulas === 'aulas' && lessonId && UUID.test(lessonId) && more.length === 0)
      return `/cursos/${id}/aulas/${lessonId.toLowerCase()}`
  }
  // A dúvida mandada de uma aula para pais é uma conversa da própria conta adulta.
  if (first === 'ajuda' && id === 'duvidas' && rest.length === 1 && UUID.test(rest[0]!))
    return `/recados/${rest[0]!.toLowerCase()}`
  return null
}

/** O endereço completo no Família, com a consulta permitida; `null` sem a origem. */
export function familiaUrlFor(
  origin: URL | null,
  path: string,
  query: Readonly<Record<string, string | string[] | undefined>>,
): string | null {
  if (!origin) return null
  const url = new URL(path, origin)
  for (const key of KEPT_QUERY) {
    const value = query[key]
    const single = Array.isArray(value) ? value[0] : value
    if (single && single.length <= 512) url.searchParams.set(key, single)
  }
  return url.toString()
}
