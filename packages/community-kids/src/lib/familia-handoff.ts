/**
 * Para onde foi cada endereço da área dos pais que saiu do Kids (proposta Família de 03/12/2026,
 * 1.6). Ficam no Kids, até as etapas seguintes: os cursos para pais, os certificados, a Conta e os
 * Planos, as dúvidas dos cursos e a entrada do convite de responsável. Puro: quem redireciona é a
 * página (`FamiliaHandoff`), com a origem do Família lida no servidor.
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
}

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
