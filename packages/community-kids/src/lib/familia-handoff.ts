/**
 * Para onde foi cada endereço da área dos pais que saiu do Kids (proposta Família de 03/12/2026,
 * 1.6, e o resto com o #32 da Etapa 3: cursos para pais e aulas, certificados, Conta e Planos, as
 * dúvidas dos cursos e o aceite do convite de responsável). Desde a fase 1 da remoção (05/12/2026)
 * nenhuma página dos pais ficou no Kids. Puro: quem redireciona é a página (`FamiliaHandoff`), com
 * a origem do Família lida no servidor.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SAME_PLACE: Readonly<Record<string, string>> = {
  '': '/minha-familia',
  familia: '/minha-familia/criancas',
  'familia/nova': '/minha-familia/criancas/nova',
  'nova-crianca': '/minha-familia/criancas/nova',
  responsaveis: '/minha-familia/responsaveis',
  duplas: '/minha-familia/fazer-junto',
  acompanhamento: '/minha-familia/acompanhamento',
  oficinas: '/minha-familia/fazer-junto',
  // Mesa da família, lote 6: os recados das crianças moram nos Recados do Família (o `?child=`
  // passa e abre o filtro daquela criança).
  recados: '/recados',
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

/**
 * O endereço completo no Família levando a consulta INTEIRA. É o caso das portas de conta que
 * saíram do Kids (fase 1 da remoção, 05/12/2026): o link do e-mail de redefinir a senha leva o
 * código de uso único em `?token=`. `null` sem a origem.
 */
export function familiaUrlWithQuery(
  origin: URL | null,
  path: string,
  query: Readonly<Record<string, string | string[] | undefined>>,
): string | null {
  if (!origin) return null
  const url = new URL(path, origin)
  for (const [key, value] of Object.entries(query)) {
    const values = Array.isArray(value) ? value : value === undefined ? [] : [value]
    for (const single of values) url.searchParams.append(key, single)
  }
  return url.toString()
}

const KIDS_BASE = 'https://kids.invalid'

/**
 * O `next` do antigo `/login/responsavel` traduzido para o Família: só um endereço antigo da área
 * dos pais (`/pais/...`) que a tabela acima conhece, com a consulta permitida. Qualquer outro
 * destino (a aula da criança, outra origem, caminho fora da tabela) cai fora; o login do Família
 * confere o `next` de novo pela lista dele.
 */
export function familiaLoginNext(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value || value.length > 512 || !value.startsWith('/') || value.startsWith('//')) return null
  if (/[\\\r\n]/.test(value)) return null
  let url: URL
  try {
    url = new URL(value, KIDS_BASE)
  } catch {
    return null
  }
  if (url.origin !== KIDS_BASE) return null
  const [first, ...rest] = url.pathname.split('/').filter(Boolean)
  if (first !== 'pais') return null
  let segments: string[]
  try {
    segments = rest.map((part) => decodeURIComponent(part))
  } catch {
    return null
  }
  const path = familiaPathFor(segments)
  if (!path) return null
  const query = new URLSearchParams()
  for (const key of KEPT_QUERY) {
    const single = url.searchParams.get(key)
    if (single && single.length <= 512) query.set(key, single)
  }
  const search = query.toString()
  return search ? `${path}?${search}` : path
}
